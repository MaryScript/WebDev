import express from "express";
import { criarRepositorioEmMemoria } from "./repositorio-em-memoria.js";

const mensagensCampos = {
  laboratorio: "Informe o laboratório.",
  computador: "Informe o computador.",
  descricao: "Descreva o problema.",
};

export function criarApp(repositorio = criarRepositorioEmMemoria()) {
  const app = express();
  const rota = "/api/chamados";

  app.get(rota, async (_req, res) => {
    res.status(200).json(await repositorio.listar());
  });

  app.post(rota, express.json({ strict: false }), async (req, res) => {
    const tipo = req.get("content-type")?.split(";")[0].trim().toLowerCase();
    if (tipo !== "application/json") {
      return res.status(415).json({ mensagem: "Envie os dados em JSON." });
    }

    if (req.body === undefined || req.get("content-length") === "0") {
      return res.status(400).json({ mensagem: "JSON inválido." });
    }

    const dados = {};
    const campos = {};

    for (const [campo, mensagem] of Object.entries(mensagensCampos)) {
      const valor = req.body?.[campo];
      if (typeof valor === "string" && valor.trim()) {
        dados[campo] = valor.trim();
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
