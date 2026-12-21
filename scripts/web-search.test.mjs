import test from "node:test";
import assert from "node:assert/strict";
import { handleWebProductSearch, onRequestOptions } from "../functions/api/search-web.js";

function request(url, headers = {}) {
  return new Request(url, { method: "GET", headers });
}

const enabledEnv = () => ({
  WEB_SEARCH_ENABLED: "true",
  BRAVE_SEARCH_API_KEY: "test-brave-key"
});

const ddgHtml = `
<div class="result results_links results_links_deep web-result">
  <h2 class="result__title"><a class="result__a" href="https://www.falabella.com.pe/p/poco-x8">POCO X8 Pro Max 256GB</a></h2>
  <a class="result__snippet">Encuentra el celular y revisa precio, vendedor y disponibilidad.</a>
</div>
<div class="result results_links results_links_deep web-result">
  <h2 class="result__title"><a class="result__a" href="https://www.promart.pe/audifonos">Audífonos en Promart</a></h2>
  <a class="result__snippet">Consulta modelos disponibles en la tienda.</a>
</div>`;

test("prefers Brave when configured and extracts only explicit PEN prices", async () => {
  let braveRequest;
  const response = await handleWebProductSearch({
    request: request("https://ecocompra.test/api/search-web?q=POCO%20X8", {
      origin: "https://ecocompra.test"
    }),
    env: enabledEnv()
  }, async (url, options) => {
    if (url.startsWith("https://api.search.brave.com/")) braveRequest = { url: new URL(url), options };
    if (!url.startsWith("https://api.search.brave.com/")) return new Response("<html><body>Sin resultados</body></html>", { status: 200 });
    return new Response(JSON.stringify({
      web: { results: [
        {
          title: "POCO X8 Pro Max 256GB",
          url: "https://shop.example.pe/poco-x8",
          description: "Precio publicado",
          schemas: [{
            "@type": "Product",
            name: "POCO X8 Pro Max 256GB",
            brand: { "@type": "Brand", name: "POCO" },
            offers: { "@type": "Offer", price: "1299", priceCurrency: "PEN", availability: "https://schema.org/InStock" }
          }]
        },
        {
          title: "POCO X8 en Falabella",
          url: "https://www.falabella.com.pe/producto/poco-x8",
          description: "Precio por confirmar"
        },
        {
          title: "Artículo de noticias",
          url: "https://news.example.pe/poco-x8-noticias",
          description: "Noticias del modelo"
        }
      ]}
    }), { status: 200, headers: { "content-type": "application/json" } });
  });

  const payload = await response.json();
  assert.equal(response.status, 200);
  assert.equal(payload.ok, true);
  assert.equal(payload.source, "Brave Search");
  assert.equal(payload.results.length, 2);
  const structured = payload.results.find(item => item.productStructuredData);
  const unpriced = payload.results.find(item => item.title === "POCO X8 en Falabella");
  assert.equal(structured.price, 1299);
  assert.equal(structured.currency, "PEN");
  assert.equal(unpriced.price, null);
  assert.equal(braveRequest.url.searchParams.get("country"), "PE");
  assert.equal(braveRequest.url.searchParams.get("search_lang"), "es");
  assert.equal(braveRequest.url.searchParams.get("count"), "20");
  assert.equal(braveRequest.options.headers["X-Subscription-Token"], "test-brave-key");
  assert.equal(braveRequest.options.redirect, "follow");
});

