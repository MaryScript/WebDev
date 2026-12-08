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
      return prisma.chamado.update({
        where: { id },
        data: dados,
      });
    },

    excluir(id) {
      return prisma.chamado.delete({ where: { id } });
    },
  };
}