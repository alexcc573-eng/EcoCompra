const STORES = [
  { id: "promart", name: "Promart", origin: "https://www.promart.pe" },
  { id: "plazavea", name: "plazaVea", origin: "https://www.plazavea.com.pe" },
  { id: "oechsle", name: "Oechsle", origin: "https://www.oechsle.pe" },
  { id: "coolbox", name: "Coolbox", origin: "https://www.coolbox.pe" },
  { id: "metro", name: "Metro", origin: "https://www.metro.pe" },
  { id: "wong", name: "Wong", origin: "https://www.wong.pe" }
];

const SEARCH_PATH = "/api/catalog_system/pub/products/search";
const PAGE_SIZE = 24;
const MAX_PRODUCTS_PER_STORE = 48;
const QUERY_EXPANSION_THRESHOLD = 12;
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


const SEARCH_INTENT_WORDS = new Set([
  "quiero", "quisiera", "busco", "necesito", "comprar", "compra", "precio", "precios",
  "oferta", "ofertas", "barato", "baratos", "barata", "baratas", "economico", "economica",
  "economicos", "economicas", "mejor", "mejores", "dame", "muestra", "mostrar", "buscar",
  "en", "de", "del", "la", "el", "los", "las", "un", "una", "unos", "unas", "para", "por",
  "con", "peru", "peruano", "peruana", "disponible", "disponibles", "tienda", "tiendas"
]);
const SEARCH_SYNONYMS = {
  audifonos: "auriculares", auricular: "audifono", auriculares: "audifonos",
  celular: "smartphone", celulares: "smartphones", telefono: "celular", telefonos: "celulares",
  laptop: "notebook", laptops: "notebooks", notebook: "laptop", notebooks: "laptops",
  refrigeradora: "nevera", refrigeradoras: "neveras", refrigerador: "nevera",
  lavadora: "lavarropas", lavadoras: "lavarropas", lavarropas: "lavadora",
  televisor: "television", televisores: "televisiones", television: "televisor", tv: "televisor",
  parlante: "altavoz", parlantes: "altavoces", altavoz: "parlante", altavoces: "parlantes",
  zapatillas: "sneakers", zapatilla: "sneaker", freidora: "freidora de aire",
  licuadora: "blender", microondas: "horno microondas"
};

function searchQueryVariants(raw) {
  const original = normalizeQuery(raw);
  if (!original || isBarcode(original)) return [original];
  const words = original.split(/\s+/);
  const normalizeWord = word => word.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const concise = words.filter(word => !SEARCH_INTENT_WORDS.has(normalizeWord(word))).join(" ").trim();
  const variants = [];
  const add = value => {
    const clean = normalizeQuery(value);
    if (clean.length >= 2 && !variants.some(existing => existing.toLowerCase() === clean.toLowerCase())) variants.push(clean);
  };
  add(original);
  if (concise && concise.toLowerCase() !== original.toLowerCase()) add(concise);
  const synonymWords = (concise || original).split(/\s+/);
  const synonymIndex = synonymWords.findIndex(word => SEARCH_SYNONYMS[normalizeWord(word)]);
  if (synonymIndex >= 0) {
    const replaced = [...synonymWords];
    replaced[synonymIndex] = SEARCH_SYNONYMS[normalizeWord(replaced[synonymIndex])];
    add(replaced.join(" "));
  }
  return variants.slice(0, 3);
}

function productDedupeKey(product, store) {
  const path = typeof product?.link === "string" ? product.link.trim() : "";
  if (path) {
    try { return new URL(path, store.origin).pathname.replace(/\/+$/, "").toLowerCase(); } catch {}
  }
  const reference = String(product?.productReference || "").trim().toLowerCase();
  if (reference) return "ref:" + reference;
  return "name:" + String(product?.productName || "").normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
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


async function queryStoreExpanded(store, query, fetcher) {
  const variants = searchQueryVariants(query);
  const primary = await queryStore(store, variants[0] || query, fetcher);
  const merged = new Map();
  for (const product of primary) merged.set(productDedupeKey(product, store), product);
  const queriesUsed = [variants[0] || query];
  if (merged.size < QUERY_EXPANSION_THRESHOLD) {
    const alternatives = variants.slice(1);
    const responses = await Promise.allSettled(alternatives.map(variant => queryStore(store, variant, fetcher)));
    for (let index = 0; index < responses.length; index++) {
      const response = responses[index];
      queriesUsed.push(alternatives[index]);
      if (response.status !== "fulfilled") continue;
      for (const product of response.value) {
        const key = productDedupeKey(product, store);
        if (!merged.has(key)) merged.set(key, product);
        if (merged.size >= MAX_PRODUCTS_PER_STORE) break;
      }
      if (merged.size >= MAX_PRODUCTS_PER_STORE) break;
    }
  }
  return { products: [...merged.values()].slice(0, MAX_PRODUCTS_PER_STORE), queriesUsed };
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
      const search = await queryStoreExpanded(store, query, fetcher);
      return {
        id: store.id, name: store.name, origin: store.origin,
        products: search.products,
        queriesUsed: search.queriesUsed,
        resultCount: search.products.length
      };
    } catch (error) {
      const message = error?.name === "TimeoutError"
        ? "La consulta superó el tiempo de espera."
        : typeof error?.message === "string" && /limitó temporalmente/.test(error.message)
          ? error.message
          : "No se pudo consultar esta tienda en este momento.";
      const errorCode = error?.name === "TimeoutError" ? "TIMEOUT"
        : error?.name === "TypeError" ? "NETWORK_ERROR" : "UPSTREAM_ERROR";
      return { id: store.id, name: store.name, origin: store.origin, products: [], resultCount: 0, error: message, errorCode };
    }
  }));

  return json({
    ok: true,
    query,
    queried_at: new Date().toISOString(),
    source: "public_store_catalog_apis",
    pageSize: PAGE_SIZE,
    maxProductsPerStore: MAX_PRODUCTS_PER_STORE,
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
