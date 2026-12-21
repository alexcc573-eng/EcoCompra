function allowedOrigin(request, env = {}) {
  const origin = request.headers.get("Origin");
  if (!origin) return { ok: true, origin: null };
  let normalized;
  let ownOrigin;
  try {
    normalized = new URL(origin).origin;
    ownOrigin = new URL(request.url).origin;
  } catch {
    return { ok: false, origin: null };
  }
  const configured = typeof env.APP_ALLOWED_ORIGINS === "string"
    ? env.APP_ALLOWED_ORIGINS.split(",").map(value => value.trim()).filter(Boolean)
    : [];
  return {
    ok: normalized === ownOrigin ||
      normalized === "https://appassets.androidplatform.net" ||
      configured.includes(normalized),
    origin: normalized
  };
}

function json(data, status = 200, origin = null) {
  const headers = new Headers({
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store, max-age=0",
    "x-content-type-options": "nosniff"
  });
  if (origin) {
    headers.set("Access-Control-Allow-Origin", origin);
    headers.set("Access-Control-Allow-Methods", "GET, OPTIONS");
    headers.set("Access-Control-Allow-Headers", "Accept, Content-Type");
    headers.append("Vary", "Origin");
  }
  return new Response(JSON.stringify(data), { status, headers });
}

export async function onRequestGet({ request, env = {} }) {
  const access = allowedOrigin(request, env);
  if (!access.ok) return json({ ok: false, error: "Origen no permitido." }, 403);
  return json({
    ok: true,
    databaseRequired: false,
    services: {
      storeSearch: true,
      broadWebSearch: env.WEB_SEARCH_ENABLED !== "false",
      braveSearch: env.WEB_SEARCH_ENABLED === "true" && Boolean(env.BRAVE_SEARCH_API_KEY),
      photoRecognition: env.PHOTO_AI_ENABLED === "true" && Boolean(env.OPENAI_API_KEY),
      ecoAi: env.ECOAI_ENABLED === "true" && Boolean(env.OPENAI_API_KEY)
    }
  }, 200, access.origin);
}

export async function onRequestOptions({ request, env = {} }) {
  const access = allowedOrigin(request, env);
  if (!access.ok) return json({ ok: false, error: "Origen no permitido." }, 403);
  return new Response(null, {
    status: 204,
    headers: access.origin ? {
      "Access-Control-Allow-Origin": access.origin,
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Accept, Content-Type",
      "Access-Control-Max-Age": "86400",
      "Vary": "Origin"
    } : {}
  });
}
