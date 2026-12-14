import express from "express";
import { fileURLToPath } from "node:url";

const mensagensCampos = {
  laboratorio: "Informe o laboratório.",
  computador: "Informe o computador.",
  descricao: "Descreva o problema.",
};

export function criarApp(repositorio) {
  const app = express();
  const rota = "/api/chamados";

  // Intercepta também HEAD e OPTIONS antes das respostas automáticas do Express.
  app.all(rota, (req, res, next) => {
    if (req.method === "GET" || req.method === "POST") return next();
    res.set("Allow", "GET, POST").status(405).json({ mensagem: "Método não permitido." });
  });

  app.get(rota, async (_req, res) => {
    res.status(200).json(await repositorio.listar());
  });

  const lerJson = express.json({
    strict: false,
    verify(req, _res, bytes) {
      req.corpoVazio = bytes.length === 0;
    },
  });

  app.post(rota, lerJson, async (req, res) => {
    const tipo = req.get("content-type")?.split(";")[0].trim().toLowerCase();
    if (tipo !== "application/json") {
      return res.status(415).json({ mensagem: "Envie os dados em JSON." });
    }

    if (req.body === undefined || req.corpoVazio) {
      return res.status(400).json({ mensagem: "JSON inválido." });
    }

    const entrada = req.body !== null && typeof req.body === "object" && !Array.isArray(req.body)
      ? req.body
      : {};
    const dados = {};
    const campos = {};

    for (const [campo, mensagem] of Object.entries(mensagensCampos)) {
      const valor = typeof entrada[campo] === "string" ? entrada[campo].trim() : "";
      if (valor) {
        dados[campo] = valor;
      } else {
        campos[campo] = mensagem;
      }
    }

    if (Object.keys(campos).length > 0) {
      return res.status(422).json({ mensagem: "Revise os campos indicados.", campos });
    }

    const chamado = await repositorio.criar(dados);
    res.status(201).json(chamado);
  });

  app.use(express.static(fileURLToPath(new URL("../../dist/", import.meta.url))));

  app.use((_req, res) => {
    res.status(404).json({ mensagem: "Recurso não encontrado." });
  });

  app.use((erro, _req, res, next) => {
    if (res.headersSent) {
      return next(erro);
    }
    if (erro.type === "entity.parse.failed") {
      return res.status(400).json({ mensagem: "JSON inválido." });
    }
    if (erro.type === "entity.too.large") {
      return res.status(413).json({ mensagem: "O corpo da requisição é muito grande." });
    }
    if (erro.status === 415) {
      return res.status(415).json({ mensagem: "Envie os dados em JSON." });
    }
    res.status(500).json({ mensagem: "Não foi possível concluir a operação." });
  });

  return app;
}
