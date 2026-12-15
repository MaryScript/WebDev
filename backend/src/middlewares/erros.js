import { ChamadoInvalido, ChamadoNaoEncontrado } from "../models/chamado.js";

export function rotaInexistente(_req, res) {
  res.status(404).json({ mensagem: "Recurso não encontrado." });
}

export function tratarErro(erro, _req, res, next) {
  if (res.headersSent) return next(erro);
  if (erro instanceof ChamadoNaoEncontrado) {
    return res.status(404).json({ mensagem: erro.message });
  }
  if (erro instanceof ChamadoInvalido) {
    return res.status(422).json({ mensagem: erro.message, campos: erro.campos });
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
}
