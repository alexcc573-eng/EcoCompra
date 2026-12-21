const BRAVE_ENDPOINT = "https://api.search.brave.com/res/v1/web/search";
const REQUEST_TIMEOUT_MS = 8000;
const MAX_RESPONSE_CHARS = 1_000_000;
const RETAIL_HOSTS = [
  "mercadolibre.com.pe", "falabella.com.pe", "simple.ripley.com.pe", "ripley.com.pe",
  "amazon.com", "ebay.com", "aliexpress.com", "temu.com", "sodimac.com.pe",
  "tottus.com.pe", "hiraoka.com.pe", "promart.pe", "plazavea.com.pe",
  "oechsle.pe", "coolbox.pe", "metro.pe"
];
const DEFAULT_ALLOWED_ORIGINS = new Set(["https://appassets.androidplatform.net"]);

function allowedOrigin(request, env = {}) {
  const origin = request.headers.get("Origin");
  if (!origin) return { ok: true, origin: null };
  let normalized;
  let ownOrigin;
  try {
    normalized = new URL(origin).origin;
    ownOrigin = new URL(request.url).origin;
  } catch {
    return { ok: false, origin: null };
  }
  const configured = typeof env.APP_ALLOWED_ORIGINS === "string"
    ? env.APP_ALLOWED_ORIGINS.split(",").map(value => value.trim()).filter(Boolean)
    : [];
  return {
    ok: normalized === ownOrigin || DEFAULT_ALLOWED_ORIGINS.has(normalized) || configured.includes(normalized),
    origin: normalized
  };
}

function json(data, status = 200, origin = null) {
  const headers = new Headers({
    "content-type": "application/json; charset=utf-8",
    "cache-control": "private, no-store, max-age=0",
    "x-content-type-options": "nosniff"
  });
  if (origin) {
    headers.set("Access-Control-Allow-Origin", origin);
    headers.set("Access-Control-Allow-Methods", "GET, OPTIONS");
    headers.set("Access-Control-Allow-Headers", "Accept, Content-Type");
    headers.set("Access-Control-Max-Age", "86400");
    headers.append("Vary", "Origin");
  }
  return new Response(JSON.stringify(data), { status, headers });
}

function clean(value, maximum = 220) {
  if (typeof value !== "string") return "";
  return value.replace(/<[^>]*>/g, " ").replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ").trim().slice(0, maximum);
}

function safeHttpsUrl(value) {
  if (typeof value !== "string" || value.length > 1800) return "";
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password || url.port) return "";
    return url.href;
  } catch {
    return "";
  }
}

function isRetailHost(hostname) {
  const host = hostname.toLowerCase();
  return RETAIL_HOSTS.some(domain => host === domain || host.endsWith("." + domain));
}

function isProductSchema(value) {
  const types = Array.isArray(value?.["@type"]) ? value["@type"] : [value?.["@type"]];
  return types.some(type => typeof type === "string" && /(?:^|\/)product$/i.test(type));
}

function productSchemas(value, output = [], depth = 0) {
  if (depth > 5 || value == null) return output;
  if (Array.isArray(value)) {
    for (const item of value.slice(0, 30)) productSchemas(item, output, depth + 1);
    return output;
  }
  if (typeof value !== "object") return output;
  if (isProductSchema(value)) output.push(value);
  if (Array.isArray(value["@graph"])) productSchemas(value["@graph"], output, depth + 1);
  return output;
}

function productData(result) {
  if (result?.product && typeof result.product === "object") return result.product;
  const candidates = productSchemas(result?.schemas);
  return candidates[0] || null;
}

function offerCandidates(product) {
  const offers = Array.isArray(product?.offers) ? product.offers
    : product?.offers && typeof product.offers === "object" ? [product.offers] : [];
  return offers.slice(0, 10);
}

function priceFromProduct(product) {
  for (const offer of offerCandidates(product)) {
    const currency = clean(offer?.priceCurrency || product?.priceCurrency, 8).toUpperCase();
    const raw = offer?.price ?? offer?.lowPrice ?? offer?.priceSpecification?.price;
    const amount = typeof raw === "number" ? raw : Number(String(raw ?? "").replace(",", "."));
    if (currency === "PEN" && Number.isFinite(amount) && amount > 0 && amount <= 100_000_000) {
      return { amount, currency: "PEN" };
    }
  }
  const currency = clean(product?.priceCurrency, 8).toUpperCase();
  const raw = product?.price;
  const amount = typeof raw === "number" ? raw : Number(String(raw ?? "").replace(",", "."));
  if (currency === "PEN" && Number.isFinite(amount) && amount > 0 && amount <= 100_000_000) {
    return { amount, currency: "PEN" };
  }
  return { amount: null, currency: currency || null };
}

function productResult(result, fetchedAt) {
  const url = safeHttpsUrl(result?.url);
  if (!url) return null;
  const parsed = new URL(url);
  const product = productData(result);
  if (!product && !isRetailHost(parsed.hostname)) return null;
  const price = product ? priceFromProduct(product) : { amount: null, currency: null };
  const availabilityRaw = String(offerCandidates(product)[0]?.availability || "").toLowerCase();
  const availability = /outofstock/.test(availabilityRaw) ? "out_of_stock"
    : /instock|limitedavailability/.test(availabilityRaw) ? "available" : "unknown";
  const thumbnail = safeHttpsUrl(result?.thumbnail?.original || result?.thumbnail?.src || product?.image);
  return {
    title: clean(product?.name || result?.title, 180) || parsed.hostname,
    url,
    host: parsed.hostname.replace(/^www\./, ""),
    description: clean(result?.description, 420),
    image: thumbnail || null,
    price: price.amount,
    currency: price.currency,
    availability,
    pageAge: clean(result?.page_age || result?.age, 60) || null,
    fetchedAt,
    productStructuredData: Boolean(product)
  };
}

