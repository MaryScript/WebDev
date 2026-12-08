import { criarApp } from "./app.js";
import { prisma } from "./prisma.js";
import { criarRepositorioPrisma } from "./repositorio-prisma.js";

const porta = Number(process.env.PORT ?? 3000);
const host = process.env.HOST ?? "localhost";
const repositorio = criarRepositorioPrisma(prisma);

const servidor = criarApp(repositorio).listen(porta, host, () => {
  console.log(`API SOS Chamados disponível em http://${host}:${servidor.address().port}/api/chamados`);
});
