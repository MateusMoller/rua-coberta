# Rua Coberta · MVP de pedidos por IA no WhatsApp

Kit de partida para o desenvolvimento. Contém a especificação, o banco, os contratos de integração, o prompt do agente e as tarefas por fase. Foi escrito para ser aberto no **Claude Code**, mas serve igual para quem programa sem IA.

## O que é o projeto

A Rua Coberta (Gravataí/RS) é uma praça de alimentação com 12 restaurantes de donos diferentes. O cliente lê o QR Code da mesa, conversa com uma IA no WhatsApp, monta um pedido que pode ter itens de vários restaurantes, paga uma vez (Pix ou cartão) pelo Asaas e cada restaurante recebe só a sua parte, no próprio PDV, por webhook. O garçom leva à mesa. Cerca de 50 pedidos por dia.

## Como usar com o Claude Code

1. Crie o repositório (na conta da DCS Tech) e copie este kit para a raiz.
2. Abra a pasta no Claude Code. Ele lê o `CLAUDE.md` sozinho.
3. Trabalhe **uma fase por vez**, na ordem de `tasks/`. Peça, por exemplo:
   > Leia tasks/fase-02-infra-banco.md e os docs que ela cita. Proponha o plano antes de escrever código.
4. Ao fim de cada fase, rode o teste de aceite da fase e mostre à DCS antes de seguir.

Não peça "construa o sistema inteiro". O resultado sai pior e mais difícil de revisar.

## O que nenhuma IA faz por você

- Criar e verificar as contas: Meta Business e número de WhatsApp, Asaas (sandbox e produção, subcontas), Supabase, hospedagem, chave da API da Anthropic.
- Validar no sandbox do Asaas o que está marcado como **A VALIDAR** em `docs/05-pagamento-asaas.md`.
- Testar com WhatsApp real, Pix real e um PDV real.
- Revisar segurança: assinaturas de webhook, isolamento entre restaurantes, segredos fora do código.

## Mapa do kit

| Pasta | O que tem |
|---|---|
| `CLAUDE.md` | Regras do projeto que valem em todo código |
| `docs/` | Especificação por assunto, de 00 a 09 |
| `db/schema.sql` | Banco Postgres completo |
| `db/seed.sql` | Dados de exemplo: 2 restaurantes, cardápio, mesas |
| `contracts/` | JSON Schema do webhook do PDV e do retorno de status, com exemplos |
| `prompts/` | Prompt de sistema do agente e definição das 10 ferramentas |
| `tasks/` | 11 fases, cada uma com tarefas e teste de aceite |
| `exemplos/receptor-pdv.js` | Receptor mínimo do webhook para os fornecedores de PDV |
| `.env.example` | Variáveis de ambiente necessárias |

## Prazo e esforço de referência

7 semanas, cerca de 220 horas, até os 12 restaurantes no ar. Ver `tasks/README.md`.

## Dados

Nomes, mesas, preços e cardápios deste kit são de exemplo.

## Ambiente de desenvolvimento

Pré-requisitos: Node 22 ou mais novo (`.nvmrc` = 22), Git e, para o banco local, Docker Desktop.

```bash
npm install                 # instala api, painel e Supabase CLI
cp .env.example .env        # preencher as chaves (nunca versionar .env)
cp apps/painel/.env.example apps/painel/.env.local
npm run check               # typecheck + lint + testes
npm run dev                 # sobe os dois: api em http://localhost:3000/saude e painel em http://localhost:3001
```

Banco: com Docker, `npm run db:start` sobe o Supabase local e aplica `supabase/migrations/` e `supabase/seed.sql`. Sem Docker, crie o projeto de teste no Supabase, rode `npx supabase link --project-ref <ref>` e `npm run db:push`.

| Pasta | O que tem |
|---|---|
| `apps/api` | Backend Fastify + TypeScript (webhooks, agente, fila pg-boss) |
| `apps/painel` | Next.js: PDV de validação e admin |
| `supabase/` | Configuração, migrations e seed |
