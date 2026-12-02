# CLAUDE.md · Rua Coberta MVP

Sistema de pedidos por IA no WhatsApp para uma praça de alimentação com 12 restaurantes independentes. Especificação completa em `docs/`. Trabalhe por fase, seguindo `tasks/`.

## Stack (decidida; mudar só com aprovação da DCS)
- Node.js 22 + TypeScript (strict), um monorepo com `apps/api` (backend) e `apps/painel` (Next.js: PDV de validação + admin)
- Postgres no Supabase (banco, Auth dos painéis, Storage das fotos, Realtime da tela de pedidos)
- Fila: pg-boss (no mesmo Postgres)
- WhatsApp: Meta WhatsApp Cloud API (oficial)
- IA: Anthropic Messages API com tool use, SDK `@anthropic-ai/sdk` (ver `docs/03-agente-ia.md`)
- Pagamento: Asaas (subcontas + split)
- Testes: Vitest

## Regras que não quebram
1. **Dinheiro em centavos, inteiro.** Nunca float. Converter para reais só na borda (Asaas e mensagens).
2. **Preço, nome e disponibilidade vêm do banco**, nunca do modelo. A IA só passa `item_id`; o backend calcula preço e total.
3. **Pedido só vai à cozinha depois de pago.** Webhook do PDV só é enfileirado no evento de pagamento confirmado.
4. **Todo webhook recebido é idempotente**: Meta (`wa_message_id` único), Asaas (id do evento/pagamento), status do PDV (`subpedido_id` + `status`).
5. **Todo webhook recebido é autenticado**: Meta pela assinatura `X-Hub-Signature-256`; Asaas pelo token no cabeçalho configurado no painel do Asaas; PDV pelo `Bearer <status_token>` do restaurante.
6. **Todo webhook enviado ao PDV é assinado** (HMAC-SHA256 do corpo cru com o `webhook_secret` do restaurante) e passa pela fila com novas tentativas (`docs/06-webhook-pdv.md`).
7. **Isolamento por restaurante**: usuário de restaurante só lê e altera dados do próprio `restaurante_id` (Row Level Security no Supabase). O admin vê tudo.
8. **Segredos só em variáveis de ambiente.** Nada de chave no código, no log ou no banco em texto aberto além dos segredos de webhook necessários.
9. **Item do pedido guarda nome e preço do momento** (retrato); o histórico não muda quando o cardápio muda.
10. **Logs sem dado pessoal desnecessário**: telefone mascarado nos logs.

## Convenções
- Português nos nomes de domínio (pedido, subpedido, restaurante), inglês no resto do código é aceitável, mas não misture no mesmo módulo.
- Datas em UTC no banco; fuso `America/Sao_Paulo` só na exibição e nos horários de funcionamento.
- Cada fase entrega testes automatizados dos fluxos que criou.
- Antes de usar um campo de API externa (Meta, Asaas), confira na documentação oficial atual. Os exemplos deste kit são ilustrativos.

## Comandos
- `npm install`: instala tudo (npm workspaces)
- `npm run dev`: sobe api (porta 3000, `API_PORT`) e painel (porta 3001) juntos; ou `npm run dev:api` / `npm run dev:painel` separados
- `npm run check`: typecheck, lint e testes de todos os apps
- `npm run db:start` / `db:reset`: Supabase local (precisa de Docker); `npm run db:push` aplica as migrations no projeto ligado
- Banco: nova mudança = nova migration em `supabase/migrations/` (`npx supabase migration new <nome>`); não editar `db/`

## Onde está cada coisa
- Visão geral e escopo: `docs/00-visao-geral.md`
- Arquitetura: `docs/01-arquitetura.md`
- Estados do pedido: `docs/02-estados-do-pedido.md`
- Agente de IA: `docs/03-agente-ia.md`, `prompts/`
- Memória do cliente e LGPD: `docs/04-memoria-cliente.md`
- Asaas: `docs/05-pagamento-asaas.md`
- Webhook do PDV: `docs/06-webhook-pdv.md`, `contracts/`
- Telas: `docs/07-telas.md`
- WhatsApp: `docs/08-whatsapp.md`
- Aceite: `docs/09-aceite.md`
- Decisões e contas: `docs/decisoes.md`