test("uses DuckDuckGo automatically when Brave is not configured", async () => {
  let ddgRequest;
  const response = await handleWebProductSearch({
    request: request("https://ecocompra.test/api/search-web?q=POCO%20X8")
  }, async (url, options) => {
    if (url.startsWith("https://html.duckduckgo.com/html/")) ddgRequest = { url, options };
    if (url.startsWith("https://www.bing.com/search")) return new Response("<html><body>Sin resultados</body></html>", { status: 200 });
    return new Response(ddgHtml, { status: 200, headers: { "content-type": "text/html" } });
  });

  const payload = await response.json();
  assert.equal(response.status, 200);
  assert.equal(payload.ok, true);
  assert.equal(payload.configured, true);
  assert.equal(payload.source, "DuckDuckGo");
  assert.equal(payload.fallbackUsed, true);
  assert.equal(payload.results.length, 1);
  assert.equal(payload.results[0].title, "POCO X8 Pro Max 256GB");
  assert.equal(payload.results[0].host, "falabella.com.pe");
  assert.equal(payload.results[0].description, "Encuentra el celular y revisa precio, vendedor y disponibilidad.");
  assert.equal(payload.results[0].price, null);
  assert.equal(payload.results[0].currency, null);
  const requestedUrl = new URL(ddgRequest.url);
  assert.equal(requestedUrl.origin, "https://html.duckduckgo.com");
  assert.equal(requestedUrl.pathname, "/html/");
  assert.equal(requestedUrl.searchParams.get("q"), "POCO X8 comprar precio Perú");
  assert.equal(ddgRequest.options.method, "GET");
  assert.equal(ddgRequest.options.headers["Accept-Language"], "es-PE,es;q=0.9,en;q=0.7");
});

test("falls back to DuckDuckGo Lite when the HTML endpoint presents a bot challenge", async () => {
  const response = await handleWebProductSearch({
    request: request("https://ecocompra.test/api/search-web?q=audifonos")
  }, async (url) => {
    if (url.startsWith("https://html.duckduckgo.com/html/")) {
      return new Response('<div class="anomaly-modal">Bots use DuckDuckGo too</div>', { status: 200 });
    }
    return new Response(`
      <table>
        <tr><td><a class="result-link" href="https://www.coolbox.pe/audifonos">Audífonos Coolbox</a></td></tr>
        <tr><td class="result-snippet">Revisa modelos y precios en la tienda.</td></tr>
      </table>`, { status: 200 });
  });

  const payload = await response.json();
  assert.equal(response.status, 200);
  assert.equal(payload.source, "DuckDuckGo");
  assert.equal(payload.providerBlocked, false);
  assert.equal(payload.results.length, 1);
  assert.equal(payload.results[0].title, "Audífonos Coolbox");
  assert.equal(payload.results[0].description, "Revisa modelos y precios en la tienda.");
});

test("falls back to Bing when DuckDuckGo returns no parseable results", async () => {
  const bingHtml = `
    <ol id="b_results">
      <li class="b_algo">
        <h2><a href="https://www.oechsle.pe/producto/poco-x8">POCO X8 Pro Max en Oechsle</a></h2>
        <div class="b_caption"><p>Consulta el producto y confirma el precio en la tienda.</p></div>
      </li>
    </ol>`;
  const response = await handleWebProductSearch({
    request: request("https://ecocompra.test/api/search-web?q=POCO%20X8")
  }, async url => {
    if (url.startsWith("https://www.bing.com/search")) {
      return new Response(bingHtml, { status: 200, headers: { "content-type": "text/html" } });
    }
    return new Response("<html><body>Sin resultados</body></html>", { status: 200 });
  });

  const payload = await response.json();
  assert.equal(response.status, 200);
  assert.equal(payload.source, "Bing");
  assert.equal(payload.results.length, 1);
  assert.equal(payload.results[0].title, "POCO X8 Pro Max en Oechsle");
  assert.equal(payload.results[0].price, null);
});

test("aggregates partial results from DuckDuckGo and Bing instead of stopping at the first engine", async () => {
  const bingHtml = "<ol id=\"b_results\"><li class=\"b_algo\"><h2><a href=\"https://www.oechsle.pe/poco-x8\">POCO X8 en Oechsle</a></h2><div><p>Consulta la publicación en la tienda.</p></div></li></ol>";
  const response = await handleWebProductSearch({
    request: request("https://ecocompra.test/api/search-web?q=POCO%20X8")
  }, async url => {
    if (url.startsWith("https://html.duckduckgo.com/html/")) return new Response(ddgHtml, { status: 200, headers: { "content-type": "text/html" } });
    if (url.startsWith("https://www.bing.com/search")) return new Response(bingHtml, { status: 200, headers: { "content-type": "text/html" } });
    return new Response("Forbidden", { status: 403 });
  });
  const payload = await response.json();
  assert.equal(response.status, 200);
  assert.equal(payload.results.length, 2);
  assert.equal(payload.sources.includes("DuckDuckGo"), true);
  assert.equal(payload.sources.includes("Bing"), true);
  assert.equal(payload.results.some(item => item.source === "Bing"), true);
});

