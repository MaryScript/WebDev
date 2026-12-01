import { setupWorker } from "msw/browser";
import { handlers } from "./handlers";

// Instância do Service Worker usada apenas quando VITE_API_MOCK="true"
export const worker = setupWorker(...handlers);