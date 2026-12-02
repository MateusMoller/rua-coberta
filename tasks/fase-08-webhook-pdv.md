# Fase 8 · Webhook dos PDVs (semana 5, ~16 h)

Leia: `docs/06-webhook-pdv.md`, `contracts/`, `exemplos/receptor-pdv.js`.

## Tarefas
- [ ] Job `enviar-pdv`: corpo conforme `contracts/pedido-criado.schema.json` (validar antes de enviar), cabeçalhos e assinatura com timestamp
- [ ] Novas tentativas em 1, 5, 15 e 60 min com o mesmo `X-RC-Delivery`; `entregas_webhook` por tentativa; `falha_envio` ao esgotar, com alerta no admin
- [ ] PDV de validação sempre recebe o pedido (tela de reserva)
- [ ] `POST /api/pdv/status` com Bearer por restaurante, validação pelo schema, transições válidas, idempotência
- [ ] `recusado` dispara estorno parcial (Fase 7) e aviso ao cliente; `pronto` avisa o cliente
- [ ] Publicar para os fornecedores: `docs/06-webhook-pdv.md`, `contracts/` e o receptor de exemplo

## Aceite
- [ ] `exemplos/receptor-pdv.js` recebe e valida um pedido real do ambiente de teste
- [ ] PDV desligado: 4 tentativas registradas, alerta no admin, pedido destacado no PDV de validação
- [ ] Status fora de ordem recebe 409; repetido recebe 200 sem efeito
