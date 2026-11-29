import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  test: {
    // Testes de lógica e de render estático: não precisam de DOM.
    environment: "node",
    include: ["src/**/*.test.{js,jsx}"],
  },
});
