const BRAVE_ENDPOINT = "https://api.search.brave.com/res/v1/web/search";
const DDG_ENDPOINTS = [
  { url: "https://html.duckduckgo.com/html/", kind: "html" },
  { url: "https://lite.duckduckgo.com/lite/", kind: "lite" }
];
const REQUEST_TIMEOUT_MS = 8000;
const DDG_TIMEOUT_MS = 4500;
const BING_TIMEOUT_MS = 5000;
const MAX_RESPONSE_CHARS = 1_000_000;
const MAX_RESULTS = 10;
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

function decodeHtml(value) {
  return String(value || "").replace(/&(?:amp|quot|apos|lt|gt|nbsp);|&#(?:x[0-9a-f]+|[0-9]+);/gi, entity => {
    const key = entity.toLowerCase();
    const named = {
      "&amp;": "&", "&quot;": "\"", "&apos;": "'", "&#39;": "'", "&#x27;": "'",
      "&lt;": "<", "&gt;": ">", "&nbsp;": " "
    };
    if (Object.prototype.hasOwnProperty.call(named, key)) return named[key];
    const numeric = key.match(/^&#(?:x([0-9a-f]+)|([0-9]+));$/i);
    if (!numeric) return entity;
    const point = numeric[1] ? parseInt(numeric[1], 16) : Number(numeric[2]);
    try { return String.fromCodePoint(point); } catch { return " "; }
  });
}

function textFromHtml(value, maximum = 420) {
  return clean(decodeHtml(String(value || "").replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]*>/g, " ")), maximum);
}

