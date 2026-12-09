import fs from "node:fs";
import path from "node:path";
import { defineConfig } from "vite";

const pkg = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), "package.json"), "utf8")
);
const versionCfg = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), "version.config.json"), "utf8")
);

export default defineConfig({
  root: "frontend",
  envDir: "..",
  base: "./",
  define: {
    __APP_WEB_VERSION__: JSON.stringify(process.env.VITE_APP_VERSION || pkg.version),
    __APP_WEB_BUILD__: JSON.stringify(Number(process.env.VITE_APP_BUILD_NUMBER || 0)),
    __UPDATE_MANIFEST_URL__: JSON.stringify(
      process.env.VITE_UPDATE_MANIFEST_URL || versionCfg.defaultManifestUrl
    ),
    __UPDATE_FALLBACK_MANIFEST_URL__: JSON.stringify(
      process.env.VITE_UPDATE_FALLBACK_MANIFEST_URL || versionCfg.fallbackManifestUrl
    )
  },
  build: {
    outDir: "../dist",
    emptyOutDir: true
  }
});
