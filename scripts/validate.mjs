import { readFile } from "node:fs/promises";
import vm from "node:vm";
const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(match => match[1]).filter(code => code.trim());
for (const [index, code] of scripts.entries()) new vm.Script(code, { filename: `index.html:inline-script-${index + 1}` });
console.log(`OK: ${scripts.length} bloques JavaScript inline analizados.`);
