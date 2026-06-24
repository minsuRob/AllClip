import { defineConfig } from "tsup";

// Bundle the Electron main + preload. Electron and electron-updater are provided
// at runtime / by electron-builder, so they stay external; the workspace
// packages are bundled in so the packaged app is self-contained.
export default defineConfig({
  entry: {
    "main/index": "src/main/index.ts",
    "preload/index": "src/preload/index.ts",
  },
  format: ["cjs"],
  platform: "node",
  target: "node20",
  outDir: "dist",
  clean: true,
  sourcemap: true,
  external: ["electron", "electron-updater"],
  noExternal: [/^@allclip\//, "bonjour-service"],
});
