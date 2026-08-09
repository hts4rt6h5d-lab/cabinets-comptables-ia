import path from "node:path";
import { defineConfig } from "vitest/config";

// Mirrors the "@/*" -> "./src/*" path mapping from tsconfig.json — without
// this, real (non-mocked) "@/..." imports fail to resolve under Vitest even
// though they work fine in `next build` and `next dev`.
export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
});
