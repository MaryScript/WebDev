import { Router } from "express";
import { receberJson } from "../middlewares/json.js";
import { ChamadoNaoEncontrado } from "../models/chamado.js";

function permitir(...metodos) {
  // Inclui HEAD e OPTIONS na verificação antes do tratamento automático do Express.
  return (req, res, next) => {
    if (metodos.includes(req.method)) return next();
    res.set("Allow", metodos.join(", ")).status(405).json({ mensagem: "Método não permitido." });
  };
}

export function criarRotasChamados(controller) {
  const router = Router();

  router.param("id", (_req, res, next, valor) => {
    const id = Number(valor);
    // A chave do chamado é um inteiro positivo de 32 bits no PostgreSQL.
    if (!/^[1-9]\d*$/.test(valor) || id > 2147483647) {
      return next(new ChamadoNaoEncontrado());
    }
    res.locals.id = id;
    next();
  });

  router.route("/")
    .all(permitir("GET", "POST"))
    .get(controller.listar)
    .post(receberJson, controller.criar);

  router.route("/:id")
    .all(permitir("GET", "PUT", "PATCH", "DELETE"))
    .get(controller.buscarPorId)
    .put(receberJson, controller.atualizar)
    .patch(receberJson, controller.atualizar)
    .delete(controller.excluir);

  return router;
}
