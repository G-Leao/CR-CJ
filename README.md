# Sistema de Controle e Rastreamento de Cartões

<p align="center">
  <img src="assets/readme-hero.svg" alt="Cartões CJ e CR circulando entre Shopping, Rua 15, Avenida e Oficina" width="100%" />
</p>

Sistema web interno para controlar cartões CJ (Cartão Joia) e CR (Cartão Relógio) entre Shopping, Rua 15, Avenida e Oficina. Não é um CRM e não possui cadastro comercial de clientes.

## O caminho de um cartão

<p align="center">
  <img src="assets/readme-fluxo.svg" alt="Fluxo animado do cartão, do cadastro até a entrega" width="100%" />
</p>

Localização responde onde o cartão está. Status responde em que etapa ele está. Eu separo os dois conceitos em todo o sistema, e cada mudança fica registrada em uma movimentação que nunca é editada nem apagada.

<p align="center">
  <img src="assets/readme-divisor.svg" alt="" width="100%" />
</p>

## Estado atual

**Fase 11 entregue: revisão de responsividade mobile, fechando as 11 fases sobre relatórios da Fase 10, dashboard da Fase 9, ocorrências da Fase 8, histórico completo da Fase 7, produção e entrega da Fase 6, confirmação de recebimento da Fase 5, envios em lote da Fase 4, movimentações da Fase 3, cartões e serviços da Fase 2 e a base e autenticação da Fase 1.**

- Login com JWT e senha com hash bcrypt.
- Perfis `ADMIN` e `USUARIO`. Somente `ADMIN` cria, edita, ativa e desativa usuários.
- Usuário vinculado opcionalmente a uma unidade principal.
- Unidades iniciais: Shopping, Rua 15, Avenida e Oficina.
- Cadastro de cartões CJ (Cartão Joia) e CR (Cartão Relógio), com número normalizado e bloqueio de duplicado dentro do mesmo tipo. O mesmo número pode existir em CJ e em CR.
- Listagem de cartões com busca pelo número e filtro por tipo.
- Detalhes do cartão com status, localização atual, cadastro e serviços vinculados.
- Registro de serviço vinculado ao cartão, com descrição, observação opcional e status inicial `ABERTO`.
- Um cartão possui no máximo um serviço ativo por vez, aberto ou em andamento.
- Cartão entregue ou cancelado não recebe novo serviço.
- Localização e status continuam sendo conceitos separados.
- Rotas protegidas no front-end e no back-end, com validação dos dados no back-end.
- Interface mobile-first.
- Movimentação individual do cartão com transições de status validadas no back-end, mapa central de transições e bloqueio das inválidas.
- Preparar envio e enviar exigem serviço ativo vinculado ao cartão. Enviar exige origem conhecida e destino diferente da origem.
- Em trânsito, a localização conhecida continua sendo a origem. Ela só muda no registro do recebimento, que usa o destino do envio quando a unidade não é informada.
- Mudança apenas de localização, sem trocar o status, também fica registrada.
- Toda movimentação registra usuário, data e hora, ação, status anterior, status novo, origem, destino, serviço ativo e observação.
- Movimentações são imutáveis: a API só registra e lista, sem edição nem exclusão.
- Status, localização, conclusão do serviço na entrega e registro da movimentação acontecem na mesma transação, com trava otimista pela versão do cartão.
- Entregar conclui o serviço ativo. Cartão entregue ou cancelado não avança mais.
- Envio em lote de até 50 cartões aguardando envio para a mesma unidade de destino, com tela própria de seleção.
- O lote inteiro acontece numa única transação: se um cartão falhar na validação, nenhum cartão do lote é enviado e nenhuma movimentação fica gravada pela metade.
- Cada cartão do lote reaproveita as regras da movimentação individual: transição válida, serviço ativo obrigatório, origem conhecida, destino ativo e diferente da origem e registro completo e imutável por cartão.
- Cartão repetido no mesmo lote é bloqueado.
- Listagem de cartões também filtra por status.
- Hub de operação no front-end, para a navegação inferior continuar enxuta.
- Fila de recebimentos pendentes com os cartões em trânsito, origem, destino esperado, data do envio e quem enviou, com filtro por destino.
- Confirmação de recebimento muda o status para recebido e a localização para o destino do envio, na mesma transação do registro imutável.
- Cartão que não está em trânsito não pode ter recebimento confirmado.
- Chegada em unidade diferente do destino do envio é divergência: o recebimento não é confirmado por cima e o status e a localização conhecida ficam como estão.
- Filas de produção na ordem do fluxo: recebidos, em produção e prontos, com a ação de cada etapa.
- Iniciar a produção e marcar pronto colocam o serviço ativo em andamento. Entregar conclui o serviço, com data de conclusão.
- Pular etapa é bloqueado no back-end: entregar exige cartão pronto e cartão entregue não avança mais.
- Cada avanço grava status, serviço e movimentação imutável na mesma transação.
- Histórico geral das movimentações com filtros por número, tipo, ação, status, unidade de origem ou destino, usuário e período, com paginação.
- Linha do tempo de cada cartão juntando movimentações e serviços em ordem cronológica.
- Histórico é somente leitura: nenhum registro é editado ou apagado.
- Ocorrências de cartão não localizado, danificado, divergência ou outra, com registro, listagem filtrada e resolução com quem resolveu e quando.
- Não localizado é ocorrência e nunca substitui o status: registrar ocorrência não muda status nem localização conhecida do cartão.
- Um cartão não abre duas ocorrências iguais ao mesmo tempo, e ocorrência resolvida não resolve de novo.
- Dashboard com totais da operação, cartões por status, por tipo e por unidade, ocorrências abertas, não localizados, movimentações de hoje e dos últimos 7 dias e movimentações recentes.
- Relatórios do período com envios, recebimentos, entregas, fluxo entre unidades, tempo médio em trânsito e exportação em CSV de movimentações, cartões e ocorrências, com ponto e vírgula para abrir na planilha.
- Revisão mobile de todas as telas: sem rolagem lateral, navegação inferior com nome sempre visível e área segura do aparelho, campos com fonte de 16px para não dar zoom ao focar, alvos de toque confortáveis, foco visível para teclado e respeito a movimento reduzido.
- Identidade visual Papel timbrado, seguindo a Joalherias Gravina: fundo branco quente, faixa lateral verde escuro, linhas divisórias, tipografia grande e editorial, botão preto e dourado só no detalhe da marca.

