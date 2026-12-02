# 02 · Estados do pedido

O **pedido** tem estado de pagamento. Cada **subpedido** tem estado de cozinha.

## Pedido
```
carrinho ──(cliente confirma o resumo)──► aguardando_pagamento ──(Asaas confirma)──► pago
                                               │
                                               └──(15 min sem pagar)──► expirado
```

## Subpedido (só existe depois de pago)
```
pendente_envio ──(PDV responde 2xx)──► enviado ──► aceito ──► pronto ──► entregue
      │                                   │          │
      │                                   └──────────┴──(PDV recusa)──► recusado ──► estorno parcial
      └──(todas as tentativas falham)──► falha_envio (aparece no admin e no PDV de validação)
```
`aceito`, `pronto` e `entregue` dependem de o PDV devolver o status (opcional). Sem retorno, o subpedido fica em `enviado`.

## O cliente recebe
| Evento | Mensagem (exemplo) |
|---|---|
| Resumo para confirmar | "Pizzaria R$ 52 · Sushi R$ 79. Total R$ 131 num Pix só. Confirmo?" |
| Pagamento gerado | Pix copia e cola (e QR em imagem) ou link do cartão |
| Expirou | "O Pix expirou. Quer que eu gere outro?" |
| Pago | "Pago! Já foi para a cozinha. O garçom leva na mesa 12." |
| Recusado | "A pizzaria ficou sem marguerita. Já devolvi R$ 52. Quer escolher outra?" |
| Pronto | "Sua pizza está indo para a mesa 12." |

## Regras
- O carrinho é por conversa; ao pagar, vira pedido com subpedidos (um por restaurante presente no carrinho).
- Pagamento confirmado depois de expirado: não deve acontecer (cobrança cancelada). Se acontecer, registrar e alertar o admin para estorno manual.
- Estorno parcial soma em `subpedidos.estornado_centavos`.
