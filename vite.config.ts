import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import i18n from "./i18n/plugin.mjs";

// https://vitejs.dev/config/
export default defineConfig({
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [i18n(), react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
