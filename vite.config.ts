import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  base: "./", // relative paths, so the build works under any GitHub Pages address
  plugins: [react(), tailwindcss()],
  test: {
    include: ["tests/**/*.test.ts"],
    environment: "edge-runtime", // what convex-test needs
    server: { deps: { inline: ["convex-test"] } },
  },
});
