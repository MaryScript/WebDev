# SOS Chamados

Aplicação web para registrar e consultar problemas nos computadores dos laboratórios do Instituto Alquimista de Aço. Projeto acadêmico da Universidade do Distrito Federal (UnDF).

O frontend usa React, TypeScript e Vite. A API Express usa Prisma e PostgreSQL para persistir os chamados.

## Executar com PostgreSQL

Use Node.js 22.18 ou superior, npm e PostgreSQL. No primeiro terminal, configure e inicie a API conforme o [README do backend](backend/README.md).

Em outro terminal PowerShell, a partir da raiz do repositório:

```powershell
npm.cmd ci
if (-not (Test-Path .env.local)) { Copy-Item .env.example .env.local }
```

No `.env.local`, ajuste estas variáveis:

```dotenv
VITE_API_MOCK=false
API_PROXY_TARGET=http://localhost:3000
```

Inicie o frontend com `npm.cmd run dev` e abra [http://localhost:5173](http://localhost:5173). O Vite encaminha as requisições de `/api` ao Express. Reinicie o Vite após alterar o `.env.local`.

Para verificar a integração em rede local, identifique o IPv4 do computador que executa o Vite com `ipconfig` e abra `http://<IPv4>:5173` em dois dispositivos. Cadastre um chamado no primeiro e atualize a lista no segundo.

## Executar com a API simulada

Defina `VITE_API_MOCK=true` no `.env.local` e execute `npm.cmd run dev`. O MSW simula a API no navegador. Os chamados simulados ficam em memória e são descartados ao recarregar a página.

## Testar e gerar o build

Na raiz do repositório:

```powershell
npm.cmd test
npm.cmd run build
```

O build é gerado em `dist/` com a simulação desativada. Para servir esse build, disponibilize a API em `/api` no mesmo endereço do frontend.
