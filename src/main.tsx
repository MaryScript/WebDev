import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./styles/global.css";

// Só ativa o mock do navegador quando VITE_API_MOCK="true"
async function habilitarMocksSeNecessario(): Promise<void> {
  if (!import.meta.env.DEV || import.meta.env.VITE_API_MOCK !== "true") {
    return;
  }

  const { worker } = await import("./mocks/browser");
  // Aguarda o service worker iniciar antes de montar o React
  await worker.start();
}

async function iniciarAplicacao(): Promise<void> {
  await habilitarMocksSeNecessario();

  const rootElement = document.getElementById("root");
  if (!rootElement) {
    throw new Error("Elemento #root não encontrado no DOM.");
  }

  createRoot(rootElement).render(
    <StrictMode>
      <App />
    </StrictMode>
  );
}

void iniciarAplicacao();