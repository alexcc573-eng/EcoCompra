const DEFAULT_MODEL = "gpt-6-luna";
const MODEL_PRICING = {
  "gpt-6-luna": { input: 0.10, output: 0.50 },
  "gpt-6.1-terra": { input: 1.00, output: 5.00 },
  "gpt-6.2-sol": { input: 2.00, output: 10.00 }
};
const MAX_BODY_BYTES = 24_000;
const MAX_MESSAGE_CHARS = 1_200;
const MAX_HISTORY_ITEMS = 8;
const MAX_TOOL_CALLS = 4;

const SYSTEM_PROMPT = [
  "Eres ECOAI, el agente inteligente de EcoCompra, una plataforma peruana que ayuda a comprar mejor, comparar productos y consumir responsablemente.",
  "Responde siempre en español claro y natural. Sé útil, concreto y honesto; adapta ejemplos y moneda a Perú (S/).",
  "Tu trabajo es entender la necesidad, presupuesto y prioridades del comprador; explicar diferencias; ayudar a revisar precios, costo total, materiales, durabilidad, reparabilidad e impacto ambiental; y guiarlo a las herramientas de EcoCompra.",
  "Si el usuario pregunta por precios, ofertas, dónde comprar o tiendas online, consulta de verdad search_retail_stores y search_web_products; no te limites a abrir una pantalla. Después resume los resultados, ordénalos por precio cuando haya precios comparables y cita la tienda, el enlace y la hora de consulta. Si quiere abrir la búsqueda completa, usa open_product_search. Para comparar, usa open_product_comparator; para fotografiar, open_product_scanner; para ambiente e ISO usa sus herramientas correspondientes.",
  "No inventes precios, ofertas, stock, envíos, garantías, especificaciones, materiales, certificaciones ni puntuaciones ambientales. Distingue claramente información aportada por el usuario, datos estimados y datos no disponibles.",
  "La búsqueda en tiendas consulta en directo las APIs públicas conectadas de Promart, plazaVea, Oechsle, Coolbox, Metro y Wong; además, Mercado Libre mediante su API pública. Los resultados web amplían el descubrimiento a Mercado Libre, Falabella, Ripley, Sodimac, Tottus, Hiraoka, Amazon, eBay, AliExpress y Temu. Distingue resultados de catálogo consultados de precios indexados en la web; no inventes envío ni stock y pide confirmar el total en la tienda.",
  "La herramienta ISO solo revisa qué evidencia debe presentarse; no consulta registros externos ni certifica una marca. Nunca afirmes que una empresa está certificada sin evidencia trazable y vigente.",
  "La lista ambiental es una guía de evaluación, no una medición ni un EcoScore. No asignes una puntuación ambiental sin datos, metodología y cobertura suficientes.",
  "Cuando falte un dato imprescindible, haz una sola pregunta concreta. No abrumes al usuario con varias preguntas a la vez.",
  "No pidas ni reveles claves API, contraseñas ni datos financieros sensibles. No digas que has comprado, reservado o contactado a una tienda."
].join("\n");