<p align="center">
  <img src="assets/readme-divisor.svg" alt="" width="100%" />
</p>

## Stack

- Front-end: React, JavaScript, Vite e Tailwind CSS v4.
- Back-end: Node.js, Express, TypeScript, Prisma e JWT.
- Banco: PostgreSQL.

<p align="center">
  <img src="assets/readme-divisor.svg" alt="" width="100%" />
</p>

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

## Rotas das Fases 1 a 11

| Método | Rota | Acesso | Finalidade |
|---|---|---|---|
| GET | `/health` | Público | Saúde da API |
| POST | `/auth/login` | Público | Login |
| GET | `/auth/me` | Autenticado | Usuário da sessão |
| GET | `/unidades` | Autenticado | Unidades ativas |
| POST | `/cartoes` | Autenticado | Cadastrar cartão CJ ou CR |
| GET | `/cartoes?busca=100&tipo=CJ` | Autenticado | Listar, buscar por número e filtrar por tipo |
| GET | `/cartoes/:id` | Autenticado | Detalhes do cartão com serviços |
| POST | `/cartoes/:id/servicos` | Autenticado | Registrar serviço vinculado ao cartão |
| GET | `/cartoes/:id/servicos` | Autenticado | Listar serviços do cartão |
| POST | `/cartoes/:id/movimentacoes` | Autenticado | Registrar movimentação com transição validada |
| GET | `/cartoes/:id/movimentacoes` | Autenticado | Listar movimentações do cartão |
| POST | `/envios/lote` | Autenticado | Enviar em lote cartões aguardando envio para o mesmo destino |
| GET | `/recebimentos/pendentes` | Autenticado | Fila de cartões em trânsito com destino esperado |
| POST | `/cartoes/:id/recebimento` | Autenticado | Confirmar recebimento no destino do envio |
| GET | `/producao/filas` | Autenticado | Filas de recebidos, em produção e prontos |
| POST | `/cartoes/:id/producao` | Autenticado | Iniciar produção, marcar pronto ou entregar |
| GET | `/historico` | Autenticado | Histórico geral com filtros e paginação |
| GET | `/cartoes/:id/historico` | Autenticado | Linha do tempo do cartão |
| POST | `/ocorrencias` | Autenticado | Registrar ocorrência sem mudar o cartão |
| GET | `/ocorrencias` | Autenticado | Listar ocorrências com filtros |
| POST | `/ocorrencias/:id/resolver` | Autenticado | Resolver ocorrência aberta |
| GET | `/dashboard` | Autenticado | Números agregados da operação |
| GET | `/relatorios/resumo` | Autenticado | Resumo do período com fluxo e tempo médio em trânsito |
| GET | `/relatorios/movimentacoes` | Autenticado | Movimentações do período em JSON ou CSV |
| GET | `/relatorios/cartoes` | Autenticado | Cartões com status e localização em JSON ou CSV |
| GET | `/relatorios/ocorrencias` | Autenticado | Ocorrências do período em JSON ou CSV |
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

