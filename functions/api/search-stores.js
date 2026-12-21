const STORES = [
  { id: "promart", name: "Promart", origin: "https://www.promart.pe" },
  { id: "plazavea", name: "plazaVea", origin: "https://www.plazavea.com.pe" },
  { id: "oechsle", name: "Oechsle", origin: "https://www.oechsle.pe" },
  { id: "coolbox", name: "Coolbox", origin: "https://www.coolbox.pe" },
  { id: "metro", name: "Metro", origin: "https://www.metro.pe" },
  { id: "wong", name: "Wong", origin: "https://www.wong.pe" }
];

const SEARCH_PATH = "/api/catalog_system/pub/products/search";
const PAGE_SIZE = 8;
const REQUEST_TIMEOUT_MS = 8000;
const MAX_RESPONSE_CHARS = 1_500_000;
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

function normalizeQuery(value) {
  if (typeof value !== "string") return "";
  return value.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 100);
}

function isBarcode(query) {
  return /^\d[\d\s-]*$/.test(query) && /^(?:\d{8}|\d{12,14})$/.test(query.replace(/[\s-]/g, ""));
}

async function queryStore(store, query, fetcher) {
  const url = new URL(SEARCH_PATH, store.origin);
  url.searchParams.set("_from", "0");
  url.searchParams.set("_to", String(PAGE_SIZE - 1));
  if (isBarcode(query)) {
    url.searchParams.set("fq", "alternateIds_Ean:" + query.replace(/[\s-]/g, ""));
  } else {
    url.searchParams.set("ft", query);
  }

  const upstream = await fetcher(url.href, {
    method: "GET",
    headers: {
      Accept: "application/json",
      "Accept-Language": "es-PE,es;q=0.9,en;q=0.7",
      "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
      "Cache-Control": "no-cache"
    },
    credentials: "omit",
    redirect: "follow",
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
  });

  if (upstream.status === 429 || upstream.status === 503) {
    throw new Error("La tienda limitó temporalmente las consultas (HTTP " + upstream.status + ").");
  }
  if (!upstream.ok) throw new Error("La tienda respondió HTTP " + upstream.status + ".");

  const length = Number(upstream.headers.get("content-length") || 0);
  if (length > MAX_RESPONSE_CHARS) throw new Error("La respuesta de la tienda es demasiado grande.");

  const text = await upstream.text();
  if (text.length > MAX_RESPONSE_CHARS) throw new Error("La respuesta de la tienda es demasiado grande.");
  const products = JSON.parse(text);
  if (!Array.isArray(products)) throw new Error("La tienda devolvió un formato no válido.");
  return products;
}

export async function handleStoreSearch(context, fetcher = fetch) {
  const { request, env = {} } = context;
  const access = allowedOrigin(request, env);
  if (!access.ok) return json({ ok: false, error: "Origen no permitido." }, 403);

  if (request.method !== "GET") {
    return json({ ok: false, error: "Método no permitido." }, 405, access.origin);
  }

  const query = normalizeQuery(new URL(request.url).searchParams.get("q"));
  if (query.length < 2) {
    return json({ ok: false, error: "Escribe al menos dos caracteres para buscar." }, 400, access.origin);
  }
  if (/^https?:\/\//i.test(query) || /[<>]/.test(query)) {
    return json({ ok: false, error: "La búsqueda debe ser un nombre, modelo o código de producto." }, 400, access.origin);
  }

  // Opcional: proteger el proxy público con Cloudflare Rate Limiting, sin D1.
  const limiter = env.STORE_SEARCH_LIMITER;
  if (limiter && typeof limiter.limit === "function") {
    let rate;
    try {
      rate = await limiter.limit({ key: request.headers.get("CF-Connecting-IP") || "anonymous" });
    } catch {
      return json({ ok: false, code: "STORE_SEARCH_LIMITER_UNAVAILABLE", error: "No se pudo comprobar el límite de búsqueda." }, 503, access.origin);
    }
    if (rate?.success === false) {
      return json({ ok: false, code: "STORE_SEARCH_RATE_LIMITED", error: "Has realizado muchas búsquedas seguidas. Espera un momento." }, 429, access.origin);
    }
  }

  const stores = await Promise.all(STORES.map(async store => {
    try {
      const products = await queryStore(store, query, fetcher);
      return { id: store.id, name: store.name, origin: store.origin, products };
    } catch (error) {
      const message = error?.name === "TimeoutError"
        ? "La consulta superó el tiempo de espera."
        : error?.message === "La tienda limitó temporalmente las consultas."
          ? error.message
          : "No se pudo consultar esta tienda en este momento.";
      const errorCode = error?.name === "TimeoutError" ? "TIMEOUT"
        : error?.name === "TypeError" ? "NETWORK_ERROR" : "UPSTREAM_ERROR";
      return { id: store.id, name: store.name, origin: store.origin, products: [], error: message, errorCode };
    }
  }));

  return json({
    ok: true,
    query,
    queried_at: new Date().toISOString(),
    source: "public_store_catalog_apis",
    stores,
    issues: stores.filter(store => store.error).map(store => store.name + ": " + store.error)
  }, 200, access.origin);
}

export async function onRequestGet(context) {
  return handleStoreSearch(context);
}

export async function onRequestOptions(context) {
  const access = allowedOrigin(context.request, context.env || {});
  if (!access.ok) return json({ ok: false, error: "Origen no permitido." }, 403);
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