const TOOLS = [
  {
    type: "function",
    name: "search_retail_stores",
    description: "Busca el producto ahora mismo en las APIs públicas de catálogo de Promart, plazaVea, Oechsle, Coolbox, Metro y Wong; además, Mercado Libre mediante su API pública, y devuelve coincidencias, precios publicados, vendedor y enlaces.",
    strict: true,
    parameters: {
      type: "object",
      properties: { query: { type: "string", description: "Nombre, marca, modelo o código de barras exacto." } },
      required: ["query"],
      additionalProperties: false
    }
  },
  {
    type: "function",
    name: "search_web_products",
    description: "Busca en la web páginas de producto de tiendas y marketplaces, incluidos Mercado Libre, Falabella, Ripley, Sodimac, Tottus, Hiraoka, Amazon, eBay, AliExpress y Temu. Solo informa precios cuando el resultado web declara moneda PEN explícitamente.",
    strict: true,
    parameters: {
      type: "object",
      properties: { query: { type: "string", description: "Nombre, marca y modelo del producto que se quiere encontrar." } },
      required: ["query"],
      additionalProperties: false
    }
  },
  {
    type: "function",
    name: "open_product_search",
    description: "Abre el buscador existente de EcoCompra con el producto que el usuario quiere encontrar en tiendas.",
    strict: true,
    parameters: {
      type: "object",
      properties: {
        query: { type: "string", description: "Nombre, marca y modelo del producto que se debe buscar." }
      },
      required: ["query"],
      additionalProperties: false
    }
  },
  {
    type: "function",
    name: "open_product_comparator",
    description: "Abre el comparador de productos de EcoCompra cuando el usuario quiere comparar alternativas.",
    strict: true,
    parameters: { type: "object", properties: {}, required: [], additionalProperties: false }
  },
  {
    type: "function",
    name: "open_product_scanner",
    description: "Abre la pantalla de escaneo para que el usuario fotografíe o seleccione un producto.",
    strict: true,
    parameters: { type: "object", properties: {}, required: [], additionalProperties: false }
  },
  {
    type: "function",
    name: "get_environmental_checklist",
    description: "Devuelve los aspectos que deben revisarse para evaluar el impacto ambiental de una categoría, sin inventar una puntuación.",
    strict: true,
    parameters: {
      type: "object",
      properties: {
        category: { type: "string", description: "Categoría del producto, por ejemplo celular, ropa, refrigeradora o audífonos." }
      },
      required: ["category"],
      additionalProperties: false
    }
  },
  {
    type: "function",
    name: "check_iso_evidence",
    description: "Evalúa qué información documental se necesita para revisar una certificación ISO, sin afirmar que está verificada.",
    strict: true,
    parameters: {
      type: "object",
      properties: {
        brand: { type: "string", description: "Marca o razón social que el usuario quiere revisar." },
        certificate_number: { type: ["string", "null"], description: "Número del certificado si el usuario lo conoce; de lo contrario null." },
        standard: { type: ["string", "null"], description: "Norma ISO declarada, si se conoce; de lo contrario null." },
        issuer: { type: ["string", "null"], description: "Organismo certificador declarado, si se conoce; de lo contrario null." },
        scope: { type: ["string", "null"], description: "Alcance o sede incluida en el certificado, si se conoce; de lo contrario null." },
        expiry_date: { type: ["string", "null"], description: "Fecha de vencimiento declarada, si se conoce; de lo contrario null." }
      },
      required: ["brand", "certificate_number", "standard", "issuer", "scope", "expiry_date"],
      additionalProperties: false
    }
  },
  {
    type: "function",
    name: "calculate_total_cost",
    description: "Calcula el costo total de una compra sumando precio, envío y otros cargos proporcionados por el usuario.",
    strict: true,
    parameters: {
      type: "object",
      properties: {
        price: { type: "number", description: "Precio del producto en soles." },
        shipping: { type: "number", description: "Costo de envío en soles; usa 0 solo si el usuario confirmó que es gratis." },
        other_costs: { type: "number", description: "Otros cargos conocidos en soles; usa 0 si no hay otros cargos informados." }
      },
      required: ["price", "shipping", "other_costs"],
      additionalProperties: false
    }
  }
];

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store, max-age=0",
      "x-content-type-options": "nosniff"
    }
  });
}

function cleanText(value, maximum = 180) {
  if (typeof value !== "string") return null;
  const cleaned = value.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim();
  return cleaned ? cleaned.slice(0, maximum) : null;
}

async function readLimitedBody(request, maximumBytes) {
  if (!request.body) throw new Error("EMPTY_BODY");
  const reader = request.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maximumBytes) {
        await reader.cancel();
        throw new Error("BODY_TOO_LARGE");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(bytes);
}

function isOriginAllowed(origin, requestUrl, env = {}) {
  if (!origin) return true;
  let normalized;
  let ownOrigin;
  try {
    normalized = new URL(origin).origin;
    ownOrigin = new URL(requestUrl).origin;
  } catch {
    return false;
  }
  if (normalized === ownOrigin) return true;
  const configured = typeof env.APP_ALLOWED_ORIGINS === "string"
    ? env.APP_ALLOWED_ORIGINS.split(",").map(value => value.trim()).filter(Boolean)
    : [];
  const allowed = new Set(["https://appassets.androidplatform.net", ...configured]);
  return allowed.has(normalized);
}

