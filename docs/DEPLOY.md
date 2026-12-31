# Deploy do CR-CJ sem custo

Eu deixo o sistema no ar com três peças gratuitas:

- Banco PostgreSQL no Neon. Não uso o PostgreSQL gratuito do Render porque ele expira em 30 dias e não tem backup.
- API no Render, serviço `crcj-api`, pelo Blueprint `render.yaml` da raiz.
- Front-end na Vercel, com `VITE_API_URL` apontando para a API.

Limites honestos do gratuito: a API do Render dorme depois de um tempo sem uso e a primeira chamada pode demorar cerca de um minuto. O Neon gratuito tem 1 GB por projeto e janela curta de restauração, então o backup diário com `pg_dump` continua obrigatório. Sem backup testado, não libero para a loja.

Segredos vão direto nos painéis. Nada de senha, token ou connection string em chat, commit ou print.

## Ordem dos passos

Faço um passo por vez, nesta ordem, porque cada um depende do anterior.

### Passo 1: banco no Neon

1. Crio um projeto novo no Neon, chamado `crcj`, na região mais perto do Brasil que o plano gratuito oferecer.
2. Copio a connection string direta, a que não tem `-pooler` no host. É ela que vai para o Render e para o backup, porque migration e `pg_dump` pedem conexão direta.
3. Guardo essa string só no painel do Render e no meu gerenciador de senhas.

### Passo 2: API no Render pelo Blueprint

1. No Render, escolho New, Blueprint, e conecto o repositório `G-Leao/CR-CJ` na branch `main`.
2. O Blueprint cria o serviço `crcj-api` com build `npm ci --include=dev && npm run build` e start `npm run start:prod`. O start roda `prisma migrate deploy` antes de subir a API, então as três migrations entram sozinhas a cada deploy, sem passo manual.
3. Preencho as variáveis que o Blueprint pede:

| Variável | Valor |
|---|---|
| `DATABASE_URL` | Connection string direta do Neon |
| `JWT_SECRET` | Segredo aleatório com pelo menos 32 caracteres, gerado por mim |
| `CORS_ORIGIN` | Domínio do front-end na Vercel. No primeiro deploy ainda não existe, então coloco um valor temporário válido e corrijo no passo 4 |
| `ADMIN_NOME` | Meu nome |
| `ADMIN_EMAIL` | E-mail do primeiro administrador |
| `ADMIN_SENHA` | Senha própria com pelo menos 10 caracteres |
| `ADMIN_UNIDADE_CODIGO` | `SHOPPING` |

`NODE_ENV=production` e `JWT_EXPIRES_IN=8h` já vêm do Blueprint. A API recusa subir com `JWT_SECRET` fraco ou `CORS_ORIGIN` em localhost em produção, então erro nesses valores aparece no log do deploy, não em silêncio.

4. Depois que o serviço existir, desligo a sincronização automática do Blueprint nas configurações dele. Assim, uma sincronização futura não apaga variável que só existe no painel. Deploy de código continua automático pela branch `main`.

### Passo 3: seed do primeiro administrador

O plano gratuito do Render não tem shell, então rodo o seed uma única vez pelo build:

1. No serviço `crcj-api`, em Settings, troco temporariamente o Build Command para `npm ci --include=dev && npm run build && npm run prisma:seed`.
2. Disparo um deploy manual e confiro no log a linha de unidades e primeiro administrador criados.
3. Volto o Build Command para `npm ci --include=dev && npm run build`.
4. Apago `ADMIN_EMAIL` e `ADMIN_SENHA` do painel. O seed é idempotente e não troca senha de administrador existente, mas credencial de seed parada no painel é risco sem necessidade.
5. Crio o segundo administrador pela tela de Usuários assim que entrar. Nunca deixo a loja com um administrador só.

### Passo 4: front-end na Vercel

