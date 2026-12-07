# SOS Chamados

Aplicação web para registrar e consultar problemas nos computadores dos laboratórios do Instituto Alquimista de Aço. Projeto acadêmico da Universidade do Distrito Federal (UnDF).

Este repositório contém o frontend em React e TypeScript. A simulação com MSW permite cadastrar e consultar chamados durante o desenvolvimento, com dados em memória no navegador. O compartilhamento em rede e a persistência dependem da integração com a API Express e o PostgreSQL via Prisma.

## Executar o frontend com API simulada

Use Node.js 22.12 ou superior e npm. No PowerShell, a partir da pasta do repositório:

```powershell
npm install
Copy-Item .env.example .env.local
npm run dev
```

Abra http://localhost:5173. A configuração em `.env.local` ativa a simulação pela variável `VITE_API_MOCK=true`. Os chamados simulados são reiniciados ao recarregar a página.

```powershell
npm test
npm run build
```

O build é gerado em `dist/` com a simulação desativada.

## Integrar à API real

Inicie o Express e defina `VITE_API_MOCK=false` em `.env.local`. Reinicie o Vite após alterar o arquivo. No modo de desenvolvimento, o Vite encaminha `/api` para `API_PROXY_TARGET`, cujo padrão é `http://localhost:3000`.

| Operação | Rota | Resposta |
| --- | --- | --- |
| Listar | `GET /api/chamados` | `200` com um array de chamados |
| Cadastrar | `POST /api/chamados` | `201` com o chamado criado |
| Validar o cadastro | `POST /api/chamados` | `422` com `mensagem` e `campos` |

O cadastro recebe `laboratorio`, `computador` e `descricao` como strings obrigatórias. A resposta inclui `id` e `criadoEm`. O identificador do computador é textual e preserva valores como `008`.

Para validar em rede local após a integração, identifique o IPv4 do computador com `ipconfig` e abra `http://<IPv4>:5173` nos dois dispositivos. Cadastre um chamado no primeiro e atualize a lista no segundo. Para a entrega integrada, o Express deve servir a API e o build do React no mesmo endereço.
