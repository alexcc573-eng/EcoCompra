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
  "con", "peru", "peruano", "peruana", "disponible", "disponibles", "tienda", "tiendas",
  "celular", "celulares", "telefono", "telefonos", "smartphone", "smartphones", "movil", "moviles",
  "audifono", "audifonos", "auricular", "auriculares", "headset", "headphones",
  "laptop", "laptops", "notebook", "notebooks", "computadora", "computadoras", "pc",
  "refrigeradora", "refrigeradoras", "refrigerador", "nevera", "lavadora", "lavadoras",
  "televisor", "televisores", "television", "televisiones", "tv", "tablet", "tablets"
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
  licuadora: "blender", microondas: "horno microondas",
  mouse: "raton", raton: "mouse", teclado: "keyboard", keyboard: "teclado",
  monitor: "pantalla", impresora: "printer", printer: "impresora",
  cafetera: "coffee maker", cafetera: "coffee maker", horno: "horno electrico",
  cocina: "cocina", colchón: "colchon", colchon: "colchones",
  silla: "sillas", escritorio: "mesa de escritorio", mochila: "backpack",
  perfume: "fragancia", perfumes: "fragancias", crema: "cremas",
  shampoo: "champu", champu: "shampoo", pañal: "panales", panales: "pañales",
  alimento: "alimentos", comida: "alimentos", juguete: "juguetes"
};

const MODEL_MODIFIERS = new Set([
  "pro", "max", "ultra", "plus", "mini", "air", "lite", "fe", "neo", "edge",
  "note", "fold", "flip", "se", "gt", "gaming", "turbo"
]);
const GENERIC_SEARCH_CATEGORIES = new Set([
  "celular", "celulares", "telefono", "telefonos", "smartphone", "smartphones", "movil", "moviles",
  "audifono", "audifonos", "auricular", "auriculares", "headset", "headphones",
  "laptop", "laptops", "notebook", "notebooks", "computadora", "computadoras", "pc",
  "tablet", "tablets", "refrigeradora", "refrigeradoras", "refrigerador", "nevera",
  "lavadora", "lavadoras", "televisor", "televisores", "television", "televisiones", "tv",
  "monitor", "monitores", "mouse", "raton", "teclado", "impresora", "cafetera",
  "licuadora", "microondas", "freidora", "parlante", "parlantes", "zapatilla", "zapatillas"
]);

function searchQueryVariants(raw) {
  const original = normalizeQuery(raw);
  if (!original || isBarcode(original)) return [original];
  const normalizeWord = word => word.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const words = original.split(/\s+/);
  const conciseWords = words.filter(word => {
    const token = normalizeWord(word);
    return !SEARCH_INTENT_WORDS.has(token) && !/^\d+(?:gb|tb|kg|ml|l|cm|mm|hz|w)$/i.test(token);
  });
  const concise = conciseWords.join(" ").trim();
  const variants = [];
  const add = value => {
    const clean = normalizeQuery(value);
    if (clean.length >= 2 && !variants.some(existing => existing.toLowerCase() === clean.toLowerCase())) variants.push(clean);
  };
  add(original);
  if (concise && concise.toLowerCase() !== original.toLowerCase()) add(concise);

  const coreWords = conciseWords.filter(word => !GENERIC_SEARCH_CATEGORIES.has(normalizeWord(word)));
  const numericIndex = coreWords.findIndex(word => /\d/.test(normalizeWord(word)));
  if (numericIndex >= 0) {
    const beforeNumber = coreWords.slice(0, numericIndex);
    const modelStart = Math.max(0, numericIndex - 1);
    const modelSuffix = coreWords.slice(modelStart);
    const brandModel = [...beforeNumber.slice(0, 1), coreWords[numericIndex]];
    if (brandModel.length > 1) add(brandModel.join(" "));
    if (modelSuffix.length > 1) add(modelSuffix.join(" "));
  } else {
    const synonymIndex = conciseWords.findIndex(word => SEARCH_SYNONYMS[normalizeWord(word)]);
    if (synonymIndex >= 0) {
      const replaced = [...conciseWords];
      replaced[synonymIndex] = SEARCH_SYNONYMS[normalizeWord(replaced[synonymIndex])];
      add(replaced.join(" "));
    }
  }
  return variants.slice(0, 4);
}

function storeProductTokens(product) {
  const text = [
    product?.productName, product?.productTitle, product?.brand, product?.brandName,
    product?.model, product?.productReference, product?.category, product?.categoryName
  ].filter(Boolean).join(" ");
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().match(/[a-z0-9]+/g) || [];
}

function storeQueryStrength(product, query) {
  const normalizeWord = word => word.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const requested = query.split(/\s+/).map(normalizeWord).filter(token =>
    token.length > 1 && !SEARCH_INTENT_WORDS.has(token) &&
    !GENERIC_SEARCH_CATEGORIES.has(token) &&
    !/^\d+(?:gb|tb|kg|ml|l|cm|mm|hz|w)$/.test(token)
  );
  if (!requested.length) return true;
  const available = storeProductTokens(product);
  const has = token => available.some(word => word === token ||
    (/\d/.test(token) && word.includes(token) && word.length - token.length <= 3));
  const numeric = requested.filter(token => /\d/.test(token));
  const modifiers = requested.filter(token => MODEL_MODIFIERS.has(token));
  if (numeric.some(token => !has(token)) || modifiers.some(token => !has(token))) return false;
  const matches = requested.filter(has).length;
  const brand = requested.length > 1 && has(requested[0]);
  return matches >= Math.max(1, Math.ceil(requested.length * 0.7)) || brand && numeric.length > 0;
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
  const strongMatches = () => [...merged.values()].filter(product => storeQueryStrength(product, query)).length;
  if (strongMatches() < QUERY_EXPANSION_THRESHOLD) {
    for (const variant of variants.slice(1)) {
      queriesUsed.push(variant);
      try {
        const rows = await queryStore(store, variant, fetcher);
        for (const product of rows) {
          const key = productDedupeKey(product, store);
          if (!merged.has(key)) merged.set(key, product);
          if (merged.size >= MAX_PRODUCTS_PER_STORE) break;
        }
      } catch {
        // Keep results from the primary query and continue with the next safe variant.
      }
      if (strongMatches() >= QUERY_EXPANSION_THRESHOLD || merged.size >= MAX_PRODUCTS_PER_STORE) break;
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
