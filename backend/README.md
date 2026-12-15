# SOS Chamados — Backend

API Express com PostgreSQL e Prisma para persistir os chamados dos laboratórios.

## Arquitetura MVC

O [React](../src/App.tsx) é a View. O [servidor](src/server.js) inicia o Express
com o repositório Prisma. A [aplicação](src/app.js) conecta as camadas, registra
as rotas e serve os arquivos de `dist/`. Nos testes, a aplicação recebe um
repositório em memória.

| Camada | Responsabilidade |
| --- | --- |
| [Rotas](src/routes/chamados.js) | Associar métodos e caminhos aos controllers, verificar o ID e os métodos permitidos. |
| [Middlewares](src/middlewares/) | Ler o JSON e converter erros em respostas HTTP padronizadas. |
| [Controller](src/controllers/chamados.js) | Extrair dados da requisição, chamar o serviço e responder com o status e o corpo adequados. |
| [Serviço](src/services/chamados.js) | Coordenar operações do CRUD e identificar chamados inexistentes. |
| [Modelo](src/models/chamado.js) | Validar e normalizar os campos editáveis para cadastro, substituição e edição parcial. |
| [Repositórios](src/repositories/) | Implementar as operações de dados em memória ou com Prisma, conforme o [schema](prisma/schema.prisma). |
| [Configuração](src/config/prisma.js) | Criar o cliente Prisma e configurar a conexão com PostgreSQL em UTC. |

## Configurar e iniciar

Use Node.js 22.18 ou superior, npm e PostgreSQL. Crie o banco `sos_chamados`.
Na pasta `backend`, copie [`.env.example`](.env.example) para `.env` se ainda
não tiver uma configuração local. Confira os valores:

```dotenv
PORT=3000
HOST=localhost
DATABASE_URL="postgresql://postgres:SUA_SENHA@localhost:5432/sos_chamados?schema=public"
```

Ajuste o usuário, a senha e a porta à sua instalação. Mantenha o `.env` fora do Git.

No PowerShell, a partir da raiz do projeto:

```powershell
cd backend
npm.cmd ci
npx.cmd prisma migrate deploy
npx.cmd prisma generate
npm.cmd start
```

O comando `migrate deploy` aplica as migrations versionadas. A migration inicial cria a tabela `Chamado` e inclui constraints `CHECK` que exigem conteúdo em `laboratorio`, `computador` e `descricao`. Para criar novas migrations em desenvolvimento, use `npx.cmd prisma migrate dev`.

