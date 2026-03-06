import { defineConfig } from "vitest/config";
import { resolve } from "node:path";

export default defineConfig({
  server: {
    host: "127.0.0.1"
  },
  resolve: {
    alias: {
      "@": resolve(__dirname, ".")
    }
  },
  test: {
    api: {
      host: "127.0.0.1"
    },
    globals: true,
    environment: "happy-dom",
    setupFiles: ["./tests/setup.ts"]
  }
});
