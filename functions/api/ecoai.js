const DEFAULT_MODEL = "gpt-6-luna";
const MODEL_PRICING = {
  "gpt-6-luna": { input: 0.10, output: 0.50 },
  "gpt-6.1-terra": { input: 1.00, output: 5.00 },
  "gpt-6.2-sol": { input: 2.00, output: 10.00 }
};
const MAX_BODY_BYTES = 24_000;
const MAX_MESSAGE_CHARS = 1_200;
const MAX_HISTORY_ITEMS = 8;
const MAX_TOOL_CALLS = 4;

const SYSTEM_PROMPT = [
  "Eres ECOAI, el agente inteligente de EcoCompra, una plataforma peruana que ayuda a comprar mejor, comparar productos y consumir responsablemente.",
  "Responde siempre en español claro y natural. Sé útil, concreto y honesto; adapta ejemplos y moneda a Perú (S/).",
  "Tu trabajo es entender la necesidad, presupuesto y prioridades del comprador; explicar diferencias; ayudar a revisar precios, costo total, materiales, durabilidad, reparabilidad e impacto ambiental; y guiarlo a las herramientas de EcoCompra.",
  "Usa las herramientas disponibles cuando ayuden a realizar una acción o cálculo. Si el usuario quiere buscar un producto o tiendas, llama open_product_search. Si quiere comparar, llama open_product_comparator. Si quiere fotografiar un producto, llama open_product_scanner. Para consultas ambientales o ISO usa sus herramientas de evaluación.",
  "No inventes precios, ofertas, stock, envíos, garantías, especificaciones, materiales, certificaciones ni puntuaciones ambientales. Distingue claramente información aportada por el usuario, datos estimados y datos no disponibles.",
  "La herramienta de búsqueda solo abre el buscador existente de EcoCompra; no confirma por sí misma que una tienda tenga stock, precio o envío disponible.",
  "La herramienta ISO solo revisa qué evidencia debe presentarse; no consulta registros externos ni certifica una marca. Nunca afirmes que una empresa está certificada sin evidencia trazable y vigente.",
  "La lista ambiental es una guía de evaluación, no una medición ni un EcoScore. No asignes una puntuación ambiental sin datos, metodología y cobertura suficientes.",
  "Cuando falte un dato imprescindible, haz una sola pregunta concreta. No abrumes al usuario con varias preguntas a la vez.",
  "No pidas ni reveles claves API, contraseñas ni datos financieros sensibles. No digas que has comprado, reservado o contactado a una tienda."
].join("\n");

