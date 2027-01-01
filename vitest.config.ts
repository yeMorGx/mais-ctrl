import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(__dirname, "./src") } },
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.{ts,tsx}", "supabase/functions/_shared/**/*.test.ts", "supabase/functions/_src/**/*.test.ts", "extension/src/**/*.test.ts"],
  },
});