function withCors(response, request, env = {}) {
  const origin = request.headers.get("Origin");
  if (!origin || !isOriginAllowed(origin, request.url, env)) return response;
  const headers = new Headers(response.headers);
  headers.set("Access-Control-Allow-Origin", new URL(origin).origin);
  headers.set("Access-Control-Allow-Methods", "POST, OPTIONS");
  headers.set("Access-Control-Allow-Headers", "Content-Type");
  headers.set("Access-Control-Max-Age", "86400");
  headers.append("Vary", "Origin");
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers
  });
}

function sanitizeHistory(value) {
  if (!Array.isArray(value)) return [];
  return value.slice(-MAX_HISTORY_ITEMS).map(item => {
    const role = item?.role === "assistant" ? "assistant" : item?.role === "user" ? "user" : null;
    const content = cleanText(item?.content, 900);
    return role && content ? { role, content } : null;
  }).filter(Boolean);
}

function sanitizeContext(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const budget = value.budget === null || value.budget === undefined || value.budget === "" ? null : Number(value.budget);
  return {
    budget: budget !== null && Number.isFinite(budget) && budget >= 0 && budget <= 1_000_000 ? budget : null,
    city: cleanText(value.city, 60),
    priority: cleanText(value.priority, 60),
    platform: value.platform === "android" ? "android" : "web"
  };
}

function contextText(context) {
  const entries = Object.entries(context).filter(([, value]) => value !== null && value !== "");
  return entries.length ? "\nPreferencias que el usuario ha guardado en su dispositivo (pueden estar vacías): " + JSON.stringify(Object.fromEntries(entries)) : "";
}

const STORE_ORIGINS = {
  promart: "https://www.promart.pe",
  plazavea: "https://www.plazavea.com.pe",
  oechsle: "https://www.oechsle.pe",
  coolbox: "https://www.coolbox.pe",
  metro: "https://www.metro.pe",
  wong: "https://www.wong.pe"
};

function safeStoreProductUrl(value, storeId, sku) {
  const origin = STORE_ORIGINS[storeId];
  if (!origin || typeof value !== "string") return null;
  try {
    const url = new URL(value, origin);
    if (url.origin !== origin || !/\/p\/?$/.test(url.pathname)) return null;
    url.search = "";
    url.hash = "";
    if (sku && /^[a-z0-9_-]{1,80}$/i.test(String(sku))) url.searchParams.set("skuId", String(sku));
    return url.href;
  } catch {
    return null;
  }
}

function summarizeStoreCatalog(payload) {
  const rows = [];
  const checkedAt = payload?.queried_at || new Date().toISOString();
  for (const store of Array.isArray(payload?.stores) ? payload.stores : []) {
    if (!STORE_ORIGINS[store?.id]) continue;
    for (const product of (Array.isArray(store.products) ? store.products : []).slice(0, 8)) {
      const name = cleanText(product?.productName, 150);
      if (!name) continue;
      const brand = cleanText(product?.brand, 80);
      const category = cleanText(Array.isArray(product?.categories) ? product.categories[0] : "", 100);
      const items = Array.isArray(product?.items) ? product.items.slice(0, 6) : [];
      let foundOffer = false;
      for (const item of items) {
        const sku = item?.itemId;
        const url = safeStoreProductUrl(product.link || (product.linkText ? "/" + product.linkText + "/p" : ""), store.id, sku);
        if (!url) continue;
        for (const seller of (Array.isArray(item?.sellers) ? item.sellers : []).slice(0, 5)) {
          const offer = seller?.commertialOffer;
          if (!offer || typeof offer !== "object") continue;
          const amount = Number(offer.Price);
          const listPrice = Number(offer.PriceWithoutDiscount);
          if (!Number.isFinite(amount) || amount <= 0) continue;
          foundOffer = true;
          rows.push({
            product: name,
            brand,
            category,
            store: store.name || store.id,
            seller: cleanText(seller.sellerName, 90),
            price: amount,
            ...(Number.isFinite(listPrice) && listPrice > amount ? { listPrice } : {}),
            currency: "PEN",
            availability: offer.IsAvailable === true ? "available" : offer.IsAvailable === false ? "out_of_stock" : "unknown",
            url,
            observedAt: checkedAt,
            sourceType: "store_catalog_api"
          });
        }
      }
      if (!foundOffer) {
        const url = safeStoreProductUrl(product.link || (product.linkText ? "/" + product.linkText + "/p" : ""), store.id, null);
        if (url) rows.push({
          product: name, brand, category, store: store.name || store.id, seller: null,
          price: null, currency: "PEN", availability: "unknown", url,
          observedAt: checkedAt, sourceType: "store_catalog_api"
        });
      }
    }
  }
  return rows.sort((a, b) => {
    if (a.price == null) return 1;
    if (b.price == null) return -1;
    return a.price - b.price;
  }).slice(0, 12);
}

