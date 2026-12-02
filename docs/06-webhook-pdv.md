# 06 · Webhook do PDV

Um contrato só para os 12 PDVs. Cada restaurante recebe só o seu subpedido. A DCS publica este documento e `contracts/`; o restaurante (ou o fornecedor do PDV dele) adapta o sistema. Quem não conseguir usa a tela de pedidos do PDV de validação, que sempre recebe o mesmo pedido.

## Envio: backend → PDV
- `POST` na `restaurantes.webhook_url`, corpo JSON conforme `contracts/pedido-criado.schema.json`.
- Cabeçalhos:
  - `Content-Type: application/json`
  - `X-RC-Event: pedido.criado`
  - `X-RC-Delivery: <uuid>` (único por entrega; o PDV usa para ignorar repetidos)
  - `X-RC-Timestamp: <unix segundos>`
  - `X-RC-Signature: sha256=<hex>`, onde `hex = HMAC_SHA256(webhook_secret, timestamp + "." + corpo_cru)`
- O PDV deve validar a assinatura, recusar timestamps com mais de 5 minutos de diferença e responder `2xx` em até 10 s.
- Sem `2xx` (ou timeout): novas tentativas em 1, 5, 15 e 60 minutos. Cada tentativa vira uma linha em `entregas_webhook`. Esgotadas: subpedido em `falha_envio`, alerta no admin e destaque no PDV de validação.
- Repetir a entrega usa o **mesmo** `X-RC-Delivery` e o mesmo corpo.

## Retorno: PDV → backend (opcional)
- `POST {APP_URL}/api/pdv/status`
- `Authorization: Bearer <status_token do restaurante>`
- Corpo conforme `contracts/status-pdv.schema.json`.
- Status aceitos: `aceito`, `recusado`, `pronto`, `entregue`. Transições fora de ordem são ignoradas com `409`.
- `recusado` dispara o estorno parcial e o aviso ao cliente; `pronto` avisa o cliente.
- Idempotente: o mesmo status para o mesmo subpedido responde `200` sem repetir efeitos.

## Exemplos
- `contracts/exemplos/pedido-criado.json`
- `contracts/exemplos/status-recusado.json`
- `exemplos/receptor-pdv.js`: receptor mínimo em Node que valida a assinatura; entregar aos fornecedores.
