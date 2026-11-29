# Guia — Login com JWT em cookie `httpOnly`

> Continuação da aula de autenticação. Já tens o **registo** (`POST /api/auth/register`) a funcionar
> e a tabela `users` criada no Postgres. Agora vais construir o **login**, uma **rota protegida**
> e o **logout**.
>
> **Como usar este guia:** em cada passo lê a explicação e tenta escrever o código sozinho.
> Só abre a secção "💡 Solução" se ficares preso ou para comparar no fim.

---

## Índice

0. [Como funciona (teoria)](#0-como-funciona-teoria)
1. [Dependências](#1-dependências)
2. [Variáveis de ambiente — `JWT_SECRET`](#2-variáveis-de-ambiente--jwt_secret)
3. [Funções de JWT — `src/lib/jwt.ts`](#3-funções-de-jwt--srclibjwtts)
4. [Ativar cookies — `src/app.ts`](#4-ativar-cookies--srcappts)
5. [Rota `POST /api/auth/login`](#5-rota-post-apiauthlogin)
6. [Middleware `requireAuth`](#6-middleware-requireauth)
7. [Rota protegida `GET /api/auth/me`](#7-rota-protegida-get-apiauthme)
8. [Rota `POST /api/auth/logout`](#8-rota-post-apiauthlogout)
9. [Testar tudo com curl](#9-testar-tudo-com-curl)
10. [Perguntas para revisão](#10-perguntas-para-revisão)
11. [Desafios extra](#11-desafios-extra)

---

## 0. Como funciona (teoria)

```
 Browser                                   API (Express)                   Postgres
   │  POST /login {email, password}          │                                │
   │ ──────────────────────────────────────▶ │  SELECT ... WHERE email = $1   │
   │                                         │ ─────────────────────────────▶ │
   │                                         │ ◀───────────── password_hash ──│
   │                                         │  bcrypt.compare(password, hash)│
   │                                         │  jwt.sign({ sub: id })         │
   │ ◀── 200 + Set-Cookie: token=eyJ...; HttpOnly                             │
   │                                         │                                │
   │  GET /me   (Cookie: token=eyJ...)       │                                │
   │ ──────────────────────────────────────▶ │  jwt.verify(token) → id        │
   │ ◀────────────────────── 200 { user } ── │                                │
```

### O que é um JWT?

Um **JSON Web Token** tem 3 partes separadas por pontos: `header.payload.assinatura`

```
eyJhbGciOiJIUzI1NiJ9 . eyJzdWIiOiIxIiwiZXhwIjoxNzk2MzE3NDg4fQ . 5keSTstuH6-1sGZg...
      header                       payload                           assinatura
```

- O **payload** é só Base64 — **qualquer pessoa consegue ler** (experimenta colar um em [jwt.io](https://jwt.io)).
  ➜ Nunca ponhas lá dados sensíveis (passwords, etc.).
- A **assinatura** é calculada com o `JWT_SECRET`. Se alguém alterar o payload (ex.: mudar `sub` de `1` para `2`),
  a assinatura deixa de bater certo e `jwt.verify` rejeita o token.
- Campos padrão que vamos usar:
  - `sub` (*subject*) — o id do utilizador
  - `iat` (*issued at*) — quando foi criado
  - `exp` (*expiration*) — quando expira

### Porquê guardar o token num cookie `httpOnly`?

| Onde guardar         | Problema                                                                 |
|----------------------|--------------------------------------------------------------------------|
| `localStorage`       | Qualquer script na página consegue ler → se houver XSS, roubam o token.  |
| Cookie `httpOnly` ✅ | O JavaScript **não** consegue ler. O browser envia-o sozinho em cada pedido. |

Opções do cookie:

| Opção              | Para quê                                                               |
|--------------------|------------------------------------------------------------------------|
| `httpOnly: true`   | JS não lê o cookie (proteção XSS)                                      |
| `secure: true`     | Só enviado por HTTPS (ligar só em produção — em `localhost` não há HTTPS) |
| `sameSite: 'lax'`  | Não é enviado em pedidos POST vindos de outros sites (proteção CSRF básica) |
| `maxAge`           | Validade do cookie em **milissegundos**                               |

---

## 1. Dependências

Já tens `jsonwebtoken` e `cookie-parser` instalados. Faltam os **tipos** para o TypeScript:

```bash
cd backend
npm i -D @types/jsonwebtoken @types/cookie-parser
```

---

## 2. Variáveis de ambiente — `JWT_SECRET`

**Objetivo:** o servidor deve **recusar arrancar** se não houver um `JWT_SECRET` forte.

1. Gera um segredo aleatório:
   ```bash
   openssl rand -base64 48
   ```
2. Coloca-o no `backend/.env`:
   ```env
   JWT_SECRET=<cola aqui o resultado>
   ```
   ⚠️ O `.env` **nunca** vai para o git. Quem tem o segredo consegue criar tokens para qualquer utilizador.
3. Acrescenta ao `backend/.env.example` um valor de exemplo (não o verdadeiro!).
4. Em `src/lib/env.ts`, acrescenta ao schema Zod:
   - `JWT_SECRET` — string com **mínimo 32 caracteres**
   - `JWT_EXPIRES_IN` — string, por defeito `'7d'`

<details>
<summary>💡 Solução</summary>

```ts
const schema = z.object({
  DATABASE_URL: z.string().url(),
  PORT: z.coerce.number().default(4000),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  // Segredo usado para assinar os JWT — tem de ser longo e aleatório
  JWT_SECRET: z.string().min(32, 'JWT_SECRET deve ter pelo menos 32 caracteres'),
  JWT_EXPIRES_IN: z.string().default('7d'),
})
```

```env
# backend/.env.example
# Gerar com: openssl rand -base64 48
JWT_SECRET=troca-isto-por-um-segredo-aleatorio-com-32-chars-ou-mais
JWT_EXPIRES_IN=7d
```
</details>

✅ **Verifica:** põe temporariamente `JWT_SECRET=abc` e arranca o servidor — deve falhar com a tua mensagem.

---

## 3. Funções de JWT — `src/lib/jwt.ts`

**Objetivo:** isolar toda a lógica de JWT num só ficheiro, com:

- uma constante `AUTH_COOKIE = 'token'` (nome do cookie, para não repetir a string)
- `signToken(userId: number): string` → cria o token com `sub = userId` e a validade de `env.JWT_EXPIRES_IN`
- `verifyToken(token: string)` → devolve o payload, ou **lança erro** se o token for inválido/expirado

📚 Pistas:
- `jwt.sign(payload, segredo, { subject, expiresIn })`
- `jwt.verify(token, segredo)`
- O `subject` tem de ser **string** → `String(userId)`

<details>
<summary>💡 Solução</summary>

```ts
import jwt, { type SignOptions } from 'jsonwebtoken'
import { env } from './env.js'

export const AUTH_COOKIE = 'token'

type TokenPayload = { sub: string }

export function signToken(userId: number): string {
  return jwt.sign({}, env.JWT_SECRET, {
    subject: String(userId),
    expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
  })
}

// Lança erro se o token for inválido, adulterado ou expirado
export function verifyToken(token: string): TokenPayload {
  return jwt.verify(token, env.JWT_SECRET) as TokenPayload
}
```

> O `as SignOptions['expiresIn']` é preciso porque os tipos do `jsonwebtoken` só aceitam
> formatos específicos (`'7d'`, `'1h'`, ...) e o Zod só sabe que é uma `string`.
</details>

---

## 4. Ativar cookies — `src/app.ts`

**Objetivo:**
1. O Express ainda não lê cookies → regista o middleware `cookieParser()` (depois do `express.json()`).
   Assim passas a ter `req.cookies`.
2. O CORS, por defeito, **não deixa o browser enviar cookies** para outra origem
   (o frontend está em `:5173`, a API em `:4000`). Acrescenta `credentials: true` às opções do `cors`.

<details>
<summary>💡 Solução</summary>

```ts
import cookieParser from 'cookie-parser'
// ...
app.use(helmet())
app.use(cors({ origin: env.CORS_ORIGIN, credentials: true }))
app.use(express.json())
app.use(cookieParser())
```
</details>

> ⚠️ Com `credentials: true`, o `origin` **não pode** ser `'*'` — tem de ser a origem exata. Já é o teu caso.

---

## 5. Rota `POST /api/auth/login`

Em `src/routes/auth.ts`. Passos:

1. **Validar** o body com um `loginSchema` (Zod): `email` (trim + lowercase + email) e `password` (string não vazia, máx. 72).
2. **Procurar** o utilizador: `SELECT id, email, name, password_hash, created_at FROM users WHERE email = $1`
3. **Comparar** a password com `bcrypt.compare(password, user.password_hash)`
4. Se o utilizador **não existir** ou a password estiver **errada** → `401 { error: 'Credenciais inválidas' }`
5. Se estiver tudo certo:
   - `res.cookie(AUTH_COOKIE, signToken(user.id), cookieOptions)`
   - responder `200 { user }` **sem** o `password_hash`

### 🔐 Dois detalhes de segurança importantes

**a) A mesma mensagem para "email não existe" e "password errada".**
Se respondesses "Email não encontrado", um atacante podia descobrir que emails estão registados.

**b) Ataque de *timing*.**
`bcrypt.compare` demora ~250 ms de propósito. Se o email não existir e saíres logo, a resposta demora ~5 ms —
e o atacante volta a conseguir distinguir os dois casos **pelo tempo**!
Solução: quando o utilizador não existe, comparar na mesma contra um hash "falso".

```ts
const DUMMY_HASH = bcrypt.hashSync('dummy-password', 12) // calculado 1 vez ao arrancar
// ...
const ok = await bcrypt.compare(password, user?.password_hash ?? DUMMY_HASH)
```

<details>
<summary>💡 Solução</summary>

```ts
import bcrypt from 'bcryptjs'
import { Router, type CookieOptions } from 'express'
import { z } from 'zod'
import { pool } from '../lib/db.js'
import { env } from '../lib/env.js'
import { AUTH_COOKIE, signToken } from '../lib/jwt.js'

export const authRouter = Router()

// Opções do cookie onde guardamos o JWT
const cookieOptions: CookieOptions = {
  httpOnly: true,                          // JS do browser não consegue ler (XSS)
  secure: env.NODE_ENV === 'production',   // só HTTPS em produção
  sameSite: 'lax',                         // proteção CSRF básica
  maxAge: 7 * 24 * 60 * 60 * 1000,         // 7 dias, em ms
  path: '/',
}

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  password: z.string().min(1).max(72),
})

// ... (o teu /register fica igual) ...

// Hash "falso" para gastar o mesmo tempo quando o email não existe
const DUMMY_HASH = bcrypt.hashSync('dummy-password', 12)

authRouter.post('/login', async (req, res) => {
  // 1. Validar
  const { email, password } = loginSchema.parse(req.body)

  // 2. Procurar utilizador
  const result = await pool.query(
    'SELECT id, email, name, password_hash, created_at FROM users WHERE email = $1',
    [email],
  )
  const user = result.rows[0]

  // 3. Comparar password (sempre, mesmo sem utilizador)
  const ok = await bcrypt.compare(password, user?.password_hash ?? DUMMY_HASH)
  if (!user || !ok) {
    res.status(401).json({ error: 'Credenciais inválidas' })
    return
  }

  // 4. Criar token e enviar no cookie
  res.cookie(AUTH_COOKIE, signToken(user.id), cookieOptions)

  // 5. Responder (nunca devolver o password_hash!)
  const { password_hash: _, ...publicUser } = user
  res.json({ user: publicUser })
})
```
</details>

✅ **Verifica** (o `-c` guarda o cookie num ficheiro, como o browser faria):

```bash
curl -i -c cookies.txt -X POST http://localhost:4000/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"teste@exemplo.com","password":"password123"}'
```

Deves ver `Set-Cookie: token=eyJ...; HttpOnly; SameSite=Lax`.

---

## 6. Middleware `requireAuth`

Ficheiro novo: `src/middleware/requireAuth.ts`

**Objetivo:** um middleware que podes pôr à frente de **qualquer** rota para a proteger:

1. Ler o token de `req.cookies[AUTH_COOKIE]`
2. Sem token → `401 { error: 'Não autenticado' }`
3. `verifyToken(token)` dentro de `try/catch`:
   - erro (inválido/expirado) → `401 { error: 'Sessão inválida ou expirada' }`
   - ok → guardar `req.userId = Number(payload.sub)` e chamar `next()`

📚 **Pista TypeScript:** o `Request` do Express não tem `userId`. Tens de o "ensinar" com *declaration merging*:

```ts
declare global {
  namespace Express {
    interface Request {
      userId?: number
    }
  }
}
```

<details>
<summary>💡 Solução</summary>

```ts
import type { RequestHandler } from 'express'
import { AUTH_COOKIE, verifyToken } from '../lib/jwt.js'

declare global {
  namespace Express {
    interface Request {
      userId?: number
    }
  }
}

export const requireAuth: RequestHandler = (req, res, next) => {
  const token = req.cookies?.[AUTH_COOKIE]
  if (!token) {
    res.status(401).json({ error: 'Não autenticado' })
    return
  }

  try {
    const payload = verifyToken(token)
    req.userId = Number(payload.sub)
    next()
  } catch {
    res.status(401).json({ error: 'Sessão inválida ou expirada' })
  }
}
```
</details>

---

## 7. Rota protegida `GET /api/auth/me`

**Objetivo:** devolver o utilizador autenticado. É o que o frontend vai chamar ao arrancar
para saber "estou com sessão iniciada?".

- Usa o `requireAuth` como segundo argumento: `authRouter.get('/me', requireAuth, async (req, res) => { ... })`
- Faz `SELECT id, email, name, created_at FROM users WHERE id = $1` com `req.userId`
- Se o utilizador já não existir (foi apagado depois de fazer login) → `401`

> 🤔 Porquê ir à BD em vez de pôr o email/nome no token?
> Porque os dados podem mudar depois do login, e o token só "morre" quando expira.

<details>
<summary>💡 Solução</summary>

```ts
import { requireAuth } from '../middleware/requireAuth.js'

authRouter.get('/me', requireAuth, async (req, res) => {
  const result = await pool.query(
    'SELECT id, email, name, created_at FROM users WHERE id = $1',
    [req.userId],
  )
  const user = result.rows[0]
  if (!user) {
    res.status(401).json({ error: 'Utilizador já não existe' })
    return
  }
  res.json({ user })
})
```
</details>

---

## 8. Rota `POST /api/auth/logout`

**Objetivo:** apagar o cookie com `res.clearCookie(nome, opções)` e responder `204 No Content`.

⚠️ **Armadilha:** para o browser apagar o cookie, as opções (`path`, `sameSite`, `secure`, `httpOnly`)
têm de ser **as mesmas** que usaste a criá-lo. Mas **sem** o `maxAge` (o Express 5 avisa se o passares).

<details>
<summary>💡 Solução</summary>

```ts
authRouter.post('/logout', (_req, res) => {
  const { maxAge: _, ...clearOptions } = cookieOptions
  res.clearCookie(AUTH_COOKIE, clearOptions)
  res.status(204).end()
})
```
</details>

> 💭 Nota: com JWT, o logout só apaga o cookie **no browser**. Se alguém tiver copiado o token antes,
> ele continua válido até expirar. É uma limitação conhecida dos JWT "stateless" — ver desafio extra 3.

---

## 9. Testar tudo com curl

`-c ficheiro` guarda os cookies recebidos, `-b ficheiro` envia-os.

```bash
API=http://localhost:4000/api/auth

# 1) Password errada → 401 "Credenciais inválidas"
curl -i -X POST $API/login -H 'Content-Type: application/json' \
  -d '{"email":"teste@exemplo.com","password":"errada123"}'

# 2) Email que não existe → 401, MESMA mensagem
curl -i -X POST $API/login -H 'Content-Type: application/json' \
  -d '{"email":"naoexiste@exemplo.com","password":"qualquer1"}'

# 3) /me sem cookie → 401 "Não autenticado"
curl -i $API/me

# 4) Login certo → 200 + Set-Cookie
curl -i -c cookies.txt -X POST $API/login -H 'Content-Type: application/json' \
  -d '{"email":"teste@exemplo.com","password":"password123"}'

# 5) /me com cookie → 200 { user }
curl -i -b cookies.txt $API/me

# 6) Token adulterado → 401 "Sessão inválida ou expirada"
curl -i -H 'Cookie: token=eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiI5OTkifQ.assinatura-falsa' $API/me

# 7) Logout → 204 + cookie apagado
curl -i -b cookies.txt -c cookies.txt -X POST $API/logout

# 8) /me depois do logout → 401
curl -i -b cookies.txt $API/me
```

| # | Esperado |
|---|----------|
| 1, 2 | `401 Credenciais inválidas` (iguais!) |
| 3 | `401 Não autenticado` |
| 4 | `200` + `Set-Cookie: token=...; HttpOnly; SameSite=Lax` |
| 5 | `200` + dados do utilizador (sem `password_hash`) |
| 6 | `401 Sessão inválida ou expirada` |
| 7 | `204` + `Set-Cookie: token=; Expires=Thu, 01 Jan 1970...` |
| 8 | `401` |

🧪 **Extra:** copia o valor do token do passo 4 e cola em [jwt.io](https://jwt.io). Vê o `sub`, `iat` e `exp`.

---

## 10. Perguntas para revisão

Tenta responder sem olhar para cima:

1. Qual a diferença entre **codificar** (Base64) e **assinar** um token? O payload de um JWT é secreto?
2. Porque é que o login responde a mesma coisa para "email não existe" e "password errada"?
3. O que é um ataque de *timing* e como o `DUMMY_HASH` o evita?
4. Porque guardamos o token num cookie `httpOnly` em vez de `localStorage`?
5. Para que serve o `credentials: true` no CORS?
6. Porque é que `/me` vai buscar o utilizador à BD em vez de confiar nos dados do token?
7. Depois do logout, o token antigo continua válido? Porquê?

---

## 11. Desafios extra

1. **Rate limiting** — instala `express-rate-limit` e limita `/login` a ~5 tentativas por minuto por IP (proteção contra força bruta).
2. **Login automático após registo** — no `/register`, envia também o cookie para o utilizador ficar logo autenticado.
3. **Revogar tokens** — adiciona uma coluna `token_version INT DEFAULT 0` em `users`, mete-a no payload do JWT
   e compara no `requireAuth`. Incrementar a versão invalida todos os tokens antigos ("terminar sessão em todos os dispositivos").
4. **Papéis** — coluna `role` (`'customer' | 'admin'`) e um middleware `requireRole('admin')` para proteger a gestão das motas.
5. **Frontend** — páginas de registo/login em React com `fetch(url, { credentials: 'include' })` e um `AuthContext` que chama `/api/auth/me` ao arrancar.

---

### ⚠️ Lembrete — Docker

No `docker-compose.yml`, o `VITE_API_PROXY_TARGET` do frontend aponta para `http://backend:4000`,
mas **dentro da rede Docker** o backend ouve na porta **5000**. Corrige para `http://backend:5000`
antes de ligares o frontend à API.
