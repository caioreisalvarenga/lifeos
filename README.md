# LifeOS

Um sistema operacional pessoal para **páginas, anotações, metas e resultados**, com uma interface minimalista de documentos focada no que importa: clareza e progresso.

Interface minimalista em blocos, dark mode nativo, editor de texto rico com checkboxes, anotações avulsas e por página, metas vinculadas a páginas e dashboard de acompanhamento.

---

## ✨ Funcionalidades

- **Dashboard enxuto** com acesso rápido às páginas, anotações e metas criadas.
- **Páginas** com criação, busca, listagem, edição, exclusão e **importação/exportação CSV/PDF**.
- **Anotações avulsas e por página** com lista e editor próprios, autosave, busca, cor, fixação, vínculo opcional a uma página e **importação/exportação CSV/PDF**.
- **Editor de blocos** (Tiptap) com títulos H1/H2/H3, negrito, itálico, riscado, código, listas, listas de checkbox, citações, undo/redo e **formatação automática**.
- **Autosave** do conteúdo e do título (com indicador "Salvando… / Tudo salvo").
- **Metas vinculadas a páginas**: título, descrição, status (Pendente / Em progresso / Concluído), progresso 0–100, data limite e **importação/exportação CSV/PDF**.
- **FSL (Filmes, Séries e Livros)**: menu no Workspace para organizar o que assistir/ler, com tipo, status, nota, review, vínculo opcional a **meta ou anotação** (ou solto) e **capa/poster buscado automaticamente** na internet (iTunes Search para filmes/séries, Open Library para livros, sem API key).
- **Opportunities**: seção dedicada no menu para oportunidades de ganhar dinheiro (em evolução).
- **Importação de backup JSON** nas Configurações, com modo **Mesclar** ou **Substituir tudo**, validação e remapeamento de relações no backend (inclui FSL).
- **Atalhos de teclado** globais (`Ctrl/Cmd+S`, `?`, `g+d/p/n/m/f/t/s`) e **Delete/Backspace** para excluir item focado em páginas/anotações/metas/FSL.
- **Feedbacks visuais** com toasts de sucesso/erro/info e feedbacks inline nas ações.
- **Dark Mode padrão + Light Mode**, persistido no navegador e alternável na sidebar e na tela de login.
- **Configurações completas**: perfil, alteração de senha, aparência, preferências, notificações, exportação/importação JSON, limpeza de workspace, exclusão de conta e sobre o sistema.
- **Autenticação JWT** com registro, login e sessão persistida.
- **API REST** com ownership por usuário, validação com Zod e tratamento central de erros.
- **Docker Compose** com frontend (Nginx), backend (Node) e volume persistente para o SQLite.

---

## 🧱 Stack

| Camada | Tecnologias |
| --- | --- |
| Frontend | React 18, Vite, TypeScript, Tailwind CSS, React Router, Zustand, Lucide, Tiptap |
| Backend | Node.js 20, Express, TypeScript, Prisma ORM, Zod, JWT, bcryptjs |
| Banco | SQLite (estruturado para migrar para PostgreSQL) |
| Infra | Docker multi-stage, Nginx, Docker Compose |

---

## 📁 Estrutura

```text
lifeos/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── seed.js
│   ├── src/
│   │   ├── config/          # variáveis de ambiente
│   │   ├── controllers/     # auth, pages, goals, notes, fsl, settings, dashboard
│   │   ├── lib/             # Prisma Client
│   │   ├── middlewares/     # auth JWT e error handler
│   │   ├── routes/          # rotas REST
│   │   ├── types/           # augmentação do Express
│   │   ├── utils/           # jwt, erros, asyncHandler, fetchCover
│   │   ├── app.ts
│   │   └── index.ts
│   ├── Dockerfile
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/      # UI, cards, modais, editor, toasts, import/export
│   │   ├── layouts/         # AppLayout com sidebar e atalhos globais
│   │   ├── lib/             # axios, helpers, exportImport, format
│   │   ├── pages/           # Login, Dashboard, Opportunities, Páginas, Anotações, Metas, FSL, Editores, Configurações, 404
│   │   ├── services/        # chamadas à API
│   │   ├── store/           # Zustand (auth, pages, goals, notes, fsl, theme, toast)
│   │   ├── types/
│   │   ├── App.tsx
│   │   └── index.css
│   ├── Dockerfile
│   ├── nginx.conf
│   └── package.json
├── docker-compose.yml
├── .env.example
├── package.json
└── README.md
```

