# LifeOS

Sistema operacional pessoal para **páginas, anotações, metas e resultados**, com interface minimalista focada em clareza e progresso.

O projeto combina páginas estilo documento, anotações, metas, FSL (filmes/séries/livros), quadro Kanban e configurações de conta em uma aplicação full-stack com autenticação JWT.

## Funcionalidades

- **Dashboard** com acesso rápido a páginas, anotações e metas.
- **Páginas** com criação, busca, edição, exclusão e importação/exportação CSV/PDF.
- **Anotações** avulsas ou vinculadas a páginas, com cor, fixação, busca, autosave e importação/exportação CSV/PDF.
- **Editor de blocos** (Tiptap) com títulos, formatação, listas, checklists, citações, undo/redo e formatação automática.
- **Metas** vinculadas a páginas, com status, progresso, prazo e importação/exportação CSV/PDF.
- **FSL (Filmes, Séries e Livros)** para organizar o que assistir/ler, com status, nota, review, vínculo opcional a meta/anotação e capa buscada automaticamente.
- **Oportunidades**: seção dedicada para registrar oportunidades de renda (em evolução).
- **Trello/Kanban** com quadros, listas e cartões.
- **Configurações**: perfil, senha, aparência, preferências, notificações, exportação/importação JSON, limpeza do espaço de trabalho e exclusão de conta.
- **Autenticação JWT** com registro, login e sessão persistida.
- **Tema Dark/Light** com persistência local.
- **Atalhos de teclado** globais e feedbacks visuais (toasts/inline).

## Stack

| Camada | Tecnologias |
| --- | --- |
| Frontend | React 18, Vite, TypeScript, Tailwind CSS, React Router, Zustand, Lucide, Tiptap, Axios |
| Backend | Node.js 20, Express, TypeScript, Prisma ORM, Zod, JWT, bcryptjs |
| Banco | SQLite (estrutura preparada para PostgreSQL) |
| Infra | Docker multi-stage, Nginx, Docker Compose |

## Arquitetura

O projeto segue um monorepo com `frontend/` e `backend/`, aplicando **MVC + SOLID** de forma pragmática.

### Backend (API REST)

Camadas principais:

- **Routes** (`backend/src/routes`): mapeiam endpoints HTTP.
- **Controllers** (`backend/src/controllers`): camada HTTP fina; validam entrada, chamam services e retornam resposta.
- **Validators** (`backend/src/validators`): schemas Zod/DTOs de entrada.
- **Services** (`backend/src/services`): regras de negócio e casos de uso (SRP).
- **Repositories** (`backend/src/repositories`): interfaces + implementações Prisma (DIP), isolando acesso a dados.
- **Container** (`backend/src/container`): composition root / injeção de dependências manual.
- **Middlewares/Utils**: auth JWT, tratamento central de erros, async handler, JWT, etc.

Fluxo:

```text
Request -> Route -> Controller -> Service -> Repository -> Prisma/SQLite -> Response
```

### Frontend (SPA React)

Organização em MVC adaptado ao React:

- **View**: `pages/` e `components/` (renderização e UI).
- **Controller**: `controllers/use*Controller.ts` (hooks que orquestram estado de tela, ações e navegação).
- **Model/Data**: `services/` (API), `store/` (Zustand), `types/` (contratos) e `lib/` (utilitários).

Fluxo:

```text
Usuário -> View -> Controller Hook -> Service/Store -> API /api
```

## Estrutura

```text
lifeos/
├── backend/
│   ├── prisma/
│   │   └── schema.prisma
│   ├── src/
│   │   ├── config/
│   │   ├── container/          # composition root / DI
│   │   ├── controllers/        # camada HTTP
│   │   ├── lib/                # Prisma Client
│   │   ├── middlewares/        # auth, error handler
│   │   ├── models/
│   │   ├── repositories/       # interfaces + Prisma repositories
│   │   ├── routes/             # rotas REST
│   │   ├── services/           # regras de negócio
│   │   ├── types/
│   │   ├── utils/
│   │   ├── validators/         # schemas Zod
│   │   ├── app.ts
│   │   └── index.ts
│   ├── Dockerfile
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── controllers/        # hooks controllers (MVC)
│   │   ├── layouts/
│   │   ├── lib/
│   │   ├── pages/              # views
│   │   ├── services/           # chamadas API
│   │   ├── store/              # Zustand
│   │   ├── types/
│   │   ├── App.tsx
│   │   └── index.css
│   ├── Dockerfile
│   ├── nginx.conf
│   └── package.json
├── architecture-linkedin.html  # diagrama visual da arquitetura
├── docker-compose.yml
├── package.json
└── README.md
```

## Rodando com Docker (recomendado)

Pré-requisitos: Docker e Docker Compose.

```bash
docker compose up --build
```

Acesse:

- Frontend: `http://localhost:5173`
- API: `http://localhost:4000/api`
- Health check: `http://localhost:4000/api/health`

Na primeira subida, o backend:

1. cria o banco SQLite em `/app/data/lifeos.db`;
2. aplica o schema Prisma (`prisma db push`).

Crie sua conta pela tela de login.

### Variáveis de ambiente (Compose)

