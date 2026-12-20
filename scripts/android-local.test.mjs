import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = path => readFile(new URL(path, import.meta.url), "utf8");

test("Android uses a native direct-internet bridge, not an EcoCompra server", async () => {
  const bridge = await read("../android-app/src/mobile-bridge.js");
  const prepare = await read("../android-app/scripts/prepare-web.mjs");
  const plugin = await read("../android-app/native/EcoRetailPlugin.java");
  const installer = await read("../android-app/scripts/install-native-retail.mjs");
  assert.match(bridge, /registerPlugin\("EcoRetail"\)/);
  assert.match(bridge, /EcoRetail\.fetch/);
  assert.match(bridge, /ECOCOMPRA_HTTP_FETCH/);
  assert.doesNotMatch(bridge, /CapacitorHttp/);
  assert.match(plugin, /HttpURLConnection/);
  assert.match(plugin, /api\.mercadolibre\.com/);
  assert.match(plugin, /www\.promart\.pe/);
  assert.match(installer, /registerPlugin\(EcoRetailPlugin\.class\)/);
  assert.doesNotMatch(prepare, /VITE_ECOCOMPRA_API_BASE|ecocompra\.pages\.dev|apiBaseUrl/);
  assert.match(prepare, /src\/local-ai\.js/);
});

test("Android searches live stores without using the local product catalog as search results", async () => {
  const html = await read("../index.html");
  const bridge = await read("../android-app/src/mobile-bridge.js");
  assert.match(html, /const appCatalog = packagedAndroid \? \[\] : buyerCatalog/);
  assert.match(html, /const matches = packagedAndroid \? \[\] : catalogMatches/);
  assert.match(html, /serverProxy:\s*!packagedAndroid/);
  assert.match(html, /api\.mercadolibre\.com\/sites\/MPE\/search/);
  assert.match(html, /fetcher: packagedAndroid \? \(window\.ECOCOMPRA_HTTP_FETCH/);
  assert.match(html, /ECOAI Local está analizando tu consulta/);
  assert.match(html, /nativeAi\.ocr\.recognize/);
  assert.match(html, /nativeAi\.imageLabeling\.processImage/);
  assert.match(bridge, /NativeOcr/);
  assert.match(bridge, /ImageLabeling/);
  assert.match(bridge, /createLocalEcoAiReply/);
});
