// 443: schnelle Tests der Rechenlogik (ohne Browser): npm test
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  define: { __BUILD_TIME__: JSON.stringify(new Date().toISOString()), __TESTVERSION__: "false" },   // wie in vite.config.js
  test: { include: ["src/**/*.test.{js,jsx}"], environment: "node" },
});
