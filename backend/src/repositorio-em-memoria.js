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

    async listar() {
      return chamados
        .toSorted((a, b) => b.criadoEm.localeCompare(a.criadoEm) || b.id - a.id)
        .map((chamado) => ({ ...chamado }));
    },
  };
}
