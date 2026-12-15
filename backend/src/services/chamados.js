import { ChamadoNaoEncontrado, validarChamado } from "../models/chamado.js";

function exigirChamado(chamado) {
  if (!chamado) throw new ChamadoNaoEncontrado();
  return chamado;
}

export function criarServicoChamados(repositorio) {
  return {
    listar() {
      return repositorio.listar();
    },

    async buscarPorId(id) {
      return exigirChamado(await repositorio.buscarPorId(id));
    },

    criar(entrada) {
      return repositorio.criar(validarChamado(entrada));
    },

    async atualizar(id, entrada, opcoes) {
      const dados = validarChamado(entrada, opcoes);
      return exigirChamado(await repositorio.atualizar(id, dados));
    },

    async excluir(id) {
      exigirChamado(await repositorio.excluir(id));
    },
  };
}