test("expands natural-language product queries into concise and synonymous searches", async () => {
  const queries = [];
  const response = await handleWebProductSearch({
    request: request("https://ecocompra.test/api/search-web?q=quiero%20comprar%20laptop%20Lenovo%20ThinkPad%20E14")
  }, async url => {
    if (url.startsWith("https://html.duckduckgo.com/html/")) {
      queries.push(new URL(url).searchParams.get("q"));
      return new Response(ddgHtml, { status: 200, headers: { "content-type": "text/html" } });
    }
    return new Response("<html><body>Sin resultados</body></html>", { status: 200 });
  });
  const payload = await response.json();
  assert.equal(response.status, 200);
  assert.equal(payload.queriesUsed.length, 8);
  assert.equal(queries.some(value => value.includes("laptop Lenovo ThinkPad E14")), true);
  assert.equal(queries.some(value => value.includes("notebook Lenovo ThinkPad E14")), true);
  assert.equal(queries.some(value => value.includes("Lenovo E14")), true);
});
test("enriches a matching Falabella product page with its published PEN price and image", async () => {
  const productUrl = "https://www.falabella.com.pe/falabella-pe/product/153550184/poco-x8-pro-max-negro-12-gb-512-gb/153550185";
  const productPage = '<html><head><title>POCO X8 Pro Max Negro 12 GB + 512 GB | Falabella</title>' +
    '<meta property="og:title" content="POCO X8 Pro Max Negro 12 GB + 512 GB">' +
    '<meta property="og:description" content="Vendido por Xiaomi tienda oficial.">' +
    '<meta property="og:image" content="https://media.falabella.com.pe/poco-x8.jpg">' +
    '<script type="application/ld+json">' +
    '{"@context":"https://schema.org","@type":"Product","name":"POCO X8 Pro Max Negro 12 GB + 512 GB","brand":{"@type":"Brand","name":"Xiaomi"},"model":"POCO X8 Pro Max","image":"https://media.falabella.com.pe/poco-x8.jpg","offers":{"@type":"Offer","price":"2199","priceCurrency":"PEN","availability":"https://schema.org/InStock"}}' +
    '</script></head><body>Producto POCO X8 Pro Max</body></html>';
  const searchHtml = '<div class="result results_links results_links_deep web-result">' +
    '<h2 class="result__title"><a class="result__a" href="' + productUrl + '">POCO X8 Pro Max 12 GB 512 GB en Falabella</a></h2>' +
    '<a class="result__snippet">Vendido por Xiaomi tienda oficial.</a></div>';
  const response = await handleWebProductSearch({
    request: request("https://ecocompra.test/api/search-web?q=POCO%20X8%20Pro%20Max")
  }, async url => {
    if (url.startsWith("https://html.duckduckgo.com/html/")) return new Response(searchHtml, { status: 200, headers: { "content-type": "text/html" } });
    if (url.startsWith("https://www.bing.com/search")) return new Response("<html><body>Sin resultados</body></html>", { status: 200 });
    if (url.startsWith(productUrl)) return new Response(productPage, { status: 200, headers: { "content-type": "text/html" } });
    return new Response("<html><body>Sin resultados</body></html>", { status: 200 });
  });
  const payload = await response.json();
  const product = payload.results.find(item => item.url.startsWith(productUrl));
  assert.equal(response.status, 200);
  assert.equal(Boolean(product), true);
  assert.equal(product.title, "POCO X8 Pro Max Negro 12 GB + 512 GB");
  assert.equal(product.brand, "Xiaomi");
  assert.equal(product.model, "POCO X8 Pro Max");
  assert.equal(product.price, 2199);
  assert.equal(product.currency, "PEN");
  assert.equal(product.productStructuredData, true);
  assert.equal(product.enrichedFromPage, true);
  assert.equal(product.image, "https://media.falabella.com.pe/poco-x8.jpg");
});

