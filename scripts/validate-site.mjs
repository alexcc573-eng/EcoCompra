import { access, readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const htmlPath = resolve(root, "web/index.html");
const cssPath = resolve(root, "web/assets/site.css");
const jsPath = resolve(root, "web/assets/site.js");

const [html, css, js] = await Promise.all([
  readFile(htmlPath, "utf8"),
  readFile(cssPath, "utf8"),
  readFile(jsPath, "utf8")
]);

const errors = [];
const assert = (condition, message) => { if (!condition) errors.push(message); };

assert(/<html lang="es-PE">/i.test(html), "Falta lang=es-PE.");
assert(/<meta name="viewport"/i.test(html), "Falta meta viewport.");
assert(/<meta name="description"/i.test(html), "Falta meta description.");
assert(/<main\b/i.test(html) && /<\/main>/i.test(html), "Falta el elemento main.");
assert(/<title>[^<]+<\/title>/i.test(html), "Falta un title válido.");
assert(/href="\.\.\/index\.html"/.test(html), "No se encontró el enlace a la aplicación PWA.");
assert(/site\.css/.test(html) && /site\.js/.test(html), "No se encontraron los recursos CSS/JS.");
assert(css.includes("@media") && css.includes("prefers-reduced-motion"), "Faltan estilos responsive o reduced-motion.");

try { new vm.Script(js, { filename: "web/assets/site.js" }); }
catch (error) { errors.push("JavaScript del sitio inválido: " + error.message); }

const localRefs = [...html.matchAll(/(?:href|src)="([^"]+)"/g)]
  .map((match) => match[1])
  .filter((value) => !/^(?:https?:|mailto:|tel:|#|data:|javascript:)/i.test(value));

for (const ref of localRefs) {
  const pathname = ref.split("#")[0].split("?")[0];
  if (!pathname) continue;
  try { await access(resolve(dirname(htmlPath), pathname)); }
  catch { errors.push("Recurso local no encontrado: " + ref); }
}

const openDetails = (html.match(/<details\b/g) || []).length;
const summaries = (html.match(/<summary\b/g) || []).length;
assert(openDetails === summaries, "Cada details debe tener un summary.");

if (errors.length) {
  console.error("Validación del sitio: ERROR");
  errors.forEach((error) => console.error("- " + error));
  process.exitCode = 1;
} else {
  console.log("OK: landing, metadatos, enlaces locales, CSS y JavaScript validados.");
}