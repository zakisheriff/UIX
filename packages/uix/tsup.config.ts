import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/index.ts"],
  format: ["esm", "cjs"],
  dts: true,
  clean: true,
  minify: true,
  external: ["react", "react-dom"],
  // Components use hooks, so mark the bundle for React Server Components.
  banner: { js: '"use client";' },
});
