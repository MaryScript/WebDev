import type { Chamado } from "../types/chamado";

// Exemplos de chamados para simular uma listagem já preenchida (incluindo relato longo)
export const FIXTURE_CHAMADOS_INICIAIS: Chamado[] = [
  {
    id: 2,
    laboratorio: "Lab 1",
    computador: "PC-12",
    descricao:
      "Teclado falhando algumas teclas durante aulas práticas e reiniciando o sistema após alguns minutos de uso contínuo.",
    criadoEm: "2026-11-23T18:15:00.000Z",
  },
  {
    id: 1,
    laboratorio: "Lab 2",
    computador: "008",
    descricao: "Monitor sem imagem.",
    criadoEm: "2026-11-23T18:00:00.000Z",
  },
];