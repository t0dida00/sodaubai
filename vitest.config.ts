import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
    // Dates are displayed in Vietnam time; pin TZ so tests are stable on every machine
    // Tests run on the mock data (USE_MOCK_DATA) with a sample contact address
    env: { TZ: "Asia/Ho_Chi_Minh", USE_MOCK_DATA: "1", NEXT_PUBLIC_CONTACT_EMAIL: "lienhe@example.com" },
  },
});
