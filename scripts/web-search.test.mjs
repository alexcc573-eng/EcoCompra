import test from "node:test";
import assert from "node:assert/strict";
import { handleWebProductSearch } from "../functions/api/search-web.js";

function makeRequest(url, headers = {}) {
  return new Request(url, { method: "GET", headers });
}

function makeDb({ hourly = 0, daily = 0 } = {}) {
  const rows = [];
  return {
    rows,
    prepare(sql) {
      return {
        async first() { return { total: sql.includes("ip_hash") ? hourly : daily }; },
        bind(...values) {
          return {
            async first() { return { total: sql.includes("ip_hash") ? hourly : daily }; },
            async run() {
              if (sql.startsWith("INSERT")) {
                rows.push({ id: 9, values });
                return { meta: { last_row_id: 9, changes: 1 } };
              }
              if (sql.startsWith("UPDATE")) {
                rows.push({ update: values });
                return { meta: { changes: 1 } };
              }
              return { meta: { changes: 1 } };
            }
          };
        }
      };
    }
  };
}

const enabledEnv = () => ({
  WEB_SEARCH_ENABLED: "true",
  BRAVE_SEARCH_API_KEY: "test-brave-key",
  ECOCOMPRA_DB: makeDb()
});

test("searches the broader web and extracts only explicit PEN prices", async () => {
  let requested;
  const response = await handleWebProductSearch({
    request: makeRequest("https://ecocompra.test/api/search-web?q=POCO%20X8", {
      origin: "https://ecocompra.test",
      "cf-connecting-ip": "203.0.113.10"
    }),
    env: enabledEnv()
  }, async (url, options) => {
    requested = { url: new URL(url), options };
    return new Response(JSON.stringify({
      web: { results: [
        {
          title: "POCO X8 Pro Max 256GB",
          url: "https://shop.example.pe/poco-x8",
          description: "Precio publicado S/ 1,299",
          schemas: [{
            "@type": "Product",
            name: "POCO X8 Pro Max 256GB",
            brand: { "@type": "Brand", name: "POCO" },
            offers: { "@type": "Offer", price: "1299", priceCurrency: "PEN", availability: "https://schema.org/InStock" }
          }]
        },
        {
          title: "POCO X8 en tienda",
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

test("does not call Brave when the server owner has not enabled the service", async () => {
  let called = false;
  const response = await handleWebProductSearch({
    request: makeRequest("https://ecocompra.test/api/search-web?q=audifonos"),
    env: { ECOCOMPRA_DB: makeDb() }
  }, async () => { called = true; });
  const payload = await response.json();
  assert.equal(response.status, 503);
  assert.equal(payload.configured, false);
  assert.equal(called, false);
});

test("rejects cross-origin requests", async () => {
  const response = await handleWebProductSearch({
    request: makeRequest("https://ecocompra.test/api/search-web?q=audifonos", {
      origin: "https://attacker.example"
    }),
    env: enabledEnv()
  }, async () => new Response("{}"));
  assert.equal(response.status, 403);
});

test("applies per-IP hourly search limits before contacting Brave", async () => {
  let called = false;
  const env = enabledEnv();
  env.WEB_SEARCH_HOURLY_LIMIT = "2";
  env.ECOCOMPRA_DB = makeDb({ hourly: 2 });
  const response = await handleWebProductSearch({
    request: makeRequest("https://ecocompra.test/api/search-web?q=audifonos", {
      "cf-connecting-ip": "203.0.113.10"
    }),
    env
  }, async () => { called = true; });
  const payload = await response.json();
  assert.equal(response.status, 429);
  assert.equal(payload.code, "WEB_SEARCH_HOURLY_LIMIT");
  assert.equal(called, false);
});

test("rejects short and URL-shaped queries", async () => {
  let called = false;
  const env = enabledEnv();
  const short = await handleWebProductSearch({
    request: makeRequest("https://ecocompra.test/api/search-web?q=a"),
    env
  }, async () => { called = true; });
  const url = await handleWebProductSearch({
    request: makeRequest("https://ecocompra.test/api/search-web?q=https%3A%2F%2Fevil.example"),
    env
  }, async () => { called = true; });
  assert.equal(short.status, 400);
  assert.equal(url.status, 400);
  assert.equal(called, false);
});
