import test from "node:test";
import assert from "node:assert/strict";
import { onRequestGet } from "../functions/api/status.js";

test("reports photo recognition and broad web search readiness without exposing secrets", async () => {
  const request = new Request("https://ecocompra.test/api/status");
  const response = await onRequestGet({
    request,
    env: {
      PHOTO_AI_ENABLED: "true",
      OPENAI_API_KEY: "secret-openai",
      WEB_SEARCH_ENABLED: "true",
      BRAVE_SEARCH_API_KEY: "secret-brave",
      ECOCOMPRA_DB: {}
    }
  });
  const payload = await response.json();
  assert.equal(response.status, 200);
  assert.equal(payload.services.photoRecognition, true);
  assert.equal(payload.services.broadWebSearch, true);
  assert.equal(JSON.stringify(payload).includes("secret"), false);
});

test("reports services as unavailable until all server bindings are configured", async () => {
  const response = await onRequestGet({
    request: new Request("https://ecocompra.test/api/status"),
    env: { PHOTO_AI_ENABLED: "true", OPENAI_API_KEY: "key" }
  });
  const payload = await response.json();
  assert.equal(payload.services.photoRecognition, false);
  assert.equal(payload.services.broadWebSearch, false);
});
