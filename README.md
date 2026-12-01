# SOS Chamados — Instituto Alquimista de Aço (UnDF)

Aplicação web desenvolvida para o registro e acompanhamento compartilhado de problemas técnicos nos laboratórios do **Instituto Alquimista de Aço**, como solução do Problema Final da disciplina na **Universidade do Distrito Federal (UnDF)**.

> **Status:** Frontend estruturado em camadas desacopladas com **React + TypeScript**, simulação HTTP via **MSW (Mock Service Worker)**, suíte de testes automatizados com **Vitest**, conformidade com **WCAG 2.2 (AA/AAA)** e pronto para integração direta com o backend **Express + PostgreSQL** via contrato REST `/api/chamados`.

---

## Sobre o projeto

Os relatos de defeitos nos computadores dos laboratórios chegavam de forma descentralizada (bilhetes, mensagens soltas e avisos de corredor), gerando chamados perdidos e registros duplicados para o mesmo equipamento. Além disso, tentativas anteriores esbarravam em três barreiras críticas:

1. **Acesso restrito a `localhost`:** A aplicação não era acessível por outros dispositivos conectados à mesma rede local.
2. **Barreiras de acessibilidade:** Pessoas que navegam exclusivamente por teclado ou necessitam de ampliação tipográfica e alto contraste não conseguiam operar o sistema com autonomia.
3. **Falta de feedback operacional:** Ao enviar um chamado, o usuário não recebia confirmação clara de registro, levando a cliques repetidos e duplicidade de dados.

O **SOS Chamados** resolve esse fluxo de ponta a ponta: centraliza o cadastro e a listagem em uma interface responsiva e acessível, comunica-se via HTTP/JSON com o servidor compartilhado na rede local e garante clareza em todos os estados da interface (*carregamento*, *lista vazia*, *sucesso* e *erro*).

---

## Funcionalidades implementadas

- **Cadastro de Chamados (`POST /api/chamados`):** Formulário semântico para informar *Laboratório*, *Identificação do Computador* e *Descrição do Problema*, com validação de campos obrigatórios após remoção de espaços (`trim`), trava contra clique duplo durante o envio e tratamento de erros de validação do servidor (`HTTP 422`).
- **Listagem Compartilhada (`GET /api/chamados`):** Exibição ordenada dos chamados registrados (do mais recente para o mais antigo), com contador em tempo real e botão de atualização manual para sincronização entre dispositivos na rede local.
- **Resiliência e Estados Independentes:** O estado do formulário e o estado da listagem operam de forma desacoplada — caso a atualização da lista falhe após um cadastro bem-sucedido, a confirmação de registro é preservada sem quebrar o layout.
- **Acessibilidade Institucional (WCAG 2.2):**
  - **Barra de Acessibilidade:** Controle de tamanho de fonte (`A-`, `A`, `A+`) persistido em `localStorage` e alternância para **Modo Alto Contraste**.
  - **Navegação por Teclado:** Atalho direto *"Pular para o conteúdo principal"* (*Skip Link*), foco visível (`:focus-visible`) em todos os elementos interativos e redirecionamento automático de foco para o primeiro campo inválido no formulário.
  - **Semântica e Leitores de Tela:** Rótulos explícitos (`<label htmlFor>`), atributos `aria-invalid`, `aria-describedby`, `role="alert"` e regiões anunciáveis (`aria-live="polite"`).
- **Design System com CSS Custom Properties:** Identidade visual centralizada em variáveis CSS (`:root`), permitindo alterar a paleta do laboratório em um único ponto.

---

## Tecnologias e arquitetura

- **Frontend:** React, TypeScript
- **Build e Ferramental:** Vite, npm
- **Estilização:** CSS moderno com *Design Tokens* (CSS Custom Properties), layout responsivo e suporte a `prefers-reduced-motion`
- **Simulação de API (Desenvolvimento Isolado):** MSW (*Mock Service Worker*) ativado condicionalmente via `VITE_API_MOCK=true`
- **Testes Automatizados:** Vitest, Testing Library (`@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom`) e `jsdom`
- **Integração Backend:** Proxy Vite (`/api` → Express) e comunicação HTTP/JSON pronta para PostgreSQL

---

## Requisitos e execução local

### Pré-requisitos
- **Git**
- **Node.js** (versão 18 ou superior)
- **npm** (incluso no Node.js)

### Passo a passo

