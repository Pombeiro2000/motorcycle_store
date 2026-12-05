# motorcycle_store

Esqueleto do projeto: frontend React + backend Express + PostgreSQL, tudo em Docker.

## Stack

| Camada | Tecnologia |
|---|---|
| Frontend | React 19 + TypeScript + Vite + Tailwind CSS |
| Backend | Node.js 20 + Express 5 + TypeScript + Zod |
| Base de dados | PostgreSQL 17 + Prisma ORM 7 |
| Infra | Docker + Docker Compose, GitHub Actions (CI) |

## Estrutura

```
.
├── backend/               # API Express
│   ├── prisma/            # schema.prisma, migrações e seed
│   └── src/
│       ├── routes/        # um router por recurso (/api/...)
│       ├── middleware/
│       └── lib/           # env, cliente Prisma
├── frontend/              # React (página simples com a tabela de items)
│   └── src/
│       └── lib/           # cliente da API
├── docker-compose.yml
└── .github/workflows/ci.yml
```

## Começar (com Docker — recomendado)

Requisitos: Docker Desktop (ou Docker Engine + Compose).

```bash
git clone https://github.com/Pombeiro2000/motorcycle_store.git
cd motorcycle_store
docker compose up --build
```

Na primeira vez, popular a base de dados com dados de exemplo:

```bash
docker compose exec backend npm run db:seed
```

| Serviço | URL |
|---|---|
| Frontend | http://localhost:5173 |
| API | http://localhost:4000/api/health |
| PostgreSQL | `localhost:5433` (user `app`, password `app`, db `app`) |

O código está montado como volume: alterações em `frontend/` e `backend/` recarregam automaticamente.

> A porta do Postgres no host é a **5433** para não chocar com um Postgres instalado localmente. Para mudar, copiar `.env.example` para `.env` e alterar `POSTGRES_PORT`.

## Comandos úteis

```bash
docker compose up -d                     # arrancar em background
docker compose logs -f backend           # ver logs da API
docker compose down                      # parar
docker compose down -v                   # parar e APAGAR a base de dados

# Base de dados (correr dentro do contentor do backend)
docker compose exec backend npm run db:migrate -- --name <nome>   # nova migração após alterar schema.prisma
docker compose exec backend npm run db:seed                       # dados de exemplo
docker compose exec backend npx prisma studio --port 5555 --browser none   # (expor a porta se necessário)

# Após adicionar dependências npm, reconstruir o contentor:
docker compose up -d --build --renew-anon-volumes <backend|frontend>
```

## Correr sem Docker (opcional)

Com o Postgres a correr (`docker compose up -d db`):

```bash
cd backend && cp .env.example .env && npm install && npm run db:deploy && npm run dev
cd frontend && npm install && npm run dev
```

## Endpoints atuais

| Método | Rota | Descrição |
|---|---|---|
| GET | `/api/health` | Estado da API e da base de dados |
| POST | `/api/auth/register` · `/login` · `/logout` | Conta e sessão (JWT em cookie httpOnly) |
| GET | `/api/auth/me` | Utilizador com sessão iniciada 🔒 |
| GET | `/api/models` | Catálogo (público) |
| GET | `/api/models/:slug` | Modelo com versões, cores e acessórios (público) |
| POST | `/api/configurations/quote` | Calcula o preço de `{ versionId, colorId, accessoryIds }` sem guardar 🔒 |
| GET | `/api/configurations` | Configurações guardadas do utilizador 🔒 |
| GET | `/api/configurations/:id` | Detalhe de uma configuração 🔒 |
| POST | `/api/configurations` | Guardar `{ name, versionId, colorId, accessoryIds }` 🔒 |
| PUT | `/api/configurations/:id` | Atualizar (mesmo body) 🔒 |
| DELETE | `/api/configurations/:id` | Apagar 🔒 |

🔒 = exige sessão. Preços em cêntimos, sempre calculados no servidor.

## Fluxo de trabalho Git

1. Criar branch a partir de `main`: `feature/<nome>`, `fix/<nome>`.
2. Commits pequenos e descritivos.
3. Abrir Pull Request → o CI tem de passar → pelo menos 1 aprovação de outro membro.
4. Merge para `main` (squash).