1. Importo o repositório na Vercel com Root Directory `frontend`. Framework Vite, build `npm run build`, saída `dist`.
2. Antes do primeiro deploy, cadastro a variável de ambiente `VITE_API_URL` com o endereço público da API, por exemplo `https://crcj-api.onrender.com`, sem barra no fim. Sem ela, o front chama `/api` no próprio domínio e o login quebra.
3. O `frontend/vercel.json` já cuida das rotas internas, para atualizar a página em qualquer tela não dar 404.
4. Com o domínio final da Vercel em mãos, volto ao Render e corrijo `CORS_ORIGIN` para esse domínio exato, sem barra no fim, e disparo um deploy da API.

### Passo 5: conferência de ponta a ponta

1. Abro `https://crcj-api.onrender.com/health`. Precisa responder status ok e banco ok. Se responder 503, o banco não está acessível e eu leio o log do Render antes de tentar de novo.
2. Abro o front-end, faço login com o primeiro administrador e confirmo que as quatro unidades existem.
3. Rodo o roteiro no celular abaixo com cartões de teste.
4. Só depois crio os usuários reais, um por pessoa, cada um na sua unidade.

## Backup diário e restauração

O backup é um arquivo `.dump` gerado com `pg_dump`, guardado fora do Neon e fora do Render, em dois lugares diferentes.

Gerar, de uma máquina com PostgreSQL client instalado:

```bash
cd backend
DATABASE_URL="postgresql://..." npm run backup
```

O arquivo nasce em `backend/backups/crcj-AAAAMMDD-HHMMSS.dump`, que já está fora do Git pelo `.gitignore` de backups. Guardo pelo menos os últimos 14 dias.

Testar a restauração uma vez por mês, num banco vazio de teste, nunca direto em produção:

```bash
cd backend
DATABASE_URL="postgresql://banco-de-teste..." CONFIRMO_RESTAURAR=sim \
  npm run backup:restaurar -- backups/crcj-AAAAMMDD-HHMMSS.dump
```

Depois confiro no banco de teste se usuários, cartões e movimentações estão lá. Backup que nunca foi restaurado é só uma esperança.

## CI

O arquivo de CI já está pronto para criar pela interface do GitHub em `.github/workflows/ci.yml`, com testes e build do back-end e build do front-end. Ele dispara em pull request e em push na `main`, uma rodada por evento, sem duplicar o mesmo commit.

## Roteiro de teste no celular

Rodo com cartões de teste, antes de liberar para a operação:

1. Login com o administrador. A navegação inferior mostra Início, Cartões, Operação e Usuários, sempre com nome visível e sem cobrir o conteúdo.
2. Crio o segundo administrador e um usuário comum de outra unidade. Confirmo que o usuário comum não vê a tela de Usuários.
3. Em Cartões, cadastro um CJ e um CR com o mesmo número, registro o serviço de cada um e confirmo que tocar nos campos não dá zoom na tela.
4. Tento cadastrar o mesmo CJ de novo e confirmo o bloqueio de duplicado.
5. Em Operação, preparo o envio, envio em lote para outra unidade e confirmo que a localização continua na origem enquanto está em trânsito.
6. Confirmo o recebimento na unidade de destino e avanço produção, pronto e entrega, conferindo spinner e controles desabilitados enquanto cada linha salva.
7. Tento pular etapa e confirmo o bloqueio.
8. Registro uma ocorrência de não localizado e confirmo que o status do cartão não muda. Resolvo a ocorrência.
9. Abro Dashboard, Histórico e Relatórios, filtro por período e baixo um CSV.
10. Viro o aparelho de lado e volto: nenhuma tela rola para os lados nem corta botão ou texto.
11. Fecho e reabro o navegador do celular depois de um tempo sem uso e confirmo que o primeiro carregamento, mesmo com a API acordando, termina em login ou na tela inicial, sem erro genérico.

## Decisão que continua minha

Permissão por unidade ainda não isola os dados: qualquer usuário autenticado enxerga cartões de todas as unidades. Antes de liberar para a equipe inteira, eu decido se a loja quer esse isolamento. Se quiser, vira uma fase própria, com teste por unidade em cada rota.
