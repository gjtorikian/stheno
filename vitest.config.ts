import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

export default defineConfig({
  root: fileURLToPath(new URL(".", import.meta.url)),
  resolve: {
    alias: {
      "@yettoapp/stheno": fileURLToPath(new URL("./packages/core/src/index.ts", import.meta.url)),
    },
  },
  test: {
    environment: "jsdom",
    include: ["packages/core/src/**/*.test.ts", "tests/*.test.ts"],
    globals: true,
    setupFiles: ["./packages/core/src/test-setup.ts"],
  },
});
