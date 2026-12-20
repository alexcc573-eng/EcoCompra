import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const mobileRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const androidRoot = resolve(mobileRoot, "android");
const appId = "com.ecocompra.app";
const packagePath = appId.replaceAll(".", "/");
const javaRoot = resolve(androidRoot, "app/src/main/java", packagePath);
const mainActivity = resolve(javaRoot, "MainActivity.java");
const pluginSource = resolve(mobileRoot, "native/EcoRetailPlugin.java");
const pluginTarget = resolve(javaRoot, "EcoRetailPlugin.java");

await mkdir(javaRoot, { recursive: true });
await copyFile(pluginSource, pluginTarget);

let main = await readFile(mainActivity, "utf8");
if (!main.includes("registerPlugin(EcoRetailPlugin.class)")) {
  if (!main.includes("extends BridgeActivity")) {
    throw new Error("MainActivity no extiende BridgeActivity; no se puede registrar EcoRetailPlugin de forma segura.");
  }
  if (!main.includes("import android.os.Bundle;")) {
    main = main.replace(/(package [^;]+;\s*)/, "$1\nimport android.os.Bundle;");
  }
  const classOpen = main.indexOf("{", main.indexOf("class MainActivity"));
  if (classOpen < 0) throw new Error("No se encontró el cuerpo de MainActivity.");
  const registration = `
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(EcoRetailPlugin.class);
        super.onCreate(savedInstanceState);
    }
`;
  main = main.slice(0, classOpen + 1) + registration + main.slice(classOpen + 1);
  await writeFile(mainActivity, main, "utf8");
}

const manifestPath = resolve(androidRoot, "app/src/main/AndroidManifest.xml");
let manifest = await readFile(manifestPath, "utf8");
if (!manifest.includes('android.permission.INTERNET')) {
  manifest = manifest.replace(/(<manifest\\b[^>]*>)/, '$1\n    <uses-permission android:name="android.permission.INTERNET" />');
  await writeFile(manifestPath, manifest, "utf8");
}

console.log("EcoCompra: puente nativo instalado. Las consultas salen directamente del teléfono a fuentes HTTPS públicas.");
