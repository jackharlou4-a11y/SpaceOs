import { defineConfig } from "vite";
export default defineConfig({
  base: "./",
  server: {
    port: 3000,
    host: "0.0.0.0",
  },
  build: {
    assetsDir: "",
    rollupOptions: {
      onwarn(w, send) {
        if (w.code !== "MODULE_LEVEL_DIRECTIVE") send(w);
      },
      output: {
        manualChunks(id) {
          if (id.includes("/three/"))
            return id.includes("three.core") ? "three-core" : "webgl";
          if (id.includes("/framer-motion/") || id.includes("/motion-"))
            return "motion";
        },
      },
    },
  },
});
