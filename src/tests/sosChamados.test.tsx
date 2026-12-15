import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { getResponse, http, HttpResponse, type HttpHandler } from "msw";
import App from "../App";
import { configurarMock, handlers, resetarMock } from "../mocks/handlers";

const substituicoes: HttpHandler[] = [];

beforeEach(() => {
  // No jsdom, encaminha o fetch diretamente aos mesmos handlers do navegador.
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    const resposta = await getResponse([...substituicoes, ...handlers], new Request(url, init));
    if (!resposta || resposta.type === "error") throw new TypeError("Falha de rede");
    return resposta;
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  substituicoes.length = 0;
  resetarMock();
});

describe("SOS Chamados — Frontend", () => {
  it("edita, preserva o rascunho e só exclui após confirmação", async () => {
    const user = userEvent.setup();
    configurarMock("vazio", [{
      id: 1, laboratorio: "Lab 2", computador: "008", descricao: "Sem imagem",
      criadoEm: "2026-11-23T18:00:00.000Z",
    }]);
    render(<App />);
    await user.type(screen.getByLabelText(/laboratório/i), "Rascunho");
    await user.click(await screen.findByRole("button", { name: "Editar chamado #1" }));
    const campo = await screen.findByDisplayValue("Sem imagem");
    await user.clear(campo);
    await user.type(campo, "Tela azul");
    await user.click(screen.getByRole("button", { name: "Salvar alterações" }));
    expect(await screen.findByText("Tela azul")).toBeInTheDocument();
    expect(screen.getByLabelText(/laboratório/i)).toHaveValue("Rascunho");
    vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValueOnce(true);
    const excluir = screen.getByRole("button", { name: "Excluir chamado #1" });
    await user.click(excluir);
    expect(screen.getByText("Tela azul")).toBeInTheDocument();
    await user.click(excluir);
    expect(await screen.findByText(/nenhum chamado registrado/i)).toBeInTheDocument();
  });

  it("exibe estado de lista vazia quando não há chamados", async () => {
    configurarMock("vazio");
    render(<App />);

    expect(
      await screen.findByText(/nenhum chamado registrado até o momento/i)
    ).toBeInTheDocument();
  });

  it("valida campos obrigatórios vazios e foca o primeiro campo inválido", async () => {
    const user = userEvent.setup();
    configurarMock("vazio");
    render(<App />);

    await screen.findByText(/nenhum chamado registrado até o momento/i);

    const botaoEnviar = screen.getByRole("button", {
      name: /registrar chamado/i,
    });
    await user.click(botaoEnviar);

    const erroLab = await screen.findByText(/informe o laboratório\./i);
    expect(erroLab).toBeInTheDocument();
    expect(screen.getByLabelText(/laboratório/i)).toHaveFocus();
    expect(screen.getByLabelText(/laboratório/i)).toHaveAttribute(
      "aria-invalid",
      "true"
    );
  });

  it("cadastra um chamado, limpa o formulário e exibe o item na lista", async () => {
    const user = userEvent.setup();
    configurarMock("vazio");
    render(<App />);

    await screen.findByText(/nenhum chamado registrado até o momento/i);

    await user.type(screen.getByLabelText(/laboratório/i), "Lab 2");
    await user.type(
      screen.getByLabelText(/identificação do computador/i),
      "PC-08"
    );
    await user.type(
      screen.getByLabelText(/descrição do problema/i),
      "Monitor sem imagem"
    );

    await user.click(
      screen.getByRole("button", { name: /registrar chamado/i })
    );

    expect(await screen.findByText(/chamado registrado/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/laboratório/i)).toHaveValue("");
    expect(await screen.findByText(/monitor sem imagem/i)).toBeInTheDocument();
  });

  it("associa as mensagens do 422 do servidor ao campo correspondente", async () => {
    const user = userEvent.setup();
    configurarMock("erro-422");
    render(<App />);

    await screen.findByText(/nenhum chamado registrado/i);

    const laboratorio = screen.getByLabelText(/laboratório/i);
    await user.type(laboratorio, "Lab 2");
    await user.type(screen.getByLabelText(/identificação do computador/i), "008");
    await user.type(screen.getByLabelText(/descrição do problema/i), "Monitor sem imagem");
    await user.click(screen.getByRole("button", { name: /registrar chamado/i }));

    expect(await screen.findByText("Revise os campos indicados.")).toBeInTheDocument();
    expect(laboratorio).toHaveAccessibleDescription("Informe o laboratório.");
    expect(laboratorio).toHaveAttribute("aria-invalid", "true");
    expect(laboratorio).toHaveFocus();
    expect(laboratorio).toHaveValue("Lab 2");
  });

  it("preserva a confirmação de cadastro se a atualização da lista falhar", async () => {
    const user = userEvent.setup();
    configurarMock("vazio");
    render(<App />);

    await screen.findByText(/nenhum chamado registrado até o momento/i);

    // A consulta inicial já retornou vazio; a atualização após o POST retorna erro 500
    substituicoes.push(
      http.get(new URL("/api/chamados", window.location.origin).href, () => {
        return HttpResponse.json(
          { mensagem: "Não foi possível concluir a operação." },
          { status: 500 }
        );
      })
    );

    await user.type(screen.getByLabelText(/laboratório/i), "Lab 3");
    await user.type(
      screen.getByLabelText(/identificação do computador/i),
      "PC-04"
    );
    await user.type(
      screen.getByLabelText(/descrição do problema/i),
      "Sem acesso à rede"
    );

    await user.click(
      screen.getByRole("button", { name: /registrar chamado/i })
    );

    expect(
      await screen.findByText(/chamado registrado com sucesso/i)
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(
        screen.getByText(/não foi possível concluir a operação\./i)
      ).toBeInTheDocument();
    });
    expect(
      screen.getByText(/chamado registrado com sucesso/i)
    ).toBeInTheDocument();
  });
});
