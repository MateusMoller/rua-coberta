# 07 · Telas

Um app Next.js (`apps/painel`) com dois papéis. Visual limpo de painel; a DCS aprova a primeira tela antes das outras.

## PDV de validação (papel `restaurante`, só os dados do próprio restaurante)
### Pedidos ao vivo (tela inicial)
- Cartões por subpedido em ordem de chegada (FIFO: o pago há mais tempo primeiro; ver `docs/decisoes.md`), atualizados em tempo real (Supabase Realtime) com aviso sonoro.
- Cada cartão: mesa e número do pedido, hora do pagamento, itens com opções e observações, situação.
- Botões: **Aceitar**, **Pronto**, **Recusar** (com motivo e itens indisponíveis). Os botões chamam o mesmo fluxo do `POST /api/pdv/status`.
- Destaque para subpedido em `falha_envio`: "Chegou só aqui: o seu PDV não respondeu".

### Cardápio
- Categorias com ordem; itens com nome, descrição, preço, foto, tags, grupos de opção (min/max) e opções com preço extra.
- Interruptor de ativo e **pausar até** (hoje, amanhã, data).
- Horários de funcionamento por dia da semana.

### Promo do dia
- Item, título, preço, data. Uma ou mais por dia.

## Admin da praça (papel `admin`)
- **Restaurantes:** cadastro, `walletId`, URL e segredo do webhook (gerar e copiar), token de status, usuários do restaurante, ativo.
- **Pedidos:** lista do dia com filtro por situação; detalhe com subpedidos e entregas do webhook (tentativas, código HTTP, resposta); botão **reenviar** para `falha_envio`.
- **Conversas:** lista com situação (IA atendendo, pediu humano, pago); abrir conversa, **assumir** (modo humano: o admin responde pelo painel) e **devolver à IA**.
- **Mesas:** cadastro e download do QR Code de cada mesa (PNG para imprimir).
- **Hoje:** pedidos, valor total e webhooks com falha.

## QR Code
`https://wa.me/{WA_NUMERO_EXIBICAO}?text=Oi%2C%20estou%20na%20mesa%2012` (texto codificado para URL). O backend reconhece "mesa N" na primeira mensagem e chama `definir_mesa` sem perguntar.