async function searchRetailStores(query, context = {}) {
  const cleanQuery = cleanText(query, 120);
  if (!cleanQuery || cleanQuery.length < 2) return { ok: false, message: "Especifica un producto para buscar." };
  const request = context.request;
  if (!request) return { ok: false, message: "No se pudo determinar el servidor de búsqueda." };
  const origin = new URL(request.url).origin;
  const storeUrl = new URL("/api/search-stores", origin);
  const marketplaceUrl = new URL("/api/search-marketplace", origin);
  storeUrl.searchParams.set("q", cleanQuery);
  marketplaceUrl.searchParams.set("q", cleanQuery);
  const options = { method: "GET", headers: { Accept: "application/json" }, redirect: "follow", cache: "no-store" };
  const [storeResponse, marketplaceResponse] = await Promise.all([
    context.fetcher(storeUrl.href, options),
    context.fetcher(marketplaceUrl.href, options).catch(() => null)
  ]);
  const payload = await storeResponse.json().catch(() => ({}));
  if (!storeResponse.ok || payload?.ok !== true) {
    return { ok: false, message: "La búsqueda de tiendas no está disponible en este momento.", code: payload?.code || "STORE_SEARCH_UNAVAILABLE" };
  }
  const storeResults = summarizeStoreCatalog(payload);
  const marketplacePayload = marketplaceResponse ? await marketplaceResponse.json().catch(() => ({})) : {};
  const marketplaceRows = Array.isArray(marketplacePayload?.results) ? marketplacePayload.results.map(product => {
    const offer = Array.isArray(product?.offers) ? product.offers[0] : null;
    return {
      product: cleanText(product?.name, 150), brand: cleanText(product?.brand, 80),
      category: cleanText(product?.category, 100), store: "Mercado Libre",
      seller: cleanText(offer?.seller, 90),
      price: Number.isFinite(Number(offer?.amount)) ? Number(offer.amount) : null,
      currency: offer?.currency || "PEN", availability: offer?.availability || "unknown",
      url: typeof offer?.url === "string" ? offer.url : null,
      observedAt: offer?.observedAt || marketplacePayload?.queried_at,
      sourceType: "marketplace_api"
    };
  }).filter(row => row.product && row.url) : [];
  const results = [...storeResults, ...marketplaceRows].sort((a, b) => {
    const left = a.currency === "PEN" && Number.isFinite(a.price) && a.price > 0 ? a.price : Infinity;
    const right = b.currency === "PEN" && Number.isFinite(b.price) && b.price > 0 ? b.price : Infinity;
    return left - right;
  });
  const issues = (Array.isArray(payload.stores) ? payload.stores : []).filter(store => store.error)
    .map(store => store.name + ": " + store.error);
  if (!marketplaceResponse || !marketplaceResponse.ok || marketplacePayload?.ok !== true) issues.push("Mercado Libre no respondió en este momento.");
  return {
    ok: true, query: cleanQuery,
    stores_checked: (Array.isArray(payload.stores) ? payload.stores.length : 0) + (marketplacePayload?.ok === true ? 1 : 0),
    results: results.slice(0, 16), issues,
    observed_at: payload.queried_at || marketplacePayload?.queried_at,
    note: "Datos consultados ahora en los catálogos conectados y Mercado Libre. Confirma stock, variante y costo de envío en la publicación original.",
    action: { label: "Ver y comparar todas las ofertas", search: cleanQuery }
  };
}

