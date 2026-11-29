# motorcycle_store

Esqueleto do projeto: frontend React + backend Express + PostgreSQL, tudo em Docker.

## Stack

| Camada | Tecnologia |
|---|---|
| Frontend | React 19 + TypeScript + Vite + Tailwind CSS |
| Backend | Node.js 20 + Express 5 + TypeScript + Zod |
| Base de dados | PostgreSQL 17 |
| Infra | Docker + Docker Compose, GitHub Actions (CI) |

## Estrutura

```
.
├── backend/               # API Express
│   └── src/
│       ├── routes/        # um router por recurso (/api/...)
│       ├── middleware/
│       └── lib/           # env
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


# Após adicionar dependências npm, reconstruir o contentor:
docker compose up -d --build --renew-anon-volumes <backend|frontend>
```

## Correr sem Docker (opcional)

Com o Postgres a correr (`docker compose up -d db`):

```bash
cd backend && cp .env.example .env && npm install && npm run dev
cd frontend && npm install && npm run dev
```

## Endpoints atuais

| Método | Rota | Descrição |
|---|---|---|
| GET | `/api/health` | Estado da API e da base de dados |
| GET | `/api/items` | Lista de items (tabela de exemplo) |
| POST | `/api/items` | Criar item (`{ "name": "..." }`) |

## Fluxo de trabalho Git

1. Criar branch a partir de `main`: `feature/<nome>`, `fix/<nome>`.
2. Commits pequenos e descritivos.
3. Abrir Pull Request → o CI tem de passar → pelo menos 1 aprovação de outro membro.
4. Merge para `main` (squash).
