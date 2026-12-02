# 05 · Pagamento no Asaas

Uma cobrança por pedido, com split para a subconta de cada restaurante. Exemplos ilustrativos: **confira cada campo na documentação atual do Asaas** antes de implementar.

## Contas
- **Conta principal:** da praça (Rua Coberta). A chave `ASAAS_API_KEY` é dela.
- **Subconta por restaurante:** cada uma tem um `walletId`, gravado em `restaurantes.asaas_wallet_id`. Sem subconta aprovada, o restaurante não entra no ar.

## Fluxo
1. `gerar_pagamento(metodo)`: o backend cria (ou reutiliza) o cliente no Asaas e cria a cobrança com `value` = total e `split` = um item por subpedido (`walletId` do restaurante, `fixedValue` = total do subpedido em reais).
2. Pix: buscar o QR Code e o copia e cola da cobrança e mandar ao cliente. Cartão: mandar o link de pagamento da cobrança.
3. Agendar `expirar-cobranca` para `PAGAMENTO_EXPIRA_MIN` minutos.
4. Webhook do Asaas em `POST /webhooks/asaas`: validar o token do cabeçalho, tratar `PAYMENT_CONFIRMED` / `PAYMENT_RECEIVED` de forma idempotente, marcar `pago`, criar os subpedidos e enfileirar `enviar-pdv` para cada um.
5. Recusa de um restaurante: estorno parcial da cobrança com o valor daquele subpedido.

## Exemplo de criação (ilustrativo)
```http
POST {ASAAS_BASE_URL}/payments
access_token: {ASAAS_API_KEY}

{
  "customer": "cus_000005219613",
  "billingType": "PIX",
  "value": 131.00,
  "dueDate": "2026-12-05",
  "description": "Rua Coberta · pedido 1042 · mesa 12",
  "externalReference": "pedido_1042",
  "split": [
    { "walletId": "wallet-pizzaria", "fixedValue": 52.00 },
    { "walletId": "wallet-sushi",    "fixedValue": 79.00 }
  ]
}
```

## A VALIDAR no sandbox (semana 1, antes de construir)
Cada item precisa de resposta escrita e aprovação da DCS:
1. **Dados do pagador.** O Asaas exige CPF/CNPJ do cliente para emitir a cobrança? Se sim, escolher: pedir o CPF na conversa (uma vez, guardado) ou usar outra forma de checkout do Asaas em que o próprio cliente preenche os dados, desde que aceite split.
2. **Taxa com split.** Quem paga a taxa do Asaas: a conta principal ou cada subconta? Se for a principal, a praça arca com a taxa de todos. A regra escolhida precisa ser aprovada pelo cliente.
3. **Estorno parcial com split.** Funciona em Pix e em cartão? O valor estornado sai da subconta do restaurante que recusou?
4. **Expiração.** `dueDate` é uma data, não minutos. Confirmar que cancelar (ou excluir) a cobrança depois de 15 minutos impede o pagamento do Pix já mostrado ao cliente.
5. **Eventos do webhook.** Quais eventos chegam para Pix e para cartão, e em que ordem.

## Valores
No banco, tudo em centavos. A conversão para reais (duas casas) acontece só ao montar a chamada ao Asaas. A soma dos `fixedValue` precisa ser igual a `value`; teste automatizado obrigatório.
