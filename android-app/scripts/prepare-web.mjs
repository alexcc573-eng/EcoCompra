import { cp, copyFile, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = dirname(fileURLToPath(import.meta.url));
const mobileRoot = resolve(scriptDir, "..");
const repoRoot = resolve(mobileRoot, "..");
const webRoot = resolve(mobileRoot, "www");
const apiBaseUrl = (process.env.VITE_ECOCOMPRA_API_BASE || "https://ecocompra.pages.dev").replace(/\/$/, "");

await rm(webRoot, { recursive: true, force: true });
await mkdir(webRoot, { recursive: true });

await copyFile(resolve(repoRoot, "index.html"), resolve(webRoot, "index.html"));
await cp(resolve(repoRoot, "assets"), resolve(webRoot, "assets"), { recursive: true });
await copyFile(resolve(repoRoot, "manifest.webmanifest"), resolve(webRoot, "manifest.webmanifest"));
await copyFile(resolve(repoRoot, "sw.js"), resolve(webRoot, "sw.js"));
await copyFile(resolve(mobileRoot, "src/mobile-bridge.js"), resolve(webRoot, "mobile-bridge.js"));

let html = await readFile(resolve(webRoot, "index.html"), "utf8");
const configScript = `<script>window.ECOCOMPRA_CONFIG = Object.assign({}, window.ECOCOMPRA_CONFIG || {}, { apiBaseUrl: ${JSON.stringify(apiBaseUrl)} });</script>`;
if (!html.includes("window.ECOCOMPRA_CONFIG")) {
  html = html.replace("</head>", `${configScript}\n</head>`);
}
if (!html.includes("mobile-bridge.js")) {
  html = html.replace("</body>", '<script type="module" src="./mobile-bridge.js"></script>\n</body>');
}
await writeFile(resolve(webRoot, "index.html"), html, "utf8");

console.log("EcoCompra Android: se preparó la aplicación web existente para Capacitor.");
console.log("API base:", apiBaseUrl);
