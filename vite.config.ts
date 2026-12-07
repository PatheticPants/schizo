import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  build: { target: "es2022" },
  // css: true lets the palette test read tokens.css; by default the test runner blanks stylesheets.
  test: { include: ["src/**/*.test.ts"], css: true },
});
