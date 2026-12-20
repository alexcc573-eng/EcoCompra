import test from "node:test";
import assert from "node:assert/strict";
import { handleStoreSearch } from "../functions/api/search-stores.js";

function request(url, headers = {}) {
  return new Request(url, { method: "GET", headers });
}

test("searches the five approved Peruvian storefront APIs server-side", async () => {
  const requested = [];
  const response = await handleStoreSearch({
    request: request("https://ecocompra.test/api/search-stores?q=POCO%20X8", {
      origin: "https://ecocompra.test"
    })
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
  assert.equal(payload.stores.length, 5);
  assert.equal(payload.stores.every(store => store.products.length === 1), true);
  assert.equal(requested.length, 5);
  assert.equal(requested[0].url.searchParams.get("ft"), "POCO X8");
  assert.equal(requested[0].url.hostname, "www.promart.pe");
  assert.equal(requested.every(item => item.options.redirect === "error"), true);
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
  assert.equal(payload.stores.filter(store => !store.error).length, 4);
  assert.equal(payload.stores.find(store => store.id === "oechsle").error !== undefined, true);
  assert.equal(payload.issues.length, 0);
});

test("rejects cross-origin requests", async () => {
  let called = false;
  const response = await handleStoreSearch({
    request: request("https://ecocompra.test/api/search-stores?q=audifonos", {
      origin: "https://attacker.example"
    })
  }, async () => { called = true; return new Response("[]"); });
  assert.equal(response.status, 403);
  assert.equal(called, false);
});

test("rejects short or URL-shaped queries before contacting retailers", async () => {
  let called = false;
  const short = await handleStoreSearch({
    request: request("https://ecocompra.test/api/search-stores?q=a")
  }, async () => { called = true; return new Response("[]"); });
  const url = await handleStoreSearch({
    request: request("https://ecocompra.test/api/search-stores?q=https%3A%2F%2Fattacker.example")
  }, async () => { called = true; return new Response("[]"); });
  assert.equal(short.status, 400);
  assert.equal(url.status, 400);
  assert.equal(called, false);
});