---

## 🚀 Rodando com Docker (recomendado)

Pré-requisitos: Docker e Docker Compose.

```bash
docker compose up --build
```

Acesse **http://localhost:5173**.

- Frontend: `http://localhost:5173`
- API: `http://localhost:4000/api`
- Health check: `http://localhost:4000/api/health`

Na primeira subida, o container do backend:

1. cria o banco SQLite em `/app/data/lifeos.db`;
2. aplica o schema Prisma (`prisma db push`);
3. executa o seed idempotente com o usuário e conteúdo demo.

### Conta demo

```text
E-mail: demo@lifeos.app
Senha:  lifeos123
```

Também é possível criar uma conta nova pela tela de login.

### Variáveis de ambiente do Compose

Opcionalmente, crie um `.env` na raiz para sobrescrever os padrões:

```bash
JWT_SECRET="uma-string-longa-e-aleatoria"
CORS_ORIGIN="http://localhost:5173,http://localhost:4000"
```

### Persistência e reset

Os dados ficam no volume nomeado `lifeos-data`. Para apagar tudo e recomeçar:

```bash
docker compose down -v
docker compose up --build
```

---

## 💻 Desenvolvimento local

Pré-requisitos: Node.js 20+ e npm.

```bash
# 1. dependências da raiz (concurrently) e dos apps
npm install
npm install --prefix backend
npm install --prefix frontend

# 2. ambiente do backend
copy backend\.env.example backend\.env   # Windows
# cp backend/.env.example backend/.env   # macOS/Linux

# 3. banco + dados demo
npm run db:push
npm run db:seed

# 4. subir API e frontend juntos
npm run dev
```

- Frontend: `http://localhost:5173`
- API: `http://localhost:4000/api`

O Vite faz proxy de `/api` para `http://localhost:4000`, então não há CORS no fluxo de desenvolvimento.

### Scripts úteis

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Sobe backend + frontend |
| `npm run build` | Build de produção dos dois apps |
| `npm run db:push` | Aplica o schema Prisma no SQLite |
| `npm run db:seed` | Popula usuário/páginas/metas demo |
| `npm run docker:up` | `docker compose up --build` |
| `npm run docker:down` | Derruba os containers |
| `npm run setup` | Instala apps, aplica schema e roda seed |

No backend também há `npm run dev`, `npm run build`, `npm run start`, `npm run db:studio`.
No frontend: `npm run dev`, `npm run build`, `npm run preview`, `npm run typecheck`.

---

## 🔌 API REST

Todas as rotas de páginas, anotações, metas, FSL e dashboard exigem:

```http
Authorization: Bearer <token>
```

### Autenticação

| Método | Rota | Descrição |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Cria usuário e retorna `{ user, token }` |
| `POST` | `/api/auth/login` | Autentica e retorna `{ user, token }` |
| `GET` | `/api/auth/me` | Retorna o usuário da sessão |

### Páginas

| Método | Rota | Descrição |
| --- | --- | --- |
| `GET` | `/api/pages` | Lista páginas com resumo das metas |
| `POST` | `/api/pages` | Cria página (`title`, `icon`) |
| `GET` | `/api/pages/:id` | Detalhe com `content` e metas |
| `PUT` | `/api/pages/:id` | Atualiza `title`, `icon` e/ou `content` |
| `DELETE` | `/api/pages/:id` | Exclui página e suas metas |

O campo `content` armazena o JSON do editor Tiptap serializado como string.