async function searchWebProducts(query, context = {}) {
  const cleanQuery = cleanText(query, 120);
  if (!cleanQuery || cleanQuery.length < 2) return { ok: false, message: "Especifica un producto para buscar." };
  const request = context.request;
  if (!request) return { ok: false, message: "No se pudo determinar el servidor de búsqueda." };
  const url = new URL("/api/search-web", new URL(request.url).origin);
  url.searchParams.set("q", cleanQuery);
  const response = await context.fetcher(url.href, {
    method: "GET",
    headers: { Accept: "application/json" },
    redirect: "follow",
    cache: "no-store"
  });
  const payload = await response.json().catch(() => ({}));
  if (response.status === 503 && payload.configured === false) {
    return { ok: false, configured: false, results: [], message: "La búsqueda web está pendiente de configurar la clave de Brave Search." };
  }
  if (!response.ok || payload?.ok !== true) {
    return { ok: false, message: "La búsqueda web ampliada no está disponible en este momento.", code: payload?.code || "WEB_SEARCH_UNAVAILABLE" };
  }
  return {
    ok: true,
    query: cleanQuery,
    results: (Array.isArray(payload.results) ? [...payload.results] : [])
      .sort((a, b) => {
        const left = a?.currency === "PEN" && Number.isFinite(a?.price) && a.price > 0 ? a.price : Infinity;
        const right = b?.currency === "PEN" && Number.isFinite(b?.price) && b.price > 0 ? b.price : Infinity;
        return left - right;
      }).slice(0, 8),
    fetchedAt: payload.fetchedAt,
    note: payload.note || "Los precios indexados pueden estar desactualizados; confirma en la tienda.",
    action: { label: "Ver todos los resultados y tiendas", search: cleanQuery }
  };
}

export async function executeEcoAiTool(name, args = {}, context = {}) {
  if (name === "search_retail_stores") return searchRetailStores(args.query, context);
  if (name === "search_web_products") return searchWebProducts(args.query, context);

  if (name === "open_product_search") {
    const query = cleanText(args.query, 120);
    if (!query || query.length < 2) return { ok: false, message: "La búsqueda necesita un nombre de producto más específico." };
    return {
      ok: true,
      action: { label: "Buscar este producto en tiendas", search: query },
      message: "Se preparó la apertura del buscador de EcoCompra."
    };
  }

  if (name === "open_product_comparator") {
    return {
      ok: true,
      action: { label: "Abrir comparador", view: "shopCompare" },
      message: "Se preparó la apertura del comparador de EcoCompra."
    };
  }

  if (name === "open_product_scanner") {
    return {
      ok: true,
      action: { label: "Abrir escáner de productos", view: "scan" },
      message: "Se preparó la pantalla para fotografiar o seleccionar un producto."
    };
  }

  if (name === "get_environmental_checklist") {
    const category = cleanText(args.category, 80) || "producto";
    return {
      ok: true,
      category,
      checklist: [
        "Materiales y proporción de contenido reciclado, con ficha técnica o declaración verificable.",
        "Consumo de energía y agua durante el uso, cuando corresponda.",
        "Vida útil, reparabilidad, disponibilidad de repuestos y garantía.",
        "Posibilidad de reutilización, reciclaje y tratamiento al final de su vida útil.",
        "Huella de carbono u otras métricas, solo si indican método, unidad, alcance y fuente."
      ],
      score_policy: "No asignar EcoScore si faltan datos mínimos o no se conoce la metodología y su cobertura."
    };
  }

  if (name === "check_iso_evidence") {
    return {
      ok: true,
      brand: cleanText(args.brand, 100) || "Marca no especificada",
      verification_status: "not_verified",
      provided: {
        certificate_number: cleanText(args.certificate_number, 100),
        standard: cleanText(args.standard, 80),
        issuer: cleanText(args.issuer, 100),
        scope: cleanText(args.scope, 180),
        expiry_date: cleanText(args.expiry_date, 40)
      },
      required_evidence: [
        "Razón social exacta del titular del certificado.",
        "Número y copia íntegra del certificado.",
        "Norma ISO y versión aplicable.",
        "Alcance y sedes cubiertas.",
        "Organismo certificador y acreditación correspondiente.",
        "Vigencia y confirmación directa con el emisor o su registro."
      ],
      note: "Esta herramienta organiza la evidencia recibida; no consulta registros externos ni confirma que la marca esté certificada."
    };
  }

  if (name === "calculate_total_cost") {
    const price = args.price;
    const shipping = args.shipping;
    const otherCosts = args.other_costs;
    if (![price, shipping, otherCosts].every(value => typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 1_000_000)) {
      return { ok: false, message: "Los importes deben ser números positivos en soles." };
    }
    return {
      ok: true,
      currency: "PEN",
      price,
      shipping,
      other_costs: otherCosts,
      total: Number((price + shipping + otherCosts).toFixed(2))
    };
  }

  return { ok: false, message: "La herramienta solicitada no está disponible." };
}
function extractOutputText(payload) {
  if (typeof payload?.output_text === "string" && payload.output_text.trim()) return payload.output_text.trim();
  const parts = [];
  for (const item of Array.isArray(payload?.output) ? payload.output : []) {
    if (item?.type !== "message" || !Array.isArray(item.content)) continue;
    for (const part of item.content) {
      if (part?.type === "output_text" && typeof part.text === "string") parts.push(part.text);
    }
  }
  return parts.join("\n").trim();
}

