import { existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const androidRoot = resolve(root, "android");

function run(command, args, cwd = root) {
  const result = spawnSync(command, args, { cwd, stdio: "inherit", shell: process.platform === "win32" });
  if (result.status !== 0) process.exit(result.status || 1);
}

if (!existsSync(androidRoot)) {
  console.error("No existe android/. Ejecuta primero npm run setup:android.");
  process.exit(1);
}
run("npm", ["run", "build"]);
run("node", ["scripts/install-native-retail.mjs"]);
run("npx", ["cap", "sync", "android"]);
const gradle = process.platform === "win32" ? "gradlew.bat" : "./gradlew";
run(gradle, ["assembleDebug"], androidRoot);
console.log("APK generado en android/app/build/outputs/apk/debug/app-debug.apk");
