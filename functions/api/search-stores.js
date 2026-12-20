const STORES = [
  { id: "promart", origin: "https://www.promart.pe" },
  { id: "plazavea", origin: "https://www.plazavea.com.pe" },
  { id: "oechsle", origin: "https://www.oechsle.pe" },
  { id: "coolbox", origin: "https://www.coolbox.pe" },
  { id: "metro", origin: "https://www.metro.pe" }
];

const SEARCH_PATH = "/api/catalog_system/pub/products/search";
const PAGE_SIZE = 8;
const REQUEST_TIMEOUT_MS = 7000;
const MAX_RESPONSE_CHARS = 1_500_000;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "public, max-age=15, s-maxage=30",
      "x-content-type-options": "nosniff"
    }
  });
}

function validOrigin(request) {
  const origin = request.headers.get("Origin");
  if (!origin) return true;
  try {
    return new URL(origin).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}

function normalizeQuery(value) {
  if (typeof value !== "string") return "";
  return value.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 100);
}

function isBarcode(query) {
  return /^\d[\d\s-]*$/.test(query) && /^(?:\d{8}|\d{12,14})$/.test(query.replace(/[\s-]/g, ""));
}

async function queryStore(store, query, fetcher) {
  const url = new URL(SEARCH_PATH, store.origin);
  url.searchParams.set("_from", "0");
  url.searchParams.set("_to", String(PAGE_SIZE - 1));
  if (isBarcode(query)) {
    url.searchParams.set("fq", "alternateIds_Ean:" + query.replace(/[\s-]/g, ""));
  } else {
    url.searchParams.set("ft", query);
  }

  const upstream = await fetcher(url.href, {
    method: "GET",
    headers: { Accept: "application/json" },
    credentials: "omit",
    redirect: "error",
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
  });

  if (upstream.status === 429 || upstream.status === 503) {
    throw new Error("La tienda limitó temporalmente las consultas.");
  }
  if (!upstream.ok) throw new Error("La tienda no respondió correctamente.");

  const length = Number(upstream.headers.get("content-length") || 0);
  if (length > MAX_RESPONSE_CHARS) throw new Error("La respuesta de la tienda es demasiado grande.");

  const text = await upstream.text();
  if (text.length > MAX_RESPONSE_CHARS) throw new Error("La respuesta de la tienda es demasiado grande.");
  const products = JSON.parse(text);
  if (!Array.isArray(products)) throw new Error("La tienda devolvió un formato no válido.");
  return products;
}

export async function handleStoreSearch(context, fetcher = fetch) {
  const { request } = context;
  if (!validOrigin(request)) {
    return json({ ok: false, error: "Origen no permitido." }, 403);
  }
  if (request.method !== "GET") {
    return json({ ok: false, error: "Método no permitido." }, 405);
  }

  const query = normalizeQuery(new URL(request.url).searchParams.get("q"));
  if (query.length < 2) {
    return json({ ok: false, error: "Escribe al menos dos caracteres para buscar." }, 400);
  }
  if (/^https?:\/\//i.test(query) || /[<>]/.test(query)) {
    return json({ ok: false, error: "La búsqueda debe ser un nombre, modelo o código de producto." }, 400);
  }

  const stores = await Promise.all(STORES.map(async store => {
    try {
      const products = await queryStore(store, query, fetcher);
      return { id: store.id, products };
    } catch (error) {
      const message = error?.name === "TimeoutError"
        ? "La consulta superó el tiempo de espera."
        : error?.message === "La tienda limitó temporalmente las consultas."
          ? error.message
          : "No se pudo consultar esta tienda en este momento.";
      return { id: store.id, products: [], error: message };
    }
  }));

  const successful = stores.filter(store => !store.error).length;
  const issues = successful === 0
    ? ["Las tiendas no respondieron. El catálogo local sigue disponible; vuelve a intentarlo más tarde."]
    : stores.filter(store => store.error).map(store => {
        const name = STORES.find(item => item.id === store.id)?.id || store.id;
        return "No se pudo consultar " + name + ".";
      });

  return json({
    ok: true,
    query,
    queried_at: new Date().toISOString(),
    stores,
    issues
  });
}

export async function onRequestGet(context) {
  return handleStoreSearch(context);
}
