import { existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));

function run(command, args) {
  const result = spawnSync(command, args, { cwd: root, stdio: "inherit", shell: process.platform === "win32" });
  if (result.status !== 0) process.exit(result.status || 1);
}

if (!existsSync(resolve(root, "dist/index.html"))) run("npm", ["run", "build"]);
if (!existsSync(resolve(root, "android"))) {
  console.log("Generando el proyecto nativo Android de Capacitor…");
  run("npx", ["cap", "add", "android"]);
}
run("node", ["scripts/install-native-retail.mjs"]);
run("npx", ["cap", "sync", "android"]);
console.log("Android está sincronizado. Ejecuta npm run open:android para abrir Android Studio.");
