import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { tanstackStart, tsConfigPaths } from "@tanstack/start-config";

export default defineConfig({
  plugins: [
    react(),
    tanstackStart(),
    tsConfigPaths(),
  ],
  server: {
    port: 5173,
  },
});