Os testes automatizados cobrem a Fase 1, com login, senha incorreta, usuário inativo, rota sem token, token inválido, criação por ADMIN, bloqueio de USUARIO, e-mail duplicado, listagem, edição, ativação, desativação e unidades, a Fase 2, com proteção das rotas de cartões, cadastro com status e localização separados, duplicado no mesmo tipo, mesmo número em tipos diferentes, validação de dados e unidade, busca por número, filtro por tipo, serviço vinculado exibido nos detalhes, bloqueio de segundo serviço ativo, cartão inexistente e validação do serviço, e a Fase 3, com proteção das movimentações, ausência de edição e exclusão, transição inválida bloqueada, envio sem serviço ativo bloqueado, envio com registro completo de usuário, ação, status, origem, destino, serviço e observação, localização mantida na origem até o recebimento, produção, pronto e entrega concluindo o serviço, mudança só de localização e desfazimento completo quando a gravação da movimentação falha dentro da transação, e a Fase 4, com login obrigatório, lote válido enviado para o mesmo destino com localização mantida na origem, lote inteiro desfeito quando um cartão não pode ser enviado, cartão repetido bloqueado, destino igual à origem e destino inválido bloqueados, cartão sem serviço ativo fora do lote e filtro da listagem por status, e a Fase 5, com login obrigatório, fila de pendentes com destino esperado e filtro por destino, confirmação mudando status e localização para o destino, bloqueio de cartão fora de trânsito e chegada em unidade diferente tratada como divergência sem confirmar, e a Fase 6, com login obrigatório, fluxo completo das filas com serviço em andamento na produção e concluído na entrega, bloqueio de pular etapa e de avançar cartão entregue e pronto direto do recebido, a Fase 7, com histórico filtrado e paginado e linha do tempo do cartão, a Fase 8, com ocorrência sem mudar status nem localização, a Fase 9, com agregação do dashboard, a Fase 10, com resumo do período e CSV com escape, e a Fase 11, com regressão das rotas protegidas de todas as fases. Eles usam um banco fake em memória para não depender do PostgreSQL.

Para validar o banco real, suba o Docker Compose, rode migration e seed e faça login com o administrador definido no seu `.env`.

## Regras já refletidas no schema

- Localização e status do cartão são campos separados.
- Tipo e número do cartão são únicos em conjunto, permitindo CJ 100 e CR 100.
- Serviço pertence a um cartão.
- Movimentação registra usuário, data e hora, ação, status anterior e novo, origem, destino e observação, e nunca é editada nem apagada.
- Transições de status são validadas no back-end, com bloqueio das inválidas.
- Todo cartão enviado está vinculado a um serviço ativo.
- Status e movimentação são gravados na mesma transação.
- `NAO_LOCALIZADO` é tipo de ocorrência, nunca status do cartão.
- Um cartão tem no máximo um serviço ativo e uma ocorrência aberta de cada tipo, travado por índice único parcial no banco e não só pela checagem da API.
- As APIs e validações operacionais das próximas regras entram nas fases correspondentes.

## Roteiro de teste no celular

1. Abra o sistema no celular e faça login. A navegação inferior mostra Início, Cartões, Operação e, para administrador, Usuários, sempre com nome visível e sem cobrir o conteúdo.
2. Em Cartões, cadastre um CJ e um CR, registre o serviço de cada um e confira que tocar nos campos não dá zoom na tela.
3. Em Operação, prepare o envio, envie em lote para outra unidade, confirme o recebimento e avance produção, pronto e entrega, conferindo o spinner e os controles desabilitados enquanto cada linha salva.
4. Registre uma ocorrência de não localizado e confira que o status do cartão não muda. Resolva a ocorrência.
5. Abra Dashboard, Histórico e Relatórios, filtre por período e baixe um CSV.
6. Vire o aparelho de lado e volte: nenhuma tela deve rolar para os lados nem cortar botão ou texto.

## Uso real na loja

Checklist antes de colocar a equipe para usar:

1. Banco PostgreSQL real com backup automatico diario e teste de restauracao. Sem backup, nao ha uso real.
2. Variaveis de producao fora do repositorio: `DATABASE_URL`, `JWT_SECRET` com pelo menos 32 caracteres aleatorios, `CORS_ORIGIN` com o dominio do front-end e `VITE_API_URL` no build do front-end apontando para a API. Sem `VITE_API_URL`, o front chama `/api` no proprio dominio e so funciona com rewrite configurado no deploy.
3. Rodar as migrations com `npm run prisma:deploy` e o seed uma vez, com `ADMIN_SENHA` propria de pelo menos 10 caracteres. O seed recusa senha de exemplo.
4. Conferir `GET /health`: ele responde 503 quando o banco nao responde.
5. Criar um usuario por pessoa, cada um na sua unidade, e manter pelo menos dois administradores ativos.
6. Rodar o roteiro de teste no celular abaixo com cartoes de teste antes de liberar para a operacao.

Trocar a senha de um usuario derruba as sessoes antigas dele. O dashboard conta o dia no fuso de America/Sao_Paulo.

## Privacidade e segurança

O tratamento de dados, os controles de acesso, os operadores de
hospedagem, a retenção e os direitos dos titulares estão descritos em
[docs/PRIVACIDADE-E-SEGURANCA.md](docs/PRIVACIDADE-E-SEGURANCA.md).

## Fora do escopo

Cadastro comercial de clientes, que já existe em outro sistema.
