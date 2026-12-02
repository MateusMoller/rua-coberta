# Fase 5 · Agente de IA (semanas 3 a 5, ~42 h)

Leia: `docs/03-agente-ia.md`, `prompts/agente-sistema.md`, `prompts/ferramentas.json`, `prompts/contexto-do-turno.md`, `docs/02-estados-do-pedido.md`.

## Tarefas
- [ ] Loop do agente sobre a Messages API (`@anthropic-ai/sdk`), conforme `docs/03-agente-ia.md`, com teto de iterações e tratamento de `refusal`
- [ ] Implementar as 10 ferramentas com validação no banco (disponibilidade, horário, opções obrigatórias, min/max)
- [ ] Carrinho por conversa (`carrinho_linhas`) e cálculo de preço só no backend
- [ ] Bloco de contexto do turno; prompt de sistema e ferramentas fixos, com cache
- [ ] `gerar_pagamento` como stub nesta fase (devolve um Pix falso) até a Fase 7
- [ ] `transferir_humano` muda o modo da conversa e para de chamar a IA
- [ ] Reconhecer "mesa N" na primeira mensagem
- [ ] Testes de conversa: as 7 conversas de `docs/09-aceite.md` rodando contra o modelo real, com asserções sobre as ferramentas chamadas e o carrinho final (não sobre o texto exato)
- [ ] Registrar o custo médio por conversa (tokens de entrada, saída e cache) para a DCS decidir o modelo e o esforço

## Aceite
- [ ] As 7 conversas de teste passam
- [ ] Nenhuma resposta cita preço que não veio de ferramenta (asserção nos testes)
- [ ] Item pausado entre a sugestão e o pedido é tratado com alternativa
- [ ] Relatório de custo por conversa entregue à DCS
