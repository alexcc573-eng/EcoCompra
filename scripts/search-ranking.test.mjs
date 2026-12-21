import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const start = html.indexOf("const shoppingTraining = {");
const end = html.indexOf("\n\nfunction combineShoppingResults", start);
assert.ok(start >= 0 && end > start, "search ranking module must exist in index.html");

const sandbox = { Date, Set, Map, Math, Number, String, RegExp, Object, Array, JSON };
vm.runInNewContext(
  html.slice(start, end) + "\nglobalThis.rankShoppingProducts = rankShoppingProducts;",
  sandbox
);
const rank = sandbox.rankShoppingProducts;

function offer() {
  return {
    merchant: "Oechsle",
    seller: "Oechsle",
    amount: 1299,
    currency: "PEN",
    availability: "available",
    observedAt: new Date().toISOString(),
    source: "store_api",
    url: "https://www.oechsle.pe/producto"
  };
}

test("matches product title even when the user includes a generic category word", () => {
  const product = {
    id: "poco-x8",
    name: "POCO X8 Pro Max 256GB",
    brand: "POCO",
    model: "X8 Pro Max",
    category: "Celulares",
    selectedStorageGb: 256,
    specs: [],
    offers: [offer()],
    identifiers: { gtin: [] }
  };
  const results = rank("celular POCO X8 Pro Max 256 GB", [product], { requireMatch: true });
  assert.equal(results.length, 1);
  assert.equal(results[0].id, "poco-x8");
});

test("keeps a relevant brand match when the title omits a generic feature word", () => {
  const product = {
    id: "sony-wh1000xm4",
    name: "Sony WH-1000XM4",
    brand: "Sony",
    model: "WH-1000XM4",
    category: "Audio",
    specs: [],
    offers: [offer()],
    identifiers: { gtin: [] }
  };
  const results = rank("audífonos Sony bluetooth", [product], { requireMatch: true });
  assert.equal(results.length, 1);
});

test("does not return a different numeric model just because its brand matches", () => {
  const product = {
    id: "poco-x7",
    name: "POCO X7 Pro Max 256GB",
    brand: "POCO",
    model: "X7 Pro Max",
    category: "Celulares",
    selectedStorageGb: 256,
    specs: [],
    offers: [offer()],
    identifiers: { gtin: [] }
  };
  const results = rank("POCO X8 Pro Max 256 GB", [product], { requireMatch: true });
  assert.equal(results.length, 0);
});

test("excludes accessory listings from an exact device model search", () => {
  const product = {
    id: "case-iphone",
    name: "Funda protectora para iPhone 16 Pro Max",
    brand: "Genérica",
    model: "",
    category: "Accesorios",
    specs: [],
    offers: [offer()],
    identifiers: { gtin: [] }
  };
  const results = rank("iPhone 16 Pro Max", [product], { requireMatch: true });
  assert.equal(results.length, 0);
});

test("matches the exact POCO X8 Pro Max model and its storage variant", () => {
  const product = {
    id: "poco-x8-pro-max",
    name: "POCO X8 Pro Max Negro 12GB 512GB",
    brand: "POCO",
    model: "X8 Pro Max",
    category: "Celulares",
    selectedStorageGb: 512,
    specs: [{ key: "ram", value: 12, unit: "GB" }, { key: "storage", value: 512, unit: "GB" }],
    offers: [offer()],
    identifiers: { gtin: [] }
  };
  const results = rank("celular POCO X8 Pro Max 12GB 512GB", [product], { requireMatch: true });
  assert.equal(results.length, 1);
  assert.equal(results[0].id, "poco-x8-pro-max");
});

test("supports broad product categories beyond phones and audio", () => {
  const monitor = {
    id: "lg-monitor",
    name: "LG UltraGear 27 pulgadas",
    brand: "LG",
    model: "UltraGear 27",
    category: "Monitores",
    specs: [],
    offers: [offer()],
    identifiers: { gtin: [] }
  };
  const results = rank("monitor", [monitor], { requireMatch: true });
  assert.equal(results.length, 1);
  assert.equal(results[0].id, "lg-monitor");
});

test("allows a relevant product listing to appear when the retailer has no published price", () => {
  const product = {
    id: "poco-no-price",
    name: "POCO X8 Pro Max",
    brand: "POCO",
    model: "X8 Pro Max",
    category: "Celulares",
    specs: [],
    offers: [],
    identifiers: { gtin: [] }
  };
  const results = rank("POCO X8 Pro Max", [product], { requireMatch: true });
  assert.equal(results.length, 1);
});
