import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// GitHub Pages: defina VITE_BASE="/<nome-do-repositorio>/" no workflow (padrão: /atlas-da-economia-criativa/)
export default defineConfig({
  base: process.env.VITE_BASE ?? "/atlas-da-economia-criativa/",
  plugins: [react()],
  build: {
    target: "es2020",
    sourcemap: false,
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      output: {
        manualChunks: {
          echarts: ["echarts"],
          maplibre: ["maplibre-gl"],
          vendor: ["react", "react-dom", "react-router-dom", "i18next", "react-i18next"],
        },
      },
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./tests/unit/setup.ts"],
    include: ["tests/unit/**/*.test.{ts,tsx}"],
  },
});