function attribute(attrs, name) {
  const pattern = new RegExp("\\b" + name + "\\s*=\\s*(?:\"([^\"]*)\"|'([^']*)'|([^\\s>]+))", "i");
  const match = pattern.exec(attrs || "");
  return decodeHtml(match ? (match[1] ?? match[2] ?? match[3] ?? "") : "");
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

function isDuckDuckGoBotCheck(html) {
  const value = String(html || "").toLowerCase();
  return value.includes("anomaly-modal") || value.includes("challenge-form") ||
    value.includes("bots use duckduckgo too") || value.includes("select all squares") ||
    value.includes("unfortunately, bots");
}

function unwrapDuckDuckGoUrl(raw) {
  const decoded = decodeHtml(raw).trim();
  if (!decoded) return "";
  try {
    const url = new URL(decoded, "https://duckduckgo.com");
    if (url.hostname === "duckduckgo.com" || url.hostname.endsWith(".duckduckgo.com")) {
      const target = url.searchParams.get("uddg");
      if (target) return safeHttpsUrl(target);
      return "";
    }
    return safeHttpsUrl(url.href);
  } catch {
    return "";
  }
}

function isSearchEngineUrl(value) {
  try {
    const host = new URL(value).hostname.toLowerCase();
    return host === "duckduckgo.com" || host.endsWith(".duckduckgo.com") ||
      host === "google.com" || host.endsWith(".google.com") ||
      host === "bing.com" || host.endsWith(".bing.com");
  } catch {
    return true;
  }
}

function anchorsWithClass(html, wantedClass) {
  const output = [];
  const pattern = /<a\b([^>]*)>([\s\S]*?)<\/a>/gi;
  let match;
  while ((match = pattern.exec(String(html || ""))) !== null) {
    const classes = attribute(match[1], "class").split(/\s+/);
    if (!classes.includes(wantedClass)) continue;
    const url = unwrapDuckDuckGoUrl(attribute(match[1], "href"));
    const title = textFromHtml(match[2], 180);
    if (!url || !title || isSearchEngineUrl(url)) continue;
    output.push({ url, title });
  }
  return output;
}

function snippetsWithClass(html, wantedClass) {
  const source = String(html || "");
  const output = [];
  const opening = /<([a-z0-9]+)\b([^>]*)>/gi;
  let match;
  while ((match = opening.exec(source)) !== null) {
    const classes = attribute(match[2], "class").split(/\s+/);
    if (!classes.includes(wantedClass)) continue;
    const closing = new RegExp("</" + match[1] + "\\s*>", "ig");
    closing.lastIndex = opening.lastIndex;
    const finish = closing.exec(source);
    if (finish) output.push(textFromHtml(source.slice(opening.lastIndex, finish.index), 420));
  }
  return output;
}

function parseDuckDuckGoHtml(html) {
  if (isDuckDuckGoBotCheck(html)) return [];
  const anchors = anchorsWithClass(html, "result__a");
  const snippets = snippetsWithClass(html, "result__snippet");
  return anchors.slice(0, MAX_RESULTS).map((item, index) => ({
    title: item.title,
    url: item.url,
    description: snippets[index] || "",
    source: "DuckDuckGo"
  }));
}

function parseDuckDuckGoLite(html) {
  if (isDuckDuckGoBotCheck(html)) return [];
  const anchors = anchorsWithClass(html, "result-link");
  const snippets = snippetsWithClass(html, "result-snippet");
  return anchors.slice(0, MAX_RESULTS).map((item, index) => ({
    title: item.title,
    url: item.url,
    description: snippets[index] || "",
    source: "DuckDuckGo"
  }));
}

function normalizeDuckDuckGoResults(rows, fetchedAt) {
  const seen = new Set();
  const results = [];
  for (const row of rows) {
    const url = safeHttpsUrl(row?.url);
    if (!url || isSearchEngineUrl(url) || seen.has(url)) continue;
    seen.add(url);
    const host = new URL(url).hostname.replace(/^www\./, "");
    results.push({
      title: clean(row?.title, 180) || host,
      url,
      host,
      description: clean(row?.description, 420),
      image: null,
      price: null,
      currency: null,
      availability: "unknown",
      pageAge: null,
      fetchedAt,
      productStructuredData: false
    });
    if (results.length >= MAX_RESULTS) break;
  }
  return results;
}

async function searchDuckDuckGo(query, fetcher) {
  let blocked = false;
  for (const endpoint of DDG_ENDPOINTS) {
    try {
      const url = new URL(endpoint.url);
      url.searchParams.set("q", query + " comprar precio Perú");
      url.searchParams.set("kl", "wt-wt");
      const response = await fetcher(url.href, {
        method: "GET",
        headers: {
          Accept: "text/html,application/xhtml+xml",
          "Accept-Language": "es-PE,es;q=0.9,en;q=0.7",
          "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
          Referer: "https://duckduckgo.com/"
        },
        redirect: "follow",
        signal: AbortSignal.timeout(DDG_TIMEOUT_MS)
      });
      if (!response.ok) {
        if (response.status === 403 || response.status === 429 || response.status === 503) blocked = true;
        continue;
      }
      const length = Number(response.headers.get("content-length") || 0);
      if (length > MAX_RESPONSE_CHARS) continue;
      const html = await response.text();
      if (html.length > MAX_RESPONSE_CHARS) continue;
      if (isDuckDuckGoBotCheck(html)) {
        blocked = true;
        continue;
      }
      const parsed = endpoint.kind === "lite" ? parseDuckDuckGoLite(html) : parseDuckDuckGoHtml(html);
      if (parsed.length) return { results: parsed, blocked: false };
    } catch {
      // Continue to the lightweight endpoint.
    }
  }
  return { results: [], blocked };
}

function parseBingHtml(html) {
  const source = String(html || "");
  const lower = source.toLowerCase();
  if (lower.includes("captcha") || lower.includes("verify you are human") || lower.includes("unusual traffic")) return [];
  const blocks = source.split(/<li\b(?=[^>]*\bclass\s*=\s*["'][^"']*\bb_algo\b)[^>]*>/i).slice(1);
  const results = [];
  for (const block of blocks) {
    const heading = /<h2\b[^>]*>([\s\S]*?)<\/h2>/i.exec(block);
    if (!heading) continue;
    const anchor = /<a\b([^>]*)>([\s\S]*?)<\/a>/i.exec(heading[1]);
    if (!anchor) continue;
    const url = safeHttpsUrl(attribute(anchor[1], "href"));
    const title = textFromHtml(anchor[2], 180);
    if (!url || !title || isSearchEngineUrl(url)) continue;
    const paragraph = /<p\b[^>]*>([\s\S]*?)<\/p>/i.exec(block);
    results.push({ title, url, description: paragraph ? textFromHtml(paragraph[1], 420) : "", source: "Bing" });
    if (results.length >= MAX_RESULTS) break;
  }
  return results;
}

async function searchBing(query, fetcher) {
  try {
    const url = new URL("https://www.bing.com/search");
    url.searchParams.set("q", query + " comprar precio Perú");
    url.searchParams.set("setlang", "es");
    url.searchParams.set("cc", "PE");
    const response = await fetcher(url.href, {
      method: "GET",
      headers: {
        Accept: "text/html,application/xhtml+xml",
        "Accept-Language": "es-PE,es;q=0.9,en;q=0.7",
        "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
      },
      redirect: "follow",
      signal: AbortSignal.timeout(BING_TIMEOUT_MS)
    });
    if (!response.ok) return { results: [], blocked: response.status === 403 || response.status === 429 || response.status === 503 };
    const length = Number(response.headers.get("content-length") || 0);
    if (length > MAX_RESPONSE_CHARS) return { results: [], blocked: false };
    const html = await response.text();
    if (html.length > MAX_RESPONSE_CHARS) return { results: [], blocked: false };
    return { results: parseBingHtml(html), blocked: false };
  } catch {
    return { results: [], blocked: false };
  }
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

async function searchBrave(query, env, fetcher) {
  const url = new URL(BRAVE_ENDPOINT);
  url.searchParams.set("q", query + " comprar precio Perú");
  url.searchParams.set("country", "PE");
  url.searchParams.set("search_lang", "es");
  url.searchParams.set("ui_lang", "es-PE");
  url.searchParams.set("count", "10");
  url.searchParams.set("safesearch", "moderate");

  const upstream = await fetcher(url.href, {
    method: "GET",
    headers: { Accept: "application/json", "X-Subscription-Token": env.BRAVE_SEARCH_API_KEY },
    redirect: "follow",
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
  });
  if (!upstream.ok) return [];
  const text = await upstream.text();
  if (text.length > MAX_RESPONSE_CHARS) return [];
  const payload = JSON.parse(text);
  const fetchedAt = new Date().toISOString();
  const seen = new Set();
  const results = [];
  for (const row of Array.isArray(payload?.web?.results) ? payload.web.results : []) {
    const normalized = productResult(row, fetchedAt);
    if (!normalized || seen.has(normalized.url)) continue;
    seen.add(normalized.url);
    results.push(normalized);
    if (results.length >= MAX_RESULTS) break;
  }
  return results;
}

function sortResults(results) {
  return [...results].sort((a, b) => {
    const left = a?.currency === "PEN" && Number.isFinite(a?.price) && a.price > 0 ? a.price : Infinity;
    const right = b?.currency === "PEN" && Number.isFinite(b?.price) && b.price > 0 ? b.price : Infinity;
    return left - right;
  });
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

  if (env.WEB_SEARCH_ENABLED === "false") {
    return json({ ok: false, configured: false, code: "WEB_SEARCH_DISABLED", results: [] }, 503, access.origin);
  }

  const rate = await applyRateLimit(request, env);
  if (!rate.ok) {
    return json({
      ok: false,
      code: rate.unavailable ? "WEB_SEARCH_LIMITER_UNAVAILABLE" : "WEB_SEARCH_RATE_LIMITED",
      results: []
    }, rate.unavailable ? 503 : 429, access.origin);
  }

  let results = [];
  let source = "DuckDuckGo";
  let braveError = false;

  if (env.WEB_SEARCH_ENABLED === "true" && env.BRAVE_SEARCH_API_KEY) {
    try {
      results = await searchBrave(query, env, fetcher);
      if (results.length) source = "Brave Search";
      else braveError = true;
    } catch {
      braveError = true;
    }
  }

  if (!results.length) {
    const ddg = await searchDuckDuckGo(query, fetcher);
    let fallbackSource = "DuckDuckGo";
    let fallbackRows = ddg.results;
    let providerBlocked = ddg.blocked;
    if (!fallbackRows.length) {
      const bing = await searchBing(query, fetcher);
      fallbackSource = "Bing";
      fallbackRows = bing.results;
      providerBlocked = providerBlocked || bing.blocked || fallbackRows.length === 0;
    }
    results = normalizeDuckDuckGoResults(fallbackRows, new Date().toISOString());
    return json({
      ok: true,
      configured: true,
      query,
      fetchedAt: new Date().toISOString(),
      results: sortResults(results),
      source: fallbackSource,
      providerBlocked: providerBlocked && results.length === 0,
      fallbackUsed: true,
      note: "Los resultados web son enlaces de descubrimiento. No se consideran precios verificados; confirma el importe, vendedor, stock y envío en la tienda."
    }, 200, access.origin);
  }

  return json({
    ok: true,
    configured: true,
    query,
    fetchedAt: new Date().toISOString(),
    results: sortResults(results),
    source,
    fallbackUsed: false,
    ...(braveError ? { note: "Brave no devolvió resultados; se mostraron los resultados disponibles del proveedor principal." } : {}),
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
