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

const finalMessage = (text = "He revisado las opciones disponibles.") => new Response(JSON.stringify({
  output: [{ type: "message", content: [{ type: "output_text", text }] }],
  usage: { input_tokens: 150, output_tokens: 55 }
}), { status: 200, headers: { "content-type": "application/json" } });

test("keeps ECOAI disabled until the server owner activates it, without requiring a database", async () => {
  let providerCalled = false;
  const response = await handleEcoAi({
    request: makeRequest({ message: "Ayúdame a elegir un celular" }),
    env: { OPENAI_API_KEY: "test-key" }
  }, async () => { providerCalled = true; });
  const body = await response.json();
  assert.equal(response.status, 503);
  assert.equal(body.code, "ECOAI_DISABLED");
  assert.equal(providerCalled, false);
});

test("rejects short or empty messages before using the provider", async () => {
  const response = await handleEcoAi({
    request: makeRequest({ message: " " }),
    env: { ECOAI_ENABLED: "true", OPENAI_API_KEY: "test-key" }
  });
  const body = await response.json();
  assert.equal(response.status, 400);
  assert.equal(body.code, "INVALID_MESSAGE");
});

test("rejects a request from an origin outside the allowlist", async () => {
  const response = await handleEcoAi({
    request: makeRequest({ message: "Hola" }, { origin: "https://sitio-malicioso.example" }),
    env: { ECOAI_ENABLED: "true", OPENAI_API_KEY: "test-key" }
  });
  assert.equal(response.status, 403);
});

test("opens the product search from a Responses API function call without D1", async () => {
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
    finalMessage("He preparado la búsqueda del POCO X8 Pro Max.")
  ];
  let requestCount = 0;
  const response = await handleEcoAi({
    request: makeRequest({
      message: "Busca el POCO X8 Pro Max",
      history: [{ role: "user", content: "Quiero un celular" }],
      context: { city: "Huancavelica", budget: 1800, platform: "android" }
    }),
    env: { ECOAI_ENABLED: "true", OPENAI_API_KEY: "test-key" }
  }, async (url, options) => {
    requestCount += 1;
    assert.equal(url, "https://api.openai.com/v1/responses");
    assert.equal(options.headers.authorization, "Bearer test-key");
    return responses.shift();
  });
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.ok, true);
  assert.equal(body.action.search, "POCO X8 Pro Max");
  assert.match(body.message, /búsqueda del POCO/);
  assert.equal(body.usage.total_tokens, 345);
  assert.equal(body.usage.tool_calls, 1);
  assert.equal(body.usage.stored, false);
  assert.equal(requestCount, 2);
});

test("ECOAI actually calls live store and web search tools and returns their results to the model", async () => {
  const responses = [
    new Response(JSON.stringify({
      output: [
        {
          type: "function_call",
          name: "search_retail_stores",
          call_id: "call_stores",
          arguments: JSON.stringify({ query: "POCO X8 Pro Max" })
        },
        {
          type: "function_call",
          name: "search_web_products",
          call_id: "call_web",
          arguments: JSON.stringify({ query: "POCO X8 Pro Max" })
        }
      ],
      usage: { input_tokens: 200, output_tokens: 40 }
    }), { status: 200, headers: { "content-type": "application/json" } }),
    finalMessage("En las tiendas consultadas encontré una opción con precio publicado. Revisa el enlace para confirmar envío y stock.")
  ];
  const calls = [];
  const response = await handleEcoAi({
    request: makeRequest({ message: "Busca dónde comprar POCO X8 Pro Max y compara precios" }),
    env: { ECOAI_ENABLED: "true", OPENAI_API_KEY: "test-key" }
  }, async (url, options) => {
    if (url === "https://api.openai.com/v1/responses") {
      calls.push({ type: "openai", body: JSON.parse(options.body) });
      return responses.shift();
    }
    if (url === "https://ecocompra.test/api/search-stores?q=POCO+X8+Pro+Max") {
      calls.push({ type: "stores" });
      return new Response(JSON.stringify({
        ok: true,
        queried_at: "2026-12-20T18:00:00.000Z",
        stores: [{
          id: "promart",
          name: "Promart",
          products: [{
            productName: "POCO X8 Pro Max 256 GB",
            brand: "POCO",
            link: "/poco-x8-pro-max/p",
            items: [{
              itemId: "SKU123",
              sellers: [{
                sellerName: "Promart",
                commertialOffer: { Price: 1299, PriceWithoutDiscount: 1299, IsAvailable: true }
              }]
            }]
          }]
        }]
      }), { status: 200, headers: { "content-type": "application/json" } });
    }
    if (url === "https://ecocompra.test/api/search-web?q=POCO+X8+Pro+Max") {
      calls.push({ type: "web" });
      return new Response(JSON.stringify({
        ok: true,
        fetchedAt: "2026-12-20T18:00:00.000Z",
        results: [{
          title: "POCO X8 Pro Max 256 GB",
          url: "https://www.falabella.com.pe/producto/poco-x8",
          host: "falabella.com.pe",
          description: "Página de producto",
          price: 1350,
          currency: "PEN",
          availability: "unknown",
          productStructuredData: true
        }]
      }), { status: 200, headers: { "content-type": "application/json" } });
    }
    throw new Error("Unexpected URL: " + url);
  });
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.ok, true);
  assert.equal(body.usage.tool_calls, 2);
  assert.equal(body.action.search, "POCO X8 Pro Max");
  assert.deepEqual(calls.map(item => item.type), ["openai", "stores", "web", "openai"]);
  const toolOutputs = calls[3]?.body?.input?.filter(item => item.type === "function_call_output") || [];
  assert.equal(toolOutputs.length, 2);
  assert.match(toolOutputs[0].output, /1299/);
  assert.match(toolOutputs[0].output, /Promart/);
  assert.match(toolOutputs[1].output, /falabella.com.pe/);
});

test("honors an optional Cloudflare rate-limiter binding", async () => {
  let providerCalled = false;
  const response = await handleEcoAi({
    request: makeRequest({ message: "Hola" }, { "cf-connecting-ip": "203.0.113.10" }),
    env: {
      ECOAI_ENABLED: "true",
      OPENAI_API_KEY: "test-key",
      ECOAI_LIMITER: { async limit({ key }) { assert.equal(key, "203.0.113.10"); return { success: false }; } }
    }
  }, async () => { providerCalled = true; });
  const body = await response.json();
  assert.equal(response.status, 429);
  assert.equal(body.code, "ECOAI_RATE_LIMITED");
  assert.equal(providerCalled, false);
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
