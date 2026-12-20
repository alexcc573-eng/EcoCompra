const MODEL = "gpt-6-luna";
const MAX_BODY_BYTES = 4_000_000;
const MAX_IMAGE_DATA_URL_CHARS = 3_000_000;
const MAX_IMAGE_BYTES = 2_100_000;
const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const INPUT_PRICE_PER_MILLION = 0.10;
const OUTPUT_PRICE_PER_MILLION = 0.50;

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
  return new Set(["https://appassets.androidplatform.net", ...configured]).has(normalized);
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

function positiveLimit(value, fallback, maximum) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 1) return fallback;
  return Math.min(maximum, Math.floor(parsed));
}

function parseImageDataUrl(value) {
  if (typeof value !== "string" || value.length > MAX_IMAGE_DATA_URL_CHARS) return null;
  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match || !ALLOWED_IMAGE_TYPES.has(match[1]) || match[2].length % 4 !== 0) return null;
  const padding = match[2].endsWith("==") ? 2 : match[2].endsWith("=") ? 1 : 0;
  const byteLength = (match[2].length / 4) * 3 - padding;
  if (byteLength < 1 || byteLength > MAX_IMAGE_BYTES) return null;
  return { dataUrl: value, mimeType: match[1], byteLength };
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

function cleanText(value, maxLength = 180) {
  if (typeof value !== "string") return null;
  const cleaned = value.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim();
  return cleaned ? cleaned.slice(0, maxLength) : null;
}

function cleanList(value, maxItems = 6) {
  if (!Array.isArray(value)) return [];
  return value.map(item => cleanText(item, 140)).filter(Boolean).slice(0, maxItems);
}

function extractOutputText(payload) {
  if (typeof payload?.output_text === "string" && payload.output_text.trim()) {
    return payload.output_text.trim();
  }
  const parts = [];
  for (const item of Array.isArray(payload?.output) ? payload.output : []) {
    for (const part of Array.isArray(item?.content) ? item.content : []) {
      if (part?.type === "output_text" && typeof part.text === "string") parts.push(part.text);
    }
  }
  return parts.join("\n").trim();
}

function parseRecognition(text) {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("MODEL_OUTPUT_NOT_JSON");
  const raw = JSON.parse(text.slice(start, end + 1));
  const productName = cleanText(raw.product_name, 120);
  const brand = cleanText(raw.brand, 80);
  const model = cleanText(raw.model, 100);
  const category = cleanText(raw.category, 80);
  const fallbackQuery = [brand, model || productName || category].filter(Boolean).join(" ");
  const searchQuery = cleanText(raw.search_query, 140) || fallbackQuery || productName || category;
  const rawConfidence = Number(raw.confidence);
  const confidence = Number.isFinite(rawConfidence) ? Math.max(0, Math.min(1, rawConfidence)) : 0;
  const isProduct = raw.is_product !== false && Boolean(productName || brand || model || category);

  return {
    is_product: isProduct,
    product_name: productName || (isProduct ? "Producto identificado parcialmente" : "No se identificó un producto"),
    brand,
    model,
    category,
    search_query: searchQuery,
    confidence,
    visible_text: cleanList(raw.visible_text, 8),
    features: cleanList(raw.features, 7),
    visual_observations: cleanList(raw.visual_observations, 5),
    notes: cleanText(raw.notes, 260)
  };
}

async function hashClientAddress(request) {
  const address = request.headers.get("CF-Connecting-IP") || "local-development";
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(address));
  return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, "0")).join("");
}

async function updateUsage(db, id, fields) {
  const statement = db.prepare(
    "UPDATE ai_usage SET status = ?, input_tokens = ?, output_tokens = ?, total_tokens = ?, estimated_cost_usd = ?, error_code = ? WHERE id = ?"
  );
  await statement.bind(
    fields.status,
    fields.inputTokens || 0,
    fields.outputTokens || 0,
    fields.totalTokens || 0,
    fields.estimatedCostUsd || 0,
    fields.errorCode || null,
    id
  ).run();
}

