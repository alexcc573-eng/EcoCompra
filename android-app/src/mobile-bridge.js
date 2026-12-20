import { App } from "@capacitor/app";
import { Capacitor, CapacitorHttp } from "@capacitor/core";
import { Camera } from "@capacitor/camera";
import { Browser } from "@capacitor/browser";
import { NativeOcr } from "capacitor-native-ocr";
import { ImageLabeling } from "@capacitor-mlkit/image-labeling";
import { createLocalEcoAiReply, extractLocalPhotoQuery, classifyLocalIntent, extractLocalProductQuery } from "./local-ai.js";

if (Capacitor.isNativePlatform()) {
  // Android performs retailer requests directly from the device through the
  // native HTTP stack. No EcoCompra API server or price database is involved.
  window.ECOCOMPRA_CONFIG = Object.assign({}, window.ECOCOMPRA_CONFIG || {});
  delete window.ECOCOMPRA_CONFIG.apiBaseUrl;
  window.ECOCOMPRA_NATIVE_AI = {
    ocr: NativeOcr,
    imageLabeling: ImageLabeling,
    extractPhotoQuery: extractLocalPhotoQuery
  };
  window.ECOCOMPRA_LOCAL_AI = { createReply: createLocalEcoAiReply, classify: classifyLocalIntent, extractProductQuery: extractLocalProductQuery };

  window.ECOCOMPRA_HTTP_FETCH = async (input, init = {}) => {
    const source = input instanceof Request ? input : null;
    const url = source ? source.url : String(input);
    const method = String(init.method || source?.method || "GET").toUpperCase();
    const requestHeaders = new Headers(init.headers || source?.headers || {});
    const headers = Object.fromEntries(requestHeaders.entries());
    if (init.signal?.aborted) throw new DOMException("La consulta fue cancelada.", "AbortError");
    let data = init.body;
    if (data instanceof URLSearchParams) data = data.toString();
    if (typeof data === "string" && /application\/json/i.test(headers["content-type"] || "")) {
      try { data = JSON.parse(data); } catch {}
    }
    const result = await CapacitorHttp.request({
      url,
      method,
      headers,
      ...(data == null ? {} : { data }),
      connectTimeout: 10000,
      readTimeout: 15000,
      responseType: "json"
    });
    if (init.signal?.aborted) throw new DOMException("La consulta fue cancelada.", "AbortError");
    const responseHeaders = new Headers(result.headers || {});
    if (!responseHeaders.has("content-type")) responseHeaders.set("content-type", "application/json; charset=utf-8");
    const body = result.data == null ? "" : typeof result.data === "string" ? result.data : JSON.stringify(result.data);
    return new Response(body, { status: result.status || 200, headers: responseHeaders });
  };

  document.addEventListener("click", event => {
    const anchor = event.target.closest?.('a[href^="https://"]');
    if (!anchor || anchor.hasAttribute("download")) return;
    let destination;
    try { destination = new URL(anchor.href); } catch { return; }
    if (destination.origin === location.origin) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    Browser.open({ url: destination.href }).catch(() => {
      window.open(destination.href, "_blank", "noopener,noreferrer");
    });
  }, true);

  window.ECOCOMPRA_PLATFORM = "android";
  window.ECOCOMPRA_MOBILE_READY = true;
  const ecoAiMode = document.getElementById("ecoai-mode");
  if (ecoAiMode) ecoAiMode.textContent = "ECOAI local · sin nube";

  const style = document.createElement("style");
  style.textContent = `
    .eco-mobile-picker-backdrop{position:fixed;inset:0;z-index:99999;display:flex;align-items:flex-end;justify-content:center;background:rgba(7,18,12,.58);padding:16px}
    .eco-mobile-picker{width:min(100%,480px);padding:22px;border-radius:24px 24px 18px 18px;background:#fff;color:#173d2b;box-shadow:0 20px 70px rgba(0,0,0,.25);font-family:inherit}
    .eco-mobile-picker h2{margin:0 0 6px;font-size:1.25rem}
    .eco-mobile-picker p{margin:0 0 16px;color:#63736a;font-size:.9rem}
    .eco-mobile-picker button{display:flex;width:100%;align-items:center;gap:12px;min-height:52px;margin-top:9px;padding:12px 15px;border:1px solid #dce7de;border-radius:14px;background:#f7faf7;color:#173d2b;font:inherit;font-weight:750;text-align:left}
    .eco-mobile-picker button[data-choice=cancel]{justify-content:center;background:#fff;color:#64736a}
    .eco-mobile-picker button:disabled{opacity:.55}
  `;
  document.head.append(style);

  let pendingInput = null;
  let cameraBusy = false;

  function closePicker() {
    document.querySelector(".eco-mobile-picker-backdrop")?.remove();
  }

  function showPicker(input) {
    if (cameraBusy) return;
    pendingInput = input;
    const backdrop = document.createElement("div");
    backdrop.className = "eco-mobile-picker-backdrop";
    backdrop.innerHTML = `
      <section class="eco-mobile-picker" role="dialog" aria-modal="true" aria-labelledby="eco-mobile-picker-title">
        <h2 id="eco-mobile-picker-title">Identificar producto</h2>
        <p>Elige cómo quieres proporcionar la fotografía.</p>
        <button type="button" data-choice="camera"><span aria-hidden="true">📷</span> Tomar una fotografía</button>
        <button type="button" data-choice="gallery"><span aria-hidden="true">▧</span> Elegir desde la galería</button>
        <button type="button" data-choice="cancel">Cancelar</button>
      </section>`;
    backdrop.addEventListener("click", event => {
      if (event.target === backdrop) closePicker();
    });
    backdrop.querySelectorAll("button").forEach(button => {
      button.addEventListener("click", async () => {
        const choice = button.dataset.choice;
        if (choice === "cancel") {
          closePicker();
          pendingInput = null;
          return;
        }
        backdrop.querySelectorAll("button").forEach(item => { item.disabled = true; });
        button.textContent = choice === "camera" ? "Abriendo cámara…" : "Abriendo galería…";
        cameraBusy = true;
        try {
          try { localStorage.setItem("ecoCompraPendingScanTarget", pendingInput?.id || "scan-file"); } catch {}
          if (choice === "camera") {
            const result = await Camera.takePhoto({
              quality: 88,
              targetWidth: 1600,
              targetHeight: 1600,
              includeMetadata: true
            });
            await deliverPhoto(result, pendingInput);
          } else {
            const selection = await Camera.chooseFromGallery({
              quality: 88,
              targetWidth: 1600,
              targetHeight: 1600,
              includeMetadata: true
            });
            const result = selection?.results?.[0];
            if (result) await deliverPhoto(result, pendingInput);
          }
        } catch (error) {
          const code = error?.code ? ` [${error.code}]` : "";
          window.alert(`No se pudo obtener la fotografía${code}. ${error?.message || "Inténtalo nuevamente."}`);
        } finally {
          cameraBusy = false;
          closePicker();
          pendingInput = null;
        }
      });
    });
    document.body.append(backdrop);
    backdrop.querySelector('button[data-choice="camera"]')?.focus();
  }

  async function deliverPhoto(result, input) {
    if (!input) return;
    const source = result?.webPath || result?.uri;
    if (!source) throw new Error("El sistema no devolvió una ruta de imagen.");
    input.dataset.nativePhotoPath = result?.path || result?.uri || "";
    const response = await fetch(source);
    if (!response.ok) throw new Error("No se pudo leer la fotografía del dispositivo.");
    const blob = await response.blob();
    const mime = blob.type || "image/jpeg";
    const extension = mime.includes("png") ? "png" : mime.includes("webp") ? "webp" : "jpg";
    const file = new File([blob], `ecocompra-${Date.now()}.${extension}`, {
      type: mime,
      lastModified: Date.now()
    });
    const transfer = new DataTransfer();
    transfer.items.add(file);
    input.files = transfer.files;
    input.dispatchEvent(new Event("change", { bubbles: true }));
    try { localStorage.removeItem("ecoCompraPendingScanTarget"); } catch {}
  }

  document.addEventListener("click", event => {
    const input = event.target.closest?.("#scan-file, #buyer-scan");
    const label = event.target.closest?.('label[for="scan-file"], label[for="buyer-scan"]');
    const target = input || (label ? document.getElementById(label.htmlFor) || label.querySelector("input[type=file]") : null);
    if (!target) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    showPicker(target);
  }, true);

  App.addListener("appRestoredResult", async event => {
    if (event?.pluginId !== "Camera" || !event.success || !event.data) return;
    let targetId = "scan-file";
    try { targetId = localStorage.getItem("ecoCompraPendingScanTarget") || targetId; } catch {}
    const input = document.getElementById(targetId) || document.getElementById("scan-file") || document.getElementById("buyer-scan");
    try {
      await deliverPhoto(event.data, input);
    } catch (error) {
      console.warn("EcoCompra: no se pudo restaurar la fotografía", error?.message || "unknown");
    }
  });
} else {
  window.ECOCOMPRA_PLATFORM = "web";
  window.ECOCOMPRA_MOBILE_READY = true;
}
