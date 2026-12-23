import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  root: import.meta.dirname,
  plugins: [react(), tailwindcss()],
  build: {
    outDir: "dist",
    emptyOutDir: true,
    // Course content + question banks are large data files; one bundle is
    // fine for this app and caches well.
    chunkSizeWarningLimit: 3000,
  },
  server: {
    // Local dev only: `bun run dev` (API on :3000) + `bunx vite` for HMR.
    proxy: { "/api": "http://localhost:3000" },
  },
});