const TOOLS = [
  {
    type: "function",
    name: "open_product_search",
    description: "Abre el buscador existente de EcoCompra con el producto que el usuario quiere encontrar en tiendas.",
    strict: true,
    parameters: {
      type: "object",
      properties: {
        query: { type: "string", description: "Nombre, marca y modelo del producto que se debe buscar." }
      },
      required: ["query"],
      additionalProperties: false
    }
  },
  {
    type: "function",
    name: "open_product_comparator",
    description: "Abre el comparador de productos de EcoCompra cuando el usuario quiere comparar alternativas.",
    strict: true,
    parameters: { type: "object", properties: {}, required: [], additionalProperties: false }
  },
  {
    type: "function",
    name: "open_product_scanner",
    description: "Abre la pantalla de escaneo para que el usuario fotografíe o seleccione un producto.",
    strict: true,
    parameters: { type: "object", properties: {}, required: [], additionalProperties: false }
  },
  {
    type: "function",
    name: "get_environmental_checklist",
    description: "Devuelve los aspectos que deben revisarse para evaluar el impacto ambiental de una categoría, sin inventar una puntuación.",
    strict: true,
    parameters: {
      type: "object",
      properties: {
        category: { type: "string", description: "Categoría del producto, por ejemplo celular, ropa, refrigeradora o audífonos." }
      },
      required: ["category"],
      additionalProperties: false
    }
  },
  {
    type: "function",
    name: "check_iso_evidence",
    description: "Evalúa qué información documental se necesita para revisar una certificación ISO, sin afirmar que está verificada.",
    strict: true,
    parameters: {
      type: "object",
      properties: {
        brand: { type: "string", description: "Marca o razón social que el usuario quiere revisar." },
        certificate_number: { type: ["string", "null"], description: "Número del certificado si el usuario lo conoce; de lo contrario null." },
        standard: { type: ["string", "null"], description: "Norma ISO declarada, si se conoce; de lo contrario null." },
        issuer: { type: ["string", "null"], description: "Organismo certificador declarado, si se conoce; de lo contrario null." },
        scope: { type: ["string", "null"], description: "Alcance o sede incluida en el certificado, si se conoce; de lo contrario null." },
        expiry_date: { type: ["string", "null"], description: "Fecha de vencimiento declarada, si se conoce; de lo contrario null." }
      },
      required: ["brand", "certificate_number", "standard", "issuer", "scope", "expiry_date"],
      additionalProperties: false
    }
  },
  {
    type: "function",
    name: "calculate_total_cost",
    description: "Calcula el costo total de una compra sumando precio, envío y otros cargos proporcionados por el usuario.",
    strict: true,
    parameters: {
      type: "object",
      properties: {
        price: { type: "number", description: "Precio del producto en soles." },
        shipping: { type: "number", description: "Costo de envío en soles; usa 0 solo si el usuario confirmó que es gratis." },
        other_costs: { type: "number", description: "Otros cargos conocidos en soles; usa 0 si no hay otros cargos informados." }
      },
      required: ["price", "shipping", "other_costs"],
      additionalProperties: false
    }
  }
];

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store, max-age=0",
      "x-content-type-options": "nosniff"
    }
  });
}

function cleanText(value, maximum = 180) {
  if (typeof value !== "string") return null;
  const cleaned = value.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim();
  return cleaned ? cleaned.slice(0, maximum) : null;
}

function positiveLimit(value, fallback, maximum) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 1) return fallback;
  return Math.min(maximum, Math.floor(parsed));
}

async function readLimitedBody(request, maximumBytes) {
  if (!request.body) throw new Error("EMPTY_BODY");
  const reader = request.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maximumBytes) {
        await reader.cancel();
        throw new Error("BODY_TOO_LARGE");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(bytes);
}

function isOriginAllowed(origin, requestUrl, env = {}) {
  if (!origin) return true;
  let normalized;
  let ownOrigin;
  try {
    normalized = new URL(origin).origin;
    ownOrigin = new URL(requestUrl).origin;
  } catch {
    return false;
  }
  if (normalized === ownOrigin) return true;
  const configured = typeof env.APP_ALLOWED_ORIGINS === "string"
    ? env.APP_ALLOWED_ORIGINS.split(",").map(value => value.trim()).filter(Boolean)
    : [];
  const allowed = new Set(["https://appassets.androidplatform.net", ...configured]);
  return allowed.has(normalized);
}

function withCors(response, request, env = {}) {
  const origin = request.headers.get("Origin");
  if (!origin || !isOriginAllowed(origin, request.url, env)) return response;
  const headers = new Headers(response.headers);
  headers.set("Access-Control-Allow-Origin", new URL(origin).origin);
  headers.set("Access-Control-Allow-Methods", "POST, OPTIONS");
  headers.set("Access-Control-Allow-Headers", "Content-Type");
  headers.set("Access-Control-Max-Age", "86400");
  headers.append("Vary", "Origin");
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers
  });
}

async function hashClientAddress(request, env) {
  const address = request.headers.get("cf-connecting-ip") || "unknown";
  const salt = env.RATE_LIMIT_SALT || "ecocompra-usage-v1";
  const bytes = new TextEncoder().encode(address + ":" + salt);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
}

function sanitizeHistory(value) {
  if (!Array.isArray(value)) return [];
  return value.slice(-MAX_HISTORY_ITEMS).map(item => {
    const role = item?.role === "assistant" ? "assistant" : item?.role === "user" ? "user" : null;
    const content = cleanText(item?.content, 900);
    return role && content ? { role, content } : null;
  }).filter(Boolean);
}

