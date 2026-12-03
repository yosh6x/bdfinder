/// <reference types="vitest/config" />
import { defineConfig } from "vite";

// GitHub Pages sert le site sous https://<compte>.github.io/<dépôt>/.
// BASE_PATH est fourni par le workflow de déploiement ; en local, "/" suffit.
export default defineConfig({
  base: process.env.BASE_PATH ?? "/",
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
  },
});
