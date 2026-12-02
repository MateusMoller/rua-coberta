# 03 · Agente de IA

Um agente só para os 12 restaurantes, rodando no nosso backend (loop próprio sobre a Messages API da Anthropic). O agente **não guarda cardápio no prompt**: consulta o banco por ferramenta a cada pedido.

> Por que loop próprio e não um agente hospedado: o agente é acionado por webhook, cada turno é curto, e as ferramentas leem e gravam no nosso banco com regras de negócio. O backend precisa controlar a fila por conversa e o estado do carrinho.

## Configuração da chamada
- Modelo: `ANTHROPIC_MODEL` (padrão `claude-opus-5-5`). Trocar de modelo, por exemplo para um mais barato, é decisão da DCS, medindo qualidade.
- Esforço: `output_config: { effort: process.env.ANTHROPIC_EFFORT }`. Começar em `medium` e medir; conversa simples costuma ir bem em `low`.
- Não enviar `thinking: {type: "disabled"}` nem `budget_tokens` (dão erro 400 nesse modelo). Não usar assistant prefill.
- `tool_choice: { type: "auto" }`. Escolha forçada de ferramenta (`any`/`tool`) dá 400 nesse modelo: conduza pelo prompt.
- Ferramentas com `strict: true` e `additionalProperties: false` (ver `prompts/ferramentas.json`).
- `max_tokens`: 4000 é suficiente para respostas de WhatsApp.
- Recusa de segurança: tratar `stop_reason === "refusal"` (responder com mensagem padrão e oferecer humano). Recomenda-se ligar o fallback do servidor (beta `server-side-fallback-2026-07-01` com `fallbacks: "default"`); conferir na documentação atual.
- Cache de prompt: o prompt de sistema e as ferramentas são fixos; marque `cache_control` no fim do bloco fixo e coloque o perfil do cliente e o carrinho **depois** dele.

## Contexto de cada turno
1. `system`: o conteúdo de `prompts/agente-sistema.md` (fixo, cacheável).
2. Primeira mensagem do turno: bloco com dados do momento, gerado pelo backend:
   - restaurantes abertos agora (nome e segmento)
   - perfil do cliente (`docs/04-memoria-cliente.md`)
   - mesa da conversa (ou "sem mesa")
   - carrinho atual
3. Últimas 20 mensagens da conversa.

## Loop (TypeScript, referência)
Baseado no loop manual da documentação do SDK `@anthropic-ai/sdk`. Confira a versão atual do SDK.

```ts
import Anthropic from "@anthropic-ai/sdk";
const client = new Anthropic();

async function rodarAgente(messages: Anthropic.MessageParam[], system: Anthropic.TextBlockParam[], tools: Anthropic.Tool[]) {
  for (let i = 0; i < 8; i++) {                      // teto de iterações por mensagem do cliente
    const r = await client.messages.create({
      model: process.env.ANTHROPIC_MODEL!,
      max_tokens: 4000,
      system, tools, messages,
      tool_choice: { type: "auto" },
      output_config: { effort: process.env.ANTHROPIC_EFFORT as "low" | "medium" | "high" },
    });
    if (r.stop_reason === "refusal") return { tipo: "recusa" as const };
    messages.push({ role: "assistant", content: r.content });
    if (r.stop_reason !== "tool_use") return { tipo: "fim" as const, content: r.content };

    const results: Anthropic.ToolResultBlockParam[] = [];
    for (const b of r.content) {
      if (b.type !== "tool_use") continue;
      try {
        const out = await executarFerramenta(b.name, b.input);   // valida no banco
        results.push({ type: "tool_result", tool_use_id: b.id, content: JSON.stringify(out) });
      } catch (e) {
        results.push({ type: "tool_result", tool_use_id: b.id, content: String(e), is_error: true });
      }
    }
    messages.push({ role: "user", content: results });          // todos os resultados numa mensagem só
  }
  return { tipo: "limite" as const };                          // oferecer humano
}
```
A resposta ao cliente é o texto dos blocos `text` do último turno. Guarde `r.content` inteiro no histórico (não só o texto).

## Ferramentas
Definições completas em `prompts/ferramentas.json`. O backend valida tudo: item existe, está ativo, não está pausado, o restaurante está aberto, as opções respeitam min e max do grupo.

| Ferramenta | Faz |
|---|---|
| `buscar_cardapio` | Itens ativos de restaurantes abertos, filtrando por segmento, tags, texto e preço |
| `promos_do_dia` | Promos válidas hoje |
| `definir_mesa` | Grava a mesa na conversa |
| `adicionar_item` | Adiciona ao carrinho com preço calculado pelo banco |
| `remover_item` | Remove uma linha do carrinho |
| `ver_carrinho` | Resumo por restaurante e total |
| `gerar_pagamento` | Exige mesa e carrinho confirmado; cria a cobrança com split |
| `status_pedido` | Estado do último pedido e dos subpedidos |
| `salvar_preferencia` | Grava restrição ou gosto dito na conversa |
| `transferir_humano` | Põe a conversa em modo humano e alerta o admin |

## Regras (estão no prompt e também no backend)
- Preço e disponibilidade só de ferramenta.
- `gerar_pagamento` só depois de o cliente aprovar o resumo final. O backend exige que `ver_carrinho` tenha sido chamado no mesmo turno ou no anterior e que o cliente tenha respondido afirmativamente; na dúvida, o agente pergunta de novo.
- Restrição do cliente vale para toda sugestão.
- Reclamação, pedido de humano ou três falhas seguidas: `transferir_humano`.

## Áudio
Mensagem de áudio: baixar a mídia pela Meta, transcrever e passar ao agente como texto com prefixo `[áudio transcrito] `. Guardar a transcrição em `mensagens.conteudo`.
