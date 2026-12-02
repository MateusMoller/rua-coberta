# Fase 2 · Infraestrutura e banco (semanas 1 e 2, ~12 h)

Leia: `CLAUDE.md`, `docs/01-arquitetura.md`, `db/schema.sql`.

## Tarefas
- [ ] Monorepo: `apps/api` (Node + TypeScript strict) e `apps/painel` (Next.js), Vitest, lint
- [ ] Projetos Supabase de teste e produção; aplicar `db/schema.sql` como primeira migration; `db/seed.sql` só em teste
- [ ] pg-boss configurado no mesmo Postgres
- [ ] Deploy automático do backend (Railway, Render ou VPS) com HTTPS; variáveis de `.env.example`
- [ ] Rota `GET /saude` que confere banco e fila
- [ ] Log estruturado com telefone mascarado

## Aceite
- [ ] `GET /saude` responde 200 no ambiente de teste publicado
- [ ] Migrations sobem do zero sem erro; seed carrega 2 restaurantes e 30 mesas
- [ ] Teste de RLS: um usuário `restaurante` não lê itens de outro restaurante
