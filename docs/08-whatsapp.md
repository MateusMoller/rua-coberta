# 08 · WhatsApp (Meta Cloud API)

Confira cada detalhe na documentação oficial atual da Meta.

## Contas (semana 1, começa no primeiro dia)
- Meta Business Manager da praça (ou da DCS), verificado.
- App na Meta com o produto WhatsApp; número dedicado, aprovado, com nome de exibição aprovado.
- Token de usuário de sistema (não o temporário de 24 h).
- Enquanto o número não é aprovado, desenvolver com o número de teste da Meta.

## Webhook
- `GET /webhooks/whatsapp`: verificação (`hub.mode`, `hub.verify_token` = `WA_VERIFY_TOKEN`, devolver `hub.challenge`).
- `POST /webhooks/whatsapp`: validar `X-Hub-Signature-256` (HMAC-SHA256 do corpo cru com `WA_APP_SECRET`), responder 200 rápido e processar pela fila.
- Ignorar eventos de status de entrega para o agente (só registrar).

## Mensagens
- **Janela de 24 h:** o cliente sempre inicia a conversa, então respostas e avisos de status ("pago", "pronto") vão dentro da janela, como mensagem comum.
- Fora da janela (raro no MVP) só sai modelo de mensagem aprovado. Não há campanha no MVP.
- Tipos usados: texto, imagem (QR do Pix, opcional), áudio recebido.
- Limite de tamanho do texto: quebrar respostas longas; o prompt já pede respostas curtas.

## Custos
Atendimento iniciado pelo cliente não é cobrado pela Meta; mensagens de marketing são cobradas por mensagem (Fase 2). Confirmar a tabela atual.
