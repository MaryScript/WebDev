import assert from "node:assert/strict";
import { once } from "node:events";
import { test } from "node:test";
import { criarApp } from "../src/app.js";
import { criarRepositorioEmMemoria } from "../src/repositories/repositorio-em-memoria.js";

async function iniciarApi(t, repositorio = criarRepositorioEmMemoria()) {
  const servidor = criarApp(repositorio).listen(0, "127.0.0.1");
  t.after(() => new Promise((resolve, reject) => {
    servidor.close((erro) => erro ? reject(erro) : resolve());
  }));
  await once(servidor, "listening");
  return `http://127.0.0.1:${servidor.address().port}/api/chamados`;
}

function cadastrar(url, dados) {
  return fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(dados),
  });
}

test("cadastra chamados em memória e lista os mais recentes primeiro", async (t) => {
  const url = await iniciarApi(t);
  const consultaInicial = await fetch(url);
  assert.equal(consultaInicial.status, 200);
  assert.match(consultaInicial.headers.get("content-type"), /^application\/json/);
  assert.deepEqual(await consultaInicial.json(), []);

  const dados = {
    laboratorio: "  Lab 2  ",
    computador: " 008 ",
    descricao: " Monitor sem imagem ",
  };
  const resposta = await cadastrar(url, dados);
  assert.equal(resposta.status, 201);
  assert.match(resposta.headers.get("content-type"), /^application\/json/);
  const criado = await resposta.json();
  assert.deepEqual(criado, {
    laboratorio: "Lab 2", computador: "008", descricao: "Monitor sem imagem",
    id: 1, criadoEm: criado.criadoEm,
  });
  assert.equal(new Date(criado.criadoEm).toISOString(), criado.criadoEm);

  const respostaSeguinte = await cadastrar(url, { ...dados, descricao: "Teclado sem resposta" });
  assert.equal(respostaSeguinte.status, 201);
  const criadoDepois = await respostaSeguinte.json();
  assert.equal(criadoDepois.id, 2);

  const consultaFinal = await fetch(url);
  assert.equal(consultaFinal.status, 200);
  assert.deepEqual(await consultaFinal.json(), [criadoDepois, criado]);
});

test("retorna os campos inválidos sem criar um chamado", async (t) => {
  const url = await iniciarApi(t);
  const resposta = await cadastrar(url, { laboratorio: " ", computador: 8 });
  assert.equal(resposta.status, 422);
  assert.deepEqual(await resposta.json(), {
    mensagem: "Revise os campos indicados.",
    campos: {
      laboratorio: "Informe o laboratório.",
      computador: "Informe o computador.",
      descricao: "Descreva o problema.",
    },
  });
  const lista = await fetch(url);
  assert.deepEqual(await lista.json(), []);
});

async function verificarErro(resposta, status, mensagem, campos) {
  assert.equal(resposta.status, status);
  assert.match(resposta.headers.get("content-type"), /^application\/json/);
  assert.deepEqual(await resposta.json(), campos ? { mensagem, campos } : { mensagem });
}

test("rejeita estruturas inválidas e indica somente os campos com erro", async (t) => {
  const criar = t.mock.fn();
  const url = await iniciarApi(t, { criar });
  const campos = {
    laboratorio: "Informe o laboratório.",
    computador: "Informe o computador.",
    descricao: "Descreva o problema.",
  };
  const mensagem = "Revise os campos indicados.";
  const valido = { laboratorio: "Lab 2", computador: "008", descricao: "Sem imagem" };
  for (const entrada of [null, [], [valido], {}, false, 42, "texto"]) {
    await verificarErro(await cadastrar(url, entrada), 422, mensagem, campos);
  }
  for (const [campo, erro] of Object.entries(campos)) {
    for (const valor of [undefined, "", " \t\n ", null, 8, false, {}, []]) {
      const resposta = await cadastrar(url, { ...valido, [campo]: valor });
      await verificarErro(resposta, 422, mensagem, { [campo]: erro });
    }
  }
  assert.equal(criar.mock.callCount(), 0);
});