```bash
# 1. Clonar o repositório
git clone https://github.com/SEU-USUARIO/WebDev.git
cd WebDev

# 2. Instalar as dependências
npm install

# 3. Iniciar com mocks locais (sem precisar do backend Express rodando)
VITE_API_MOCK=true npm run dev
```

Para rodar **integrado ao backend Express** (com o servidor Express ativo na porta configurada, padrão `3000`):

```bash
npm run dev
```

A aplicação ficará disponível localmente em `http://localhost:5173`.

### Scripts disponíveis

```bash
npm run dev        # Inicia o servidor de desenvolvimento (exposto na rede local via host: true)
npm run build      # Valida a tipagem TypeScript (tsc -b) e gera o bundle de produção (dist/)
npm run preview    # Serve o build de produção localmente para validação
npm test           # Executa a suíte de testes automatizados com Vitest
```

---

## Acesso em rede local (dois ou mais dispositivos)

O `vite.config.ts` está configurado com `host: true` na porta **`5173`**, permitindo que celulares, tablets ou outros computadores na mesma rede Wi-Fi/cabeada acessem a aplicação.

### 1. Descobrir o endereço IP do servidor
No computador onde a aplicação está rodando:

- **Linux / macOS:**
  ```bash
  hostname -I
  # ou
  ip a
  ```
- **Windows (Prompt de Comando / PowerShell):**
  ```cmd
  ipconfig
  ```
Anote o endereço **IPv4** da rede local (exemplo: `192.168.0.15`).

### 2. Acessar a partir de outro dispositivo
Com o servidor em execução (`npm run dev`), abra o navegador no segundo dispositivo (conectado à mesma rede) e acesse:

```text
http://<IP-DO-SERVIDOR>:5173
```
*(Exemplo: `http://192.168.0.15:5173`)*

> **Observação:** Em redes com firewall ativo, libere a porta `5173` (frontend) e a porta `3000` (backend Express) para conexões de entrada na rede local.

---

## Contrato HTTP e integração com o Backend

O frontend utiliza caminhos relativos (`/api/chamados`) para funcionar de forma transparente tanto via proxy em desenvolvimento quanto servido pelo Express em produção:

| Operação | Método e Rota | Resposta Esperada |
| :--- | :--- | :--- |
| Listar chamados | `GET /api/chamados` | `200 OK` — Array JSON de chamados (`id`, `laboratorio`, `computador`, `descricao`, `criadoEm`) |
| Registrar chamado | `POST /api/chamados` | `201 Created` — Objeto JSON do chamado criado (`422 Unprocessable Entity` em caso de campos inválidos) |

---

## Estrutura do repositório

```text
WebDev/
├── index.html                             # Documento HTML principal (pt-BR)
├── package.json                           # Dependências e scripts (dev, build, preview, test)
├── tsconfig.json                          # Configuração do compilador TypeScript
├── vite.config.ts                         # Configuração do Vite (host: true e proxy /api)
├── vitest.config.ts                       # Configuração da suíte de testes Vitest + jsdom
├── .env.example                           # Variáveis de ambiente (VITE_API_MOCK e proxy)
├── public/
│   └── mockServiceWorker.js               # Service Worker do MSW para simulação no navegador
└── src/
    ├── components/
    │   └── BarraAcessibilidade.tsx        # Skip Link, controle de fonte (A-/A/A+) e Alto Contraste
    ├── hooks/
    │   └── useChamados.ts                 # Gerenciamento de estados independentes (cadastro e lista)
    ├── mocks/
    │   ├── browser.ts                     # Configuração do worker MSW no navegador
    │   ├── fixtures.ts                    # Dados iniciais simulados
    │   └── handlers.ts                    # Handlers HTTP (200, 201, 422, 500, rede e delay)
    ├── services/
    │   └── chamadosApi.ts                 # Cliente HTTP (Fetch API) com tratamento de ApiError
    ├── styles/
    │   └── global.css                     # Design tokens, layout responsivo e tema Alto Contraste
    ├── tests/
    │   └── sosChamados.test.tsx           # Testes automatizados de fluxo, validação e resiliência
    ├── types/
    │   └── chamado.ts                     # Interfaces TypeScript e classe ApiError
    ├── App.tsx                            # Interface principal semântica e acessível
    ├── main.tsx                           # Ponto de entrada React com boot condicional do MSW
    └── setupTests.ts                      # Configuração global do Testing Library e jest-dom
```