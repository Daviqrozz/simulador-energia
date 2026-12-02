# Contexto do Workspace — Simulador de Economia na Conta de Luz

Guia rápido da arquitetura, estrutura de pastas e fluxo de dados do projeto.

---

## Visão geral (Monorepo)

O projeto usa **npm workspaces** com dois pacotes principais:

- `server/` — API REST em **Node.js + Express + TypeScript + SQLite (`better-sqlite3`) + Multer** (porta `3333`).
- `web/` — Interface em **React 18 + Vite + TypeScript + Tailwind CSS v3** (porta `5173`, com proxy `/api` → `http://localhost:3333`).

### Comandos principais (na raiz)
```bash
npm run dev:server   # Sobe a API em http://localhost:3333
npm run dev:web      # Sobe o frontend em http://localhost:5173
npm test             # Roda todos os testes (server + web) via Vitest
npm run typecheck    # Checagem de tipos TypeScript (server + web)
npm run build        # Gera build de produção do frontend em web/dist
```

---

## Estrutura de arquivos

### Raiz
- `package.json` — Scripts globais e configuração dos workspaces.
- `README.md` — Enunciado do desafio, regras de negócio e seção **Decisões**.
- `RESPOSTAS.md` — Análise do incidente de produção (`docs/incidente.log`).
- `docs/incidente.log` — Log de referência da Atividade 5.

### Backend (`server/src/`)
- `index.ts` — Ponto de entrada; inicializa `createApp()` e sobe o servidor HTTP.
- `app.ts` — Configura `cors`, `express.json()`, `/health`, rotas `/simulations` e `/proposals`, e middleware global de erro.
- `calculo.ts` — Regra de cálculo da economia (`calcularSimulacao`), disponibilidade (`30`, `50`, `100` kWh) e arredondamento monetário.
- `validators.ts` — Validação estrita de simulação (rejeita strings/NaN), CPF/CNPJ (dígitos verificadores), telefone, e-mail e arquivo (JPG/PNG/PDF até 10 MB + *magic bytes*).
- `routes/simulations.ts` — `POST /simulations` e `GET /simulations` (armazenamento em memória, mais recente primeiro).
- `routes/proposals.ts` — `POST /proposals` (multipart via Multer), `GET /proposals` e `GET /proposals/:id/file` (download com nome original).
- `storage/proposalsStore.ts` — Persistência das propostas em **SQLite** (`server/data/proposals.db`) e arquivos em `server/uploads/`.
- `*.test.ts` — Testes unitários (`calculo.test.ts`, `validators.test.ts`) e de integração (`simulations.test.ts`, `proposals.test.ts` com `supertest`).

### Frontend (`web/src/`)
- `main.tsx` e `index.css` — Bootstrap do React e diretivas do Tailwind CSS.
- `App.tsx` — Navegação entre **Simulador** e **Propostas**, além do controle do modal de proposta.
- `types.ts` — Tipagens compartilhadas com a API (`SimulacaoRegistro`, `PropostaRegistro`, etc.).
- `services/api.ts` — Cliente HTTP usando `/api` (proxy do Vite).
- `utils/formatters.ts` — Formatação de moeda (`R$`), data/hora e conversão de input decimal pt-BR (`,` → `.`).
- `utils/masks.ts` — Máscaras em tempo real para telefone e CPF/CNPJ.
- `utils/validators.ts` — Validações client-side alinhadas com o backend.
- `components/SimulatorPage.tsx` — Formulário de simulação, card de resultado, botão **Gerar proposta** e histórico.
- `components/ProposalModal.tsx` — Modal de solicitação de proposta com upload de arquivo.
- `components/ProposalsPage.tsx` — Listagem de propostas (mais recente primeiro), estado vazio e link de download.
- `*.test.ts(x)` — Testes com Vitest + Testing Library + `jsdom`.

---

## Fluxo principal da aplicação

1. **Simulação:** usuário preenche consumo, tarifa, tipo de ligação e desconto → frontend converte vírgula em número e envia `POST /api/simulations` → backend valida, calcula com `calcularSimulacao`, guarda em memória e devolve `201`.
2. **Proposta:** a partir do resultado, usuário clica em **Gerar proposta**, preenche contato + CPF/CNPJ + arquivo → frontend envia `FormData` para `POST /api/proposals` → backend valida tudo, recalcula a simulação, grava o arquivo em `server/uploads/` e os dados no SQLite (`server/data/proposals.db`).
3. **Listagem e download:** na aba **Propostas**, `GET /api/proposals` lista da mais recente para a mais antiga e o botão de arquivo aponta para `GET /api/proposals/:id/file`, baixando com o nome original.
