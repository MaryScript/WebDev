export interface NovoChamadoInput {
  laboratorio: string;
  computador: string;
  descricao: string;
}

export interface Chamado extends NovoChamadoInput {
  id: number;
  criadoEm: string;
}

export type ErrosFormulario = Partial<Record<keyof NovoChamadoInput, string>>;

export interface RespostaErro {
  mensagem?: string;
  campos?: ErrosFormulario;
}
