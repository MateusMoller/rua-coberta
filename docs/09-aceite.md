# 09 · Aceite do MVP

Rodado com 2 restaurantes reais na semana 6, com Asaas e WhatsApp em produção, antes de ligar os outros 10. Cada item tem um teste automatizado e um teste manual.

- [ ] QR da mesa abre a conversa já com a mesa definida
- [ ] Pedido de um restaurante só, do "oi" ao PDV, em menos de 3 minutos de conversa
- [ ] Pedido com 2 restaurantes gera um Pix só e cada subconta recebe o valor certo
- [ ] Áudio do cliente é entendido e vira itens no carrinho
- [ ] Item pausado no PDV de validação deixa de ser oferecido na hora
- [ ] Restaurante fechado não aparece nas sugestões
- [ ] Cliente que volta é reconhecido e recebe sugestão pelo histórico
- [ ] Restrição dita pelo cliente é respeitada nas sugestões seguintes
- [ ] Cobrança não paga expira em 15 minutos e o cliente é avisado
- [ ] PDV fora do ar: tentativas, alerta no admin e pedido na tela de reserva
- [ ] Recusa de um restaurante estorna só a parte dele e avisa o cliente
- [ ] "Quero falar com alguém" pausa a IA e aparece no admin; o admin responde pelo painel
- [ ] "Apagar meus dados" anonimiza o cliente
- [ ] Webhook repetido do Asaas ou da Meta não duplica pedido nem mensagem
- [ ] Usuário de um restaurante não vê dados de outro (teste de RLS)
- [ ] Assinatura inválida em qualquer webhook recebido é recusada com 401

## Conversas de teste
1. **Simples:** "Oi, estou na mesa 7" → sugestão pelo histórico → aceita → resumo → Pix → pago → PDV da pizzaria.
2. **Dois restaurantes:** "Somos 3, um quer pizza e dois querem sushi" → resumo separado → um Pix → dois subpedidos.
3. **Item acabou:** item pausado entre a sugestão e a confirmação → a IA avisa e oferece outro.
4. **Recusa depois de pago:** PDV devolve `recusado` → estorno parcial → mensagem ao cliente.
5. **Só olhando:** "Só vendo o que tem hoje" → promo do dia → "depois eu vejo" → sem insistência.
6. **Humano:** "o sushi veio errado" → `transferir_humano`.
7. **Fora do escopo:** "vocês entregam em casa?" → explica que é só na praça.
