async function executarEmChamadoExistente(operacao) {
  try {
    return await operacao;
  } catch (erro) {
    if (erro.code === "P2025") return null;
    throw erro;
  }
}

export function criarRepositorioPrisma(prisma) {
  return {
    criar(dados) {
      return prisma.chamado.create({ data: dados });
    },

    listar() {
      return prisma.chamado.findMany({
        orderBy: [{ criadoEm: "desc" }, { id: "desc" }],
      });
    },

    buscarPorId(id) {
      return prisma.chamado.findUnique({ where: { id } });
    },

    atualizar(id, dados) {
      return executarEmChamadoExistente(prisma.chamado.update({ where: { id }, data: dados }));
    },

    excluir(id) {
      return executarEmChamadoExistente(prisma.chamado.delete({ where: { id } }));
    },
  };
}