### Anotações

| Método | Rota | Descrição |
| --- | --- | --- |
| `GET` | `/api/notes?pageId=&standalone=` | Lista anotações; `standalone=true` retorna apenas avulsas |
| `POST` | `/api/notes` | Cria anotação (`title`, `content`, `color`, `pinned`, `pageId`) |
| `GET` | `/api/notes/:id` | Retorna uma anotação |
| `PUT` | `/api/notes/:id` | Atualiza título, conteúdo, cor, fixação ou vínculo com página |
| `DELETE` | `/api/notes/:id` | Exclui anotação |

`pageId` nulo cria uma anotação avulsa. Cores aceitas: `yellow`, `blue`, `green`, `pink`, `purple`, `slate`.

### Configurações

| Método | Rota | Descrição |
| --- | --- | --- |
| `GET` | `/api/settings` | Retorna perfil, preferências e notificações |
| `PATCH` | `/api/settings/profile` | Atualiza nome, e-mail e bio |
| `POST` | `/api/settings/password` | Altera senha (senha atual + nova + confirmação) |
| `PATCH` | `/api/settings/preferences` | Atualiza idioma, fuso, início da semana e formato de data |
| `PATCH` | `/api/settings/notifications` | Atualiza preferências de notificação |
| `GET` | `/api/settings/export` | Exporta conta, páginas, metas, anotações e FSL em JSON |
| `POST` | `/api/settings/import` | Importa backup JSON (modo `merge` ou `replace`) |
| `POST` | `/api/settings/reset` | Limpa páginas, metas, anotações e FSL do workspace |
| `DELETE` | `/api/settings/account` | Exclui conta permanentemente (confirmação por senha) |

### Metas

| Método | Rota | Descrição |
| --- | --- | --- |
| `GET` | `/api/goals?pageId=&status=` | Lista metas com filtros opcionais |
| `POST` | `/api/goals` | Cria meta vinculada a uma página |
| `PUT` | `/api/goals/:id` | Atualiza título, descrição, status, progresso, prazo ou página |
| `DELETE` | `/api/goals/:id` | Exclui meta |

Status aceitos: `PENDING`, `IN_PROGRESS`, `DONE`.

### FSL (Filmes, Séries e Livros)

| Método | Rota | Descrição |
| --- | --- | --- |
| `GET` | `/api/fsl?type=&status=&goalId=&noteId=&standalone=` | Lista itens FSL com filtros opcionais |
| `POST` | `/api/fsl` | Cria item (`title`, `type`, `status`, `review`, `rating`, `coverUrl`, `goalId`, `noteId`) |
| `GET` | `/api/fsl/:id` | Retorna um item FSL |
| `PUT` | `/api/fsl/:id` | Atualiza item e vínculos |
| `DELETE` | `/api/fsl/:id` | Exclui item |

Tipos: `FILM`, `SERIES`, `BOOK`. Status: `PLANNED`, `IN_PROGRESS`, `DONE`. `goalId` e `noteId` são opcionais (item pode ficar solto). A capa (`coverUrl`) é preenchida automaticamente pelo backend quando ausente.

### Dashboard

| Método | Rota | Descrição |
| --- | --- | --- |
| `GET` | `/api/dashboard` | Estatísticas (incluindo páginas e anotações), metas ativas e páginas recentes |
| `GET` | `/api/health` | Health check |

### Exemplo rápido

```bash
curl -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"demo@lifeos.app","password":"lifeos123"}'
```

---

## 🗃️ Modelo de dados

- **User**: `id`, `name`, `email` (único), `passwordHash`.
- **Page**: `id`, `title`, `icon`, `content` (JSON do editor), `userId`, timestamps.
- **Note**: `id`, `title`, `content`, `color`, `pinned`, `pageId` (opcional), `userId`, timestamps.
- **Goal**: `id`, `title`, `description`, `status`, `progress`, `dueDate`, `userId`, `pageId`, timestamps.
- **FslItem**: `id`, `title`, `type`, `status`, `review`, `rating`, `coverUrl`, `goalId` (opcional), `noteId` (opcional), `userId`, timestamps.

