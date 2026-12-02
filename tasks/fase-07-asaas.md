# Fase 7 · Asaas com split (semanas 4 e 5, ~24 h)

Leia: `docs/05-pagamento-asaas.md` e as decisões da Fase 1.

## Tarefas
- [ ] Cliente no Asaas (criar ou reutilizar) conforme a decisão sobre dados do pagador
- [ ] `gerar_pagamento` real: pedido + cobrança com `split` por subpedido; Pix (copia e cola e QR) e link de cartão
- [ ] Job `expirar-cobranca` (15 min): cancelar no Asaas, marcar `expirado`, avisar o cliente
- [ ] `POST /webhooks/asaas`: token validado, idempotência por `eventos_asaas.id`, `pago`, criação dos subpedidos e enfileiramento do envio ao PDV
- [ ] Estorno parcial de um subpedido
- [ ] Teste automatizado: soma dos `fixedValue` igual a `value` para carrinhos com 1, 2 e 3 restaurantes, incluindo opções

## Aceite (no sandbox)
- [ ] Pedido com 2 restaurantes gera uma cobrança e cada subconta recebe o valor certo
- [ ] Cobrança expirada não pode ser paga
- [ ] Estorno parcial devolve só a parte do restaurante
- [ ] Evento repetido do Asaas não duplica nada
