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

function makeDb() {
  const rows = [];
  return {
    rows,
    prepare(sql) {
      return {
        async first() {
          if (sql.includes("COUNT(*)")) return { total: 0 };
          return null;
        },
        bind(...values) {
          return {
            async first() {
              if (sql.includes("COUNT(*)")) return { total: 0 };
              return null;
            },
            async run() {
              if (sql.startsWith("INSERT")) {
                rows.push({ id: 7, values });
                return { meta: { last_row_id: 7, changes: 1 } };
              }
              if (sql.startsWith("UPDATE")) {
                rows.push({ update: values });
                return { meta: { changes: 1 } };
              }
              return { meta: { changes: 1 } };
            }
          };
        }
      };
    }
  };
}

test("keeps photo recognition disabled until the server owner activates it", async () => {
  let called = false;
  const response = await handlePhotoRecognition({
    request: makeRequest({ image }),
    env: { OPENAI_API_KEY: "test-key", ECOCOMPRA_DB: makeDb() }
  }, async () => { called = true; });
  const body = await response.json();
  assert.equal(response.status, 503);
  assert.equal(body.code, "PHOTO_AI_DISABLED");
  assert.equal(called, false);
});

test("rejects a request body that exceeds the server limit", async () => {
  const response = await handlePhotoRecognition({
    request: makeRequest({ image: "data:image/jpeg;base64," + "A".repeat(4_100_000) }),
    env: { PHOTO_AI_ENABLED: "true", OPENAI_API_KEY: "test-key", ECOCOMPRA_DB: makeDb() }
  });
  const body = await response.json();
  assert.equal(response.status, 413);
  assert.equal(body.code, "IMAGE_TOO_LARGE");
});

test("rejects an invalid image before calling the provider", async () => {
  let called = false;
  const response = await handlePhotoRecognition({
    request: makeRequest({ image: "data:text/plain;base64,SGVsbG8=" }),
    env: { PHOTO_AI_ENABLED: "true", OPENAI_API_KEY: "test-key", ECOCOMPRA_DB: makeDb() }
  }, async () => { called = true; });
  const body = await response.json();
  assert.equal(response.status, 400);
  assert.equal(body.code, "INVALID_IMAGE");
  assert.equal(called, false);
});

test("rejects requests from a different origin", async () => {
  const response = await handlePhotoRecognition({
    request: makeRequest({ image }, { origin: "https://attacker.example" }),
    env: { PHOTO_AI_ENABLED: "true", OPENAI_API_KEY: "test-key", ECOCOMPRA_DB: makeDb() }
  });
  assert.equal(response.status, 403);
});

test("recognizes a product, records token usage and returns a safe search query", async () => {
  const db = makeDb();
  let sentBody;
  const response = await handlePhotoRecognition({
    request: makeRequest({ image, barcode: "7501234567890" }, { "cf-connecting-ip": "203.0.113.10" }),
    env: {
      PHOTO_AI_ENABLED: "true",
      OPENAI_API_KEY: "test-key",
      ECOCOMPRA_DB: db,
      PHOTO_AI_HOURLY_LIMIT: "10",
      PHOTO_AI_DAILY_LIMIT: "100"
    }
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
            product_name: "Poco X8 Pro Max",
            brand: "POCO",
            model: "X8 Pro Max",
            category: "Celulares",
            search_query: "POCO X8 Pro Max",
            confidence: 0.94,
            visible_text: ["POCO"],
            features: ["Pantalla grande"],
            visual_observations: ["Color negro"],
            notes: "Confirma la variante exacta."
          })
        }]
      }],
      usage: { input_tokens: 1800, output_tokens: 120, total_tokens: 1920 }
    }), { status: 200, headers: { "content-type": "application/json" } });
  });

  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.ok, true);
  assert.equal(body.product.brand, "POCO");
  assert.equal(body.product.search_query, "POCO X8 Pro Max");
  assert.equal(body.product.confidence, 0.94);
  assert.equal(body.usage.model, "gpt-6-luna");
  assert.equal(body.usage.total_tokens, 1920);
  assert.equal(body.usage.logged, true);
  assert.equal(sentBody.store, false);
  assert.equal(sentBody.input[0].content[1].type, "input_image");
  assert.match(sentBody.input[0].content[0].text, /7501234567890/);
  assert.ok(db.rows.some(row => row.update && row.update[0] === "success"));
});

test("returns a controlled error when the D1 binding is missing", async () => {
  const response = await handlePhotoRecognition({
    request: makeRequest({ image }),
    env: { PHOTO_AI_ENABLED: "true", OPENAI_API_KEY: "test-key" }
  });
  const body = await response.json();
  assert.equal(response.status, 503);
  assert.equal(body.code, "USAGE_DATABASE_NOT_CONFIGURED");
});

test("allows the Capacitor Android origin while keeping the endpoint disabled by default", async () => {
  const response = await handlePhotoRecognition({
    request: makeRequest({ image }, { origin: "https://appassets.androidplatform.net" }),
    env: {}
  });
  const body = await response.json();
  assert.equal(response.status, 503);
  assert.equal(body.code, "PHOTO_AI_DISABLED");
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