async function applyRateLimit(request, env) {
  const limiter = env.WEB_SEARCH_LIMITER;
  if (!limiter || typeof limiter.limit !== "function") return { ok: true };
  const key = request.headers.get("CF-Connecting-IP") || "anonymous";
  try {
    const result = await limiter.limit({ key });
    return { ok: result?.success !== false };
  } catch {
    return { ok: false, unavailable: true };
  }
}

export async function handleWebProductSearch(context, fetcher = fetch) {
  const { request, env = {} } = context;
  const access = allowedOrigin(request, env);
  if (!access.ok) return json({ ok: false, code: "ORIGIN_NOT_ALLOWED", error: "Origen no permitido.", results: [] }, 403);

  if (request.method !== "GET") return json({ ok: false, code: "METHOD_NOT_ALLOWED", results: [] }, 405, access.origin);

  const query = clean(new URL(request.url).searchParams.get("q"), 120);
  if (query.length < 2 || /^https?:\/\//i.test(query) || /[<>]/.test(query)) {
    return json({ ok: false, code: "INVALID_QUERY", error: "Escribe un nombre, marca o modelo para buscar.", results: [] }, 400, access.origin);
  }

  if (env.WEB_SEARCH_ENABLED !== "true" || !env.BRAVE_SEARCH_API_KEY) {
    return json({ ok: false, configured: false, code: "WEB_SEARCH_NOT_CONFIGURED", results: [] }, 503, access.origin);
  }

  const rate = await applyRateLimit(request, env);
  if (!rate.ok) {
    return json({
      ok: false,
      code: rate.unavailable ? "WEB_SEARCH_LIMITER_UNAVAILABLE" : "WEB_SEARCH_RATE_LIMITED",
      results: []
    }, rate.unavailable ? 503 : 429, access.origin);
  }

  const url = new URL(BRAVE_ENDPOINT);
  url.searchParams.set("q", query + " comprar precio Perú");
  url.searchParams.set("country", "PE");
  url.searchParams.set("search_lang", "es");
  url.searchParams.set("ui_lang", "es-PE");
  url.searchParams.set("count", "10");
  url.searchParams.set("safesearch", "moderate");

  let upstream;
  try {
    upstream = await fetcher(url.href, {
      method: "GET",
      headers: { Accept: "application/json", "X-Subscription-Token": env.BRAVE_SEARCH_API_KEY },
      redirect: "error",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
    });
  } catch {
    return json({ ok: false, code: "SEARCH_PROVIDER_UNAVAILABLE", results: [] }, 502, access.origin);
  }

  if (!upstream.ok) {
    const code = upstream.status === 429 ? "SEARCH_PROVIDER_RATE_LIMITED"
      : upstream.status === 401 || upstream.status === 403 ? "SEARCH_PROVIDER_AUTH"
      : "SEARCH_PROVIDER_ERROR";
    return json({ ok: false, code, results: [] }, upstream.status === 429 ? 429 : 502, access.origin);
  }

  let payload;
  try {
    const text = await upstream.text();
    if (text.length > MAX_RESPONSE_CHARS) throw new Error("RESPONSE_TOO_LARGE");
    payload = JSON.parse(text);
  } catch {
    return json({ ok: false, code: "INVALID_SEARCH_RESPONSE", results: [] }, 502, access.origin);
  }

  const fetchedAt = new Date().toISOString();
  const seen = new Set();
  const results = [];
  for (const row of Array.isArray(payload?.web?.results) ? payload.web.results : []) {
    const normalized = productResult(row, fetchedAt);
    if (!normalized || seen.has(normalized.url)) continue;
    seen.add(normalized.url);
    results.push(normalized);
    if (results.length >= 10) break;
  }

  results.sort((a, b) => {
    const left = a.price != null && a.currency === "PEN" ? a.price : Infinity;
    const right = b.price != null && b.currency === "PEN" ? b.price : Infinity;
    return left - right;
  });

  return json({
    ok: true,
    configured: true,
    query,
    fetchedAt,
    results,
    source: "Brave Search",
    note: "Los precios indexados pueden estar desactualizados; confirma el importe, vendedor, stock y envío en la tienda."
  }, 200, access.origin);
}

export async function onRequestGet(context) {
  return handleWebProductSearch(context);
}

export async function onRequestOptions(context) {
  const access = allowedOrigin(context.request, context.env || {});
  if (!access.ok) return json({ ok: false, code: "ORIGIN_NOT_ALLOWED", results: [] }, 403);
  return new Response(null, {
    status: 204,
    headers: access.origin ? {
      "Access-Control-Allow-Origin": access.origin,
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Accept, Content-Type",
      "Access-Control-Max-Age": "86400",
      "Vary": "Origin"
    } : {}
  });
}
