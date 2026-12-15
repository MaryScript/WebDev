# SOS Chamados

Projeto da Universidade do Distrito Federal (UnDF) para registrar, consultar, editar
e excluir relatos de problemas nos computadores dos laboratórios do Instituto
Alquimista de Aço. A interface usa React e TypeScript. A API Express acessa o
PostgreSQL pelo Prisma.

| Objetivo | Como executar | Onde abrir |
| --- | --- | --- |
| Demonstrar em dois dispositivos | Siga as etapas 1 a 4 com o build servido pelo Express | Porta 3000 |
| Testar só a interface | Siga a etapa 1 e vá para [Modo mock](#modo-mock) | Porta 5173 |
| Desenvolver com o banco real | Siga as etapas 1 e 2 e vá para [Vite com API real](#vite-com-api-real) | Porta 5173 |

## 1. Preparar o projeto

Use PowerShell no Windows. No computador servidor, instale Git, Node.js 22.18
ou superior com npm e, para o modo integrado, PostgreSQL com as ferramentas de
linha de comando. A instalação foi testada com Node.js 24.21.0, npm 11.19.0 e
PostgreSQL 18. O segundo dispositivo precisa apenas de um navegador e acesso à
mesma rede local.

Confira as versões. O comando `psql` só é necessário para o roteiro com banco.

```powershell
git --version
node --version
npm.cmd --version
psql --version
```

Se o PowerShell não encontrar `psql`, adicione a pasta de binários à sessão.
Ajuste o número da versão instalada e repita o comando em cada novo terminal que usar o PostgreSQL.

```powershell
$env:Path += ";C:\Program Files\PostgreSQL\18\bin"
```

Para obter a versão desta entrega, execute em uma pasta onde ainda não exista
`WebDev`. Se já tiver o projeto, abra o PowerShell na raiz que contém
`package.json`, `src` e `backend` e pule a clonagem.

```powershell
git clone --branch feature/front-funcional https://github.com/MaryScript/WebDev.git
Set-Location WebDev
```

Instale o frontend e prepare as variáveis do Vite. Os comandos a seguir preservam
arquivos de configuração já existentes.

```powershell
npm.cmd ci
if (-not (Test-Path .env.local)) { Copy-Item .env.example .env.local }
```

## 2. Preparar a API e o PostgreSQL

Verifique se o serviço do PostgreSQL está em execução. Na raiz, instale as
dependências do backend e crie o banco **apenas na primeira instalação**.
O comando `createdb` solicita a senha do usuário PostgreSQL. Se o banco já
existir, pule essa linha.

```powershell
npm.cmd ci --prefix backend
createdb -h localhost -p 5432 -U postgres -W sos_chamados
if (-not (Test-Path backend/.env)) { Copy-Item backend/.env.example backend/.env }
notepad.exe backend/.env
```

Em `backend/.env`, salve os valores abaixo com as credenciais da sua instalação.
Use `HOST=localhost` para uso exclusivo no servidor ou `HOST=0.0.0.0` para a
demonstração em rede local.

```dotenv
HOST=0.0.0.0
PORT=3000
DATABASE_URL="postgresql://postgres:SUA_SENHA@localhost:5432/sos_chamados?schema=public"
```

- `HOST` define em quais interfaces o Express aceita conexões.
- `PORT` é a porta HTTP da aplicação. Se mudar o valor, ajuste as URLs de acesso e o proxy do Vite.
- `DATABASE_URL` contém usuário, senha, endereço, porta e nome do banco.
  Substitua `SUA_SENHA` e codifique caracteres reservados na URL, por exemplo,
  `@` como `%40`. Mantenha as credenciais apenas em `backend/.env`.
  A porta 5432 é usada pelo servidor para falar com o PostgreSQL.

Aplique as migrações versionadas e gere o cliente. Execute este bloco a partir
da raiz para que o Prisma encontre `backend/.env` e `prisma.config.ts`.

```powershell
Set-Location backend
npx.cmd prisma migrate deploy
npx.cmd prisma generate
Set-Location ..
```

Confirme que o Prisma aplicou as migrações ou informou que não há migrações
pendentes e que o cliente foi gerado em `backend/src/generated/prisma`.

## 3. Executar o React e a API pelo Express

Na raiz, gere o build e inicie o servidor. Mantenha o terminal aberto.

```powershell
npm.cmd run build
npm.cmd start --prefix backend
```

Abra [a aplicação](http://localhost:3000) e [a lista em JSON](http://localhost:3000/api/chamados).
Em um banco novo, a API responde com `[]`. O Express serve `dist/` e `/api`
na mesma origem. O build desativa o mock. Se o servidor escutar em `0.0.0.0`,
use `http://127.0.0.1:3000` no próprio computador.

Para encerrar, pressione **Ctrl+C**. Após mudar o frontend, gere o build novamente.
Após alterar `backend/.env`, reinicie o servidor.

## 4. Acessar de outro dispositivo e verificar a entrega

1. Conecte os dois dispositivos à mesma rede local. Confirme `HOST=0.0.0.0`
   no servidor e reinicie o Express se tiver alterado esse valor. Quem acessar a
   aplicação nessa rede poderá editar e excluir chamados sem login.
2. Confira a porta na mensagem de inicialização do Express. Em outro PowerShell
   na raiz, execute os comandos abaixo. O primeiro mostra a porta configurada e
   o segundo lista os adaptadores de rede.

   ```powershell
   Select-String -Path backend/.env -Pattern '^PORT='
   ipconfig
   ```

3. Localize o **Endereço IPv4** do adaptador Wi-Fi ou Ethernet conectado à rede
   compartilhada. Use o endereço do servidor, por exemplo, `192.168.1.25`.
4. No segundo dispositivo, abra `http://<IPv4>:<PORT>`. Para o exemplo,
   use `http://192.168.1.25:3000`. Nesse dispositivo, `localhost` aponta para
   ele próprio.
5. No primeiro dispositivo, cadastre `Lab 2`, computador `008` e descrição
   `Monitor sem imagem`. Anote o ID exibido. No segundo, clique em **Atualizar**
   e confira o mesmo ID e os três campos.
6. Reinicie o Express com o mesmo banco e atualize a lista novamente. Para
   registrar o aceite, guarde a URL usada, os dispositivos, a data e as capturas
   do mesmo chamado nas duas telas.

## Modo mock

Após a etapa 1, abra `.env.local` na raiz e defina:

```dotenv
VITE_API_MOCK=true
```

Execute `npm.cmd run dev` e abra [localhost:5173](http://localhost:5173) no
computador que executa o Vite. Se a porta estiver ocupada, use a URL impressa
pelo Vite. O MSW simula a API no navegador. Os dados ficam nessa sessão e
desaparecem ao recarregar. Este modo dispensa o Express e o PostgreSQL.

## Vite com API real

Após a etapa 2, ajuste `.env.local` na raiz. Use `127.0.0.1` quando o Express
escutar em `0.0.0.0` e `localhost` quando escutar em `localhost`.

```dotenv
VITE_API_MOCK=false
API_PROXY_TARGET=http://127.0.0.1:3000
```

1. No primeiro terminal, na raiz, execute `npm.cmd start --prefix backend`.
2. No segundo, também na raiz, execute `npm.cmd run dev`.
3. Abra a URL indicada pelo Vite. Ele encaminha `/api` para `API_PROXY_TARGET`.
   Reinicie o Vite sempre que alterar `.env.local`.

## Alterar o modelo de dados

Para criar uma migração após editar `backend/prisma/schema.prisma`, use um
banco de desenvolvimento separado. O usuário precisa de permissão para criar
o banco auxiliar do Prisma. Troque `nome_da_alteracao` por um nome descritivo.

```powershell
Set-Location backend
npx.cmd prisma migrate dev --name nome_da_alteracao
npx.cmd prisma generate
Set-Location ..
```

Revise e versione a migração junto com o schema. Para instalar a versão
compartilhada, use `prisma migrate deploy` conforme a etapa 2.

## Testes

Na raiz, com as dependências dos dois módulos instaladas, execute:

```powershell
npm.cmd test
npm.cmd test --prefix backend
```

O frontend usa Vitest e MSW. A API usa um repositório em memória nos testes.
A etapa 4 verifica o fluxo com persistência. Consulte a
[arquitetura MVC e o contrato HTTP](backend/README.md) para detalhes das rotas.

## Solução de problemas

| Sintoma | O que verificar |
| --- | --- |
| A página inicial retorna 404 | Execute `npm.cmd run build` na raiz e confira se existe `dist/index.html`. |
| A API retorna 500 ou o Prisma falha ao conectar | Confira o serviço PostgreSQL, as credenciais, o banco e a porta em `DATABASE_URL`. Execute `npx.cmd prisma migrate status` em `backend`. |
| O terminal mostra `EADDRINUSE` | Escolha uma porta livre em `PORT`, atualize o proxy e reinicie os processos. |
| O site abre no servidor, mas não no segundo dispositivo | Confira IP, porta e `HOST`. Verifique se a rede permite comunicação entre dispositivos e se o firewall permite conexões ao Node.js na porta HTTP da rede privada. |
| Os chamados desaparecem ao recarregar | Confira se está usando o build do Express ou se `VITE_API_MOCK=false` está ativo no Vite. |
