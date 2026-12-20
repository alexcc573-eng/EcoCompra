import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = path => readFile(new URL(path, import.meta.url), "utf8");

test("Android bundle has no EcoCompra API-server URL or API-base injection", async () => {
  const bridge = await read("../android-app/src/mobile-bridge.js");
  const prepare = await read("../android-app/scripts/prepare-web.mjs");
  assert.match(bridge, /CapacitorHttp\.request/);
  assert.match(bridge, /ECOCOMPRA_HTTP_FETCH/);\n  const plugin = await read("../android-app/native/EcoRetailPlugin.java");\n  assert.match(plugin, /HttpURLConnection/);\n  assert.match(plugin, /api\\.mercadolibre\\.com/);\n  assert.match(plugin, /www\\.promart\\.pe/);
  assert.doesNotMatch(bridge, /ecocompra\.pages\.dev|apiBaseUrl/);
  assert.doesNotMatch(prepare, /VITE_ECOCOMPRA_API_BASE|ecocompra\.pages\.dev|apiBaseUrl/);
  assert.match(prepare, /src\/local-ai\.js/);
});

test("Android uses direct live retailer search and local ECOAI/photo recognition", async () => {
  const html = await read("../index.html");
  const bridge = await read("../android-app/src/mobile-bridge.js");
  assert.match(html, /serverProxy:\s*!packagedAndroid/);
  assert.match(html, /api\.mercadolibre\.com\/sites\/MPE\/search/);
  assert.match(html, /offers:\s*\[\]/);
  assert.match(html, /ECOAI Local está analizando tu consulta/);
  assert.match(html, /nativeAi\.ocr\.recognize/);
  assert.match(html, /nativeAi\.imageLabeling\.processImage/);
  assert.match(bridge, /NativeOcr/);
  assert.match(bridge, /ImageLabeling/);
  assert.match(bridge, /createLocalEcoAiReply/);
});
