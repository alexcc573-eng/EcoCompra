const normalize = (value) => String(value || "")
  .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  .toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

export function classifyLocalIntent(question) {
  const text = normalize(question);
  if (/\b(iso|certificado|certificados|certificada|certificadas|certificacion|norma|14001|9001|45001)\b/.test(text)) return "iso";
  if (/\b(ecoscore|eco score|impacto ambiental|ambiental|contaminacion|contaminante|huella|carbono|material|materiales|reciclaje|sostenibilidad|reparabilidad|energia)\b/.test(text)) return "environment";
  if (/\b(compara|comparar|comparacion|diferencia|versus|contra| vs |mejor entre)\b/.test(text)) return "compare";
  if (/\b(precio|cuanto cuesta|cuanto vale|donde comprar|donde venden|busca|buscar|encuentra|comprar|tienda|oferta|barato|economico|recomiendame|recomienda|recomiendas|producto|celular|telefono|audifono|laptop|computadora|tablet|televisor|refrigeradora|lavadora|cargador|mochila|zapatilla)\b/.test(text)) return "search";
  if (/\b(hola|buenos dias|buenas tardes|buenas noches|gracias|quien eres|que puedes hacer)\b/.test(text)) return "greeting";
  return "general";
}

export function extractLocalProductQuery(question) {
  let query = String(question || "").trim();
  query = query.replace(/^(?:hola|oye|ecoai|por favor)[,\s]*/i, "");
  query = query.replace(/\b(?:quiero comprar|quisiera comprar|me gustaria comprar|d[oó]nde puedo comprar|d[oó]nde venden|cu[aá]nto cuesta|cu[aá]nto vale|precio de|busca|buscar|encuentra|recomi[eé]ndame|recomienda|recomendar|me recomiendas|comparame|comp[aá]rame|compara|necesito|estoy buscando|me interesa|en las tiendas|en tienda|en tiendas online|online|por favor)\b/gi, " ");
  query = query.replace(/[¿?¡!,]/g, " ").replace(/\s+/g, " ").trim().replace(/^(?:el|la|los|las|un|una|unos|unas)\s+/i, "").replace(/\s+/g, " ").trim();
  return query.length >= 2 ? query.slice(0, 100) : String(question || "").trim().slice(0, 100);
}

function money(value) {
  return new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN", maximumFractionDigits: 2 }).format(value);
}

function liveOffers(products, now = Date.now()) {
  return (Array.isArray(products) ? products : []).flatMap(product =>
    (Array.isArray(product?.offers) ? product.offers : [])
      .filter(offer => {
        const observed = Date.parse(offer?.observedAt || "");
        return offer?.source === "store_api" && offer.currency === "PEN" &&
          Number.isFinite(offer.amount) && offer.amount > 0 &&
          offer.availability !== "out_of_stock" &&
          Number.isFinite(observed) && now >= observed && now - observed <= 15 * 60 * 1000;
      })
      .map(offer => ({ product, offer }))
  ).sort((a, b) => a.offer.amount - b.offer.amount);
}

