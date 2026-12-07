import assert from "node:assert/strict";
import { once } from "node:events";
import { test } from "node:test";
import { criarApp } from "../src/app.js";

async function iniciarApi(t) {
  const servidor = criarApp().listen(0, "127.0.0.1");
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
    computador: "008",
    descricao: "Monitor sem imagem",
  };
  const resposta = await cadastrar(url, dados);
  assert.equal(resposta.status, 201);
  assert.match(resposta.headers.get("content-type"), /^application\/json/);
  const criado = await resposta.json();
  assert.deepEqual(criado, { ...dados, laboratorio: "Lab 2", id: 1, criadoEm: criado.criadoEm });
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

test("distingue JSON malformado, corpo vazio e formato incompatível", async (t) => {
  const url = await iniciarApi(t);
  const casos = [
    ["application/json", "{", 400],
    ["application/json", "", 400],
    ["text/plain", "chamado", 415],
  ];

  for (const [tipo, body, esperada] of casos) {
    const resposta = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": tipo },
      body,
    });
    assert.equal(resposta.status, esperada);
    assert.equal(typeof (await resposta.json()).mensagem, "string");
  }
});