export async function handlePhotoRecognition(context, fetcher = fetch) {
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
    return json({ ok: false, code: "IMAGE_TOO_LARGE", error: "La imagen supera el tamaño permitido." }, 413);
  }

  let body;
  try {
    body = JSON.parse(await readLimitedBody(request, MAX_BODY_BYTES));
  } catch (error) {
    if (error?.message === "BODY_TOO_LARGE") {
      return json({ ok: false, code: "IMAGE_TOO_LARGE", error: "La imagen supera el tamaño permitido." }, 413);
    }
    return json({ ok: false, code: "INVALID_JSON", error: "No se pudo leer la solicitud." }, 400);
  }

  const image = parseImageDataUrl(body?.image);
  if (!image) {
    return json({
      ok: false,
      code: "INVALID_IMAGE",
      error: "Envía una imagen JPG, PNG o WEBP optimizada y menor de 2 MB."
    }, 400);
  }

  const barcode = typeof body.barcode === "string" && /^\d{8,14}$/.test(body.barcode)
    ? body.barcode
    : null;

  if (env.PHOTO_AI_ENABLED !== "true") {
    return json({
      ok: false,
      code: "PHOTO_AI_DISABLED",
      error: "El reconocimiento inteligente está preparado, pero aún no ha sido activado en el servidor."
    }, 503);
  }

  if (!env.OPENAI_API_KEY) {
    return json({
      ok: false,
      code: "AI_PROVIDER_NOT_CONFIGURED",
      error: "Falta configurar la clave privada del proveedor de IA en Cloudflare."
    }, 503);
  }

  const db = env.ECOCOMPRA_DB;
  if (!db) {
    return json({
      ok: false,
      code: "USAGE_DATABASE_NOT_CONFIGURED",
      error: "Falta conectar la base de datos de uso de EcoCompra."
    }, 503);
  }

  const model = MODEL;
  const hourlyLimit = positiveLimit(env.PHOTO_AI_HOURLY_LIMIT, 8, 100);
  const dailyLimit = positiveLimit(env.PHOTO_AI_DAILY_LIMIT, 50, 5000);
  let ipHash;
  let usageId;

  try {
    ipHash = await hashClientAddress(request);
    const hourly = await db.prepare(
      "SELECT COUNT(*) AS total FROM ai_usage WHERE ip_hash = ? AND feature = 'photo_recognition' AND created_at >= datetime('now', '-1 hour')"
    ).bind(ipHash).first();
    if (Number(hourly?.total || 0) >= hourlyLimit) {
      return json({
        ok: false,
        code: "PHOTO_AI_HOURLY_LIMIT",
        error: "Has alcanzado el límite temporal de fotografías. Inténtalo más tarde."
      }, 429);
    }

    const daily = await db.prepare(
      "SELECT COUNT(*) AS total FROM ai_usage WHERE feature = 'photo_recognition' AND created_at >= datetime('now', 'start of day')"
    ).first();
    if (Number(daily?.total || 0) >= dailyLimit) {
      return json({
        ok: false,
        code: "PHOTO_AI_DAILY_LIMIT",
        error: "El servicio de reconocimiento alcanzó su límite diario de seguridad."
      }, 429);
    }

    const inserted = await db.prepare(
      "INSERT INTO ai_usage (ip_hash, feature, model, status) VALUES (?, 'photo_recognition', ?, 'pending')"
    ).bind(ipHash, model).run();
    usageId = inserted?.meta?.last_row_id;
    if (!usageId) throw new Error("USAGE_ROW_NOT_CREATED");
  } catch (error) {
    console.error("EcoVision: usage database unavailable", error?.message || "unknown");
    return json({
      ok: false,
      code: "USAGE_DATABASE_NOT_READY",
      error: "El registro de uso no está listo. Verifica la migración de la base de datos."
    }, 503);
  }

  const barcodeContext = barcode
    ? "La cámara también leyó este código de barras: " + barcode + ". Úsalo como pista, pero no afirmes que identifica el producto si la imagen no lo respalda."
    : "No se detectó un código de barras legible.";

  const prompt = [
    "Eres EcoVision, el módulo de identificación visual de productos de EcoCompra, una plataforma de compras de Perú.",
    "Analiza la fotografía y reconoce el producto que aparece. Lee la marca, el modelo y el texto que realmente sea visible.",
    "Devuelve únicamente un objeto JSON válido, sin Markdown ni explicaciones fuera del JSON.",
    "No inventes marca, modelo, variante, especificaciones ni códigos. Si un dato no se puede leer o confirmar visualmente, usa null.",
    "Si solo puedes reconocer el tipo de producto, devuelve un nombre genérico y una búsqueda útil; no finjas que conoces el modelo exacto.",
    "No deduzcas composición interna, materiales exactos, certificaciones ISO, impacto ambiental, precio, tienda, garantía ni disponibilidad a partir de la apariencia.",
    "La confianza debe ser un número entre 0 y 1 y reflejar la certeza de la identificación, no la calidad de la fotografía.",
    "El JSON debe tener esta estructura: {\"is_product\":true,\"product_name\":\"...\",\"brand\":null,\"model\":null,\"category\":\"...\",\"search_query\":\"...\",\"confidence\":0.0,\"visible_text\":[],\"features\":[],\"visual_observations\":[],\"notes\":\"...\"}.",
    barcodeContext
  ].join("\n");

  let upstream;
  try {
    upstream = await fetcher("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "authorization": "Bearer " + env.OPENAI_API_KEY,
        "content-type": "application/json"
      },
      body: JSON.stringify({
        model,
        store: false,
        max_output_tokens: 450,
        input: [{
          role: "user",
          content: [
            { type: "input_text", text: prompt },
            { type: "input_image", image_url: image.dataUrl, detail: "high" }
          ]
        }]
      }),
      signal: AbortSignal.timeout(45000)
    });
  } catch (error) {
    console.error("EcoVision: provider request failed", error?.name || "network_error");
    try {
      await updateUsage(db, usageId, { status: "failed", errorCode: "PROVIDER_UNAVAILABLE" });
    } catch {}
    return json({
      ok: false,
      code: "AI_PROVIDER_UNAVAILABLE",
      error: "No se pudo conectar con el servicio de reconocimiento. Inténtalo nuevamente."
    }, 502);
  }

  let providerPayload;
  try {
    providerPayload = await upstream.json();
  } catch {
    providerPayload = {};
  }

  if (!upstream.ok) {
    const code = upstream.status === 429 ? "AI_PROVIDER_RATE_LIMITED"
      : upstream.status === 401 ? "AI_PROVIDER_AUTH"
      : "AI_PROVIDER_ERROR";
    try {
      await updateUsage(db, usageId, { status: "failed", errorCode: code });
    } catch {}
    console.error("EcoVision: provider returned HTTP", upstream.status);
    return json({
      ok: false,
      code,
      error: upstream.status === 429
        ? "El proveedor está ocupado. Espera un momento y vuelve a intentarlo."
        : upstream.status === 401
          ? "La clave privada de IA no es válida. Revisa la configuración del servidor."
          : "El servicio de reconocimiento no pudo completar el análisis."
    }, upstream.status === 429 ? 429 : 502);
  }

  let product;
  try {
    const outputText = extractOutputText(providerPayload);
    if (!outputText) throw new Error("MODEL_OUTPUT_EMPTY");
    product = parseRecognition(outputText);
  } catch (error) {
    try {
      await updateUsage(db, usageId, { status: "failed", errorCode: "MODEL_OUTPUT_INVALID" });
    } catch {}
    console.error("EcoVision: invalid model output", error?.message || "unknown");
    return json({
      ok: false,
      code: "MODEL_OUTPUT_INVALID",
      error: "La IA no devolvió una identificación legible. Prueba con otra fotografía."
    }, 502);
  }

  const providerUsage = providerPayload.usage || {};
  const inputTokens = Math.max(0, Number(providerUsage.input_tokens ?? providerUsage.prompt_tokens ?? 0));
  const outputTokens = Math.max(0, Number(providerUsage.output_tokens ?? providerUsage.completion_tokens ?? 0));
  const totalTokens = Math.max(0, Number(providerUsage.total_tokens ?? (inputTokens + outputTokens)));
  const estimatedCostUsd = Number((
    (inputTokens * INPUT_PRICE_PER_MILLION + outputTokens * OUTPUT_PRICE_PER_MILLION) / 1_000_000
  ).toFixed(8));
  let usageLogged = true;

  try {
    await updateUsage(db, usageId, {
      status: "success",
      inputTokens,
      outputTokens,
      totalTokens,
      estimatedCostUsd
    });
  } catch (error) {
    usageLogged = false;
    console.error("EcoVision: usage update failed", error?.message || "unknown");
  }

  return json({
    ok: true,
    product,
    usage: {
      feature: "photo_recognition",
      model,
      input_tokens: inputTokens,
      output_tokens: outputTokens,
      total_tokens: totalTokens,
      estimated_cost_usd: estimatedCostUsd,
      logged: usageLogged
    }
  });
}

export async function onRequestPost(context) {
  const response = await handlePhotoRecognition(context);
  return withCors(response, context.request, context.env || {});
}

export async function onRequestOptions(context) {
  const { request, env = {} } = context;
  if (!isOriginAllowed(request.headers.get("Origin"), request.url, env)) {
    return json({ ok: false, code: "ORIGIN_NOT_ALLOWED", error: "Origen no permitido." }, 403);
  }
  return withCors(new Response(null, { status: 204 }), request, env);
}
