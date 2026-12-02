# Fase 4 · PDV de validação (semanas 2 e 3, ~32 h)

Leia: `docs/07-telas.md`, `db/schema.sql` (cardápio e RLS).

## Tarefas
- [ ] Login pelo Supabase Auth; papéis `admin` e `restaurante` (`usuarios_painel`)
- [ ] Cardápio: categorias, itens com foto (Storage), tags, grupos de opção com min/max, opções com preço extra
- [ ] Ativar, desativar e **pausar até** um item
- [ ] Horários de funcionamento por dia da semana; função `restaurante_aberto(id, agora)` no backend, com testes de virada da meia-noite
- [ ] Promo do dia
- [ ] Tela de pedidos ao vivo (Realtime + som), ainda alimentada por dados de teste; botões Aceitar, Pronto e Recusar ligados a uma função do backend que a Fase 8 reutiliza
- [ ] Primeira tela mostrada à DCS para aprovar o visual antes das outras

## Aceite
- [ ] Um restaurante cadastra o cardápio completo da pizzaria do seed pelo painel
- [ ] Item pausado some de uma consulta "itens disponíveis agora"
- [ ] Usuário de um restaurante não vê nem altera o outro (teste automatizado)