test("extracts an explicitly displayed PEN price from a live retailer product page without JSON-LD", async () => {
  const productUrl = "https://www.falabella.com.pe/falabella-pe/product/153550184/poco-x8-pro-max-negro-12-gb-512-gb/153550185";
  const searchHtml = '<li class="result"><h2><a class="result__a" href="' + productUrl + '">POCO X8 Pro Max Negro 12 GB + 512 GB en Falabella</a></h2><a class="result__snippet">Vendido por Xiaomi tienda oficial.</a></li>';
  const productPage = '<html><head><title>POCO X8 Pro Max Negro 12 GB + 512 GB | Falabella</title></head><body>' +
    '<h1>POCO X8 Pro Max Negro 12 GB + 512 GB</h1><p>Vendido por Xiaomi tienda oficial</p>' +
    '<div>1. S/ 2,199</div><div>2. S/ 2,299</div><div>3. S/ 2,999</div></body></html>';
  const response = await handleWebProductSearch({
    request: request("https://ecocompra.test/api/search-web?q=POCO%20X8%20Pro%20Max")
  }, async url => {
    if (url.startsWith("https://html.duckduckgo.com/html/")) return new Response(searchHtml, { status: 200 });
    if (url.startsWith("https://www.bing.com/search")) return new Response("<html></html>", { status: 200 });
    if (url.startsWith(productUrl)) return new Response(productPage, { status: 200 });
    return new Response("<html></html>", { status: 200 });
  });
  const payload = await response.json();
  const product = payload.results.find(item => item.url.startsWith(productUrl));
  assert.equal(Boolean(product), true);
  assert.equal(product.price, 2199);
  assert.equal(product.currency, "PEN");
  assert.equal(product.priceSource, "visible_product_page");
  assert.equal(product.seller, "Xiaomi tienda oficial");
  assert.equal(product.enrichedFromPage, true);
});
test("keeps an exact model result when the retailer URL contains the model but the search title is generic", async () => {
  const productUrl = "https://www.mi.com/pe/product/poco-x8-pro-max/buy/";
  const searchHtml = '<div class="result"><h2><a class="result__a" href="' + productUrl + '">Xiaomi Perú</a></h2><a class="result__snippet">Tienda oficial de smartphones.</a></div>';
  const productPage = '<html><head><title>POCO X8 Pro Max | Xiaomi Perú</title><meta property="og:title" content="POCO X8 Pro Max | Xiaomi Perú"></head><body>Ficha oficial POCO X8 Pro Max</body></html>';
  const response = await handleWebProductSearch({
    request: request("https://ecocompra.test/api/search-web?q=POCO%20X8%20Pro%20Max")
  }, async url => {
    if (url.startsWith("https://html.duckduckgo.com/html/")) return new Response(searchHtml, { status: 200 });
    if (url.startsWith("https://www.bing.com/search")) return new Response("<html></html>", { status: 200 });
    if (url.startsWith(productUrl)) return new Response(productPage, { status: 200 });
    return new Response("<html></html>", { status: 200 });
  });
  const payload = await response.json();
  const product = payload.results.find(item => item.url === productUrl);
  assert.equal(Boolean(product), true);
  assert.equal(product.title, "POCO X8 Pro Max | Xiaomi Perú");
  assert.equal(product.enrichedFromPage, true);
  assert.equal(product.price, null);
});
test("keeps the original search title when a retailer page has no readable product metadata", async () => {
  const productUrl = "https://www.falabella.com.pe/falabella-pe/product/153550184/poco-x8-pro-max";
  const searchHtml = '<div class="result"><h2><a class="result__a" href="' + productUrl + '">POCO X8 Pro Max en Falabella</a></h2><a class="result__snippet">Publicación disponible.</a></div>';
  const response = await handleWebProductSearch({
    request: request("https://ecocompra.test/api/search-web?q=POCO%20X8%20Pro%20Max")
  }, async url => {
    if (url.startsWith("https://html.duckduckgo.com/html/")) return new Response(searchHtml, { status: 200 });
    if (url.startsWith("https://www.bing.com/search")) return new Response("<html></html>", { status: 200 });
    if (url.startsWith(productUrl)) return new Response("<html><body>Contenido no estructurado</body></html>", { status: 200 });
    return new Response("<html></html>", { status: 200 });
  });
  const payload = await response.json();
  assert.equal(payload.results[0].title, "POCO X8 Pro Max en Falabella");
  assert.equal(payload.results[0].price, null);
});
test("targets Xiaomi and Falabella when general search misses the exact POCO X8 Pro Max model", async () => {
  const xiaomiUrl = "https://www.mi.com/pe/product/poco-x8-pro-max/";
  const falabellaUrl = "https://www.falabella.com.pe/falabella-pe/product/153550184/poco-x8-pro-max-negro-12-gb-512-gb/153550185";
  const xiaomiPage = '<html><head><title>POCO X8 Pro Max | Xiaomi Perú</title><script type="application/ld+json">' +
    '{"@type":"Product","name":"POCO X8 Pro Max","brand":{"name":"POCO"},"model":"POCO X8 Pro Max","image":"https://i02.appmifile.com/poco-x8.jpg","offers":{"price":"2099","priceCurrency":"PEN","availability":"https://schema.org/InStock"}}' +
    '</script></head><body>POCO X8 Pro Max</body></html>';
  const falabellaPage = '<html><head><title>POCO X8 Pro Max Negro 12 GB + 512 GB | Falabella</title><script type="application/ld+json">' +
    '{"@type":"Product","name":"POCO X8 Pro Max Negro 12 GB + 512 GB","brand":{"name":"Xiaomi"},"model":"POCO X8 Pro Max","image":"https://media.falabella.com.pe/poco-x8.jpg","offers":{"price":"2199","priceCurrency":"PEN"}}' +
    '</script></head><body>POCO X8 Pro Max</body></html>';
  const targetedQueries = [];
  const response = await handleWebProductSearch({
    request: request("https://ecocompra.test/api/search-web?q=POCO%20X8%20Pro%20Max")
  }, async url => {
    if (url.startsWith("https://html.duckduckgo.com/") || url.startsWith("https://lite.duckduckgo.com/")) return new Response("<html></html>", { status: 200 });
    if (url.startsWith("https://www.bing.com/search")) {
      const q = new URL(url).searchParams.get("q") || "";
      if (q.includes("site:mi.com/pe")) {
        targetedQueries.push(q);
        return new Response('<ol><li class="b_algo"><h2><a href="' + xiaomiUrl + '">POCO X8 Pro Max | Xiaomi Perú</a></h2><div><p>Ficha oficial del producto.</p></div></li></ol>', { status: 200 });
      }
      if (q.includes("site:falabella.com.pe")) {
        targetedQueries.push(q);
        return new Response('<ol><li class="b_algo"><h2><a href="' + falabellaUrl + '">POCO X8 Pro Max Negro 12 GB 512 GB en Falabella</a></h2><div><p>Vendido por Xiaomi tienda oficial.</p></div></li></ol>', { status: 200 });
      }
      if (q.includes("site:mercadolibre.com.pe")) targetedQueries.push(q);
      return new Response("<html></html>", { status: 200 });
    }
    if (url.startsWith(xiaomiUrl)) return new Response(xiaomiPage, { status: 200 });
    if (url.startsWith(falabellaUrl)) return new Response(falabellaPage, { status: 200 });
    return new Response("<html></html>", { status: 200 });
  });
  const payload = await response.json();
  const exact = payload.results.filter(item => /poco\s*x8\s*pro\s*max/i.test(item.title || ""));
  assert.equal(response.status, 200);
  assert.equal(targetedQueries.some(value => value.includes("site:mi.com/pe")), true);
  assert.equal(targetedQueries.some(value => value.includes("site:falabella.com.pe")), true);
  assert.equal(exact.length, 2);
  assert.equal(exact.some(item => item.host === "mi.com" && item.price === 2099 && item.currency === "PEN"), true);
  assert.equal(exact.some(item => item.host === "falabella.com.pe" && item.price === 2199 && item.currency === "PEN"), true);
  assert.equal(exact.every(item => item.enrichedFromPage && item.productStructuredData), true);
});
test("returns a transparent empty result when DuckDuckGo blocks both public endpoints", async () => {
  const response = await handleWebProductSearch({
    request: request("https://ecocompra.test/api/search-web?q=audifonos")
  }, async () => new Response("Forbidden", { status: 403 }));
  const payload = await response.json();
  assert.equal(response.status, 200);
  assert.equal(payload.ok, true);
  assert.equal(payload.providerBlocked, true);
  assert.deepEqual(payload.results, []);
});

