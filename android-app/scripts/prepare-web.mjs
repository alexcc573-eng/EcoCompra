import { cp, copyFile, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = dirname(fileURLToPath(import.meta.url));
const mobileRoot = resolve(scriptDir, "..");
const repoRoot = resolve(mobileRoot, "..");
const webRoot = resolve(mobileRoot, "www");

await rm(webRoot, { recursive: true, force: true });
await mkdir(webRoot, { recursive: true });

await copyFile(resolve(repoRoot, "index.html"), resolve(webRoot, "index.html"));
await cp(resolve(repoRoot, "assets"), resolve(webRoot, "assets"), { recursive: true });
await copyFile(resolve(repoRoot, "manifest.webmanifest"), resolve(webRoot, "manifest.webmanifest"));
await copyFile(resolve(repoRoot, "sw.js"), resolve(webRoot, "sw.js"));
await copyFile(resolve(mobileRoot, "src/mobile-bridge.js"), resolve(webRoot, "mobile-bridge.js"));
await copyFile(resolve(mobileRoot, "src/local-ai.js"), resolve(webRoot, "local-ai.js"));

let html = await readFile(resolve(webRoot, "index.html"), "utf8");
if (!html.includes("mobile-bridge.js")) {
  html = html.replace("</body>", '<script type="module" src="./mobile-bridge.js"></script>\n</body>');
}
await writeFile(resolve(webRoot, "index.html"), html, "utf8");

console.log("EcoCompra Android: se preparó la aplicación web existente para Capacitor.");
console.log("EcoCompra Android: búsquedas y ECOAI locales; sin API propia ni base de datos.");
