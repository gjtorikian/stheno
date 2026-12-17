import { defineConfig } from "rolldown";

export default defineConfig({
  input: "src/index.ts",
  external: (id) => !id.startsWith(".") && !id.startsWith("/"),
  output: [
    { file: "dist/index.cjs", format: "cjs" },
    { dir: "./dist", format: "es" },
  ],
});
