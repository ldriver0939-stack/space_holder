import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

// The website is deployed on its own. It never imports Tauri or Rust code:
// everything it shares with the desktop app comes from `@space-holder/shared`.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    outDir: "dist",
    sourcemap: false,
    target: "es2020",
  },
  server: {
    port: 12000,
    host: true,
  },
  preview: {
    port: 12000,
    host: true,
  },
});
