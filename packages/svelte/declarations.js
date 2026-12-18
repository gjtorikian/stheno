import { createRequire } from "node:module";
import { emitDts } from "svelte2tsx";

await emitDts({
  libRoot: process.cwd() + "/src",
  declarationDir: "dist",
  svelteShimsPath: createRequire(import.meta.url).resolve("svelte2tsx/svelte-shims-v4.d.ts"),
});
