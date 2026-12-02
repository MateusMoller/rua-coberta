# Decisões do projeto

Registro das decisões tomadas e de quem aprovou. Uma linha por decisão; o detalhe vai na seção correspondente.

| Data | Decisão | Aprovado por |
|---|---|---|
| 02/12/2026 | Backend HTTP em Fastify (corpo cru disponível para validar HMAC dos webhooks) | pendente DCS |
| 02/12/2026 | Monorepo com npm workspaces (`apps/api`, `apps/painel`) | pendente DCS |
| 02/12/2026 | Login provisório do painel: 12 contas de teste (restauranteN@gmail.com) com sessão em cookie assinado; troca pelo Supabase Auth na Fase 4 | pendente DCS |
| 02/12/2026 | Tela de pedidos em ordem de chegada (FIFO, pago há mais tempo primeiro), a pedido do cliente; `docs/07-telas.md` dizia "mais novo em cima" | cliente |
| 02/12/2026 | Seed com os 12 restaurantes (nomes fictícios); os 10 novos ficam inativos, sem subconta nem cardápio | pendente DCS |
| 02/12/2026 | `supabase/migrations/` passa a ser a fonte do banco; `db/` fica como referência do kit | pendente DCS |
| 02/12/2026 | Aba Cardápio do painel grava provisoriamente em JSON (`apps/painel/.dados/cardapios/`, fora do git) no mesmo formato das tabelas; passa para o Supabase junto com o login (Fase 4). Pausa de item vai até o fim do dia em São Paulo | pendente DCS |
| 02/12/2026 | Foto do item: reduzida no navegador (1280 px, WebP), validada pelos bytes no servidor (JPG/PNG/WebP, até 2 MB), endereço público por restaurante; provisoriamente em disco, depois Supabase Storage | pendente DCS |
| 02/12/2026 | Promoções ampliam a "promo do dia" de `docs/07-telas.md`: vários itens por promoção, desconto em % ou preço promocional, agenda semanal (dias + início/término) ou datas escolhidas. Com duas promoções no mesmo item e dia, vale o menor preço. Precisa de migration (tabela `promo_itens`, colunas de desconto e agenda em `promos`). Combos ("pizza + refri") ficam fora por ora | pendente DCS |
| 02/12/2026 | Configurações do box no painel (engrenagem): o restaurante muda nome, logo, horário de funcionamento, e-mail de acesso e senha. Trocar e-mail ou senha pede a senha atual e derruba as outras sessões do box. Precisa de migration para o logo (`restaurantes.logo_url`); nome e `horarios` já existem. O e-mail e a senha passam para o Supabase Auth na Fase 4 | pendente DCS |
| 02/12/2026 | Aba Resultados (dashboard do restaurante) proposta em `docs/10-resultados.md`, em 3 etapas. A etapa 1 (faturamento, pedidos, ticket médio, recusas, mais vendidos) cabe nas "contagens básicas" do MVP e já está no painel com histórico de exemplo; as etapas 2 e 3 adiantam relatórios da Fase 2 e precisam de migrations (`subpedido_eventos`, promoção e categoria em `itens_pedido`) | pendente DCS |
| 02/12/2026 | Aba **Histórico** no painel do restaurante: pedidos pagos dos últimos 60 dias, por dia, com filtro por situação e busca por número, mesa, cliente ou item (`apps/painel/README.md`). Não estava em `docs/07-telas.md` para o papel restaurante. Mostra o nome do cliente, nunca o telefone; cliente que pediu para apagar os dados aparece sem nome (`docs/04-memoria-cliente.md`). A janela de 60 dias é sugestão | pendente DCS |

## Contas externas (Fase 1)

| Conta | Situação | Responsável | Observação |
|---|---|---|---|
| Meta Business Manager verificado | ☐ | | A verificação pode levar dias; abrir no dia 1 |
| App Meta com produto WhatsApp + número de teste | ☐ | | Desenvolver com o número de teste até o oficial ser aprovado |
| Número oficial e nome de exibição aprovados | ☐ | | |
| Token de usuário de sistema (System User) | ☐ | | Não usar o token temporário de 24 h |
| Asaas sandbox (conta principal) | ☐ | | |
| Asaas sandbox: 2 subcontas de teste (walletId) | ☐ | | |
| Asaas produção + subcontas do piloto | ☐ | | Só na Fase 10 |
| Supabase: projeto de teste | ☐ | | |
| Supabase: projeto de produção | ☐ | | |
| Hospedagem do backend (Railway, Render ou VPS) com HTTPS | ☐ | | |
| Chave da API da Anthropic | ☐ | | |
| Provedor de transcrição de áudio | ☐ | | Escolher: Whisper, Deepgram... |
| Repositório na conta da DCS Tech | ☐ | | |

## Asaas: itens A VALIDAR (`docs/05-pagamento-asaas.md`)

Cada resposta com a chamada feita no sandbox e a aprovação da DCS.

1. **Dados do pagador (CPF/CNPJ):**
2. **Quem paga a taxa com split:**
3. **Estorno parcial com split (Pix e cartão):**
4. **Expiração em 15 minutos:**
5. **Eventos do webhook e ordem (Pix e cartão):**

## Restaurantes (levantamento da Fase 1)

Planilha com os 12: nome, segmento, responsável, contato, PDV usado e se o PDV recebe webhook.

## Texto do aviso de LGPD

A aprovar pela DCS.
