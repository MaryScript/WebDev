# SOS Chamados · Backend

Servidor Express da Sprint 1. Os chamados ficam em memória e são apagados ao reiniciar o processo.

## Executar e testar

Na raiz do repositório, com Node.js 22.12 ou superior:

```powershell
npm.cmd ci --prefix backend
npm.cmd start --prefix backend
```

A API fica em `http://localhost:3000/api/chamados`. As variáveis de ambiente `PORT` e `HOST` permitem alterar o endereço de escuta.

Em outro terminal PowerShell:

```powershell
$url = 'http://localhost:3000/api/chamados'
curl.exe -i $url
$dados = @{ laboratorio = 'Lab 2'; computador = '008'; descricao = 'Monitor sem imagem' }
Invoke-WebRequest -Uri $url -Method Post -ContentType 'application/json' -Body ($dados | ConvertTo-Json)
curl.exe -i $url
```

A primeira consulta retorna `200` com `[]`. O cadastro retorna `201` com o chamado criado, incluindo `id` e `criadoEm` em UTC. A segunda consulta retorna `200` e inclui o chamado cadastrado. A lista é ordenada por `criadoEm` e, em caso de empate, por `id`, ambos em ordem decrescente.

Os três campos do cadastro são obrigatórios. Campos inválidos recebem `422` com `mensagem` e `campos`. JSON malformado recebe `400` e conteúdo em outro formato recebe `415`.

A função `criarApp` recebe um repositório com as operações assíncronas `criar(dados)` e `listar()`. Por padrão, cada instância do app usa seu próprio repositório em memória.

```powershell
npm.cmd test --prefix backend
```
