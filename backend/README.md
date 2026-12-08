# SOS Chamados — Backend

API Express com PostgreSQL e Prisma para persistir os chamados dos laboratórios.

## Configurar e iniciar

Use Node.js 22.18 ou superior, npm e PostgreSQL. Crie um banco de desenvolvimento chamado `sos_chamados` e, dentro da pasta `backend`, crie um arquivo `.env` com a URL de conexão:

```dotenv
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

A API fica em `http://localhost:3000/api/chamados`. As variáveis `HOST` e `PORT` permitem alterar o endereço de escuta.

## API e repositório

| Operação | Rota | Resposta |
| --- | --- | --- |
| Listar | `GET /api/chamados` | `200` com os chamados, do mais recente ao mais antigo |
| Cadastrar | `POST /api/chamados` | `201` com o chamado criado |

O cadastro recebe `laboratorio`, `computador` e `descricao` como strings obrigatórias. O identificador do computador preserva valores como `008`. A resposta inclui `id` e `criadoEm`. Campos inválidos retornam `422`, JSON malformado retorna `400` e conteúdo em outro formato retorna `415`.

O repositório Prisma também implementa consulta por ID, atualização e exclusão. Por enquanto, a API expõe somente o cadastro e a listagem.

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
