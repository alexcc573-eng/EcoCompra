const base = String(process.argv[2] || process.env.ECOCOMPRA_PREVIEW_URL || "").replace(/\/+$/, "");
if (!base || !/^https:\/\//i.test(base)) {
  console.error("Falta la URL del preview de Cloudflare Pages.");
  process.exit(1);
}

async function getJson(path) {
  const response = await fetch(new URL(path, base), {
    headers: { Accept: "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(18_000)
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(path + " respondió HTTP " + response.status + ": " + JSON.stringify(payload).slice(0, 300));
  return payload;
}

const [status, stores, pocoWeb] = await Promise.all([
  getJson("/api/status"),
  getJson("/api/search-stores?q=audifonos"),
  getJson("/api/search-web?q=POCO%20X8%20Pro%20Max")
]);

if (status.ok !== true || status.services?.broadWebSearch !== true) {
  throw new Error("El servicio de búsqueda web no figura disponible en /api/status.");
}
if (stores.ok !== true || !Array.isArray(stores.stores)) {
  throw new Error("El proxy de tiendas no devolvió la estructura esperada.");
}
const rawStoreProducts = stores.stores.reduce((sum, store) => sum + (Array.isArray(store.products) ? store.products.length : 0), 0);
const storeResponded = stores.stores.some(store => !store.error);
console.log("Preview store diagnostics:", JSON.stringify(stores.stores.map(store => ({
  id: store.id,
  products: Array.isArray(store.products) ? store.products.length : 0,
  error: store.error || null,
  errorCode: store.errorCode || null
}))));
const pocoResults = Array.isArray(pocoWeb.results) ? pocoWeb.results : [];
const pocoMatches = pocoResults.filter(result => /poco\s*x8\s*pro\s*max/i.test(result.title || ""));
console.log("Preview POCO X8 Pro Max discovery:", JSON.stringify({
  source: pocoWeb.source,
  results: pocoResults.length,
  exactMatches: pocoMatches.length,
  enrichedPages: pocoMatches.filter(result => result.enrichedFromPage).length,
  pricedPages: pocoMatches.filter(result => result.currency === "PEN" && Number.isFinite(result.price) && result.price > 0).length,
  providerBlocked: pocoWeb.providerBlocked || false,
  sources: [...new Set(pocoResults.map(result => result.host).filter(Boolean))].slice(0, 8),
  matches: pocoMatches.slice(0, 5).map(result => ({
    host: result.host,
    title: result.title,
    price: result.price,
    currency: result.currency,
    priceSource: result.priceSource || null,
    enrichedFromPage: result.enrichedFromPage || false,
    url: result.url
  }))
}));
if (!storeResponded || rawStoreProducts === 0) {
  throw new Error("La búsqueda en tiendas no devolvió productos desde el preview.");
}
if (pocoWeb.ok !== true || !Array.isArray(pocoWeb.results)) {
  throw new Error("El descubrimiento web no devolvió la estructura esperada para POCO X8 Pro Max.");
}
for (const result of pocoResults) {
  const verifiedPagePrice = result.enrichedFromPage === true &&
    result.currency === "PEN" && Number.isFinite(result.price) && result.price > 0 &&
    typeof result.pageCheckedAt === "string";
  const structuredPrice = result.productStructuredData === true &&
    result.currency === "PEN" && Number.isFinite(result.price) && result.price > 0;
  if (!result.url || !result.title || (result.price !== null && !verifiedPagePrice && !structuredPrice)) {
    throw new Error("Un resultado web contiene precio sin datos estructurados o consulta de página verificable.");
  }
}
console.log("OK preview: /api/status indica búsqueda web activa.");
console.log("OK preview: tiendas directas devolvieron " + rawStoreProducts + " fichas brutas en " + stores.stores.length + " comercios.");
if (pocoWeb.providerBlocked) {
  console.warn("ADVERTENCIA: los buscadores limitaron temporalmente POCO X8 Pro Max; el endpoint siguió respondiendo sin inventar resultados.");
} else if (!pocoMatches.length) {
  console.warn("ADVERTENCIA: los buscadores no devolvieron una coincidencia exacta para POCO X8 Pro Max en esta ejecución.");
} else {
  console.log("OK preview: POCO X8 Pro Max devolvió " + pocoMatches.length + " coincidencias exactas.");
}
console.log("OK preview: la búsqueda web respeta la evidencia de precio; los límites de terceros no bloquean el despliegue.");
