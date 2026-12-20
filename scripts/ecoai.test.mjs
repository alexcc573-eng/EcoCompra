import test from "node:test";
import assert from "node:assert/strict";
import { handleEcoAi, onRequestOptions } from "../functions/api/ecoai.js";

function makeRequest(body, headers = {}) {
  return new Request("https://ecocompra.test/api/ecoai", {
    method: "POST",
    headers: { "content-type": "application/json", origin: "https://ecocompra.test", ...headers },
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
                rows.push({ insert: values });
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

test("keeps ECOAI disabled until the server owner activates it", async () => {
  let providerCalled = false;
  const response = await handleEcoAi({
    request: makeRequest({ message: "Ayúdame a elegir un celular" }),
    env: { OPENAI_API_KEY: "test-key", ECOCOMPRA_DB: makeDb() }
  }, async () => { providerCalled = true; });
  const body = await response.json();
  assert.equal(response.status, 503);
  assert.equal(body.code, "ECOAI_DISABLED");
  assert.equal(providerCalled, false);
});

test("rejects short or empty messages before using the provider", async () => {
  const response = await handleEcoAi({
    request: makeRequest({ message: " " }),
    env: { ECOAI_ENABLED: "true", OPENAI_API_KEY: "test-key", ECOCOMPRA_DB: makeDb() }
  });
  const body = await response.json();
  assert.equal(response.status, 400);
  assert.equal(body.code, "INVALID_MESSAGE");
});

test("rejects a request from an origin outside the allowlist", async () => {
  const response = await handleEcoAi({
    request: makeRequest({ message: "Hola" }, { origin: "https://sitio-malicioso.example" }),
    env: { ECOAI_ENABLED: "true", OPENAI_API_KEY: "test-key", ECOCOMPRA_DB: makeDb() }
  });
  assert.equal(response.status, 403);
});

test("executes an internal search action through a Responses API function call", async () => {
  const db = makeDb();
  const responses = [
    new Response(JSON.stringify({
      output: [{
        type: "function_call",
        name: "open_product_search",
        call_id: "call_search_1",
        arguments: JSON.stringify({ query: "POCO X8 Pro Max" })
      }],
      usage: { input_tokens: 120, output_tokens: 20 }
    }), { status: 200, headers: { "content-type": "application/json" } }),
    new Response(JSON.stringify({
      output: [{
        type: "message",
        content: [{ type: "output_text", text: "He preparado la búsqueda del POCO X8 Pro Max. Revisa los resultados y confirma el precio y envío en cada tienda." }]
      }],
      usage: { input_tokens: 150, output_tokens: 55 }
    }), { status: 200, headers: { "content-type": "application/json" } })
  ];
  let requestCount = 0;
  const fetcher = async (url, options) => {
    requestCount += 1;
    assert.equal(url, "https://api.openai.com/v1/responses");
    assert.equal(options.headers.authorization, "Bearer test-key");
    return responses.shift();
  };

  const response = await handleEcoAi({
    request: makeRequest({
      message: "Busca el POCO X8 Pro Max",
      history: [{ role: "user", content: "Quiero un celular" }],
      context: { city: "Huancavelica", budget: 1800, platform: "android" }
    }, { "cf-connecting-ip": "203.0.113.10" }),
    env: {
      ECOAI_ENABLED: "true",
      OPENAI_API_KEY: "test-key",
      ECOCOMPRA_DB: db,
      ECOAI_HOURLY_LIMIT: "10",
      ECOAI_DAILY_LIMIT: "100"
    }
  }, fetcher);

  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.ok, true);
  assert.equal(body.action.search, "POCO X8 Pro Max");
  assert.match(body.message, /He preparado la búsqueda/);
  assert.equal(body.usage.total_tokens, 345);
  assert.equal(body.usage.tool_calls, 1);
  assert.equal(requestCount, 2);
  assert.ok(db.rows.some(row => row.insert));
  assert.ok(db.rows.some(row => row.update && row.update[0] === "success"));
});

test("answers the native Android preflight request with the configured origin", async () => {
  const request = new Request("https://ecocompra.test/api/ecoai", {
    method: "OPTIONS",
    headers: { origin: "https://appassets.androidplatform.net" }
  });
  const response = await onRequestOptions({ request, env: {} });
  assert.equal(response.status, 204);
  assert.equal(response.headers.get("Access-Control-Allow-Origin"), "https://appassets.androidplatform.net");
  assert.match(response.headers.get("Access-Control-Allow-Methods"), /POST/);
});
