# Fase 3 · WhatsApp (semana 2, ~14 h)

Leia: `docs/08-whatsapp.md`, `docs/01-arquitetura.md` (fluxo de mensagem).

## Tarefas
- [ ] `GET /webhooks/whatsapp` (verificação) e `POST /webhooks/whatsapp` com validação de `X-Hub-Signature-256`
- [ ] Gravar cliente, conversa e mensagem; idempotência por `wa_message_id`
- [ ] Processamento em série por conversa (uma mensagem de cada vez)
- [ ] Áudio: baixar mídia, transcrever, gravar a transcrição
- [ ] Envio de texto pela fila, com nova tentativa em 429/5xx
- [ ] Resposta provisória fixa ("Recebi: ...") até o agente existir
- [ ] Aviso de LGPD na primeira mensagem de um telefone novo

## Aceite
- [ ] Texto e áudio pelo número de teste recebem resposta
- [ ] O mesmo webhook enviado duas vezes não duplica mensagem
- [ ] Assinatura inválida recebe 401
