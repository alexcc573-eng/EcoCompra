import { cp, copyFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = dirname(fileURLToPath(import.meta.url));
const mobileRoot = resolve(scriptDir, "..");
const webRoot = resolve(mobileRoot, "www");
const distRoot = resolve(mobileRoot, "dist");

await mkdir(distRoot, { recursive: true });
await cp(resolve(webRoot, "assets"), resolve(distRoot, "assets"), { recursive: true, force: true });
await copyFile(resolve(webRoot, "manifest.webmanifest"), resolve(distRoot, "manifest.webmanifest"));
await copyFile(resolve(webRoot, "sw.js"), resolve(distRoot, "sw.js"));
console.log("Recursos estáticos de EcoCompra copiados a dist.");
