const BRAVE_ENDPOINT = "https://api.search.brave.com/res/v1/web/search";
const MODEL_LABEL = "brave-web-search";
const REQUEST_TIMEOUT_MS = 7000;
const MAX_RESPONSE_CHARS = 1_000_000;
const COST_PER_REQUEST_USD = 0.005;
const RETAIL_HOSTS = [
  "mercadolibre.com.pe", "falabella.com.pe", "simple.ripley.com.pe", "ripley.com.pe",
  "amazon.com", "ebay.com", "aliexpress.com", "temu.com", "sodimac.com.pe",
  "tottus.com.pe", "hiraoka.com.pe", "promart.pe", "plazavea.com.pe",
  "oechsle.pe", "coolbox.pe", "metro.pe"
];

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "private, no-store, max-age=0",
      "x-content-type-options": "nosniff"
    }
  });
}

function sameOrigin(request) {
  const origin = request.headers.get("Origin");
  if (!origin) return true;
  try {
    return new URL(origin).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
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

async function hashClientAddress(request) {
  const address = request.headers.get("CF-Connecting-IP") || "local-development";
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(address));
  return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, "0")).join("");
}

function positiveLimit(value, fallback, maximum) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 1) return fallback;
  return Math.min(maximum, Math.floor(parsed));
}

async function updateUsage(db, id, status, errorCode = null) {
  await db.prepare(
    "UPDATE ai_usage SET status = ?, estimated_cost_usd = ?, error_code = ? WHERE id = ?"
  ).bind(status, status === "success" ? COST_PER_REQUEST_USD : 0, errorCode, id).run();
}

export async function handleWebProductSearch(context, fetcher = fetch) {
  const { request, env = {} } = context;
  if (!sameOrigin(request)) return json({ ok: false, code: "ORIGIN_NOT_ALLOWED", error: "Origen no permitido." }, 403);
  if (request.method !== "GET") return json({ ok: false, code: "METHOD_NOT_ALLOWED", error: "Método no permitido." }, 405);

  const raw = new URL(request.url).searchParams.get("q");
  const query = clean(raw, 120);
  if (query.length < 2 || /^https?:\/\//i.test(query) || /[<>]/.test(query)) {
    return json({ ok: false, code: "INVALID_QUERY", error: "Escribe un nombre, marca o modelo para buscar." }, 400);
  }
  if (env.WEB_SEARCH_ENABLED !== "true" || !env.BRAVE_SEARCH_API_KEY) {
    return json({ ok: false, configured: false, code: "WEB_SEARCH_NOT_CONFIGURED", results: [] }, 503);
  }
  const db = env.ECOCOMPRA_DB;
  if (!db) {
    return json({ ok: false, configured: false, code: "USAGE_DATABASE_NOT_CONFIGURED", results: [] }, 503);
  }

  let usageId;
  try {
    const ipHash = await hashClientAddress(request);
    const hourlyLimit = positiveLimit(env.WEB_SEARCH_HOURLY_LIMIT, 8, 100);
    const dailyLimit = positiveLimit(env.WEB_SEARCH_DAILY_LIMIT, 30, 1000);
    const hourly = await db.prepare(
      "SELECT COUNT(*) AS total FROM ai_usage WHERE ip_hash = ? AND feature = 'web_search' AND created_at >= datetime('now', '-1 hour')"
    ).bind(ipHash).first();
    if (Number(hourly?.total || 0) >= hourlyLimit) {
      return json({ ok: false, code: "WEB_SEARCH_HOURLY_LIMIT", results: [] }, 429);
    }
    const daily = await db.prepare(
      "SELECT COUNT(*) AS total FROM ai_usage WHERE feature = 'web_search' AND created_at >= datetime('now', 'start of day')"
    ).first();
    if (Number(daily?.total || 0) >= dailyLimit) {
      return json({ ok: false, code: "WEB_SEARCH_DAILY_LIMIT", results: [] }, 429);
    }
    const inserted = await db.prepare(
      "INSERT INTO ai_usage (ip_hash, feature, model, status) VALUES (?, 'web_search', ?, 'pending')"
    ).bind(ipHash, MODEL_LABEL).run();
    usageId = inserted?.meta?.last_row_id;
    if (!usageId) throw new Error("USAGE_ROW_NOT_CREATED");
  } catch (error) {
    console.error("EcoCompra web search: usage database unavailable", error?.message || "unknown");
    return json({ ok: false, code: "USAGE_DATABASE_NOT_READY", results: [] }, 503);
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
  } catch (error) {
    try { await updateUsage(db, usageId, "failed", "SEARCH_PROVIDER_UNAVAILABLE"); } catch {}
    return json({ ok: false, code: "SEARCH_PROVIDER_UNAVAILABLE", results: [] }, 502);
  }

  if (!upstream.ok) {
    const code = upstream.status === 429 ? "SEARCH_PROVIDER_RATE_LIMITED"
      : upstream.status === 401 || upstream.status === 403 ? "SEARCH_PROVIDER_AUTH"
      : "SEARCH_PROVIDER_ERROR";
    try { await updateUsage(db, usageId, "failed", code); } catch {}
    return json({ ok: false, code, results: [] }, upstream.status === 429 ? 429 : 502);
  }

  let payload;
  try {
    const text = await upstream.text();
    if (text.length > MAX_RESPONSE_CHARS) throw new Error("RESPONSE_TOO_LARGE");
    payload = JSON.parse(text);
  } catch {
    try { await updateUsage(db, usageId, "failed", "INVALID_SEARCH_RESPONSE"); } catch {}
    return json({ ok: false, code: "INVALID_SEARCH_RESPONSE", results: [] }, 502);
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

  try { await updateUsage(db, usageId, "success"); } catch (error) {
    console.error("EcoCompra web search: usage update failed", error?.message || "unknown");
  }

  return json({
    ok: true,
    configured: true,
    query,
    fetchedAt,
    results,
    usage: { provider: "Brave Search", estimated_cost_usd: COST_PER_REQUEST_USD }
  });
}

export async function onRequestGet(context) {
  return handleWebProductSearch(context);
}
