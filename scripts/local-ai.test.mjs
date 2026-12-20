import test from "node:test";
import assert from "node:assert/strict";
import { classifyLocalIntent, createLocalEcoAiReply, extractLocalPhotoQuery, extractLocalProductQuery } from "../android-app/src/local-ai.js";

test("classifies local purchase, environment and ISO requests", () => {
  assert.equal(classifyLocalIntent("¿Dónde comprar un POCO X8 Pro Max?"), "search");
  assert.equal(classifyLocalIntent("¿Qué impacto ambiental tiene?"), "environment");
  assert.equal(classifyLocalIntent("¿La marca tiene ISO 14001?"), "iso");
});

test("extracts a clean product query from natural Spanish", () => {
  assert.match(extractLocalProductQuery("¿Dónde puedo comprar el POCO X8 Pro Max, por favor?"), /POCO X8 Pro Max/i);
});

test("recommends only recent live PEN offers and never stale snapshots", () => {
  const now = Date.now();
  const product = { name: "POCO X8 Pro Max", offers: [
    { merchant: "Tienda actual", amount: 1299, currency: "PEN", source: "store_api", availability: "available", observedAt: new Date(now - 1000).toISOString() },
    { merchant: "Precio antiguo", amount: 999, currency: "PEN", source: "store_api", availability: "available", observedAt: new Date(now - 60 * 60 * 1000).toISOString() },
    { merchant: "Referencia", amount: 899, currency: "PEN", source: "public_snapshot", availability: "available", observedAt: new Date(now).toISOString() }
  ] };
  const reply = createLocalEcoAiReply("Busca POCO X8 Pro Max", [product]);
  assert.match(reply.text, /S\/\s?1,299/);
  assert.doesNotMatch(reply.text, /999|899/);
});

test("does not invent an EcoScore without product evidence", () => {
  const reply = createLocalEcoAiReply("Evalúa el EcoScore");
  assert.match(reply.text, /información insuficiente|informacion insuficiente|evidencia/i);
});

test("extracts brand and model from locally recognized text", () => {
  const result = extractLocalPhotoQuery("Xiaomi\nPOCO X8 Pro Max\n256 GB\nMade in China", []);
  assert.equal(result.brand, "Xiaomi");
  assert.match(result.query, /Xiaomi.*POCO X8 Pro Max/i);
});