Opcionalmente crie um `.env` na raiz:

```bash
JWT_SECRET="uma-string-longa-e-aleatoria"
CORS_ORIGIN="http://localhost:5173,http://localhost:4000"
```

### Reset do ambiente Docker

Para apagar containers e volume de dados:

```bash
docker compose down -v
docker compose up --build
```

## Desenvolvimento local

Pré-requisitos: Node.js 20+ e npm.

```bash
# 1. Instalar dependências
npm install
npm install --prefix backend
npm install --prefix frontend

# 2. Configurar backend
copy backend\.env.example backend\.env   # Windows
# cp backend/.env.example backend/.env   # macOS/Linux

# 3. Aplicar schema do banco
npm run db:push

# 4. Subir API e frontend
npm run dev
```

URLs locais:

- Frontend: `http://localhost:5173`
- API: `http://localhost:4000/api`

O Vite faz proxy de `/api` para `http://localhost:4000` no desenvolvimento.

## Scripts úteis

### Raiz

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Sobe backend + frontend |
| `npm run build` | Build dos dois apps |
| `npm run db:push` | Aplica schema Prisma no SQLite |
| `npm run setup` | Instala dependências dos apps e aplica schema |
| `npm run docker:up` | Sobe Docker com build |
| `npm run docker:down` | Derruba containers |

### Backend (`backend/`)

| Comando | Descrição |
| --- | --- |
| `npm run dev` | API em modo watch (tsx) |
| `npm run build` | Compila TypeScript |
| `npm run start` | Inicia build compilado |
| `npm run db:push` | Aplica schema Prisma |
| `npm run db:studio` | Abre Prisma Studio |

### Frontend (`frontend/`)

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Vite dev server |
| `npm run build` | Typecheck/build de produção |
| `npm run preview` | Preview do build |
| `npm run typecheck` | TypeScript sem emitir arquivos |

## API REST (resumo)

Todas as rotas de recursos (exceto auth/register/login e health) exigem:

```http
Authorization: Bearer <token>
```

### Auth
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`

### Páginas
- `GET /api/pages`
- `POST /api/pages`
- `GET /api/pages/:id`
- `PUT /api/pages/:id`
- `DELETE /api/pages/:id`

### Anotações
- `GET /api/notes?pageId=&standalone=`
- `POST /api/notes`
- `GET /api/notes/:id`
- `PUT /api/notes/:id`
- `DELETE /api/notes/:id`

### Metas
- `GET /api/goals?pageId=&status=`
- `POST /api/goals`
- `GET /api/goals/:id`
- `PUT /api/goals/:id`
- `DELETE /api/goals/:id`

### FSL
- `GET /api/fsl?type=&status=&goalId=&noteId=&standalone=`
- `POST /api/fsl`
- `GET /api/fsl/:id`
- `PUT /api/fsl/:id`
- `DELETE /api/fsl/:id`

### Boards (Trello/Kanban)
- `GET /api/boards`
- `POST /api/boards`
- `GET /api/boards/:id`
- `PUT /api/boards/:id`
- `DELETE /api/boards/:id`
- `POST /api/boards/:boardId/lists`
- `PUT /api/boards/:boardId/lists/:listId`
- `DELETE /api/boards/:boardId/lists/:listId`
- `POST /api/boards/:boardId/cards`
- `PUT /api/boards/:boardId/cards/:cardId`
- `DELETE /api/boards/:boardId/cards/:cardId`

### Configurações
- `GET /api/settings`
- `PATCH /api/settings/profile`
- `POST /api/settings/password`
- `PATCH /api/settings/preferences`
- `PATCH /api/settings/notifications`
- `GET /api/settings/export`
- `POST /api/settings/import`
- `POST /api/settings/reset`
- `DELETE /api/settings/account`

### Dashboard / Health
- `GET /api/dashboard`
- `GET /api/health`

## Modelo de dados (Prisma)

Entidades principais:

- **User**: perfil, credenciais, preferências e notificações.
- **Page**: páginas do usuário (conteúdo do editor em JSON/string).
- **Note**: anotações avulsas ou vinculadas a página.
- **Goal**: metas vinculadas a página.
- **Board / BoardList / BoardCard**: Kanban.
- **FslItem**: filmes/séries/livros, com vínculo opcional a meta/anotação.

Todas as consultas de recursos são filtradas por `userId` (ownership).

## Docker / Infra

- **Frontend**: build multi-stage (Node) + Nginx para servir SPA e proxy `/api`.
- **Backend**: build multi-stage TypeScript + Prisma Client.
- **SQLite**: persistido em volume Docker (`lifeos-data`).
- **Healthcheck**: frontend aguarda backend saudável.

## Observações de segurança/produção

- Defina `JWT_SECRET` forte em produção.
- Restrinja `CORS_ORIGIN` aos domínios reais.
- Use HTTPS atrás de proxy reverso/load balancer.
- Considere rate limiting e estratégia de refresh token.
- Faça backup do volume do banco.

## Status de validação

- Backend: `tsc --noEmit` passando.
- Frontend: `tsc --noEmit` passando.
- Docker: rebuild sem cache e subida com containers saudáveis.