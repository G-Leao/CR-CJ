# Privacidade e segurança

Sistema interno de controle de cartões CJ e CR entre unidades. Não há
cadastro público, cadastro comercial de clientes, venda, cobrança,
publicidade ou uso de inteligência artificial. Somente um administrador
cria usuários.

## Dados tratados

- Usuário: nome, e-mail de acesso, senha somente como hash bcrypt,
  perfil, unidade principal e situação ativo ou inativo.
- Operação: número e tipo do cartão, status, localização, serviços,
  movimentações, ocorrências e quem registrou cada ação, com data e hora.
- Não são coletados dados de clientes, pagamento, localização do
  aparelho, biometria ou dados sensíveis.

## Finalidade e minimização

Os dados existem para autenticar a equipe, controlar onde cada cartão
está, em que etapa ele está e reconstruir o histórico de cada cartão.
Nada é coletado para publicidade ou perfilamento. A base legal do
tratamento dos dados dos colaboradores deve ser confirmada pela empresa
controladora com orientação jurídica; este documento descreve o
comportamento do sistema e não substitui essa definição.

## Acesso e segurança

- Login com JWT de curta duração, senha com hash bcrypt e limite de
  tentativas. Trocar senha ou perfil, desativar ou reativar um usuário
  revoga as sessões abertas dele.
- Somente `ADMIN` cria, edita, ativa e desativa usuários. Usuário comum
  não acessa a gestão de usuários nem pela interface nem pela API.
- Toda rota operacional exige autenticação e valida os dados no
  back-end. Movimentações são imutáveis e gravadas na mesma transação
  da mudança de status e localização.
- O navegador guarda apenas o token de sessão no armazenamento local.
  Não há cookies de rastreamento nem ferramentas de análise.
- Segredos ficam fora do repositório, nas variáveis do provedor.
  Eventos de segurança são registrados sem senha, token ou e-mail.

## Operadores

Na configuração atual de produção, o front-end é servido pela Vercel, a
API pelo Render e o banco PostgreSQL pelo Neon. A empresa deve manter
contratos e configurações desses provedores compatíveis com o uso
interno e revisar periodicamente quem tem acesso aos painéis.

## Retenção, exclusão e direitos

Movimentações e ocorrências são o histórico operacional dos cartões e
não são editadas nem apagadas pela aplicação. Usuário que sai da equipe
deve ser desativado pelo administrador, o que bloqueia o login e revoga
as sessões. Pedidos de acesso, correção ou exclusão de dados pessoais
são atendidos pelo administrador do sistema junto à empresa
controladora, respeitada a necessidade de preservar o histórico
operacional e obrigações legais. Prazos formais de retenção e o canal
oficial do encarregado devem ser definidos pela empresa.

## Backup e incidentes

O repositório traz scripts de backup e restauração do banco. Backup
automático, teste periódico de restauração e o plano de resposta a
incidentes, incluindo avaliação de notificação à ANPD e aos titulares
quando aplicável, são responsabilidades operacionais da empresa e devem
ser exercitados fora do código.
