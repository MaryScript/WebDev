import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  // Habilita o suporte a JSX/TSX da mesma forma que no Vite
  plugins: [react()],
  test: {
    // Usa jsdom para simular document, window, localStorage e DOM no Node.js
    environment: "jsdom",
    // Executa o arquivo de setup (matchers do jest-dom e limpeza) antes dos testes
    setupFiles: ["./src/setupTests.ts"],
    // Garante que funções como describe, it e expect funcionem sem dor de cabeça
    globals: true,
    // Inclui apenas arquivos de teste dentro de src
    include: ["src/**/*.{test,spec}.{ts,tsx}"],
  },
});