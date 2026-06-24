import { createRequire } from "node:module";
import { defineConfig } from "vitest/config";

// The package's ESM build references a missing internal .mjs file; resolve the
// working CommonJS entry by absolute path so Vite skips the exports map.
const require = createRequire(import.meta.url);
// In this CJS context, the package root resolves via the "require" condition
// to the CommonJS entry — exactly the file we want.
const cjsEntry = require.resolve("libsodium-wrappers-sumo");

export default defineConfig({
  test: { environment: "node" },
  resolve: {
    alias: { "libsodium-wrappers-sumo": cjsEntry },
  },
});