function sanitizeContext(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const budget = value.budget === null || value.budget === undefined || value.budget === "" ? null : Number(value.budget);
  return {
    budget: budget !== null && Number.isFinite(budget) && budget >= 0 && budget <= 1_000_000 ? budget : null,
    city: cleanText(value.city, 60),
    priority: cleanText(value.priority, 60),
    platform: value.platform === "android" ? "android" : "web"
  };
}

function contextText(context) {
  const entries = Object.entries(context).filter(([, value]) => value !== null && value !== "");
  return entries.length ? "\nPreferencias que el usuario ha guardado en su dispositivo (pueden estar vacías): " + JSON.stringify(Object.fromEntries(entries)) : "";
}

export function executeEcoAiTool(name, args = {}) {
  if (name === "open_product_search") {
    const query = cleanText(args.query, 120);
    if (!query || query.length < 2) return { ok: false, message: "La búsqueda necesita un nombre de producto más específico." };
    return {
      ok: true,
      action: { label: "Buscar este producto en tiendas", search: query },
      message: "Se preparó la apertura del buscador de EcoCompra. Los precios, el stock y los envíos deberán confirmarse en las tiendas."
    };
  }

  if (name === "open_product_comparator") {
    return {
      ok: true,
      action: { label: "Abrir comparador", view: "shopCompare" },
      message: "Se preparó la apertura del comparador de EcoCompra."
    };
  }

  if (name === "open_product_scanner") {
    return {
      ok: true,
      action: { label: "Abrir escáner de productos", view: "scan" },
      message: "Se preparó la pantalla para fotografiar o seleccionar un producto."
    };
  }

  if (name === "get_environmental_checklist") {
    const category = cleanText(args.category, 80) || "producto";
    return {
      ok: true,
      category,
      checklist: [
        "Materiales y proporción de contenido reciclado, con ficha técnica o declaración verificable.",
        "Consumo de energía y agua durante el uso, cuando corresponda.",
        "Vida útil, reparabilidad, disponibilidad de repuestos y garantía.",
        "Posibilidad de reutilización, reciclaje y tratamiento al final de su vida útil.",
        "Huella de carbono u otras métricas, solo si indican método, unidad, alcance y fuente."
      ],
      score_policy: "No asignar EcoScore si faltan datos mínimos o no se conoce la metodología y su cobertura."
    };
  }

  if (name === "check_iso_evidence") {
    return {
      ok: true,
      brand: cleanText(args.brand, 100) || "Marca no especificada",
      verification_status: "not_verified",
      provided: {
        certificate_number: cleanText(args.certificate_number, 100),
        standard: cleanText(args.standard, 80),
        issuer: cleanText(args.issuer, 100),
        scope: cleanText(args.scope, 180),
        expiry_date: cleanText(args.expiry_date, 40)
      },
      required_evidence: [
        "Razón social exacta del titular del certificado.",
        "Número y copia íntegra del certificado.",
        "Norma ISO y versión aplicable.",
        "Alcance y sedes cubiertas.",
        "Organismo certificador y acreditación correspondiente.",
        "Vigencia y confirmación directa con el emisor o su registro."
      ],
      note: "Esta herramienta organiza la evidencia recibida; no consulta registros externos ni confirma que la marca esté certificada."
    };
  }

  if (name === "calculate_total_cost") {
    const price = args.price;
    const shipping = args.shipping;
    const otherCosts = args.other_costs;
    if (![price, shipping, otherCosts].every(value => typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 1_000_000)) {
      return { ok: false, message: "Los importes deben ser números positivos en soles." };
    }
    return {
      ok: true,
      currency: "PEN",
      price,
      shipping,
      other_costs: otherCosts,
      total: Number((price + shipping + otherCosts).toFixed(2))
    };
  }

  return { ok: false, message: "La herramienta solicitada no está disponible." };
}

