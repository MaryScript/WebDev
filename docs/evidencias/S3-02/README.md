# S3-02 · Validação e protocolo HTTP

Em 15/12/2026, os testes T2 e T7 passaram na revisão `ac23142`. O Edge
159.0.4402.55 executou o build do React servido pelo Express, com MSW desativado,
Prisma e PostgreSQL 18 em banco isolado. Os sete testes automatizados do backend
também passaram com `node --test --test-isolation=none backend/test/chamados.test.js`.

## T2 · Validação

Ao enviar o formulário vazio, a interface marcou os três campos com
`aria-invalid="true"`, exibiu instruções e focou Laboratório. O navegador
bloqueou o envio antes do POST. [Captura da validação](validacao.png)

Para testar o servidor, o navegador enviou JSON diretamente com `fetch`.
Cada tentativa deveria retornar 422 com os erros dos campos afetados e preservar
os registros. Os dez casos passaram. A consulta SQL `SELECT * FROM "Chamado" ORDER BY id`
após cada tentativa retornou o mesmo registro completo da consulta de referência.

| Entradas no HAR | Campo testado | Valores na ordem de envio | Erro recebido |
| --- | --- | --- | --- |
| 4 | Todos | Objeto vazio | As três mensagens abaixo |
| 5–7 | laboratorio | Omitido, três espaços, número 8 | Informe o laboratório. |
| 8–10 | computador | Omitido, três espaços, número 8 | Informe o computador. |
| 11–13 | descricao | Omitido, três espaços, número 8 | Descreva o problema. |

## T7 · Anotações de rede

O tráfego foi capturado com Playwright e o domínio Network do DevTools Protocol.
Para revisar, importe [rede.har](rede.har) na aba Rede do Edge e mantenha a ordem
cronológica. Selecione uma entrada para conferir Cabeçalhos, Payload e Resposta.
As 14 entradas usam `http://127.0.0.1:35176/api/chamados`. Os POSTs enviam
`Content-Type: application/json`. Todas as respostas são JSON.

| Entrada | Método | Corpo enviado | HTTP esperado e observado | Resposta |
| --- | --- | --- | --- | --- |
| 1 | GET | Sem corpo | 200 | `[]` |
| 2 | POST | `{"laboratorio":"Lab 2","computador":"008","descricao":"Monitor sem imagem"}` | 201 | Registro abaixo |
| 3 | GET | Sem corpo | 200 | Lista com o registro da entrada 2 |
| 4 | POST | `{}` | 422 | Erros abaixo |
| 5–13 | POST | Variações de T2 | 422 | Apenas a chave inválida em `campos` |
| 14 | GET | Sem corpo | 200 | Lista idêntica à da entrada 3 |

**Resposta do cadastro pela interface** · [Captura do chamado registrado](cadastro.png)

```json
{"id":1,"laboratorio":"Lab 2","computador":"008","descricao":"Monitor sem imagem","criadoEm":"2026-12-15T12:08:24.994Z"}
```

**Resposta ao objeto vazio**

```json
{
  "mensagem": "Revise os campos indicados.",
  "campos": {
    "laboratorio": "Informe o laboratório.",
    "computador": "Informe o computador.",
    "descricao": "Descreva o problema."
  }
}
```

Para reproduzir, use o [modo integrado](../../../README.md) com um banco de teste
vazio. Abra Rede antes de recarregar a página. Envie o formulário vazio e depois
cadastre os dados da entrada 2. Na aba Rede, reenvie o POST com os corpos indicados
em T2 ou use o console da mesma página para executar
`fetch("/api/chamados", {method:"POST", headers:{"Content-Type":"application/json"}, body:"{}"})`.
Substitua o corpo para cada caso e clique em **Atualizar** ao final.
