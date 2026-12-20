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

test("searches the broader web and extracts only explicit PEN prices without D1", async () => {
  let requested;
  const response = await handleWebProductSearch({
    request: request("https://ecocompra.test/api/search-web?q=POCO%20X8", {
      origin: "https://ecocompra.test"
    }),
    env: enabledEnv()
  }, async (url, options) => {
    requested = { url: new URL(url), options };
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
  assert.equal(payload.results.length, 2);
  assert.equal(payload.results[0].price, 1299);
  assert.equal(payload.results[0].currency, "PEN");
  assert.equal(payload.results[0].productStructuredData, true);
  assert.equal(payload.results[1].price, null);
  assert.equal(requested.url.searchParams.get("country"), "PE");
  assert.equal(requested.url.searchParams.get("search_lang"), "es");
  assert.equal(requested.options.headers["X-Subscription-Token"], "test-brave-key");
});

test("returns a transparent not-configured response when Brave is not enabled", async () => {
  let called = false;
  const response = await handleWebProductSearch({
    request: request("https://ecocompra.test/api/search-web?q=audifonos"),
    env: {}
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
    env: { ...enabledEnv(), WEB_SEARCH_LIMITER: { async limit({ key }) { assert.equal(key, "203.0.113.10"); return { success: false }; } } }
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

test("rejects invalid search queries before calling Brave", async () => {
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
