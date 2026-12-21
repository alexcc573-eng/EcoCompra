import test from "node:test";
import assert from "node:assert/strict";
import { onRequestGet, onRequestOptions } from "../functions/api/status.js";

test("reports service activation without requiring a database", async () => {
  const request = new Request("https://ecocompra.test/api/status", { headers: { origin: "https://ecocompra.test" } });
  const response = await onRequestGet({
    request,
    env: {
      WEB_SEARCH_ENABLED: "true",
      BRAVE_SEARCH_API_KEY: "brave-key",
      ECOAI_ENABLED: "true",
      PHOTO_AI_ENABLED: "true",
      OPENAI_API_KEY: "openai-key"
    }
  });
  const payload = await response.json();
  assert.equal(response.status, 200);
  assert.equal(payload.databaseRequired, false);
  assert.deepEqual(payload.services, {
    storeSearch: true,
    broadWebSearch: true,
    braveSearch: true,
    photoRecognition: true,
    ecoAi: true
  });
});

test("allows Android status checks through CORS", async () => {
  const request = new Request("https://ecocompra.test/api/status", {
    headers: { origin: "https://appassets.androidplatform.net" }
  });
  const response = await onRequestGet({ request, env: {} });
  const payload = await response.json();
  assert.equal(payload.services.broadWebSearch, true);
  assert.equal(payload.services.braveSearch, false);
  assert.equal(response.headers.get("Access-Control-Allow-Origin"), "https://appassets.androidplatform.net");
  const preflight = await onRequestOptions({
    request: new Request("https://ecocompra.test/api/status", {
      method: "OPTIONS",
      headers: { origin: "https://appassets.androidplatform.net" }
    }),
    env: {}
  });
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get("Access-Control-Allow-Origin"), "https://appassets.androidplatform.net");
});