function readUsage(payload) {
  const usage = payload?.usage || {};
  const inputTokens = Math.max(0, Number(usage.input_tokens ?? usage.prompt_tokens ?? 0));
  const outputTokens = Math.max(0, Number(usage.output_tokens ?? usage.completion_tokens ?? 0));
  return { inputTokens, outputTokens };
}

async function callModel(fetcher, env, model, input) {
  return fetcher("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      authorization: "Bearer " + env.OPENAI_API_KEY,
      "content-type": "application/json"
    },
    body: JSON.stringify({
      model,
      store: false,
      instructions: SYSTEM_PROMPT,
      tools: TOOLS,
      input,
      max_output_tokens: 700
    }),
    signal: AbortSignal.timeout(30_000)
  });
}

export async function handleEcoAi(context, fetcher = fetch) {
  const { request, env = {} } = context;
  const origin = request.headers.get("Origin");
  if (origin && !isOriginAllowed(origin, request.url, env)) {
    return json({ ok: false, code: "ORIGIN_NOT_ALLOWED", error: "Origen no permitido." }, 403);
  }

  if (request.method !== "POST") {
    return json({ ok: false, code: "METHOD_NOT_ALLOWED", error: "Método no permitido." }, 405);
  }

  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > MAX_BODY_BYTES) {
    return json({ ok: false, code: "REQUEST_TOO_LARGE", error: "La consulta supera el tamaño permitido." }, 413);
  }

  let body;
  try {
    body = JSON.parse(await readLimitedBody(request, MAX_BODY_BYTES));
  } catch (error) {
    if (error?.message === "BODY_TOO_LARGE") {
      return json({ ok: false, code: "REQUEST_TOO_LARGE", error: "La consulta supera el tamaño permitido." }, 413);
    }
    return json({ ok: false, code: "INVALID_JSON", error: "No se pudo leer la consulta." }, 400);
  }

  const message = cleanText(body?.message, MAX_MESSAGE_CHARS);
  if (!message || message.length < 2) {
    return json({ ok: false, code: "INVALID_MESSAGE", error: "Escribe una consulta de al menos dos caracteres." }, 400);
  }

  if (env.ECOAI_ENABLED !== "true") {
    return json({
      ok: false,
      code: "ECOAI_DISABLED",
      error: "ECOAI está preparado, pero todavía no ha sido activado en el servidor."
    }, 503);
  }

  if (!env.OPENAI_API_KEY) {
    return json({ ok: false, code: "AI_PROVIDER_NOT_CONFIGURED", error: "El proveedor de IA no está configurado en el servidor." }, 503);
  }

  // ECOAI no requiere D1. Se puede proteger el endpoint con un binding
  // opcional de Cloudflare Rate Limiting llamado ECOAI_LIMITER.
  const limiter = env.ECOAI_LIMITER;
  if (limiter && typeof limiter.limit === "function") {
    let rate;
    try {
      rate = await limiter.limit({ key: request.headers.get("CF-Connecting-IP") || "anonymous" });
    } catch {
      return json({ ok: false, code: "ECOAI_LIMITER_UNAVAILABLE", error: "No se pudo comprobar el límite de consultas. Inténtalo más tarde." }, 503);
    }
    if (rate?.success === false) {
      return json({ ok: false, code: "ECOAI_RATE_LIMITED", error: "Has alcanzado el límite temporal de consultas. Inténtalo más tarde." }, 429);
    }
  }

  const requestedModel = cleanText(env.ECOAI_MODEL, 80);
  const model = Object.prototype.hasOwnProperty.call(MODEL_PRICING, requestedModel) ? requestedModel : DEFAULT_MODEL;

  const history = sanitizeHistory(body.history);
  const contextData = sanitizeContext(body.context);
  const input = [
    ...history,
    { role: "user", content: message + contextText(contextData) }
  ];
  let totalInputTokens = 0;
  let totalOutputTokens = 0;
  let action = null;
  let providerPayload = null;
  let toolCallsUsed = 0;

  try {
    let upstream = await callModel(fetcher, env, model, input);
    providerPayload = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      const code = upstream.status === 429 ? "AI_PROVIDER_RATE_LIMITED"
        : upstream.status === 401 ? "AI_PROVIDER_AUTH"
        : "AI_PROVIDER_ERROR";
      const usage = readUsage(providerPayload);
      totalInputTokens += usage.inputTokens;
      totalOutputTokens += usage.outputTokens;
      return json({
        ok: false,
        code,
        error: upstream.status === 429
          ? "El servicio de IA está ocupado. Espera un momento y vuelve a intentarlo."
          : upstream.status === 401
            ? "La configuración privada del servicio de IA no es válida."
            : "ECOAI no pudo completar la consulta."
      }, upstream.status === 429 ? 429 : 502);
    }

    for (let round = 0; round < 3; round += 1) {
      const usage = readUsage(providerPayload);
      totalInputTokens += usage.inputTokens;
      totalOutputTokens += usage.outputTokens;
      const calls = (Array.isArray(providerPayload?.output) ? providerPayload.output : [])
        .filter(item => item?.type === "function_call");
      if (!calls.length) break;

      input.push(...providerPayload.output);
      for (const call of calls) {
        toolCallsUsed += 1;
        let result;
        if (toolCallsUsed > MAX_TOOL_CALLS) {
          result = { ok: false, message: "Se alcanzó el límite interno de herramientas para esta consulta." };
        } else {
          try {
            const args = JSON.parse(call.arguments || "{}");
            result = await executeEcoAiTool(call.name, args, { request, env, fetcher });
            if (!action && result?.action) action = result.action;
          } catch {
            result = { ok: false, message: "No se pudieron validar los argumentos de la herramienta." };
          }
        }
        input.push({
          type: "function_call_output",
          call_id: call.call_id,
          output: JSON.stringify(result)
        });
      }

      upstream = await callModel(fetcher, env, model, input);
      providerPayload = await upstream.json().catch(() => ({}));
      if (!upstream.ok) {
        const code = upstream.status === 429 ? "AI_PROVIDER_RATE_LIMITED" : "AI_PROVIDER_ERROR";
        const usage = readUsage(providerPayload);
        totalInputTokens += usage.inputTokens;
        totalOutputTokens += usage.outputTokens;
        return json({ ok: false, code, error: "ECOAI no pudo terminar la operación. Inténtalo nuevamente." }, upstream.status === 429 ? 429 : 502);
      }
    }
  } catch (error) {
    console.error("ECOAI: provider request failed", error?.name || "network_error");
    try {
    } catch {}
    return json({ ok: false, code: "AI_PROVIDER_UNAVAILABLE", error: "No se pudo conectar con ECOAI. Comprueba tu conexión e inténtalo otra vez." }, 502);
  }

  const messageText = extractOutputText(providerPayload);
  if (!messageText) {
    try {
    } catch {}
    return json({ ok: false, code: "MODEL_OUTPUT_EMPTY", error: "ECOAI no devolvió una respuesta legible. Inténtalo nuevamente." }, 502);
  }

  const pricing = MODEL_PRICING[model];
  const estimatedCostUsd = Number((
    (totalInputTokens * pricing.input + totalOutputTokens * pricing.output) / 1_000_000
  ).toFixed(8));
  return json({
    ok: true,
    message: messageText.slice(0, 6_000),
    action,
    usage: {
      feature: "ecoai_chat",
      model,
      input_tokens: totalInputTokens,
      output_tokens: totalOutputTokens,
      total_tokens: totalInputTokens + totalOutputTokens,
      estimated_cost_usd: estimatedCostUsd,
      tool_calls: toolCallsUsed,
      stored: false
    }
  });
}

export async function onRequestPost(context) {
  const response = await handleEcoAi(context);
  return withCors(response, context.request, context.env || {});
}

export async function onRequestOptions(context) {
  const { request, env = {} } = context;
  if (!isOriginAllowed(request.headers.get("Origin"), request.url, env)) {
    return json({ ok: false, code: "ORIGIN_NOT_ALLOWED", error: "Origen no permitido." }, 403);
  }
  return withCors(new Response(null, { status: 204 }), request, env);
}
