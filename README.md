# motorcycle_store: MotoConfig

Site de configuração de motas (projeto académico). O utilizador cria conta, configura a mota (modelo, versão, cor e
acessórios) com o preço total em tempo real, e guarda as configurações na sua conta. Não há compras nem pagamentos.

**Estado atual: fase 3** (autenticação, catálogo, configurador com preço em tempo real, guardar configurações e "As minhas motas").

## Stack

| Camada | Tecnologia |
|---|---|
| Frontend | React 19 + TypeScript + Vite + React Router + Tailwind CSS |
| Backend | Node.js 20 + Express 5 + TypeScript + Zod (validação) |
| Base de dados | PostgreSQL 17 + Prisma ORM 7 |
| Autenticação | JWT num cookie `httpOnly` + passwords com bcrypt |
| Infra | Docker + Docker Compose, GitHub Actions (CI) |

## Estrutura

```
.
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma      # todas as tabelas
│   │   ├── migrations/        # SQL gerado a partir do schema
│   │   └── seed.ts            # 5 motas de exemplo + conta demo
│   ├── src/
│   │   ├── server.ts          # arranca o servidor
│   │   ├── app.ts             # configuração do Express (CORS, JSON, cookies, rotas)
│   │   ├── routes/            # auth.ts, models.ts (catálogo), configurations.ts, health.ts
│   │   ├── services/          # catalog.ts, configurations.ts, pricing.ts (validação + preço)
│   │   ├── schemas/           # validação Zod dos pedidos
│   │   ├── middleware/        # requireAuth (verifica o JWT), errorHandler
│   │   └── lib/               # env, prisma, auth (JWT + bcrypt), HttpError
│   └── tests/                 # testes da API (Vitest + Supertest)
├── frontend/
│   └── src/
│       ├── main.tsx / App.tsx # arranque e rotas
│       ├── pages/             # Catalog, Configurator, MyBikes, ConfigurationDetail, Login, Register
│       ├── components/        # Layout (navbar), ProtectedRoute, MotorcycleIllustration, ui
│       ├── context/           # AuthContext: quem está autenticado
│       ├── services/          # api.ts (chamadas ao backend), pricing.ts (cálculo do preço)
│       └── utils/             # format.ts (preços e datas em pt-PT)
├── docker-compose.yml         # db + backend + frontend
└── .github/workflows/ci.yml
```

## Correr o projeto localmente (com Docker, recomendado)

Requisitos: [Docker Desktop](https://www.docker.com/products/docker-desktop/) (ou Docker Engine + Compose) e Git.

```bash
git clone https://github.com/Pombeiro2000/motorcycle_store.git
cd motorcycle_store
docker compose up --build
```

Ao arrancar, o backend aplica as migrações e preenche a base de dados com as motas de exemplo (só se estiver vazia).

| Serviço | URL |
|---|---|
| Site | http://localhost:5173 |
| API | http://localhost:4000/api/health |
| PostgreSQL | `localhost:5433` (user `app`, password `app`, db `app`) |

Conta de demonstração: **demo@motas.pt** / **demo1234**.

O código está montado como volume: alterações em `frontend/` e `backend/` recarregam automaticamente.

> **Erro `P3005` ao arrancar?** A base de dados local tem tabelas antigas criadas fora das migrações.
> `docker compose down -v` apaga a base de dados local; no arranque seguinte é recriada do zero.

## Correr sem Docker (opcional)

Requer Node.js 20+. O Postgres pode continuar no Docker:

```bash
docker compose up -d db

cd backend
cp .env.example .env        # ajustar se necessário
npm install
npm run db:deploy           # aplica as migrações
npm run db:seed             # motas de exemplo
npm run dev                 # http://localhost:4000

# noutro terminal
cd frontend
npm install
npm run dev                 # http://localhost:5173
```

## Comandos úteis

```bash
docker compose up -d                     # arrancar em background
docker compose logs -f backend           # ver logs da API
docker compose down                      # parar
docker compose down -v                   # parar e APAGAR a base de dados

docker compose exec backend npm test                              # testes da API
docker compose exec backend npm run db:migrate -- --name <nome>   # nova migração após alterar schema.prisma
docker compose exec -e SEED_RESET=true backend npm run db:seed    # recriar dados de exemplo (apaga configurações)

# Após adicionar dependências npm, reconstruir o contentor:
docker compose up -d --build --renew-anon-volumes <backend|frontend>
```

## API

| Método | Rota | Protegida | Descrição |
|---|---|---|---|
| GET | `/api/health` | — | Estado da API e da base de dados |
| POST | `/api/auth/register` | — | `{ name, email, password }` → 201 + cookie de sessão |
| POST | `/api/auth/login` | — | `{ email, password }` → 200 + cookie de sessão |
| POST | `/api/auth/logout` | — | Apaga o cookie |
| GET | `/api/auth/me` | ✔ | Utilizador autenticado |
| GET | `/api/models` | — | Lista de motas, com o preço "desde" e as cores |
| GET | `/api/models/:slug` | — | Mota completa: versões, cores e acessórios compatíveis (usada pelo configurador) |
| GET | `/api/models/:slug/versions` | — | Só as versões |
| GET | `/api/models/:slug/colors` | — | Só as cores |
| GET | `/api/models/:slug/accessories` | — | Só os acessórios compatíveis |
| GET | `/api/configurations` | ✔ | Configurações do utilizador |
| GET | `/api/configurations/:id` | ✔ | Detalhe de uma configuração |
| POST | `/api/configurations` | ✔ | `{ name, versionId, colorId, accessoryIds[] }` → 201 |
| PUT | `/api/configurations/:id` | ✔ | Mesmo body do POST |
| DELETE | `/api/configurations/:id` | ✔ | Apagar → 204 |

O preço total é **sempre calculado pelo servidor** ao guardar. O servidor valida também que a cor e os
acessórios pertencem ao modelo. Configurações de outros utilizadores devolvem **404**.

Preços sempre em **cêntimos** (ex.: `749000` = 7 490,00 €).

Erros em JSON: `{ "error": "mensagem" }`. Com validação falhada (400) há também
`details: [{ field, message }]`. Outros códigos: `401` sem sessão ou credenciais erradas, `409` email já registado.

## Variáveis de ambiente (backend)

Ver `backend/.env.example`.

| Variável | Omissão | Descrição |
|---|---|---|
| `DATABASE_URL` | — | Ligação ao PostgreSQL |
| `JWT_SECRET` | segredo de desenvolvimento | **Obrigatório em produção** (32+ caracteres) |
| `JWT_EXPIRES_HOURS` | `24` | Validade da sessão |
| `COOKIE_SECURE` | `true` só em produção | Cookie apenas por HTTPS |
| `CORS_ORIGIN` | `http://localhost:5173` | Origem do frontend |

## Fluxo de trabalho Git

1. Criar branch a partir de `main`: `feature/<nome>`, `fix/<nome>`.
2. Commits pequenos e descritivos.
3. Abrir Pull Request → o CI tem de passar → pelo menos 1 aprovação de outro membro.
4. Merge para `main` (squash).
