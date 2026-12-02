# 01 · Arquitetura

O backend é o centro. Nada fala direto com nada sem passar por ele.

```
Cliente (WhatsApp) ──► Meta Cloud API ──webhook──► BACKEND ──► Meta (resposta)
                                                    │  ▲
                              tool calls / contexto │  │
                                                    ▼  │
                                              Anthropic API
                                                    │
                     lê e grava ◄────────────── Postgres (Supabase)
                                                    │
 BACKEND ──cria cobrança com split──► Asaas ──webhook pagamento confirmado──► BACKEND
 BACKEND ──fila──POST pedido (HMAC)──► PDV de cada restaurante (x12)
 PDV ──POST status (Bearer)──► BACKEND ──► Meta ("sua pizza está indo para a mesa 12")
 BACKEND ──mesmo webhook──► PDV de validação (painel web)
 Painel admin ──► BACKEND (assumir conversa, ver falhas)
```

## Componentes
| Peça | Responsabilidade |
|---|---|
| `apps/api` | Webhooks da Meta e do Asaas, orquestração do agente, regras de pedido, endpoint de status do PDV, jobs |
| Fila (pg-boss) | Envio ao PDV com novas tentativas, envio de mensagens à Meta, expiração de cobrança, recálculo de preferências |
| `apps/painel` | Next.js: PDV de validação (papel `restaurante`) e admin (papel `admin`) |
| Supabase | Postgres, Auth dos painéis, Storage das fotos, Realtime na tela de pedidos |

## Fluxo de uma mensagem recebida
1. Meta chama `POST /webhooks/whatsapp`. Validar `X-Hub-Signature-256`. Responder 200 rápido.
2. Gravar a mensagem (idempotente por `wa_message_id`). Se for áudio, baixar a mídia e transcrever.
3. Se a conversa está em modo `humano`, não chamar a IA; só avisar o admin.
4. Montar o contexto (`docs/03-agente-ia.md`) e rodar o loop do agente.
5. Enviar a resposta pela Meta (via fila) e gravar.

Mensagens do mesmo telefone são processadas **em série** (uma de cada vez por conversa), para o carrinho não ser alterado por duas execuções ao mesmo tempo.

## Jobs
| Job | Quando | Faz |
|---|---|---|
| `expirar-cobranca` | 15 min após `gerar_pagamento` | Se ainda não pago: cancela no Asaas, marca `expirado`, avisa o cliente |
| `enviar-pdv` | No pagamento confirmado, um por subpedido | POST assinado; novas tentativas em 1, 5, 15, 60 min |
| `recalcular-preferencias` | Depois de cada pedido pago | Atualiza `preferencias` com origem `historico` |
| `enviar-whatsapp` | Toda resposta | Envio com nova tentativa em erro 5xx/429 |

## Hospedagem
~50 pedidos por dia cabem no menor plano de Railway, Render ou uma VPS. Backend precisa de URL pública com HTTPS para os webhooks.