Relações com `onDelete: Cascade` para entidades principais do usuário. `FslItem.goalId/noteId` usam `SetNull`: excluir meta/anotação não remove o item FSL, apenas desvincula. Todas as consultas filtram pelo usuário autenticado.

---

## 🎨 Design e temas

- Tailwind CSS com cores mapeadas para variáveis CSS (`--canvas`, `--ink`, `--accent`, etc.).
- Tema escuro como padrão; preferência salva em `localStorage` (`lifeos-theme`).
- Script inline no `index.html` evita flash de tema errado no carregamento.
- Tipografia Inter, layout de documento com blocos, sidebar fixa e versão mobile com drawer.
- O editor usa CSS dedicado para checkboxes, títulos, listas e placeholders.

---

## 🐳 Detalhes de infraestrutura

- **Frontend**: build multi-stage (`node:20-alpine` → `nginx:1.27-alpine`), SPA fallback e proxy `/api` para o backend.
- **Backend**: build TypeScript multi-stage, Prisma Client gerado na imagem, runtime enxuto com `openssl`.
- **Banco**: volume `lifeos-data` montado em `/app/data`; o SQLite é criado automaticamente.
- **Healthcheck**: o frontend só inicia depois que `/api/health` responde.

---

## 🔄 Migração para PostgreSQL

O projeto foi estruturado para facilitar a troca:

1. Adicione um serviço `postgres` no `docker-compose.yml` e um volume para ele.
2. No `backend/prisma/schema.prisma`, altere:
   ```prisma
   datasource db {
     provider = "postgresql"
     url      = env("DATABASE_URL")
   }
   ```
3. Aponte `DATABASE_URL` para o Postgres.
4. Opcionalmente, troque `Goal.status String` por um `enum GoalStatus` e `Page.content String` por `Json` (recursos nativos do Postgres).
5. Gere a migração inicial:
   ```bash
   npx prisma migrate dev --name init
   ```
6. No Dockerfile de produção, substitua `prisma db push` por `prisma migrate deploy`.

O restante do código (controllers, services e frontend) continua funcionando.

---

## 🔐 Notas de produção

- Defina um `JWT_SECRET` forte e único.
- Restrinja `CORS_ORIGIN` aos domínios reais.
- Use HTTPS (proxy reverso / load balancer).
- Considere rate limiting no login e refresh tokens para sessões longas.
- Faça backup do volume do banco.

---

## 🧪 O que já foi validado

- Build de produção do backend (`tsc`) e frontend (`tsc -b && vite build`).
- `tsc --noEmit` no backend e frontend sem erros após as últimas alterações.
- Docker Compose rebuild com cache limpo (`docker compose build --no-cache`) e subida dos serviços com healthcheck OK.
- Fluxo completo da API: login, rotas protegidas, CRUD de páginas/anotações/metas/FSL, dashboard, configurações e exportação/importação de backup JSON.
- Importação/exportação CSV/PDF em páginas, anotações e metas; importação de backup JSON com modo `merge/replace` incluindo FSL.
- FSL com vínculo opcional a metas/anotações ou solto, e capa/poster buscada automaticamente (iTunes/Open Library, sem API key).
- Atalhos de teclado globais (incluindo `g+f` para FSL), Delete/Backspace em itens focados, formatação automática e feedbacks toast/inline implementados.

### Dependências

As versões estão travadas nos `package-lock.json`. O `npm audit` pode reportar avisos em dependências transitivas da CLI do Prisma (usada apenas em build/seed) e do ecossistema Tiptap/React Router. Não há vulnerabilidades críticas; as correções disponíveis exigem upgrades de major (Tiptap 3 / React Router 7) e devem ser feitas com uma rodada de regressão visual.

---

Feito com foco em **menos ruído, mais direção**.
