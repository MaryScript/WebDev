export function criarRepositorioEmMemoria() {
  const chamados = [];
  let proximoId = 1;

  return {
    async criar({ laboratorio, computador, descricao }) {
      const chamado = {
        id: proximoId++,
        laboratorio,
        computador,
        descricao,
        criadoEm: new Date().toISOString(),
      };

      chamados.push(chamado);
      return { ...chamado };
    },

    async buscarPorId(id) {
      const chamado = chamados.find((item) => item.id === id);
      return chamado ? { ...chamado } : null;
    },

    async atualizar(id, dados) {
      const chamado = chamados.find((item) => item.id === id);
      if (!chamado) return null;
      Object.assign(chamado, dados);
      return { ...chamado };
    },

    async excluir(id) {
      const indice = chamados.findIndex((item) => item.id === id);
      if (indice < 0) return null;
      return chamados.splice(indice, 1)[0];
    },

    async listar() {
      return chamados
        .toSorted((a, b) => b.criadoEm.localeCompare(a.criadoEm) || b.id - a.id)
        .map((chamado) => ({ ...chamado }));
    },
  };
}
