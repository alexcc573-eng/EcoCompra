function json(data) {
  return new Response(JSON.stringify(data), {
    status: 200,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store, max-age=0",
      "x-content-type-options": "nosniff"
    }
  });
}

export async function onRequestGet({ request, env = {} }) {
  const origin = request.headers.get("Origin");
  if (origin) {
    let normalized;
    try {
      normalized = new URL(origin).origin;
      const ownOrigin = new URL(request.url).origin;
      const allowed = new Set([
        ownOrigin,
        "https://appassets.androidplatform.net",
        ...(typeof env.APP_ALLOWED_ORIGINS === "string"
          ? env.APP_ALLOWED_ORIGINS.split(",").map(value => value.trim()).filter(Boolean)
          : [])
      ]);
      if (!allowed.has(normalized)) return json({ ok: false, error: "Origen no permitido." });
    } catch {
      return json({ ok: false, error: "Origen no válido." });
    }
  }

  return json({
    ok: true,
    services: {
      storeSearch: true,
      broadWebSearch: env.WEB_SEARCH_ENABLED === "true" && Boolean(env.BRAVE_SEARCH_API_KEY),
      photoRecognition: env.PHOTO_AI_ENABLED === "true" && Boolean(env.OPENAI_API_KEY),
      ecoAi: env.ECOAI_ENABLED === "true" && Boolean(env.OPENAI_API_KEY)
    }
  });
}
