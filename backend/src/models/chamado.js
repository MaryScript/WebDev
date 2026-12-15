const mensagensCampos = {
  laboratorio: "Informe o laboratório.",
  computador: "Informe o computador.",
  descricao: "Descreva o problema.",
};

export class ChamadoNaoEncontrado extends Error {
  constructor() {
    super("Chamado não encontrado.");
  }
}

export class ChamadoInvalido extends Error {
  constructor(mensagem, campos) {
    super(mensagem);
    this.campos = campos;
  }
}

export function validarChamado(corpo, { parcial = false } = {}) {
  const entrada = corpo !== null && typeof corpo === "object" && !Array.isArray(corpo)
    ? corpo
    : {};
  const dados = {};
  const campos = {};

  for (const [campo, mensagem] of Object.entries(mensagensCampos)) {
    if (parcial && !Object.hasOwn(entrada, campo)) continue;
    const valor = typeof entrada[campo] === "string" ? entrada[campo].trim() : "";
    if (valor) {
      dados[campo] = valor;
    } else {
      campos[campo] = mensagem;
    }
  }

  if (Object.keys(campos).length) {
    throw new ChamadoInvalido("Revise os campos indicados.", campos);
  }
  if (!Object.keys(dados).length) {
    throw new ChamadoInvalido("Informe pelo menos um campo editável.");
  }
  return dados;
}
