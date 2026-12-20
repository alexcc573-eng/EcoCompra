import test from "node:test";
import assert from "node:assert/strict";
import { handlePhotoRecognition, onRequestOptions } from "../functions/api/recognize-product.js";

const image = "data:image/jpeg;base64," + "A".repeat(400);

function makeRequest(body, headers = {}) {
  return new Request("https://ecocompra.test/api/recognize-product", {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body)
  });
}

test("keeps photo recognition disabled until the server owner activates it, without requiring a database", async () => {
  let called = false;
  const response = await handlePhotoRecognition({
    request: makeRequest({ image }),
    env: {}
  }, async () => { called = true; });
  const body = await response.json();
  assert.equal(response.status, 503);
  assert.equal(body.code, "PHOTO_AI_DISABLED");
  assert.equal(called, false);
});

test("rejects invalid image data before calling the provider", async () => {
  let called = false;
  const response = await handlePhotoRecognition({
    request: makeRequest({ image: "data:text/plain;base64,SGVsbG8=" }),
    env: { PHOTO_AI_ENABLED: "true", OPENAI_API_KEY: "test-key" }
  }, async () => { called = true; });
  const body = await response.json();
  assert.equal(response.status, 400);
  assert.equal(body.code, "INVALID_IMAGE");
  assert.equal(called, false);
});

test("rejects a body larger than the configured limit", async () => {
  const response = await handlePhotoRecognition({
    request: makeRequest({ image: "data:image/jpeg;base64," + "A".repeat(4_100_000) }),
    env: { PHOTO_AI_ENABLED: "true", OPENAI_API_KEY: "test-key" }
  });
  const body = await response.json();
  assert.equal(response.status, 413);
  assert.equal(body.code, "IMAGE_TOO_LARGE");
});

test("recognizes a product and returns token cost without a database", async () => {
  let sentBody;
  const response = await handlePhotoRecognition({
    request: makeRequest({ image, barcode: "7501234567890" }, { origin: "https://appassets.androidplatform.net" }),
    env: { PHOTO_AI_ENABLED: "true", OPENAI_API_KEY: "test-key" }
  }, async (url, options) => {
    assert.equal(url, "https://api.openai.com/v1/responses");
    assert.equal(options.headers.authorization, "Bearer test-key");
    sentBody = JSON.parse(options.body);
    return new Response(JSON.stringify({
      output: [{
        type: "message",
        content: [{
          type: "output_text",
          text: JSON.stringify({
            is_product: true,
            product_name: "POCO X8 Pro Max",
            brand: "POCO",
            model: "X8 Pro Max",
            category: "Celulares",
            search_query: "POCO X8 Pro Max",
            confidence: 0.94,
            visible_text: ["POCO"],
            features: ["Pantalla grande"],
            visual_observations: ["Color negro"],
            notes: "Confirma la variante."
          })
        }]
      }],
      usage: { input_tokens: 1000, output_tokens: 100, total_tokens: 1100 }
    }), { status: 200, headers: { "content-type": "application/json" } });
  });
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.ok, true);
  assert.equal(body.product.search_query, "POCO X8 Pro Max");
  assert.equal(body.usage.total_tokens, 1100);
  assert.equal(body.usage.stored, false);
  assert.match(sentBody.input[0].content[0].text, /7501234567890/);
});

test("honors an optional Cloudflare rate-limiter binding", async () => {
  let providerCalled = false;
  const response = await handlePhotoRecognition({
    request: makeRequest({ image }, { "cf-connecting-ip": "203.0.113.10" }),
    env: {
      PHOTO_AI_ENABLED: "true",
      OPENAI_API_KEY: "test-key",
      PHOTO_AI_LIMITER: { async limit({ key }) { assert.equal(key, "203.0.113.10"); return { success: false }; } }
    }
  }, async () => { providerCalled = true; });
  const body = await response.json();
  assert.equal(response.status, 429);
  assert.equal(body.code, "PHOTO_AI_RATE_LIMITED");
  assert.equal(providerCalled, false);
});

test("answers the native Android preflight request with the configured origin", async () => {
  const request = new Request("https://ecocompra.test/api/recognize-product", {
    method: "OPTIONS",
    headers: { origin: "https://appassets.androidplatform.net" }
  });
  const response = await onRequestOptions({ request, env: {} });
  assert.equal(response.status, 204);
  assert.equal(response.headers.get("Access-Control-Allow-Origin"), "https://appassets.androidplatform.net");
});