export function createLocalEcoAiReply(question, products = [], context = {}) {
  const intent = classifyLocalIntent(question);
  const list = Array.isArray(products) ? products : [];

  if (intent === "greeting") {
    return {
      text: "¡Hola! Soy ECOAI Local. Puedo buscar precios actuales en las tiendas que permitan consulta directa, ordenar ofertas, ayudarte a comparar productos y revisar la evidencia ambiental disponible. Tus consultas se procesan en este dispositivo.",
      action: { label: "Buscar productos", view: "real" }
    };
  }

  if (intent === "iso") {
    const brand = list.find(product => product?.brand)?.brand || "";
    return {
      text: "Para verificar una certificación ISO no basta con el logotipo de la marca. Comprueba el nombre legal de la empresa, el número del certificado, la norma y su versión (por ejemplo ISO 14001), el alcance, las sedes cubiertas, el organismo certificador y la vigencia. En esta versión local no puedo confirmar automáticamente un certificado en un registro externo; por eso no marcaré una marca como certificada sin un documento verificable." +
        (brand ? " Marca detectada en los resultados: " + brand + "." : ""),
      action: { label: "Ver criterios de evaluación", view: "method" }
    };
  }

  if (intent === "environment") {
    const product = list.find(item => item && (item.impact || item.materials?.length || item.footprint));
    if (!product) {
      return {
        text: "EcoScore necesita un producto y evidencia concreta. Busca primero el modelo exacto. Después revisaré consumo energético, materiales declarados, reparabilidad y huella de ciclo de vida. Si faltan fuentes verificables, mostraré «información insuficiente» en vez de inventar una puntuación.",
        action: { label: "Buscar un producto", view: "real" }
      };
    }
    const impact = typeof context.getImpact === "function" ? context.getImpact(product) : null;
    const parts = [];
    if (impact?.energy?.status === "documented") {
      parts.push("Consumo publicado: " + impact.energy.annualKwh + " kWh/año.");
    }
    if (impact?.lifeCycle?.status === "documented_climate") {
      parts.push("Huella de ciclo de vida documentada: " + impact.lifeCycle.kgCo2e + " kg CO₂e por " + impact.lifeCycle.functionalUnit + ".");
    }
    const materials = Array.isArray(product.materials) ? product.materials.length : 0;
    if (materials) parts.push("La ficha aporta " + materials + " declaraciones de materiales; deben revisarse sus fuentes.");
    if (!parts.length) {
      return {
        text: "Para " + (product.name || "este producto") + " todavía no hay evidencia suficiente para asignar una puntuación ambiental verificable. No confundir ausencia de datos con bajo impacto. Se necesita información del modelo exacto y fuentes del fabricante o análisis de ciclo de vida.",
        action: { label: "Ver metodología EcoScore", view: "method" }
      };
    }
    return {
      text: "Revisión ambiental de " + (product.name || "el producto") + ": " + parts.join(" ") + " Estos indicadores no equivalen por sí solos a una medición de toda la contaminación ni justifican una nota global si falta evidencia.",
      action: { label: "Ver metodología EcoScore", view: "method" }
    };
  }

  if (intent === "compare") {
    return {
      text: "Puedo comparar los resultados que hayas buscado. Selecciona al menos dos productos de la misma categoría y variante; revisaré precios consultados, características publicadas y evidencia ambiental disponible. No mezclaré variantes distintas como si fueran el mismo modelo.",
      action: { label: "Abrir comparador", view: "shopCompare" }
    };
  }

  if (intent === "search") {
    const offers = liveOffers(list);
    if (!offers.length) {
      return {
        text: "En esta consulta no obtuve ofertas directas con precio vigente verificable. No voy a mostrar precios guardados o antiguos como si fueran actuales. Puedes probar con la marca y el modelo exactos o abrir las tiendas que aparecen en los resultados para consultar su publicación.",
        action: { label: "Ver tiendas y resultados", view: "real" }
      };
    }
    const budget = Number(context.budget);
    const withinBudget = Number.isFinite(budget) && budget > 0
      ? offers.filter(item => item.offer.amount <= budget)
      : offers;
    const chosen = (withinBudget.length ? withinBudget : offers).slice(0, 3);
    const lines = chosen.map((item, index) =>
      (index + 1) + ". " + (item.product.name || item.product.model || "Producto") +
      " — " + money(item.offer.amount) + " en " + item.offer.merchant +
      (item.offer.seller && item.offer.seller !== item.offer.merchant ? " (" + item.offer.seller + ")" : "") +
      ". Consultado: " + new Date(item.offer.observedAt).toLocaleString("es-PE", { timeZone: "America/Lima" }) + "."
    );
    const cheapest = chosen[0];
    const budgetNote = Number.isFinite(budget) && budget > 0
      ? (withinBudget.length ? " Consideré tu presupuesto de " + money(budget) + "." : " No encontré una oferta dentro de tu presupuesto de " + money(budget) + "; te muestro las más económicas disponibles.")
      : "";
    return {
      text: "Encontré " + offers.length + " oferta(s) directa(s) con precio en soles y consulta reciente. Las opciones más económicas son:\n" +
        lines.join("\n") + budgetNote +
        "\n\nLos importes pueden cambiar y no incluyen envío cuando la tienda no publica ese costo. Confirma variante, stock, garantía y precio final antes de pagar.",
      action: { label: "Ver ofertas y comparar", view: "real" }
    };
  }

  return {
    text: "Soy ECOAI Local, un asistente de compra que funciona sin enviar esta conversación a un servidor de IA. Puedo ayudarte con búsquedas directas, comparación, presupuesto, evidencia ambiental y revisión de certificaciones. Para recomendar una compra, dime el producto y, si tienes, tu presupuesto.",
    action: { label: "Ir al buscador", view: "real" }
  };
}

