import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const buildId = new Date().toISOString();

export default defineConfig({
  plugins: [
    react(),
    {
      name: "antor-rift-version-json",
      generateBundle() {
        this.emitFile({
          type: "asset",
          fileName: "version.json",
          source: JSON.stringify({ app: "ANTOR RIFT UNIVERSAL", version: buildId })
        });
      }
    }
  ],
  define: { __APP_BUILD_ID__: JSON.stringify(buildId) },
  server: { port: 5173, strictPort: true },
  build: { sourcemap: false }
});
