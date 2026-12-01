# ERP Lite

ERP para pequenas empresas, desenvolvido em etapas como projeto de portfólio.

> O painel atual continua sendo uma prévia visual. A API já oferece autenticação e operações reais conectadas ao PostgreSQL.

## Stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS, React Router, TanStack Query, Axios e Recharts
- **Backend:** Node.js, Express, TypeScript e Prisma
- **Banco:** PostgreSQL

## Requisitos

- Node.js 22.18 ou superior
- npm 10 ou superior
- Docker e Docker Compose (para executar o PostgreSQL)

## Executar localmente

```bash
npm install
docker compose up -d postgres
cp backend/.env.example backend/.env
npm run db:generate
npm run db:migrate
npm run db:seed
npm run dev
```

O frontend fica disponível em `http://localhost:5173` e a API em `http://localhost:3000`. Verifique a API em `http://localhost:3000/health`.

`npm run db:migrate` aplica a migração inicial incluída no repositório.
O seed cria/atualiza o administrador `admin@erp.com` com senha `123456`; defina `ADMIN_EMAIL` e
`ADMIN_PASSWORD` no `backend/.env` para usar outras credenciais. Troque também `JWT_SECRET` por um
segredo aleatório com pelo menos 32 caracteres fora do ambiente local.

O cliente Prisma é gerado em `backend/src/generated/prisma` durante os comandos de build e check. Esse diretório é gerado automaticamente e não deve ser versionado.

## Executar com Docker

```bash
docker compose up --build
```

A interface completa fica em `http://localhost:8080` e a API em `http://localhost:3000`.
Credenciais locais: `admin@erp.com` / `123456`.

Antes de publicar, altere `JWT_SECRET`, `ADMIN_PASSWORD` e as credenciais do PostgreSQL no
`docker-compose.yml` ou em variáveis gerenciadas pela plataforma.

## Publicar no GitHub

```bash
git add .
git commit -m "feat: complete ERP Lite MVP"
git remote add origin https://github.com/<usuario>/<repositorio>.git
git push -u origin main
```

O workflow de CI em `.github/workflows/ci.yml` executa migração, typecheck, testes e build em
cada push e pull request.

## Estrutura

```text
frontend/src/    Aplicação React
backend/src/     API Express
backend/prisma/  Schema e migrações Prisma
```

## Etapas do MVP

O backend implementa login JWT (`POST /auth/login`), CRUD autenticado de clientes, produtos e
transações, pedidos (`POST /orders`) com validação e baixa de estoque atômicas e criação de receita,
além do dashboard (`GET /dashboard`) com agregações reais. Os endpoints de recursos exigem
`Authorization: Bearer <token>`. Clientes, produtos, transações e pedidos têm endpoints de leitura;
clientes, produtos e transações permitem criação, atualização parcial (`PATCH`) e exclusão.

O dashboard retorna totais de clientes/produtos/pedidos, receita e despesas, vendas mensais,
receitas versus despesas mensais e os cinco produtos mais vendidos. A API responde com erros
genéricos para falhas internas e não inclui credenciais nem detalhes do banco nas respostas.

## Validação

```bash
npm run check
npm test -w backend
npm run build
```
