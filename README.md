# Sistema de Controle e Rastreamento de Cartões

Sistema web interno para controlar cartões CJ (Cartão Joia) e CR (Cartão Relógio) entre Shopping, Rua 15, Avenida e Oficina. Não é um CRM e não possui cadastro comercial de clientes.

## Estado atual

**Fase 1 entregue: base e autenticação.**

- Login com JWT e senha com hash bcrypt.
- Perfis `ADMIN` e `USUARIO`.
- Somente `ADMIN` cria, edita, ativa e desativa usuários.
- Usuário vinculado opcionalmente a uma unidade principal.
- Unidades iniciais: Shopping, Rua 15, Avenida e Oficina.
- Rotas protegidas no front-end e no back-end.
- Interface mobile-first.
- Schema preparado para cartões, serviços, movimentações imutáveis e ocorrências, sem APIs dessas fases ainda.

## Stack

- Front-end: React, JavaScript, Vite e Tailwind CSS v4.
- Back-end: Node.js, Express, TypeScript, Prisma e JWT.
- Banco: PostgreSQL.

## Como rodar localmente

Pré-requisitos: Node.js 20 ou superior, npm e Docker com Docker Compose.

1. Copie o exemplo de ambiente e troque todos os valores de exemplo:

   ```bash
   cp .env.example .env
   ```

2. Suba o PostgreSQL:

   ```bash
   docker compose up -d
   ```

3. Instale e prepare o back-end:

   ```bash
   cd backend
   npm install
   cp ../.env .env
   npm run prisma:generate
   npm run prisma:migrate
   npm run prisma:seed
   npm run dev
   ```

   A API sobe em `http://localhost:3333`. O seed cria as quatro unidades e o primeiro administrador usando `ADMIN_EMAIL` e `ADMIN_SENHA` do `.env`. Se o administrador já existir, o seed não troca a senha.

4. Em outro terminal, suba o front-end:

   ```bash
   cd frontend
   npm install
   npm run dev
   ```

   O site sobe em `http://localhost:5173` e usa proxy para a API local.

## Rotas da Fase 1

| Método | Rota | Acesso | Finalidade |
|---|---|---|---|
| GET | `/health` | Público | Saúde da API |
| POST | `/auth/login` | Público | Login |
| GET | `/auth/me` | Autenticado | Usuário da sessão |
| GET | `/unidades` | Autenticado | Unidades ativas |
| POST | `/usuarios` | ADMIN | Criar usuário |
| GET | `/usuarios` | ADMIN | Listar usuários |
| GET | `/usuarios/:id` | ADMIN | Detalhar usuário |
| PATCH | `/usuarios/:id` | ADMIN | Editar usuário |
| PATCH | `/usuarios/:id/status` | ADMIN | Ativar ou desativar usuário |

## Testes e builds

```bash
cd backend
npm test
npm run build

cd ../frontend
npm run build
```

Os testes automatizados da Fase 1 cobrem login, senha incorreta, usuário inativo, rota sem token, token inválido, criação por ADMIN, bloqueio de USUARIO, e-mail duplicado, listagem, edição, ativação, desativação e unidades. Eles usam um banco fake em memória para não depender do PostgreSQL.

Para validar o banco real, suba o Docker Compose, rode migration e seed e faça login com o administrador definido no seu `.env`.

## Regras já refletidas no schema

- Localização e status do cartão são campos separados.
- Tipo e número do cartão são únicos em conjunto, permitindo CJ 100 e CR 100.
- Serviço pertence a um cartão.
- Movimentação registra usuário, data e hora, ação, status anterior e novo, origem, destino e observação.
- `NAO_LOCALIZADO` é tipo de ocorrência, nunca status do cartão.
- As APIs e validações operacionais dessas regras entram nas fases correspondentes.

## Fora desta fase

Cartões, serviços, movimentações, envios em lote, confirmação de recebimento, produção, pronto, entrega, histórico, ocorrências, dashboard e relatórios. A Fase 2 só começa após aprovação.
