import { criarApp } from "./app.js";

const porta = Number(process.env.PORT ?? 3000);
const host = process.env.HOST ?? "localhost";

const servidor = criarApp().listen(porta, host, () => {
  console.log(`API SOS Chamados disponível em http://${host}:${servidor.address().port}/api/chamados`);
});