test("can disable broad discovery explicitly without calling a provider", async () => {
  let called = false;
  const response = await handleWebProductSearch({
    request: request("https://ecocompra.test/api/search-web?q=audifonos"),
    env: { WEB_SEARCH_ENABLED: "false" }
  }, async () => { called = true; });
  const payload = await response.json();
  assert.equal(response.status, 503);
  assert.equal(payload.configured, false);
  assert.equal(called, false);
});

test("rejects cross-origin requests outside the allowlist", async () => {
  const response = await handleWebProductSearch({
    request: request("https://ecocompra.test/api/search-web?q=audifonos", {
      origin: "https://attacker.example"
    }),
    env: enabledEnv()
  }, async () => new Response("{}", { status: 200 }));
  assert.equal(response.status, 403);
});

test("honors an optional Cloudflare rate-limiter binding", async () => {
  let called = false;
  const response = await handleWebProductSearch({
    request: request("https://ecocompra.test/api/search-web?q=audifonos", {
      "cf-connecting-ip": "203.0.113.10"
    }),
    env: { WEB_SEARCH_LIMITER: { async limit({ key }) { assert.equal(key, "203.0.113.10"); return { success: false }; } } }
  }, async () => { called = true; });
  const payload = await response.json();
  assert.equal(response.status, 429);
  assert.equal(payload.code, "WEB_SEARCH_RATE_LIMITED");
  assert.equal(called, false);
});

