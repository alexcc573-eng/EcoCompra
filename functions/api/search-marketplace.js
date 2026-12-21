const MERCADO_LIBRE_ENDPOINT = "https://api.mercadolibre.com/sites/MPE/search";
const REQUEST_TIMEOUT_MS = 8000;
const MAX_RESPONSE_CHARS = 1_000_000;
const DEFAULT_ALLOWED_ORIGINS = new Set(["https://appassets.androidplatform.net"]);
function allowedOrigin(request, env = {}) {
  const origin = request.headers.get("Origin");
  if (!origin) return { ok: true, origin: null };
  let normalized, ownOrigin;
  try { normalized = new URL(origin).origin; ownOrigin = new URL(request.url).origin; }
  catch { return { ok: false, origin: null }; }
  const configured = typeof env.APP_ALLOWED_ORIGINS === "string" ? env.APP_ALLOWED_ORIGINS.split(",").map(v => v.trim()).filter(Boolean) : [];
  return { ok: normalized === ownOrigin || DEFAULT_ALLOWED_ORIGINS.has(normalized) || configured.includes(normalized), origin: normalized };
}
function json(data, status = 200, origin = null) {
  const headers = new Headers({ "content-type": "application/json; charset=utf-8", "cache-control": "private, no-store, max-age=0", "x-content-type-options": "nosniff" });
  if (origin) {
    headers.set("Access-Control-Allow-Origin", origin);
    headers.set("Access-Control-Allow-Methods", "GET, OPTIONS");
    headers.set("Access-Control-Allow-Headers", "Accept, Content-Type");
    headers.set("Access-Control-Max-Age", "86400");
    headers.append("Vary", "Origin");
  }
  return new Response(JSON.stringify(data), { status, headers });
}
function clean(value, maximum = 120) {
  if (typeof value !== "string") return "";
  return value.replace(/<[^>]*>/g, " ").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, maximum);
}
function safeProductUrl(value) {
  if (typeof value !== "string" || value.length > 1800) return "";
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password || !(url.hostname === "mercadolibre.com.pe" || url.hostname.endsWith(".mercadolibre.com.pe"))) return "";
    return url.href;
  } catch { return ""; }
}
function safeImage(value) {
  if (typeof value !== "string" || value.length > 1800) return null;
  try {
    const url = new URL(value.replace(/^http:\/\//i, "https://"));
    if (url.protocol !== "https:" || url.username || url.password) return null;
    return url.href;
  } catch { return null; }
}
function attribute(item, id) {
  const row = Array.isArray(item?.attributes) ? item.attributes.find(value => value?.id === id) : null;
  return clean(row?.value_name, 120);
}
function normalizeItem(item, observedAt) {
  if (!item || item.condition !== "new" || item.currency_id !== "PEN") return null;
  const amount = Number(item.price);
  if (!Number.isFinite(amount) || amount <= 0 || amount > 100_000_000) return null;
  const url = safeProductUrl(item.permalink);
  if (!url) return null;
  const name = clean(item.title, 180);
  if (!name) return null;
  const brand = attribute(item, "BRAND"), model = attribute(item, "MODEL");
  const gtin = attribute(item, "GTIN") || attribute(item, "EAN") || attribute(item, "UPC");
  const seller = clean(item.seller?.nickname, 90) || "Vendedor de Mercado Libre";
  const thumbnail = safeImage(item.thumbnail);
  return {
    id: "meli-" + clean(item.id, 80).replace(/[^a-z0-9_-]/gi, ""),
    name, productName: name, brand, model, category: clean(item.category_id, 80) || "Marketplace",
    source: "Mercado Libre", detailsUrl: url, sourceUrl: url, identity: "model", condition: "new",
    specs: [], materials: [], images: thumbnail ? [thumbnail] : [], impact: null,
    identifiers: { gtin: gtin ? [gtin] : [], model: model ? [model] : [] },
    offers: [{
      merchant: "Mercado Libre", seller, amount, currency: "PEN", url,
      availability: Number(item.available_quantity) > 0 ? "available" : "unknown",
      shipping: item.shipping?.free_shipping === true ? 0 : null, observedAt, source: "store_api",
      note: item.shipping?.free_shipping === true ? "El anuncio indica envío gratis; confirma cobertura." : "Costo de envío por confirmar."
    }]
  };
}
export async function handleMarketplaceSearch(context, fetcher = fetch) {
  const { request, env = {} } = context;
  const access = allowedOrigin(request, env);
  if (!access.ok) return json({ ok: false, code: "ORIGIN_NOT_ALLOWED", error: "Origen no permitido.", results: [] }, 403);
  if (request.method !== "GET") return json({ ok: false, code: "METHOD_NOT_ALLOWED", error: "Método no permitido.", results: [] }, 405, access.origin);
  const query = clean(new URL(request.url).searchParams.get("q"));
  if (query.length < 2 || /^https?:\/\//i.test(query) || /[<>]/.test(query)) return json({ ok: false, code: "INVALID_QUERY", error: "Escribe un producto, marca o modelo para buscar.", results: [] }, 400, access.origin);
  const limiter = env.MARKETPLACE_SEARCH_LIMITER;
  if (limiter && typeof limiter.limit === "function") {
    let rate;
    try { rate = await limiter.limit({ key: request.headers.get("CF-Connecting-IP") || "anonymous" }); }
    catch { return json({ ok: false, code: "MARKETPLACE_LIMITER_UNAVAILABLE", error: "No se pudo comprobar el límite de consultas.", results: [] }, 503, access.origin); }
    if (rate?.success === false) return json({ ok: false, code: "MARKETPLACE_RATE_LIMITED", error: "Mercado Libre recibió demasiadas consultas seguidas. Espera un momento.", results: [] }, 429, access.origin);
  }
  const url = new URL(MERCADO_LIBRE_ENDPOINT);
  url.searchParams.set("q", query); url.searchParams.set("limit", "20"); url.searchParams.set("sort", "price_asc");
  const token = typeof env.MELI_ACCESS_TOKEN === "string" ? env.MELI_ACCESS_TOKEN.trim() : "";
  let upstream;
  try {
    upstream = await fetcher(url.href, { method: "GET", headers: { Accept: "application/json", "Accept-Language": "es-PE,es;q=0.9", ...(token ? { Authorization: "Bearer "+token } : {}) }, redirect: token ? "error" : "follow", signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
  } catch {
    return json({ ok: false, code: "MARKETPLACE_UNAVAILABLE", error: "No se pudo consultar Mercado Libre en este momento.", results: [] }, 502, access.origin);
  }
  if ([401,403].includes(upstream.status)) return json({ok:false,code:"MARKETPLACE_AUTH_REQUIRED",error:"Mercado Libre requiere acceso autorizado. Puedes abrir la búsqueda directa.",results:[]},502,access.origin);
  if (!upstream.ok) return json({ ok: false, code: upstream.status === 429 ? "MARKETPLACE_RATE_LIMITED" : "MARKETPLACE_UPSTREAM_ERROR", error: upstream.status === 429 ? "Mercado Libre limitó temporalmente las consultas." : "Mercado Libre no respondió correctamente.", results: [] }, upstream.status === 429 ? 429 : 502, access.origin);
  let payload;
  try {
    const length = Number(upstream.headers.get("content-length") || 0);
    if (length > MAX_RESPONSE_CHARS) throw new Error("RESPONSE_TOO_LARGE");
    const text = await upstream.text();
    if (text.length > MAX_RESPONSE_CHARS) throw new Error("RESPONSE_TOO_LARGE");
    payload = JSON.parse(text);
  } catch {
    return json({ ok: false, code: "INVALID_MARKETPLACE_RESPONSE", error: "Mercado Libre devolvió una respuesta no válida.", results: [] }, 502, access.origin);
  }
  const queriedAt = new Date().toISOString();
  const results = (Array.isArray(payload?.results) ? payload.results : []).map(item => normalizeItem(item, queriedAt))
    .filter(Boolean).sort((a, b) => a.offers[0].amount - b.offers[0].amount).slice(0, 20);
  return json({ ok: true, query, queried_at: queriedAt, source: "mercadolibre_public_api", results, issues: [] }, 200, access.origin);
}
export async function onRequestGet(context) { return handleMarketplaceSearch(context); }
export async function onRequestOptions(context) {
  const access = allowedOrigin(context.request, context.env || {});
  if (!access.ok) return json({ ok: false, code: "ORIGIN_NOT_ALLOWED", results: [] }, 403);
  return new Response(null, { status: 204, headers: access.origin ? {
    "Access-Control-Allow-Origin": access.origin, "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Accept, Content-Type", "Access-Control-Max-Age": "86400", "Vary": "Origin"
  } : {} });
}