function extractOutputText(payload) {
  if (typeof payload?.output_text === "string" && payload.output_text.trim()) return payload.output_text.trim();
  const parts = [];
  for (const item of Array.isArray(payload?.output) ? payload.output : []) {
    if (item?.type !== "message" || !Array.isArray(item.content)) continue;
    for (const part of item.content) {
      if (part?.type === "output_text" && typeof part.text === "string") parts.push(part.text);
    }
  }
  return parts.join("\n").trim();
}

function readUsage(payload) {
  const usage = payload?.usage || {};
  const inputTokens = Math.max(0, Number(usage.input_tokens ?? usage.prompt_tokens ?? 0));
  const outputTokens = Math.max(0, Number(usage.output_tokens ?? usage.completion_tokens ?? 0));
  return { inputTokens, outputTokens };
}

async function updateUsage(db, id, fields) {
  await db.prepare(
    "UPDATE ai_usage SET status = ?, input_tokens = ?, output_tokens = ?, total_tokens = ?, estimated_cost_usd = ?, error_code = ? WHERE id = ?"
  ).bind(
    fields.status,
    fields.inputTokens || 0,
    fields.outputTokens || 0,
    fields.totalTokens || 0,
    fields.estimatedCostUsd || 0,
    fields.errorCode || null,
    id
  ).run();
}

async function callModel(fetcher, env, model, input) {
  return fetcher("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      authorization: "Bearer " + env.OPENAI_API_KEY,
      "content-type": "application/json"
    },
    body: JSON.stringify({
      model,
      store: false,
      instructions: SYSTEM_PROMPT,
      tools: TOOLS,
      input,
      max_output_tokens: 700
    }),
    signal: AbortSignal.timeout(30_000)
  });
}

