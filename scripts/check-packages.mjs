import assert from "node:assert/strict";
import { access } from "node:fs/promises";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
for (const suffix of ["", "-react", "-vue", "-svelte"]) {
  const name = "@yettoapp/stheno" + suffix;
  const entry = suffix ? "SthenoEditor" : "sthenoConfig";
  assert.ok((await import(name))[entry], name);
  if (suffix !== "-svelte") assert.ok(require(name)[entry], name);
  await access(new URL("./index.d.ts", import.meta.resolve(name)));
}
await access(new URL("./SthenoEditor.svelte.d.ts", import.meta.resolve("@yettoapp/stheno-svelte")));
