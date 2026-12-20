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
    try {
      if (new URL(origin).origin !== new URL(request.url).origin) {
        return json({ ok: false, error: "Origen no permitido." });
      }
    } catch {
      return json({ ok: false, error: "Origen no válido." });
    }
  }
  return json({
    ok: true,
    services: {
      photoRecognition: env.PHOTO_AI_ENABLED === "true" && Boolean(env.OPENAI_API_KEY) && Boolean(env.ECOCOMPRA_DB),
      broadWebSearch: env.WEB_SEARCH_ENABLED === "true" && Boolean(env.BRAVE_SEARCH_API_KEY) && Boolean(env.ECOCOMPRA_DB)
    }
  });
}
