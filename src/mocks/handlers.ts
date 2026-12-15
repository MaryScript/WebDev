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

const endpoint = new URL("/api/chamados", window.location.origin).href;

export const handlers = [
  // Intercepta GET /api/chamados
  http.get(endpoint, async () => {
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

  http.post(endpoint, ({ request }) => salvar(request)),
  http.all(endpoint + "/:id", async ({ request, params }) => {
    const chamado = estadoChamados.find((item) => String(item.id) === params.id);
    if (!chamado) {
      return HttpResponse.json({ mensagem: "Chamado não encontrado." }, { status: 404 });
    }
    if (request.method === "PUT" || request.method === "PATCH") return salvar(request, chamado);
    if (cenarioAtual === "falha-rede") return HttpResponse.error();
    if (cenarioAtual === "erro-500") {
      return HttpResponse.json({ mensagem: "Não foi possível concluir a operação." }, { status: 500 });
    }
    if (request.method === "GET") return HttpResponse.json(chamado);
    if (request.method === "DELETE") {
      estadoChamados = estadoChamados.filter((item) => item.id !== chamado.id);
      return new HttpResponse(null, { status: 204 });
    }
    return HttpResponse.json({ mensagem: "Método não permitido." }, {
      status: 405, headers: { Allow: "GET, PUT, PATCH, DELETE" },
    });
  }),
];

async function salvar(request: Request, atual?: Chamado) {
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    return HttpResponse.json({ mensagem: "Envie os dados em JSON." }, { status: 415 });
  }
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

  if (request.method === "PATCH") {
    if (!["laboratorio", "computador", "descricao"].some((campo) => Object.hasOwn(corpo, campo))) {
      return HttpResponse.json({ mensagem: "Informe pelo menos um campo editável." }, { status: 422 });
    }
    corpo = { ...atual, ...corpo };
  }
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

  if (atual) {
    const atualizado = { ...atual, laboratorio, computador, descricao };
    estadoChamados = estadoChamados.map((item) => item.id === atual.id ? atualizado : item);
    return HttpResponse.json(atualizado);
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
}
