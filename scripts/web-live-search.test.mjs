import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const read = path => readFile(new URL(path, import.meta.url), "utf8");

test("web product search only displays current online results", async () => {
  const html = await read("../index.html");
  assert.match(html, /const appCatalog = \[\]/);
  assert.match(html, /let results = new Map\(\)/);
  assert.match(html, /const matches = \[\]/);
  assert.match(html, /liveOnly:true/);
  assert.match(html, /searchPublicStores\(corrected, \{ fetcher, serverProxy: !packagedAndroid/);
  assert.match(html, /searchMercadoLibre\(corrected, activeRequest\.signal\)/);
  assert.match(html, /sortLivePrice\(rankShoppingProducts/);
  assert.doesNotMatch(html, /Las referencias guardadas siguen disponibles/);
});

test("web product discovery enriches and integrates matching retailer pages into main results", async () => {
  const html = await read("../index.html");
  assert.match(html, /function webDiscoveryProducts\(payload, query\)/);
  assert.match(html, /const isExactRetailProduct = item =>/);
  assert.match(html, /tokensOf\(item\.url \|\| ""\)/);
  assert.match(html, /displayTitle = numeric\.length/);
  assert.match(html, /isExactRetailProduct\(item\)/);
  assert.match(html, /web_product_page/);
  assert.match(html, /enrichedFromPage/);
  assert.match(html, /sortLivePrice\(rankShoppingProducts/);
  assert.match(html, /relevance = \(b\?\.relevance \|\| 0\) - \(a\?\.relevance \|\| 0\)/);
  assert.match(html, /web-result-image/);
  assert.match(html, /\["web_product_page", "web_search_product"\]/);
  assert.match(html, /Xiaomi Oficial Perú/);
  assert.match(html, /https:\/\/www\.mi\.com\/pe\/product-list\/phone\//);
});

test("service worker never caches API responses or live price queries", async () => {
  const sw = await read("../sw.js");
  assert.match(sw, /url\.pathname\.startsWith\("\/api\/"\)/);
  assert.match(sw, /fetch\(request,\{cache:"no-store"\}\)/);
  assert.match(sw, /ecocompra-web-live-v0.20.0/);
});

test("store search adapter is live-only, no-store and has no D1 dependency", async () => {
  const stores = await read("../functions/api/search-stores.js");
  assert.match(stores, /"cache-control": "private, no-store, max-age=0"/);
  assert.match(stores, /wong/);
  assert.match(stores, /Promise\.all\(STORES\.map/);
  assert.doesNotMatch(stores, /ECOCOMPRA_DB|D1Database/);
});

test("legacy /apps/web route forwards to the current web application", async () => {
  const route = await read("../apps/web/index.html");
  assert.match(route, /location\.replace/);
  assert.match(route, /\.\.\/\.\.\/index\.html/);
});