test("allows Capacitor Android and answers its CORS preflight", async () => {
  const response = await handleWebProductSearch({
    request: request("https://ecocompra.test/api/search-web?q=audifonos", {
      origin: "https://appassets.androidplatform.net"
    }),
    env: enabledEnv()
  }, async () => new Response(JSON.stringify({ web: { results: [] } }), { status: 200 }));
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("Access-Control-Allow-Origin"), "https://appassets.androidplatform.net");

  const preflight = await onRequestOptions({
    request: new Request("https://ecocompra.test/api/search-web", {
      method: "OPTIONS",
      headers: { origin: "https://appassets.androidplatform.net" }
    }),
    env: {}
  });
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get("Access-Control-Allow-Origin"), "https://appassets.androidplatform.net");
});

test("rejects invalid search queries before calling a provider", async () => {
  let called = false;
  const short = await handleWebProductSearch({
    request: request("https://ecocompra.test/api/search-web?q=a"),
    env: enabledEnv()
  }, async () => { called = true; });
  const url = await handleWebProductSearch({
    request: request("https://ecocompra.test/api/search-web?q=https%3A%2F%2Fevil.example"),
    env: enabledEnv()
  }, async () => { called = true; });
  assert.equal(short.status, 400);
  assert.equal(url.status, 400);
  assert.equal(called, false);
});
