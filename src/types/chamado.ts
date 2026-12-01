// Campos permitidos no cadastro de um chamado conforme o contrato HTTP v1
export type CampoChamado = "laboratorio" | "computador" | "descricao";

// Dados enviados pelo cliente ao criar um novo chamado (POST /api/chamados)
export interface NovoChamadoInput {
  laboratorio: string;
  computador: string;
  descricao: string;
}

// Representação completa de um chamado retornado pela API (200/201)
export interface Chamado extends NovoChamadoInput {
  id: number;
  criadoEm: string; // Data/hora em formato ISO 8601 UTC
}

// Estrutura padrão de erro devolvida pela API
export interface ErroApiPayload {
  mensagem?: string;
  campos?: Partial<Record<CampoChamado, string>>;
}

// Erro padronizado usado pelo cliente HTTP para diferenciar status HTTP e falhas de rede
export class ApiError extends Error {
  public readonly status?: number;
  public readonly campos?: Partial<Record<CampoChamado, string>>;
  public readonly redeIncerta: boolean;

  constructor(
    mensagem: string,
    opcoes: {
      status?: number;
      campos?: Partial<Record<CampoChamado, string>>;
      redeIncerta?: boolean;
    } = {}
  ) {
    super(mensagem);
    this.name = "ApiError";
    this.status = opcoes.status;
    this.campos = opcoes.campos;
    this.redeIncerta = opcoes.redeIncerta ?? false;
  }
}