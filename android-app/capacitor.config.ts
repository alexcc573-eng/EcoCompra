import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.ecocompra.app",
  appName: "EcoCompra",
  webDir: "dist",
  server: {
    hostname: "appassets.androidplatform.net",
    androidScheme: "https"
  },
  android: {
    allowMixedContent: false
  }
};

export default config;