test("distingue JSON malformado, corpo vazio e formato incompatível", async (t) => {
  const criar = t.mock.fn();
  const url = await iniciarApi(t, { criar });
  const casos = [
    ["application/json", "{", 400, "JSON inválido."],
    ["application/json", "", 400, "JSON inválido."],
    ["text/plain", "chamado", 415, "Envie os dados em JSON."],
    [null, Buffer.from("{}"), 415, "Envie os dados em JSON."],
    ["application/json", "x".repeat(102401), 413, "O corpo da requisição é muito grande."],
  ];

  for (const [tipo, body, status, mensagem] of casos) {
    const resposta = await fetch(url, {
      method: "POST",
      headers: tipo ? { "Content-Type": tipo } : {},
      body,
    });
    await verificarErro(resposta, status, mensagem);
  }
  assert.equal(criar.mock.callCount(), 0);
});

test("distingue rota inexistente de método não permitido sem acessar o repositório", async (t) => {
  const criar = t.mock.fn();
  const listar = t.mock.fn();
  const url = await iniciarApi(t, { criar, listar });
  await verificarErro(await fetch(url + "/1/outro"), 404, "Recurso não encontrado.");
  for (const method of ["PUT", "PATCH", "DELETE", "OPTIONS", "HEAD"]) {
    const resposta = await fetch(url, { method });
    assert.equal(resposta.headers.get("allow"), "GET, POST");
    if (method === "HEAD") {
      assert.equal(resposta.status, 405);
      assert.equal(await resposta.text(), "");
    } else {
      await verificarErro(resposta, 405, "Método não permitido.");
    }
  }
  assert.equal(criar.mock.callCount(), 0);
  assert.equal(listar.mock.callCount(), 0);
});

test("consulta, substitui, altera parcialmente e exclui sem modificar id ou data", async (t) => {
  const url = await iniciarApi(t);
  const dados = { laboratorio: "Lab 2", computador: "008", descricao: "Sem imagem" };
  const original = await (await cadastrar(url, dados)).json();
  const item = url + "/" + original.id;
  const alterar = (method, valores) => fetch(item, {
    method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(valores),
  });
  assert.deepEqual(await (await fetch(item)).json(), original);
  assert.equal((await alterar("PUT", { descricao: "Incompleto" })).status, 422);
  assert.equal((await alterar("PATCH", { id: 20 })).status, 422);
  await verificarErro(await alterar("PATCH", { computador: " " }), 422,
    "Revise os campos indicados.", { computador: "Informe o computador." });
  assert.deepEqual(await (await fetch(item)).json(), original);
  const put = await alterar("PUT", { ...dados, laboratorio: " Lab 3 ", id: 20 });
  assert.equal(put.status, 200);
  assert.deepEqual(await put.json(), { ...original, laboratorio: "Lab 3" });
  const patch = await alterar("PATCH", { descricao: " Tela azul ", criadoEm: "ontem" });
  assert.equal(patch.status, 200);
  const esperado = { ...original, laboratorio: "Lab 3", descricao: "Tela azul" };
  assert.deepEqual(await patch.json(), esperado);
  assert.deepEqual(await (await fetch(url)).json(), [esperado]);
  const proibido = await cadastrar(item, dados);
  assert.equal(proibido.headers.get("allow"), "GET, PUT, PATCH, DELETE");
  await verificarErro(proibido, 405, "Método não permitido.");
  const excluir = () => fetch(item, { method: "DELETE" });
  const resposta = await excluir();
  assert.equal(resposta.status, 204);
  assert.equal(await resposta.text(), "");
  assert.deepEqual(await (await fetch(url)).json(), []);
  for (const resultado of [await fetch(item), await alterar("PUT", dados),
    await alterar("PATCH", dados), await excluir()]) {
    await verificarErro(resultado, 404, "Chamado não encontrado.");
  }
});

test("oculta detalhes internos em falhas de consulta e cadastro", async (t) => {
  async function falhar() {
    throw new Error("Detalhes privados da conexão PostgreSQL");
  }
  const url = await iniciarApi(t, { criar: falhar, listar: falhar });
  const mensagem = "Não foi possível concluir a operação.";
  await verificarErro(await fetch(url), 500, mensagem);
  const dados = { laboratorio: "Lab 2", computador: "008", descricao: "Sem imagem" };
  await verificarErro(await cadastrar(url, dados), 500, mensagem);
});