export function extractLocalPhotoQuery(ocrText, labels = []) {
  const text = String(ocrText || "").replace(/\r/g, "\n");
  const lines = [...new Set(text.split("\n").map(line => line.replace(/[^\p{L}\p{N}./+ -]/gu, " ").replace(/\s+/g, " ").trim())
    .filter(line => line.length >= 3 && line.length <= 90)
    .filter(line => !/^(?:made in|hecho en|input|output|model no|serial|s n|imei|fcc|ce|www\.|https?)/i.test(line)))];
  const joined = lines.join(" ");
  const normalized = normalize(joined);
  const brands = [
    "Apple", "Samsung", "Xiaomi", "POCO", "Redmi", "Motorola", "Huawei", "Honor", "OPPO", "Vivo",
    "Realme", "OnePlus", "Sony", "JBL", "Bose", "Logitech", "Lenovo", "HP", "Dell", "ASUS",
    "Acer", "AOC", "LG", "TCL", "Hisense", "Philips", "Panasonic", "Canon", "Nikon", "Nintendo"
  ];
  const brand = brands.find(name => normalized.includes(normalize(name))) || "";
  const modelPattern = /\b(?:[A-Z]{1,5}[- ]?\d{2,}[A-Z0-9-]*|(?:Galaxy|Redmi|POCO|iPhone|ThinkPad|IdeaPad|WH[- ]?1000XM|WF[- ]?1000XM)\s*[A-Z0-9.+ -]{1,24})\b/i;
  const modelMatch = joined.match(modelPattern);
  const rawModel = modelMatch ? modelMatch[0].trim().replace(/\s+/g, " ") : "";
  const model = brand && normalize(rawModel).startsWith(normalize(brand)) ? rawModel.slice(brand.length).trim() : rawModel;
  const labelList = (Array.isArray(labels) ? labels : []).filter(item => item && Number(item.confidence) >= 0.45)
    .slice(0, 6).map(item => String(item.text || "").trim()).filter(Boolean);
  const labelText = normalize(labelList.join(" "));
  const categoryMap = [
    [/mobile phone|cell phone|smartphone|telephone/, "celular"],
    [/headphone|headset|earphone/, "audifonos"],
    [/laptop|computer|keyboard|monitor/, "computadora"],
    [/television|tv|screen/, "televisor"],
    [/refrigerator|fridge/, "refrigeradora"],
    [/washing machine/, "lavadora"],
    [/watch|wristwatch/, "reloj"],
    [/camera/, "camara"],
    [/shoe|sneaker|footwear/, "calzado"],
    [/bottle/, "botella"],
    [/backpack|bag/, "mochila"],
    [/chair|furniture/, "mueble"]
  ];
  const category = categoryMap.find(([pattern]) => pattern.test(labelText))?.[1] || "";
  const query = [brand, model].filter(Boolean).join(" ").trim() || lines.slice(0, 2).join(" ").slice(0, 90) || category;
  const confidence = brand && model ? 0.88 : model ? 0.76 : brand || lines.length ? 0.62 : category ? 0.48 : 0;
  return {
    isProduct: Boolean(query && (brand || model || category || lines.length)),
    brand,
    model,
    category,
    query,
    confidence,
    visibleText: lines.slice(0, 8),
    labels: labelList
  };
}
