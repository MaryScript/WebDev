export function criarControllerChamados(servico) {
  return {
    async listar(_req, res) {
      res.json(await servico.listar());
    },

    async buscarPorId(_req, res) {
      res.json(await servico.buscarPorId(res.locals.id));
    },

    async criar(req, res) {
      const chamado = await servico.criar(req.body);
      res.status(201).json(chamado);
    },

    async atualizar(req, res) {
      const parcial = req.method === "PATCH";
      res.json(await servico.atualizar(res.locals.id, req.body, { parcial }));
    },

    async excluir(_req, res) {
      await servico.excluir(res.locals.id);
      res.status(204).end();
    },
  };
}
