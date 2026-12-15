import express from "express";

const lerJson = express.json({
  // Valores JSON primitivos são sintaticamente válidos e passam pela validação do modelo.
  strict: false,
  verify(_req, res, bytes) {
    res.locals.corpoVazio = bytes.length === 0;
  },
});

function validarCorpo(req, res, next) {
  const tipo = req.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (tipo !== "application/json") {
    return res.status(415).json({ mensagem: "Envie os dados em JSON." });
  }
  if (req.body === undefined || res.locals.corpoVazio) {
    return res.status(400).json({ mensagem: "JSON inválido." });
  }
  next();
}

export const receberJson = [lerJson, validarCorpo];
