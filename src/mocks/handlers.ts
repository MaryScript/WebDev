import { delay, http, HttpResponse } from "msw";
import type { Chamado, NovoChamadoInput } from "../types/chamado";
import { FIXTURE_CHAMADOS_INICIAIS } from "./fixtures";

// Cenários controlados para testar estados e falhas sem depender do backend
export type CenarioMock =
  | "padrao"
  | "vazio"
  | "preenchido"
  | "lento"
  | "erro-422"
  | "erro-500"
  | "falha-rede";

// Estado em memória apenas da simulação local no navegador/teste
let estadoChamados: Chamado[] = [];
let proximoId = 1;
let cenarioAtual: CenarioMock = "padrao";

// Configura o cenário ativo e opcionalmente popula os chamados simulados
export function configurarMock(cenario: CenarioMock, itens?: Chamado[]) {
  cenarioAtual = cenario;
  if (itens) {
    estadoChamados = [...itens];
    proximoId =
      itens.reduce((maior, item) => Math.max(maior, item.id), 0) + 1;
  } else if (cenario === "vazio" || cenario === "padrao") {
    estadoChamados = [];
    proximoId = 1;
  } else if (cenario === "preenchido") {
    estadoChamados = [...FIXTURE_CHAMADOS_INICIAIS];
    proximoId = 3;
  }
}

// Restaura o mock para o estado inicial vazio
export function resetarMock() {
  configurarMock("padrao", []);
}

export const handlers = [
  // Intercepta GET /api/chamados
  http.get("/api/chamados", async () => {
    if (cenarioAtual === "falha-rede") {
      return HttpResponse.error();
    }
    if (cenarioAtual === "erro-500") {
      return HttpResponse.json(
        { mensagem: "Não foi possível concluir a operação." },
        { status: 500 }
      );
    }
    if (cenarioAtual === "lento") {
      await delay(900);
    }

    const ordenados = [...estadoChamados].sort((a, b) => {
      if (b.criadoEm !== a.criadoEm) {
        return b.criadoEm.localeCompare(a.criadoEm);
      }
      return b.id - a.id;
    });

    return HttpResponse.json(ordenados, { status: 200 });
  }),

  // Intercepta POST /api/chamados
  http.post("/api/chamados", async ({ request }) => {
    if (cenarioAtual === "falha-rede") {
      return HttpResponse.error();
    }
    if (cenarioAtual === "erro-500") {
      return HttpResponse.json(
        { mensagem: "Não foi possível concluir a operação." },
        { status: 500 }
      );
    }
    if (cenarioAtual === "lento") {
      await delay(900);
    }

    let corpo: Partial<NovoChamadoInput>;
    try {
      corpo = (await request.json()) as Partial<NovoChamadoInput> ?? {};
    } catch {
      return HttpResponse.json({ mensagem: "JSON inválido." }, { status: 400 });
    }

    // Normaliza e valida campos obrigatórios após trim
    const laboratorio =
      typeof corpo.laboratorio === "string" ? corpo.laboratorio.trim() : "";
    const computador =
      typeof corpo.computador === "string" ? corpo.computador.trim() : "";
    const descricao =
      typeof corpo.descricao === "string" ? corpo.descricao.trim() : "";

    const campos: Partial<Record<keyof NovoChamadoInput, string>> = {};
    if (!laboratorio) campos.laboratorio = "Informe o laboratório.";
    if (!computador) campos.computador = "Informe o computador.";
    if (!descricao) campos.descricao = "Descreva o problema.";

    if (cenarioAtual === "erro-422" || Object.keys(campos).length > 0) {
      return HttpResponse.json(
        {
          mensagem: "Revise os campos indicados.",
          campos:
            Object.keys(campos).length > 0
              ? campos
              : { laboratorio: "Informe o laboratório." },
        },
        { status: 422 }
      );
    }

    const novo: Chamado = {
      id: proximoId++,
      laboratorio,
      computador,
      descricao,
      criadoEm: new Date().toISOString(),
    };

    estadoChamados.push(novo);
    return HttpResponse.json(novo, { status: 201 });
  }),
];