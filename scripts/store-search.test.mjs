import test from "node:test";
import assert from "node:assert/strict";
import { handleStoreSearch, onRequestOptions } from "../functions/api/search-stores.js";

function request(url, headers = {}) {
  return new Request(url, { method: "GET", headers });
}

test("searches the six approved Peruvian storefront APIs server-side without D1", async () => {
  const requested = [];
  const response = await handleStoreSearch({
    request: request("https://ecocompra.test/api/search-stores?q=POCO%20X8", {
      origin: "https://ecocompra.test"
    }),
    env: {}
  }, async (url, options) => {
    requested.push({ url: new URL(url), options });
    return new Response(JSON.stringify([{ productName: "POCO X8 Pro Max", items: [] }]), {
      status: 200,
      headers: { "content-type": "application/json" }
    });
  });

  const payload = await response.json();
  assert.equal(response.status, 200);
  assert.equal(payload.ok, true);
  assert.equal(payload.stores.length, 6);
  assert.equal(payload.stores.every(store => store.products.length === 1), true);
  assert.equal(requested.length, 6);
  assert.equal(requested[0].url.searchParams.get("ft"), "POCO X8");
  assert.equal(requested[0].url.searchParams.get("_to"), "23");
  assert.equal(requested[0].url.hostname, "www.promart.pe");
  assert.equal(requested.every(item => item.options.redirect === "follow"), true);
  assert.equal(requested.every(item => item.options.headers["Accept-Language"] === "es-PE,es;q=0.9,en;q=0.7"), true);
  assert.equal(requested.every(item => item.options.headers["User-Agent"].includes("Chrome/131.0.0.0")), true);
});

test("expands natural-language queries and merges additional retailer matches", async () => {
  const requested = [];
  const response = await handleStoreSearch({
    request: request("https://ecocompra.test/api/search-stores?q=quiero%20comprar%20audifonos%20Sony%20WH-1000XM4")
  }, async url => {
    const parsed = new URL(url);
    const query = parsed.searchParams.get("ft");
    requested.push({ host: parsed.hostname, query, to: parsed.searchParams.get("_to") });
    const slug = query.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    return new Response(JSON.stringify([{
      productId: parsed.hostname + "-" + slug,
      productName: "Sony WH-1000XM4 " + slug,
      productReference: slug,
      link: "/" + slug + "/p",
      items: []
    }]), { status: 200, headers: { "content-type": "application/json" } });
  });
  const payload = await response.json();
  assert.equal(response.status, 200);
  assert.equal(payload.ok, true);
  assert.equal(payload.stores.length, 6);
  assert.equal(payload.stores.every(store => store.products.length === 4), true);
  assert.equal(payload.stores.every(store => store.queriesUsed.length === 4), true);
  assert.equal(requested.length, 24);
  assert.equal(requested.some(row => row.query === "audifonos Sony WH-1000XM4"), true);
  assert.equal(requested.some(row => row.query === "auriculares Sony WH-1000XM4"), true);
  assert.equal(requested.every(row => row.to === "23"), true);
});

test("searches model anchors when the exact POCO X8 Pro Max query is sparse", async () => {
  const requested = [];
  const response = await handleStoreSearch({
    request: request("https://ecocompra.test/api/search-stores?q=POCO%20X8%20Pro%20Max")
  }, async url => {
    const parsed = new URL(url);
    const query = parsed.searchParams.get("ft");
    requested.push({ host: parsed.hostname, query });
    const rows = query === "POCO X8"
      ? [{ productName: "POCO X8 Pro Max 12GB 512GB", productReference: parsed.hostname + "-512", link: "/poco-x8-pro-max-512/p" }]
      : query === "X8 Pro Max"
        ? [{ productName: "POCO X8 Pro Max 12GB 256GB", productReference: parsed.hostname + "-256", link: "/poco-x8-pro-max-256/p" }]
        : [];
    return new Response(JSON.stringify(rows), { status: 200, headers: { "content-type": "application/json" } });
  });
  const payload = await response.json();
  assert.equal(response.status, 200);
  assert.equal(payload.stores.length, 6);
  assert.equal(payload.stores.every(store => store.products.length >= 1), true);
  assert.equal(payload.stores.every(store => store.queriesUsed.includes("POCO X8")), true);
  assert.equal(payload.stores.every(store => store.queriesUsed.includes("X8 Pro Max")), true);
  assert.equal(requested.length, 18);
  assert.equal(requested.some(row => row.query === "POCO X8"), true);
  assert.equal(requested.some(row => row.query === "X8 Pro Max"), true);
});