A API fica em `http://localhost:3000/api/chamados`. Para servir também a
interface em `http://localhost:3000/`, gere o [build do React](../README.md#3-executar-o-react-e-a-api-pelo-express)
na raiz. O servidor usa Prisma com PostgreSQL. Os testes injetam um repositório em memória.

## Contrato HTTP do CRUD

O frontend, o mock MSW e o Express usam a coleção `/api/chamados`.
Quem tem acesso à aplicação pode consultar, criar, alterar e excluir chamados.
As respostas com corpo usam `Content-Type: application/json`.

| Operação | Rota | Resposta |
| --- | --- | --- |
| Listar | `GET /api/chamados` | `200` com os chamados, do mais recente ao mais antigo |
| Cadastrar | `POST /api/chamados` | `201` com o chamado criado |
| Consultar | `GET /api/chamados/:id` | `200` com o chamado |
| Substituir | `PUT /api/chamados/:id` | `200` com o chamado atualizado |
| Alterar campos | `PATCH /api/chamados/:id` | `200` com o chamado atualizado |
| Excluir | `DELETE /api/chamados/:id` | `204` sem corpo |

### Operações por ID

Substitua `:id` pelo identificador inteiro positivo do chamado, por exemplo,
`/api/chamados/1`. Um ID inválido ou inexistente retorna `404` com
`{"mensagem":"Chamado não encontrado."}`.

O PUT exige os três campos do POST. O PATCH aceita um ou mais campos editáveis,
por exemplo, `{"descricao":"Monitor piscando"}`. Sem campos editáveis, retorna
`422` com `{"mensagem":"Informe pelo menos um campo editável."}`. Ambos aplicam
as regras do cadastro e preservam `id` e `criadoEm`. A exclusão é permanente.

### POST /api/chamados

Envie um objeto com `Content-Type: application/json`. Os três campos de entrada
são obrigatórios. O servidor remove espaços nas extremidades de cada texto e
rejeita valores vazios após essa limpeza.

| Campo | Tipo JSON | Regra |
| --- | --- | --- |
| `laboratorio` | string | Identifica o laboratório, por exemplo, `"Lab 2"`. |
| `computador` | string | Preserva zeros à esquerda e letras, como em `"008"` e `"PC-08"`. |
| `descricao` | string | Aceita acentos e quebras de linha internas. |
| `id` | número inteiro positivo | Gerado pelo repositório em memória ou pelo banco de dados. |
| `criadoEm` | string | Data e hora de criação em ISO 8601 UTC, atribuídas pelo servidor ou pelo banco. |

O servidor ignora propriedades extras, inclusive `id` e `criadoEm` enviados pelo cliente.

**Corpo da requisição**

```json
{
  "laboratorio": "Lab 2",
  "computador": "008",
  "descricao": "Monitor sem imagem"
}
```

**Resposta 201 Created**

O servidor confirma o cadastro após gravar um chamado. Cada envio válido cria
um novo registro, mesmo para um computador já cadastrado.

```json
{
  "id": 1,
  "laboratorio": "Lab 2",
  "computador": "008",
  "descricao": "Monitor sem imagem",
  "criadoEm": "2026-11-23T18:00:00.000Z"
}
```

Se a conexão cair antes da confirmação, consulte a lista antes de reenviar.
A gravação pode ter ocorrido. Evite repetir o POST automaticamente.

### GET /api/chamados

Envie a requisição sem corpo. A resposta `200 OK` contém todos os chamados em
ordem decrescente de `criadoEm`. Em caso de empate, o maior `id` aparece primeiro.
Uma consulta sem registros retorna `[]`.

**Resposta 200 OK após o cadastro do exemplo**

```json
[
  {
    "id": 1,
    "laboratorio": "Lab 2",
    "computador": "008",
    "descricao": "Monitor sem imagem",
    "criadoEm": "2026-11-23T18:00:00.000Z"
  }
]
```

### Respostas de erro

| HTTP | Quando ocorre | Corpo JSON esperado |
| --- | --- | --- |
| 400 | JSON malformado ou corpo vazio com tipo JSON | `{"mensagem":"JSON inválido."}` |
| 404 | Rota desconhecida | `{"mensagem":"Recurso não encontrado."}` |
| 405 | Método não permitido na rota | `{"mensagem":"Método não permitido."}` |
| 413 | Corpo acima do limite do Express | `{"mensagem":"O corpo da requisição é muito grande."}` |
| 415 | POST, PUT ou PATCH sem `Content-Type: application/json` ou com tipo incompatível | `{"mensagem":"Envie os dados em JSON."}` |
| 422 | JSON válido com estrutura ou campos inválidos | Objeto com `mensagem` e `campos`, conforme o exemplo abaixo. |
| 500 | Falha interna de leitura ou gravação | `{"mensagem":"Não foi possível concluir a operação."}` |

A resposta 405 inclui `Allow: GET, POST` na coleção e
`Allow: GET, PUT, PATCH, DELETE` na rota por ID. Para `HEAD`, a resposta
inclui o status e os cabeçalhos, sem corpo.

**Exemplo de resposta 422 para um POST com `{}`**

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

O objeto `campos` reúne todos e somente os campos ausentes, de tipo incorreto
ou em branco. Um array ou `null` também recebe 422 com os três erros.
O servidor descarta a entrada inválida e mantém a lista anterior.

### Verificação de compatibilidade entre MSW e Express

Comece com uma lista vazia em cada ambiente. Execute a mesma sequência no mock
e na API em memória. Compare códigos, chaves, tipos e mensagens. Os valores
gerados de `id` e `criadoEm` podem variar entre ambientes.

1. Faça um GET e confirme `200` com `[]`.
2. Envie o POST do exemplo e confirme `201` com `computador` igual a `"008"`.
3. Envie `{}` por POST e confira `422` com as três mensagens de validação.
4. Faça outro GET e confirme `200` com apenas o registro do passo 2, incluindo o mesmo `id` e `criadoEm`.

Ao alterar o contrato, atualize os [handlers do MSW](../src/mocks/handlers.ts)
e os [testes da API](test/chamados.test.js) na mesma revisão.

## Testar

Para testar a integração com o PostgreSQL, em outro terminal PowerShell:

```powershell
$url = 'http://localhost:3000/api/chamados'
$dados = @{ laboratorio = 'Lab 2'; computador = '008'; descricao = 'Monitor sem imagem' }
Invoke-RestMethod -Uri $url -Method Post -ContentType 'application/json' -Body ($dados | ConvertTo-Json)
Invoke-RestMethod -Uri $url -Method Get
```

Reinicie o servidor e repita o `GET` para verificar que o chamado continua no banco.

A partir da raiz, execute `npm.cmd test --prefix backend` para rodar os testes automatizados da API, que usam o repositório em memória.
