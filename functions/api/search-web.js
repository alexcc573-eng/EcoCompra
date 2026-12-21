const BRAVE_ENDPOINT = "https://api.search.brave.com/res/v1/web/search";
const DDG_ENDPOINTS = [
  { url: "https://html.duckduckgo.com/html/", kind: "html" },
  { url: "https://lite.duckduckgo.com/lite/", kind: "lite" }
];
const REQUEST_TIMEOUT_MS = 8000;
const DDG_TIMEOUT_MS = 4500;
const BING_TIMEOUT_MS = 5000;
const MAX_RESPONSE_CHARS = 1_000_000;
const MAX_RESULTS = 24;
const RETAIL_HOSTS = [
  "mercadolibre.com.pe", "falabella.com.pe", "simple.ripley.com.pe", "ripley.com.pe",
  "amazon.com", "ebay.com", "aliexpress.com", "temu.com", "sodimac.com.pe",
  "tottus.com.pe", "hiraoka.com.pe", "promart.pe", "plazavea.com.pe",
  "oechsle.pe", "coolbox.pe", "metro.pe", "wong.pe", "hiraoka.com.pe",
  "ripley.com.pe", "mi.com", "xiaomi.com", "linio.com.pe"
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


const WEB_INTENT_WORDS = new Set([
  "quiero", "quisiera", "busco", "necesito", "comprar", "compra", "precio", "precios",
  "oferta", "ofertas", "barato", "baratos", "barata", "baratas", "economico", "economica",
  "economicos", "economicas", "mejor", "mejores", "dame", "muestra", "mostrar", "buscar",
  "en", "de", "del", "la", "el", "los", "las", "un", "una", "unos", "unas", "para", "por",
  "con", "peru", "peruano", "peruana", "disponible", "disponibles", "tienda", "tiendas"
]);
const WEB_SYNONYMS = {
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
  cafetera: "coffee maker", colchón: "colchon", colchon: "colchones",
  silla: "sillas", escritorio: "mesa de escritorio", mochila: "backpack",
  perfume: "fragancia", perfumes: "fragancias", shampoo: "champu", champu: "shampoo",
  pañal: "panales", panales: "pañales", juguete: "juguetes", juguetes: "juguete"
};

function webTokens(value) {
  return (String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().match(/[a-z0-9]+/g) || []);
}

const WEB_MODEL_MODIFIERS = new Set([
  "pro", "max", "ultra", "plus", "mini", "air", "lite", "fe", "neo", "edge",
  "note", "fold", "flip", "se", "gt", "gaming", "turbo"
]);
const WEB_GENERIC_CATEGORIES = new Set([
  "celular", "celulares", "telefono", "telefonos", "smartphone", "smartphones", "movil", "moviles",
  "audifono", "audifonos", "auricular", "auriculares", "headset", "headphones",
  "laptop", "laptops", "notebook", "notebooks", "computadora", "computadoras", "pc",
  "tablet", "tablets", "refrigeradora", "refrigeradoras", "refrigerador", "nevera",
  "lavadora", "lavadoras", "televisor", "televisores", "television", "televisiones", "tv",
  "monitor", "monitores", "mouse", "raton", "teclado", "impresora", "cafetera",
  "licuadora", "microondas", "freidora", "parlante", "parlantes", "zapatilla", "zapatillas"
]);

function webQueryVariants(raw) {
  const original = clean(raw, 120);
  const normalizeWord = word => word.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const words = original.split(/\s+/);
  const conciseWords = words.filter(word => {
    const token = normalizeWord(word);
    return !WEB_INTENT_WORDS.has(token) && !/^\d+(?:gb|tb|kg|ml|l|cm|mm|hz|w)$/i.test(token);
  });
  const concise = conciseWords.join(" ").trim();
  const variants = [];
  const add = value => {
    const candidate = clean(value, 120);
    if (candidate.length >= 2 && !variants.some(existing => existing.toLowerCase() === candidate.toLowerCase())) variants.push(candidate);
  };
  add(original);
  if (concise && concise.toLowerCase() !== original.toLowerCase()) add(concise);
  const synonymIndex = conciseWords.findIndex(word => WEB_SYNONYMS[normalizeWord(word)]);
  if (synonymIndex >= 0) {
    const replaced = [...conciseWords];
    replaced[synonymIndex] = WEB_SYNONYMS[normalizeWord(replaced[synonymIndex])];
    add(replaced.join(" "));
  }
  const coreWords = conciseWords.filter(word => !WEB_GENERIC_CATEGORIES.has(normalizeWord(word)));
  const numericIndex = coreWords.findIndex(word => /\d/.test(normalizeWord(word)));
  if (numericIndex >= 0) {
    const beforeNumber = coreWords.slice(0, numericIndex);
    const modelSuffix = coreWords.slice(numericIndex);
    const brandModel = [...beforeNumber.slice(0, 1), coreWords[numericIndex]];
    if (brandModel.length > 1) add(brandModel.join(" "));
    if (modelSuffix.length > 1) add(modelSuffix.join(" "));
  }
  return variants.slice(0, 4);
}

function searchResultRelevance(item, query) {
  const rawQueryTokens = webTokens(query);
  const queryTokens = rawQueryTokens.filter(token =>
    !WEB_INTENT_WORDS.has(token) && !WEB_GENERIC_CATEGORIES.has(token) &&
    !/^\d+(?:gb|tb|kg|ml|l|cm|mm|hz|w)$/.test(token)
  );
  const genericTokens = rawQueryTokens.filter(token => WEB_GENERIC_CATEGORIES.has(token));
  const titleTokens = webTokens(item?.title);
  const descriptionTokens = webTokens([item?.description, item?.host, item?.url].join(" "));
  const allTokens = [...titleTokens, ...descriptionTokens];
  const matches = token => {
    const synonym = WEB_SYNONYMS[token];
    return allTokens.some(word =>
      word === token || synonym && word === normalizeWebSynonym(synonym) ||
      (token.length >= 5 && word.includes(token)) ||
      (/\d/.test(token) && word.includes(token) && word.length - token.length <= 3)
    );
  };
  const titleMatches = queryTokens.filter(token => titleTokens.some(word =>
    word === token || (/\d/.test(token) && word.includes(token) && word.length - token.length <= 3)
  ));
  const matched = queryTokens.filter(matches);
  const numeric = queryTokens.filter(token => /\d/.test(token));
  const modifiers = queryTokens.filter(token => WEB_MODEL_MODIFIERS.has(token));
  const numericMatched = numeric.every(matches);
  const modifiersMatched = modifiers.every(matches);
  const genericTitleMatch = genericTokens.some(token => titleTokens.some(word =>
    word === token || WEB_SYNONYMS[token] && word === normalizeWebSynonym(WEB_SYNONYMS[token])
  ));
  let score = matched.length * 8 + titleMatches.length * 5;
  if (isRetailHost(String(item?.host || ""))) score += 10;
  if (genericTitleMatch) score += 12;
  if (numeric.length && numericMatched) score += 18;
  if (numeric.length && !numericMatched) score -= 24;
  if (modifiers.length && modifiersMatched) score += 12;
  if (modifiers.some(token => !matches(token))) score -= 12;
  return score;
}

function normalizeWebSynonym(value) {
  return webTokens(value)[0] || "";
}

function canonicalDiscoveryUrl(value) {
  const safe = safeHttpsUrl(value);
  if (!safe) return "";
  const url = new URL(safe);
  url.hash = "";
  for (const key of [...url.searchParams.keys()]) {
    if (/^(utm_.+|gclid|fbclid|mc_cid|mc_eid|ref|referrer)$/i.test(key)) url.searchParams.delete(key);
  }
  return url.origin + url.pathname.replace(/\/+$/, "") + (url.searchParams.toString() ? "?" + url.searchParams.toString() : "");
}

function mergeDiscoveryResults(groups, query) {
  const merged = new Map();
  for (const item of groups.flat()) {
    const key = canonicalDiscoveryUrl(item?.url);
    if (!key) continue;
    const previous = merged.get(key);
    if (!previous) {
      merged.set(key, { ...item, relevance: searchResultRelevance(item, query) });
      continue;
    }
    const preferred = Boolean(item.productStructuredData) && !previous.productStructuredData ||
      Number.isFinite(item.price) && !Number.isFinite(previous.price) ||
      String(item.description || "").length > String(previous.description || "").length;
    const sources = [...new Set([...(previous.sources || [previous.source]), ...(item.sources || [item.source])].filter(Boolean))];
    const combined = preferred ? { ...previous, ...item } : { ...item, ...previous };
    combined.sources = sources;
    combined.source = sources.join(" + ");
    combined.relevance = Math.max(previous.relevance || 0, searchResultRelevance(item, query));
    merged.set(key, combined);
  }
  return [...merged.values()];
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
  const rawImage = Array.isArray(product?.image) ? product.image[0]
    : product?.image && typeof product.image === "object" ? product.image.url || product.image.contentUrl
      : product?.image;
  const imageCandidate = result?.thumbnail?.original || result?.thumbnail?.src || rawImage;
  let image = safeHttpsUrl(imageCandidate);
  if (!image && typeof imageCandidate === "string") {
    try { image = safeHttpsUrl(new URL(imageCandidate, url).href); } catch {}
  }
  const brand = typeof product?.brand === "string" ? product.brand
    : clean(product?.brand?.name, 90);
  const model = clean(product?.model || product?.mpn || product?.sku, 100);
  const rawSeller = offerCandidates(product)[0]?.seller;
  const seller = clean(typeof rawSeller === "string" ? rawSeller : rawSeller?.name, 90);
  return {
    title: clean(product?.name || result?.title, 180) || parsed.hostname,
    url,
    host: parsed.hostname.replace(/^www\./, ""),
    description: clean(result?.description, 420),
    image: image || null,
    brand,
    model,
    seller,
    category: clean(product?.category, 90),
    price: price.amount,
    currency: price.currency,
    availability,
    pageAge: clean(result?.page_age || result?.age, 60) || null,
    fetchedAt,
    productStructuredData: Boolean(product)
  };
}

function metaValues(html) {
  const values = {};
  for (const match of String(html || "").matchAll(/<meta\b([^>]*)>/gi)) {
    const attrs = match[1];
    const key = (attribute(attrs, "property") || attribute(attrs, "name") || attribute(attrs, "itemprop")).toLowerCase();
    const value = clean(attribute(attrs, "content"), 600);
    if (key && value && !values[key]) values[key] = value;
  }
  return values;
}

function parsePagePrice(raw) {
  if (typeof raw !== "string" && typeof raw !== "number") return null;
  let value = String(raw).replace(/[^\d.,]/g, "").trim();
  if (!value) return null;
  if (/^\d{1,3}(?:,\d{3})+(?:\.\d+)?$/.test(value)) value = value.replace(/,/g, "");
  else if (/^\d{1,3}(?:\.\d{3})+(?:,\d+)?$/.test(value)) value = value.replace(/\./g, "").replace(",", ".");
  else value = value.replace(",", ".");
  const amount = Number(value);
  return Number.isFinite(amount) && amount > 0 && amount <= 100_000_000 ? amount : null;
}

function parseRetailProductPage(html, url, query, fetchedAt) {
  const source = String(html || "");
  const meta = metaValues(source);
  const scripts = [...source.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
  const products = [];
  for (const script of scripts) {
    if (!/application\/ld\+json/i.test(attribute(script[1], "type"))) continue;
    const raw = script[2].trim();
    if (!raw || raw.length > 250_000) continue;
    try {
      const parsed = JSON.parse(raw.replace(/^\uFEFF/, ""));
      products.push(...productSchemas(parsed));
    } catch {
      // Invalid JSON-LD is ignored; Open Graph metadata may still be useful.
    }
  }
  const scoredProducts = products.map(product => ({
    product,
    score: searchResultRelevance({ title: product?.name, description: product?.description, host: new URL(url).hostname }, query)
  })).sort((a, b) => b.score - a.score);
  const product = scoredProducts[0]?.product || null;
  const pageTitle = meta["og:title"] || /<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(source)?.[1] || "";
  const title = clean(product?.name || textFromHtml(pageTitle, 180), 180);
  const description = clean(product?.description || meta["og:description"] || meta.description, 420);
  const imageValue = Array.isArray(product?.image) ? product.image[0]
    : product?.image && typeof product.image === "object" ? product.image.url || product.image.contentUrl
      : product?.image || meta["og:image"];
  let image = safeHttpsUrl(imageValue);
  if (!image && typeof imageValue === "string") {
    try { image = safeHttpsUrl(new URL(imageValue, url).href); } catch {}
  }
  const base = productResult({
    url,
    title,
    description,
    product,
    thumbnail: image ? { original: image } : null
  }, fetchedAt) || {
    title: title || new URL(url).hostname,
    url,
    host: new URL(url).hostname.replace(/^www\./, ""),
    description,
    image: image || null,
    price: null,
    currency: null,
    availability: "unknown",
    fetchedAt,
    productStructuredData: false
  };
  const currency = clean(
    meta["product:price:currency"] || meta["og:price:currency"] ||
    meta["pricecurrency"] || meta["price:currency"], 8
  ).toUpperCase();
  const amount = parsePagePrice(
    meta["product:price:amount"] || meta["og:price:amount"] ||
    meta["product:price"] || meta["price"] || ""
  );
  const pageAvailability = (meta["product:availability"] || meta["og:availability"] || "").toLowerCase();
  const availability = base.availability !== "unknown" ? base.availability
    : /outofstock|out of stock/.test(pageAvailability) ? "out_of_stock"
      : /instock|in stock/.test(pageAvailability) ? "available" : "unknown";
  const visibleText = textFromHtml(source, 12000);
  const titlePosition = title ? visibleText.toLowerCase().indexOf(title.toLowerCase()) : -1;
  const priceContext = visibleText.slice(titlePosition >= 0 ? titlePosition : 0, (titlePosition >= 0 ? titlePosition : 0) + 3200);
  const sellerMatch = /Vendido por\s+(.{2,90}?)(?:\s+Seller Info|\s+Producto publicado|\s+XIAOMI RETAIL|\s+\d+\.\s*S\/|$)/i.exec(visibleText);
  const seller = sellerMatch ? clean(sellerMatch[1], 90) : base.seller || "";
  const visiblePriceMatch = [...priceContext.matchAll(/(?:S\s*\/\s*\.?|PEN\s*)\s*([0-9][0-9.,]*)/gi)]
    .map(match => parsePagePrice(match[1])).find(value => value !== null) ?? null;
  const relevantPage = searchResultRelevance({
    title: base.title || title,
    description: base.description || description,
    host: new URL(url).hostname,
    url
  }, query) >= 12;
  const structuredPrice = base.price !== null && base.currency === "PEN";
  const metadataPrice = currency === "PEN" && amount !== null;
  const visibleProductPrice = !structuredPrice && !metadataPrice && visiblePriceMatch !== null &&
    relevantPage && isRetailHost(new URL(url).hostname);
  return {
    ...base,
    title: base.title || title,
    description: base.description || description,
    image: base.image || image || null,
    seller: seller || base.seller || "",
    ...(base.price == null && metadataPrice ? { price: amount, currency: "PEN", priceSource: "product_page_metadata" } : {}),
    ...(base.price == null && !metadataPrice && visibleProductPrice ? { price: visiblePriceMatch, currency: "PEN", priceSource: "visible_product_page" } : {}),
    availability,
    fetchedAt,
    pageCheckedAt: fetchedAt,
    enrichedFromPage: Boolean(product || title || metadataPrice || visibleProductPrice)
  };
}

async function enrichRetailProductPages(results, query, fetcher) {
  const candidates = sortResults(results).filter(item => {
    try {
      return isRetailHost(new URL(item.url).hostname) && (item.relevance || 0) >= 22;
    } catch { return false; }
  }).sort((a, b) => {
    const productPath = item => /\/product\/|\/p\//i.test(new URL(item.url).pathname) ? 1 : 0;
    const xiaomiFamily = webTokens(query).some(token => ["poco", "xiaomi", "redmi"].includes(token));
    const hostPriority = item => {
      const host = new URL(item.url).hostname;
      const priority = xiaomiFamily
        ? ["mi.com", "falabella.com.pe", "mercadolibre.com.pe", "ripley.com.pe", "hiraoka.com.pe"]
        : ["falabella.com.pe", "mercadolibre.com.pe", "ripley.com.pe", "hiraoka.com.pe"];
      const index = priority.findIndex(domain => host === domain || host.endsWith("." + domain));
      return index < 0 ? priority.length : index;
    };
    return productPath(b) - productPath(a) ||
      hostPriority(a) - hostPriority(b) ||
      (b.relevance || 0) - (a.relevance || 0);
  }).slice(0, 6);
  const enriched = await Promise.all(candidates.map(async item => {
    try {
      const response = await fetcher(item.url, {
        method: "GET",
        headers: {
          Accept: "text/html,application/xhtml+xml",
          "Accept-Language": "es-PE,es;q=0.9,en;q=0.7",
          "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36"
        },
        redirect: "follow",
        signal: AbortSignal.timeout(4500)
      });
      if (!response.ok) return item;
      const finalUrl = safeHttpsUrl(response.url) || item.url;
      if (!isRetailHost(new URL(finalUrl).hostname)) return item;
      const length = Number(response.headers.get("content-length") || 0);
      if (length > MAX_RESPONSE_CHARS) return item;
      const html = await response.text();
      if (html.length > MAX_RESPONSE_CHARS) return item;
      const page = parseRetailProductPage(html, finalUrl, query, new Date().toISOString());
      const score = searchResultRelevance(page, query);
      if (score < 12) return item;
      return {
        ...item,
        ...page,
        title: page.enrichedFromPage && page.title && page.title !== page.host ? page.title : item.title,
        description: page.description || item.description,
        image: page.image || item.image || null,
        source: item.source,
        relevance: Math.max(item.relevance || 0, score)
      };
    } catch {
      return item;
    }
  }));
  const byUrl = new Map(enriched.map(item => [canonicalDiscoveryUrl(item.url), item]));
  return results.map(item => byUrl.get(canonicalDiscoveryUrl(item.url)) || item);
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

function normalizeDuckDuckGoResults(rows, fetchedAt, query) {
  const seen = new Set();
  const results = [];
  for (const row of rows) {
    const url = safeHttpsUrl(row?.url);
    const key = canonicalDiscoveryUrl(url);
    if (!url || !key || isSearchEngineUrl(url) || seen.has(key)) continue;
    seen.add(key);
    const host = new URL(url).hostname.replace(/^www\./, "");
    const result = {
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
      productStructuredData: false,
      source: clean(row?.source, 40) || "DuckDuckGo"
    };
    result.relevance = searchResultRelevance(result, query);
    results.push(result);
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

function unwrapBingUrl(raw) {
  const decoded = decodeHtml(raw).trim();
  if (!decoded) return "";
  try {
    const url = new URL(decoded);
    if (url.hostname === "bing.com" || url.hostname.endsWith(".bing.com")) {
      let target = url.searchParams.get("url") || url.searchParams.get("u") || "";
      if (target.startsWith("a1")) {
        try {
          const binary = atob(target.slice(2));
          target = decodeURIComponent([...binary].map(char => "%" + char.charCodeAt(0).toString(16).padStart(2, "0")).join(""));
        } catch {}
      }
      return safeHttpsUrl(target);
    }
    return safeHttpsUrl(url.href);
  } catch {
    return "";
  }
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
    const url = unwrapBingUrl(attribute(anchor[1], "href"));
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
  url.searchParams.set("count", "20");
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
    if (!normalized) continue;
    const key = canonicalDiscoveryUrl(normalized.url);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    normalized.source = "Brave Search";
    normalized.relevance = searchResultRelevance(normalized, query);
    results.push(normalized);
    if (results.length >= MAX_RESULTS) break;
  }
  return results;
}

function targetedRetailDomains(query) {
  const tokens = webTokens(query);
  const xiaomiFamily = tokens.some(token => ["poco", "xiaomi", "redmi"].includes(token));
  return xiaomiFamily
    ? ["mi.com/pe", "falabella.com.pe", "mercadolibre.com.pe", "simple.ripley.com.pe"]
    : ["falabella.com.pe", "mercadolibre.com.pe", "simple.ripley.com.pe", "hiraoka.com.pe"];
}

function hasExactModelTitleMatch(item, query) {
  const requested = webTokens(query).filter(token =>
    !WEB_INTENT_WORDS.has(token) && !WEB_GENERIC_CATEGORIES.has(token) &&
    !["gb","tb","kg","ml","l","cm","mm","hz","w"].includes(token) &&
    !/^\d+(?:gb|tb|kg|ml|l|cm|mm|hz|w)$/.test(token)
  );
  const title = new Set([...webTokens(item?.title), ...webTokens(item?.url)]);
  const numeric = requested.filter(token => /\d/.test(token));
  const modifiers = requested.filter(token => WEB_MODEL_MODIFIERS.has(token));
  const brand = requested.filter(token => !/\d/.test(token) && !WEB_MODEL_MODIFIERS.has(token));
  const has = token => [...title].some(word => word === token ||
    /\d/.test(token) && word.includes(token) && word.length - token.length <= 3);
  return numeric.length > 0 &&
    numeric.every(has) &&
    modifiers.every(token => title.has(token)) &&
    (!brand.length || brand.some(token => title.has(token)));
}

async function searchTargetedRetailers(query, fetcher) {
  const results = [];
  const queriesUsed = [];
  let blocked = false;
  for (const domain of targetedRetailDomains(query)) {
    const targetedQuery = query + " site:" + domain;
    queriesUsed.push(targetedQuery);
    const response = await searchBing(targetedQuery, fetcher);
    blocked = blocked || response.blocked;
    results.push(...response.results);
    const normalized = normalizeDuckDuckGoResults(results, new Date().toISOString(), query);
    if (normalized.filter(item => hasExactModelTitleMatch(item, query)).length >= 2) break;
  }
  return { results, blocked, queriesUsed };
}

function sortResults(results) {
  return [...results].sort((a, b) => {
    const relevance = (b.relevance || 0) - (a.relevance || 0);
    if (relevance) return relevance;
    const left = a?.currency === "PEN" && Number.isFinite(a?.price) && a.price > 0 ? a.price : Infinity;
    const right = b?.currency === "PEN" && Number.isFinite(b?.price) && b.price > 0 ? b.price : Infinity;
    return left - right;
  });
}


// Public storefront listings. Only accept product paths on the intended retailer.
async function retailListings(query, fetcher) {
  const term = encodeURIComponent(query);
  const slug = encodeURIComponent(query.replace(/\s+/g, "-"));
  const sources = [
    ["Mercado Libre", "https://listado.mercadolibre.com.pe/"+slug, "mercadolibre.com.pe", /\/(?:p\/MPE|MPE-?)\d+/i],
    ["Falabella", "https://www.falabella.com.pe/falabella-pe/search?Ntt="+term, "falabella.com.pe", /\/product\/\d+/i],
    ["Ripley", "https://simple.ripley.com.pe/search/"+term, "ripley.com.pe", /(?:pmp\d+|\d{7,}p)(?:[-/]|$)/i],
    ["Hiraoka", "https://hiraoka.com.pe/catalogsearch/result/?q="+term, "hiraoka.com.pe", /\/[^/]+\.html$/i]
  ];
  const groups = await Promise.allSettled(sources.map(async ([name, endpoint, domain, path]) => {
    const response = await fetcher(endpoint, {headers:{Accept:"text/html","Accept-Language":"es-PE"},redirect:"manual",signal:AbortSignal.timeout(5500)});
    if (!response.ok || !response.headers.get("content-type")?.includes("text/html")) return [];
    const reader = response.body.getReader(), decoder = new TextDecoder();
    let html = "";
    try {
      while (html.length < 2000000) {
        const part = await reader.read();
        if (part.done) break;
        html += decoder.decode(part.value,{stream:true});
      }
    } finally { await reader.cancel().catch(()=>{}); }
    const rows = new Map(), now = new Date().toISOString();
    function add(raw, title, product) {
      if (!raw || !title || rows.size >= 24) return;
      let url;
      try { url = new URL(raw, endpoint); } catch { return; }
      if (!safeHttpsUrl(url.href) || !(url.hostname===domain || url.hostname.endsWith("."+domain)) || !path.test(url.pathname)) return;
      url.hash="";
      if (rows.has(url.href)) return;
      const item = productResult({url:url.href,title,product},now);
      if (!item || !webTokens(query).some(t=>webTokens(item.title).includes(t))) return;
      item.source=name;
      rows.set(url.href,item);
    }
    function visit(value,depth=0) {
      if (!value || typeof value!=="object" || depth>6) return;
      if (Array.isArray(value)) { for (const v of value.slice(0,60)) visit(v,depth+1); return; }
      if (isProductSchema(value)) {
        const offer=offerCandidates(value)[0];
        if (!/usedcondition|refurbishedcondition/i.test(String(offer?.itemCondition||""))) add(value.url || offer?.url || value["@id"],value.name,value);
      }
      for (const key of ["@graph","itemListElement","item","mainEntity"]) visit(value[key],depth+1);
    }
    for (const match of html.matchAll(/<script\b([^>]{0,800})>([\s\S]*?)<\/script>/gi)) {
      if (attribute(match[1],"type")!=="application/ld+json") continue;
      try { visit(JSON.parse(match[2])); } catch {}
    }
    for (const match of html.matchAll(/<a\b([^>]{1,2300})>([^<]{3,240})<\/a>/gi)) {
      add(attribute(match[1],"href"),textFromHtml(match[2],180));
    }
    return [...rows.values()];
  }));
  const rows=mergeDiscoveryResults(groups.filter(g=>g.status==="fulfilled").map(g=>g.value),query);
  return sortResults(rows.filter(item=>item.relevance>0 && (!/\d/.test(query)||hasExactModelTitleMatch(item,query)))).slice(0,MAX_RESULTS);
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

  if (new URL(request.url).searchParams.get("source") === "stores") {
    return json({ok:true, configured:true, query, results:await retailListings(query,fetcher)},200,access.origin);
  }
  const variants = webQueryVariants(query);
  const publicRows = [];
  const queriesUsed = [];
  let anyProviderBlocked = false;
  for (const variant of variants) {
    const responses = await Promise.allSettled([
      searchDuckDuckGo(variant, fetcher),
      searchBing(variant, fetcher)
    ]);
    const ddg = responses[0].status === "fulfilled" ? responses[0].value : { results: [], blocked: true };
    const bing = responses[1].status === "fulfilled" ? responses[1].value : { results: [], blocked: true };
    publicRows.push(...ddg.results, ...bing.results);
    queriesUsed.push(variant);
    anyProviderBlocked = anyProviderBlocked || ddg.blocked || bing.blocked;
    const current = normalizeDuckDuckGoResults(publicRows, new Date().toISOString(), query);
    const mergedCurrent = mergeDiscoveryResults([current], query);
    const strongMatches = mergedCurrent.filter(item => (item.relevance || 0) >= Math.max(28, webTokens(query).filter(token => !WEB_INTENT_WORDS.has(token) && !WEB_GENERIC_CATEGORIES.has(token)).length * 7)).length;
    if (strongMatches >= 2) break;
  }

  let braveResults = [];
  let braveError = false;
  if (env.WEB_SEARCH_ENABLED === "true" && env.BRAVE_SEARCH_API_KEY) {
    try {
      braveResults = await searchBrave(variants[0] || query, env, fetcher);
      if (braveResults.length < 8 && variants[1]) {
        const more = await searchBrave(variants[1], env, fetcher);
        braveResults = [...braveResults, ...more];
      }
    } catch {
      braveError = true;
    }
  }

  const fetchedAt = new Date().toISOString();
  let publicResults = normalizeDuckDuckGoResults(publicRows, fetchedAt, query);
  const exactModelMatches = publicResults.filter(item => hasExactModelTitleMatch(item, query)).length;
  const hasModelCode = webTokens(query).some(token => /\d/.test(token));
  if (hasModelCode && exactModelMatches < 2) {
    const targeted = await searchTargetedRetailers(query, fetcher);
    publicRows.push(...targeted.results);
    anyProviderBlocked = anyProviderBlocked || targeted.blocked;
    publicResults = normalizeDuckDuckGoResults(publicRows, fetchedAt, query);
    queriesUsed.push(...targeted.queriesUsed);
  }
  let results = mergeDiscoveryResults([publicResults, braveResults], query);
  results = hasModelCode
    ? results.filter(item => hasExactModelTitleMatch(item, query) && (isRetailHost(item.host || "") || item.productStructuredData))
    : results.filter(item => (item.relevance || 0) >= 12);
  const sources = [...new Set(results.flatMap(item => item.sources || [item.source]).filter(Boolean))];
  const enrichedResults = await enrichRetailProductPages(results, query, fetcher);
  const ranked = sortResults(enrichedResults).slice(0, MAX_RESULTS);

  return json({
    ok: true,
    configured: true,
    query,
    queriesUsed,
    fetchedAt,
    results: ranked,
    source: sources.length === 1 ? sources[0] : "Búsqueda web",
    sources,
    providerBlocked: ranked.length === 0 && anyProviderBlocked,
    fallbackUsed: braveResults.length === 0,
    ...(braveError ? { note: "Brave no respondió; se conservaron los resultados disponibles de DuckDuckGo y Bing." } : {}),
    note: "Los resultados web son enlaces de descubrimiento. Los precios indexados pueden estar desactualizados; confirma el importe, vendedor, stock y envío en la tienda."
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
