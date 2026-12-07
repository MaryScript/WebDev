import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { setupServer } from "msw/node";
import { http, HttpResponse } from "msw";
import App from "../App";
import { configurarMock, handlers, resetarMock } from "../mocks/handlers";

// Servidor MSW em memória para interceptar requisições durante os testes
const server = setupServer(...handlers);

beforeAll(() => {
  // Sem passar objeto de opção incompatível com a versão do MSW
  server.listen();
});

afterEach(() => {
  server.resetHandlers();
  resetarMock();
});

afterAll(() => {
  server.close();
});

describe("SOS Chamados — Frontend", () => {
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
    server.use(
      http.get("/api/chamados", () => {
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