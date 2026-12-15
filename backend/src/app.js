import express from "express";
import { fileURLToPath } from "node:url";
import { criarControllerChamados } from "./controllers/chamados.js";
import { tratarErro, rotaInexistente } from "./middlewares/erros.js";
import { criarRotasChamados } from "./routes/chamados.js";
import { criarServicoChamados } from "./services/chamados.js";

export function criarApp(repositorio) {
  const app = express();
  const servico = criarServicoChamados(repositorio);
  const controller = criarControllerChamados(servico);

  app.use("/api/chamados", criarRotasChamados(controller));
  app.use(express.static(fileURLToPath(new URL("../../dist/", import.meta.url))));
  app.use(rotaInexistente);
  app.use(tratarErro);
  return app;
}