export async function handleEcoAi(context, fetcher = fetch) {
  const { request, env = {} } = context;
  const origin = request.headers.get("Origin");
  if (origin && !isOriginAllowed(origin, request.url, env)) {
    return json({ ok: false, code: "ORIGIN_NOT_ALLOWED", error: "Origen no permitido." }, 403);
  }

  if (request.method !== "POST") {
    return json({ ok: false, code: "METHOD_NOT_ALLOWED", error: "Método no permitido." }, 405);
  }

  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > MAX_BODY_BYTES) {
    return json({ ok: false, code: "REQUEST_TOO_LARGE", error: "La consulta supera el tamaño permitido." }, 413);
  }

  let body;
  try {
    body = JSON.parse(await readLimitedBody(request, MAX_BODY_BYTES));
  } catch (error) {
    if (error?.message === "BODY_TOO_LARGE") {
      return json({ ok: false, code: "REQUEST_TOO_LARGE", error: "La consulta supera el tamaño permitido." }, 413);
    }
    return json({ ok: false, code: "INVALID_JSON", error: "No se pudo leer la consulta." }, 400);
  }

  const message = cleanText(body?.message, MAX_MESSAGE_CHARS);
  if (!message || message.length < 2) {
    return json({ ok: false, code: "INVALID_MESSAGE", error: "Escribe una consulta de al menos dos caracteres." }, 400);
  }

  if (env.ECOAI_ENABLED !== "true") {
    return json({
      ok: false,
      code: "ECOAI_DISABLED",
      error: "ECOAI está preparado, pero todavía no ha sido activado en el servidor."
    }, 503);
  }

  if (!env.OPENAI_API_KEY) {
    return json({ ok: false, code: "AI_PROVIDER_NOT_CONFIGURED", error: "El proveedor de IA no está configurado en el servidor." }, 503);
  }

  const db = env.ECOCOMPRA_DB;
  if (!db) {
    return json({ ok: false, code: "USAGE_DATABASE_NOT_CONFIGURED", error: "Falta conectar la base de datos de uso de EcoCompra." }, 503);
  }

  const requestedModel = cleanText(env.ECOAI_MODEL, 80);
  const model = Object.prototype.hasOwnProperty.call(MODEL_PRICING, requestedModel) ? requestedModel : DEFAULT_MODEL;
  const hourlyLimit = positiveLimit(env.ECOAI_HOURLY_LIMIT, 20, 100);
  const dailyLimit = positiveLimit(env.ECOAI_DAILY_LIMIT, 200, 5_000);
  let usageId;

  try {
    const ipHash = await hashClientAddress(request, env);
    const hourly = await db.prepare(
      "SELECT COUNT(*) AS total FROM ai_usage WHERE ip_hash = ? AND feature = 'ecoai_chat' AND created_at >= datetime('now', '-1 hour')"
    ).bind(ipHash).first();
    if (Number(hourly?.total || 0) >= hourlyLimit) {
      return json({ ok: false, code: "ECOAI_HOURLY_LIMIT", error: "Has alcanzado el límite temporal de consultas. Inténtalo más tarde." }, 429);
    }

    const daily = await db.prepare(
      "SELECT COUNT(*) AS total FROM ai_usage WHERE feature = 'ecoai_chat' AND created_at >= datetime('now', 'start of day')"
    ).first();
    if (Number(daily?.total || 0) >= dailyLimit) {
      return json({ ok: false, code: "ECOAI_DAILY_LIMIT", error: "ECOAI alcanzó su límite diario de seguridad. Inténtalo mañana." }, 429);
    }

    const inserted = await db.prepare(
      "INSERT INTO ai_usage (ip_hash, feature, model, status) VALUES (?, 'ecoai_chat', ?, 'pending')"
    ).bind(ipHash, model).run();
    usageId = inserted?.meta?.last_row_id;
    if (!usageId) throw new Error("USAGE_ROW_NOT_CREATED");
  } catch (error) {
    console.error("ECOAI: usage database unavailable", error?.message || "unknown");
    return json({ ok: false, code: "USAGE_DATABASE_NOT_READY", error: "El registro de uso de ECOAI no está listo. Verifica la migración D1." }, 503);
  }

  const history = sanitizeHistory(body.history);
  const contextData = sanitizeContext(body.context);
  const input = [
    ...history,
    { role: "user", content: message + contextText(contextData) }
  ];
  let totalInputTokens = 0;
  let totalOutputTokens = 0;
  let action = null;
  let providerPayload = null;
  let toolCallsUsed = 0;

  try {
    let upstream = await callModel(fetcher, env, model, input);
    providerPayload = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      const code = upstream.status === 429 ? "AI_PROVIDER_RATE_LIMITED"
        : upstream.status === 401 ? "AI_PROVIDER_AUTH"
        : "AI_PROVIDER_ERROR";
      const usage = readUsage(providerPayload);
      totalInputTokens += usage.inputTokens;
      totalOutputTokens += usage.outputTokens;
      await updateUsage(db, usageId, {
        status: "failed",
        inputTokens: totalInputTokens,
        outputTokens: totalOutputTokens,
        totalTokens: totalInputTokens + totalOutputTokens,
        errorCode: code
      });
      return json({
        ok: false,
        code,
        error: upstream.status === 429
          ? "El servicio de IA está ocupado. Espera un momento y vuelve a intentarlo."
          : upstream.status === 401
            ? "La configuración privada del servicio de IA no es válida."
            : "ECOAI no pudo completar la consulta."
      }, upstream.status === 429 ? 429 : 502);
    }

    for (let round = 0; round < 3; round += 1) {
      const usage = readUsage(providerPayload);
      totalInputTokens += usage.inputTokens;
      totalOutputTokens += usage.outputTokens;
      const calls = (Array.isArray(providerPayload?.output) ? providerPayload.output : [])
        .filter(item => item?.type === "function_call");
      if (!calls.length) break;

      input.push(...providerPayload.output);
      for (const call of calls) {
        toolCallsUsed += 1;
        let result;
        if (toolCallsUsed > MAX_TOOL_CALLS) {
          result = { ok: false, message: "Se alcanzó el límite interno de herramientas para esta consulta." };
        } else {
          try {
            const args = JSON.parse(call.arguments || "{}");
            result = executeEcoAiTool(call.name, args);
            if (!action && result?.action) action = result.action;
          } catch {
            result = { ok: false, message: "No se pudieron validar los argumentos de la herramienta." };
          }
        }
        input.push({
          type: "function_call_output",
          call_id: call.call_id,
          output: JSON.stringify(result)
        });
      }

      upstream = await callModel(fetcher, env, model, input);
      providerPayload = await upstream.json().catch(() => ({}));
      if (!upstream.ok) {
        const code = upstream.status === 429 ? "AI_PROVIDER_RATE_LIMITED" : "AI_PROVIDER_ERROR";
        const usage = readUsage(providerPayload);
        totalInputTokens += usage.inputTokens;
        totalOutputTokens += usage.outputTokens;
        await updateUsage(db, usageId, {
          status: "failed",
          inputTokens: totalInputTokens,
          outputTokens: totalOutputTokens,
          totalTokens: totalInputTokens + totalOutputTokens,
          errorCode: code
        });
        return json({ ok: false, code, error: "ECOAI no pudo terminar la operación. Inténtalo nuevamente." }, upstream.status === 429 ? 429 : 502);
      }
    }
  } catch (error) {
    console.error("ECOAI: provider request failed", error?.name || "network_error");
    try {
      await updateUsage(db, usageId, {
        status: "failed",
        inputTokens: totalInputTokens,
        outputTokens: totalOutputTokens,
        totalTokens: totalInputTokens + totalOutputTokens,
        errorCode: "PROVIDER_UNAVAILABLE"
      });
    } catch {}
    return json({ ok: false, code: "AI_PROVIDER_UNAVAILABLE", error: "No se pudo conectar con ECOAI. Comprueba tu conexión e inténtalo otra vez." }, 502);
  }

  const messageText = extractOutputText(providerPayload);
  if (!messageText) {
    try {
      await updateUsage(db, usageId, {
        status: "failed",
        inputTokens: totalInputTokens,
        outputTokens: totalOutputTokens,
        totalTokens: totalInputTokens + totalOutputTokens,
        errorCode: "MODEL_OUTPUT_EMPTY"
      });
    } catch {}
    return json({ ok: false, code: "MODEL_OUTPUT_EMPTY", error: "ECOAI no devolvió una respuesta legible. Inténtalo nuevamente." }, 502);
  }

  const pricing = MODEL_PRICING[model];
  const estimatedCostUsd = Number((
    (totalInputTokens * pricing.input + totalOutputTokens * pricing.output) / 1_000_000
  ).toFixed(8));
  let usageLogged = true;
  try {
    await updateUsage(db, usageId, {
      status: "success",
      inputTokens: totalInputTokens,
      outputTokens: totalOutputTokens,
      totalTokens: totalInputTokens + totalOutputTokens,
      estimatedCostUsd
    });
  } catch (error) {
    usageLogged = false;
    console.error("ECOAI: usage update failed", error?.message || "unknown");
  }

  return json({
    ok: true,
    message: messageText.slice(0, 6_000),
    action,
    usage: {
      feature: "ecoai_chat",
      model,
      input_tokens: totalInputTokens,
      output_tokens: totalOutputTokens,
      total_tokens: totalInputTokens + totalOutputTokens,
      estimated_cost_usd: estimatedCostUsd,
      tool_calls: toolCallsUsed,
      logged: usageLogged
    }
  });
}

export async function onRequestPost(context) {
  const response = await handleEcoAi(context);
  return withCors(response, context.request, context.env || {});
}

export async function onRequestOptions(context) {
  const { request, env = {} } = context;
  if (!isOriginAllowed(request.headers.get("Origin"), request.url, env)) {
    return json({ ok: false, code: "ORIGIN_NOT_ALLOWED", error: "Origen no permitido." }, 403);
  }
  return withCors(new Response(null, { status: 204 }), request, env);
}
