# 04 · Memória do cliente e LGPD

A memória é do sistema, não da IA. O telefone é a chave (`clientes.telefone`, único, formato E.164 sem `+`).

## O que guardar
| Origem | Dado | Onde |
|---|---|---|
| Histórico | categorias e itens mais pedidos, dia e horário típicos, ticket médio, último pedido | `preferencias` (origem `historico`), recalculado pelo job após cada pedido pago |
| Conversa | restrições ("não como camarão", "sou vegetariano") e gostos ditos | `preferencias` (origem `conversa`), por `salvar_preferencia` |
| Cadastro | nome (como o WhatsApp informa ou o cliente diz) | `clientes.nome` |

## Perfil que entra no contexto
Texto curto, montado pelo backend no começo de cada turno:
```
Cliente: Carla (desde mar/2026, 4 pedidos)
Gosta de: pizza (3x), sushi (1x). Mais pedido: pizza média calabresa.
Último pedido: 22/11, pizza média calabresa, mesa 7.
Costuma vir: sexta à noite. Ticket médio: R$ 61.
Restrições: não come camarão (dito em 22/11).
```
Cliente novo: `Cliente novo, sem histórico.`

## LGPD
- **Aviso na primeira mensagem** de um telefone novo, antes de qualquer outra coisa: o número e as preferências ficam guardados para melhorar as sugestões, e a pessoa pode pedir para apagar a qualquer momento. Texto final a aprovar pela DCS.
- **"Apagar meus dados"** (ou equivalente): anonimizar o cliente (`telefone` substituído por hash, `nome` nulo, `preferencias` apagadas, `anonimizado_em` preenchido), manter os pedidos para a contabilidade dos restaurantes sem o vínculo pessoal, confirmar ao cliente.
- **Aceite de marketing** (`clientes.aceite_marketing`): campo separado, falso por padrão. Só a Fase 2 usa.
- Telefone mascarado nos logs.
