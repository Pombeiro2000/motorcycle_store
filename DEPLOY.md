# Deploy (produção)

A aplicação completa corre com **Docker Compose** num único servidor:

```
Internet ──HTTPS──▶ Caddy (certificado automático) ──▶ nginx :8080 ─┬─ ficheiros do frontend (React compilado)
                                                                     └─ /api ──▶ backend (Node) ──▶ PostgreSQL
```

Só o nginx fica acessível de fora. O backend e a base de dados ficam na rede interna do Docker.
Como o site e a API partilham o mesmo domínio, o cookie de sessão funciona sem configuração de CORS.

## Requisitos

- Um servidor Linux (VPS) com pelo menos 1 GB de RAM: qualquer fornecedor serve. Também funciona num
  computador da faculdade ou num portátil, para a apresentação.
- [Docker Engine + Compose](https://docs.docker.com/engine/install/).
- Para HTTPS: um domínio (ou subdomínio) a apontar para o IP do servidor.

## 1. Primeira instalação

```bash
git clone https://github.com/Pombeiro2000/motorcycle_store.git
cd motorcycle_store

cp .env.prod.example .env.prod
# Gerar segredos fortes e colocá-los no .env.prod:
openssl rand -base64 32   # → POSTGRES_PASSWORD
openssl rand -base64 48   # → JWT_SECRET
nano .env.prod            # preencher; PUBLIC_URL=https://o-vosso-dominio

docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build
```

No arranque, o backend aplica as migrações e preenche o catálogo (só se estiver vazio).
Verificar: `curl http://localhost:8080/api/health` → `{"status":"ok","database":"up"}`.

> Para a apresentação do projeto, `SEED_DEMO_USER=true` cria a conta **demo@motas.pt / demo1234**.
> Em produção "a sério" deve ficar `false`.

## 2. HTTPS (obrigatório fora de `localhost`)

O cookie de sessão é `Secure`: o browser só o envia por HTTPS (exceto em `localhost`).
A forma mais simples é o [Caddy](https://caddyserver.com/docs/install), que obtém e renova o certificado sozinho.
Depois de o instalar no servidor, o ficheiro `/etc/caddy/Caddyfile` fica assim:

```
motoconfig.exemplo.pt {
    reverse_proxy localhost:8080
}
```

`sudo systemctl reload caddy`, e o site fica em `https://motoconfig.exemplo.pt`.

Sem domínio nem HTTPS (por exemplo, para uma demonstração numa rede local), pôr `COOKIE_SECURE=false` no `.env.prod`.
Não usar esta opção num site público.

## 3. Atualizar para uma nova versão

```bash
git pull
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build
```

As migrações novas são aplicadas automaticamente no arranque. Os dados ficam no volume `db-data`.

## 4. Operação

```bash
# alias para encurtar os comandos
alias dcp='docker compose -f docker-compose.prod.yml --env-file .env.prod'

dcp ps                       # estado dos serviços (o backend tem healthcheck)
dcp logs -f backend          # logs da API (uma linha por pedido)
dcp restart backend

# Cópia de segurança da base de dados
dcp exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB"' > backup-$(date +%F).sql
# Repor uma cópia
dcp exec -T db sh -c 'psql -U "$POSTGRES_USER" "$POSTGRES_DB"' < backup-AAAA-MM-DD.sql
```

## 5. Checklist de segurança

- [ ] `.env.prod` com segredos gerados aleatoriamente e **fora do git** (o `.gitignore` já o exclui).
- [ ] HTTPS ativo e `COOKIE_SECURE=true`.
- [ ] `SEED_DEMO_USER=false` (exceto em demonstrações).
- [ ] Firewall do servidor só com as portas 22, 80 e 443 abertas (a 8080 fica acessível só ao Caddy, em `localhost`).
- [ ] Cópias de segurança periódicas da base de dados.

## Outras plataformas

Qualquer plataforma que corra Docker Compose serve, com os mesmos passos. Em plataformas que alojam o frontend e a API
em **domínios diferentes**, o cookie `SameSite=Lax` deixa de ser enviado. Nesse caso, o mais simples é manter o
nginx deste projeto à frente da API, tal como no `docker-compose.prod.yml`.
