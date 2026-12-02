# 00 · Visão geral e escopo

## O problema
Hoje o cliente anda pelos 12 balcões, entra numa fila em cada restaurante e paga separado em cada um. Ninguém sabe quem é o cliente, então não dá para chamá-lo de volta nem oferecer a promo certa.

## A solução
Um número de WhatsApp para os 12 restaurantes. O QR Code da mesa abre a conversa já com o número da mesa. Uma IA sugere pratos pelo gosto do cliente, monta um carrinho que pode ter itens de vários restaurantes, gera um pagamento único no Asaas dividido entre as subcontas dos restaurantes e, depois do pagamento confirmado, envia a cada restaurante só a sua parte, por webhook, para o PDV dele. O garçom do restaurante leva à mesa.

## Números
- 12 restaurantes, um por segmento (pizza, sushi, burger...), donos diferentes
- 1 número de WhatsApp
- ~50 pedidos por dia
- Sem entrega, sem comissão da praça (cada restaurante recebe 100% da sua parte)

## Entra no MVP
- Atendente de IA no WhatsApp oficial, com texto e áudio transcrito
- Carrinho com vários restaurantes, separado por restaurante no resumo
- Memória por telefone (histórico, preferências, restrições)
- Promo do dia de cada restaurante, oferecida na conversa
- Pagamento único (Pix ou cartão por link) no Asaas, com split por restaurante
- Estorno parcial quando um restaurante recusa ou não tem o item
- Webhook padrão para o PDV de cada restaurante e retorno de status
- PDV de validação: cardápio, promo do dia, pausar item e tela de pedidos de reserva
- Painel admin da praça: restaurantes, pedidos, conversas, assumir conversa, falhas de webhook
- QR Code por mesa

## Fica fora
- Disparo ativo de campanhas e segmentação (Fase 2)
- Relatórios além de contagens básicas (Fase 2)
- Integração específica com cada marca de PDV (o MVP entrega um contrato padrão; quem adapta é o restaurante ou o fornecedor do PDV)
- Entrega, endereço, taxa de entrega
- Comissão da praça
- Aplicativo de celular

## Glossário
- **Pedido:** o que o cliente paga, numa cobrança só.
- **Subpedido:** a parte de um pedido que cabe a um restaurante. Um pedido com pizza e sushi tem 2 subpedidos.
- **PDV real:** o sistema que o restaurante já usa.
- **PDV de validação:** painel web nosso, que recebe o mesmo webhook do PDV real. Serve de gabarito para os fornecedores, de reserva quando o PDV real cai e de lugar para o restaurante cadastrar o cardápio.