test("uses exact EAN lookup for numeric product codes", async () => {
  let query;
  const response = await handleStoreSearch({
    request: request("https://ecocompra.test/api/search-stores?q=7501234567890")
  }, async url => {
    query = new URL(url);
    return new Response("[]", { status: 200 });
  });
  assert.equal(response.status, 200);
  assert.equal(query.searchParams.get("fq"), "alternateIds_Ean:7501234567890");
});

test("returns partial results when one retailer fails", async () => {
  const response = await handleStoreSearch({
    request: request("https://ecocompra.test/api/search-stores?q=audifonos")
  }, async url => {
    if (new URL(url).hostname === "www.oechsle.pe") throw new Error("upstream offline");
    return new Response("[]", { status: 200 });
  });
  const payload = await response.json();
  assert.equal(response.status, 200);
  assert.equal(payload.stores.filter(store => !store.error).length, 5);
  assert.equal(payload.stores.find(store => store.id === "oechsle").error !== undefined, true);
});

test("rejects cross-origin requests outside the allowlist", async () => {
  let called = false;
  const response = await handleStoreSearch({
    request: request("https://ecocompra.test/api/search-stores?q=audifonos", {
      origin: "https://attacker.example"
    })
  }, async () => { called = true; return new Response("[]"); });
  assert.equal(response.status, 403);
  assert.equal(called, false);
});

test("honors an optional Cloudflare rate-limiter binding without D1", async () => {
  let called = false;
  const response = await handleStoreSearch({
    request: request("https://ecocompra.test/api/search-stores?q=audifonos", {
      "cf-connecting-ip": "203.0.113.10"
    }),
    env: {
      STORE_SEARCH_LIMITER: {
        async limit({ key }) {
          assert.equal(key, "203.0.113.10");
          return { success: false };
        }
      }
    }
  }, async () => { called = true; return new Response("[]"); });
  const payload = await response.json();
  assert.equal(response.status, 429);
  assert.equal(payload.code, "STORE_SEARCH_RATE_LIMITED");
  assert.equal(called, false);
});

test("allows Capacitor Android and answers its CORS preflight", async () => {
  const response = await handleStoreSearch({
    request: request("https://ecocompra.test/api/search-stores?q=audifonos", {
      origin: "https://appassets.androidplatform.net"
    })
  }, async () => new Response("[]", { status: 200 }));
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("Access-Control-Allow-Origin"), "https://appassets.androidplatform.net");

  const preflight = await onRequestOptions({
    request: new Request("https://ecocompra.test/api/search-stores", {
      method: "OPTIONS",
      headers: { origin: "https://appassets.androidplatform.net" }
    }),
    env: {}
  });
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get("Access-Control-Allow-Origin"), "https://appassets.androidplatform.net");
});

test("rejects short, URL-shaped and HTML queries before contacting retailers", async () => {
  let called = false;
  const short = await handleStoreSearch({ request: request("https://ecocompra.test/api/search-stores?q=a") }, async () => { called = true; });
  const url = await handleStoreSearch({ request: request("https://ecocompra.test/api/search-stores?q=https%3A%2F%2Fattacker.example") }, async () => { called = true; });
  const html = await handleStoreSearch({ request: request("https://ecocompra.test/api/search-stores?q=%3Cscript%3E") }, async () => { called = true; });
  assert.equal(short.status, 400);
  assert.equal(url.status, 400);
  assert.equal(html.status, 400);
  assert.equal(called, false);
});
