# motorcycle_store: MotoConfig

Ferramenta web para **aprender a classificar motas com chaves dicotómicas** (projeto de Laboratórios de Informática),
com um configurador de motas como complemento. Não há compras nem pagamentos.

## Classificador

1. O utilizador inicia uma sessão com 10 objetos de um conjunto pré-definido (12 tipos de mota, 3 famílias).
2. Vê a fotografia e responde a perguntas com duas alternativas até chegar a um tipo.
3. O sistema mostra o tipo identificado e se está correto. A correção é sempre feita no servidor.
4. No fim há um resumo; o **Perfil** mostra totais, % de acerto, gráfico, tabela por família e histórico.
5. Os resultados exportam-se em **PDF, JSON ou CSV** (uma sessão ou todas).

As regras estão em `backend/src/data/chave-motas.json`. Na página "Classificar" é possível carregar outro ficheiro JSON
com o mesmo formato (cada pergunta tem exatamente 2 alternativas; `next` é outra pergunta ou o `id` de um objeto):

```json
{
  "name": "Folhas",
  "objects": [
    { "id": "uni", "name": "Uninérvea", "family": "Folhas", "images": ["https://..."] },
    { "id": "peni", "name": "Peninérvea", "family": "Folhas" }
  ],
  "root": {
    "question": "Quantas nervuras tem?",
    "options": [{ "label": "Uma só", "next": "uni" }, { "label": "Várias", "next": "peni" }]
  }
}
```

Fotografias: Wikimedia Commons, créditos em `frontend/public/motas/creditos.txt`.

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
│   └── tests/                 # unitários (sem BD) e integration/ (PostgreSQL real)
├── frontend/
│   └── src/
│       ├── main.tsx / App.tsx # arranque e rotas
│       ├── pages/             # Catalog, Configurator, MyBikes, ConfigurationDetail, Login, Register
│       ├── components/        # Layout (navbar), ProtectedRoute, MotorcycleIllustration, ui
│       ├── context/           # AuthContext: quem está autenticado
│       ├── services/          # api.ts (chamadas ao backend), pricing.ts (cálculo do preço)
│       ├── test/              # utilitários e dados dos testes
│       └── utils/             # format.ts (preços e datas em pt-PT)
├── docker-compose.yml         # desenvolvimento: db + backend + frontend (hot reload)
├── docker-compose.prod.yml    # produção: nginx + backend compilado + db (ver DEPLOY.md)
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
> Para guardar essas tabelas em vez de as apagar, mover cada uma para outro schema, por exemplo:
> `docker compose exec db psql -U app -d app -c 'create schema backup; alter table public.<tabela> set schema backup'`
>
> **Erro `Cannot find package '...'`?** Os `node_modules` dos contentores estão desatualizados: ver "Comandos úteis".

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

docker compose exec backend npm run db:migrate -- --name <nome>   # nova migração após alterar schema.prisma
docker compose exec -e SEED_RESET=true backend npm run db:seed    # recriar dados de exemplo (apaga configurações)

# Após mudanças no package.json (ex.: depois de um git pull), reinstalar as dependências nos contentores.
# Os node_modules vivem em volumes próprios; apagá-los NÃO mexe na base de dados.
docker compose down
docker volume rm motorcycle-store_backend-node-modules motorcycle-store_frontend-node-modules
docker compose up --build
```

## Testes

| Onde | Comando | O que testa |
|---|---|---|
| backend | `npm test` | Regras de preço, validação, autenticação, erros (sem base de dados) |
| backend | `npm run test:integration` | Fluxo completo da API contra um **PostgreSQL real** |
| frontend | `npm test` | Componentes e páginas (React Testing Library): preço em tempo real, guardar, editar, login, rotas protegidas |

Os testes de integração **apagam a base de dados** indicada em `TEST_DATABASE_URL`. Usar sempre uma base só para testes:

```bash
docker compose exec db psql -U app -d app -c 'create database motoconfig_test'
cd backend
export TEST_DATABASE_URL="postgresql://app:app@localhost:5433/motoconfig_test?schema=public"
DATABASE_URL=$TEST_DATABASE_URL npx prisma migrate deploy
npm run test:integration
```

O CI (GitHub Actions) corre tudo em cada Pull Request: lint, testes unitários e de integração (com um Postgres
temporário), build e build das imagens Docker de produção.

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
| GET | `/api/classification/key` | — | Chave dicotómica por omissão |
| GET | `/api/classification/sessions` | ✔ | Sessões do utilizador |
| POST | `/api/classification/sessions` | ✔ | `{ count?, key? }` → 201 |
| GET | `/api/classification/sessions/:id` | ✔ | Sessão (não revela os objetos por responder) |
| POST | `/api/classification/sessions/:id/observations/:position` | ✔ | `{ choices: [0, 1, ...] }`; cada objeto só se responde uma vez |
| GET | `/api/classification/stats` | ✔ | Estatísticas e histórico |
| GET | `/api/classification/export?format=pdf\|csv\|json&sessionId=` | ✔ | Descarregar resultados |

O preço total é **sempre calculado pelo servidor** ao guardar. O servidor valida também que a cor e os
acessórios pertencem ao modelo. Configurações de outros utilizadores devolvem **404**.

Preços sempre em **cêntimos** (ex.: `749000` = 7 490,00 €).

Erros em JSON: `{ "error": "mensagem" }`. Com validação falhada (400) há também
`details: [{ field, message }]`. Outros códigos: `401` sem sessão ou credenciais erradas, `404` não encontrado, `409` email já registado,
`413` pedido demasiado grande, `429` demasiadas tentativas de login, `503` base de dados indisponível.

## Variáveis de ambiente (backend)

Ver `backend/.env.example`.

| Variável | Omissão | Descrição |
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
