# 10 · Resultados (dashboard do restaurante)

Plano de uma aba **Resultados** no painel do restaurante: quanto vendeu, o que vendeu e como a cozinha está indo. Status: **etapa 1 feita** no painel com histórico de exemplo (`apps/painel/src/lib/resultados/`); etapas 2 e 3 são **proposta**, a aprovar pela DCS (ver "Escopo" no fim).

## 1. Perguntas que a tela responde

O dono do box abre a tela para decidir coisas, não para admirar números. Cada indicador escolhido responde a uma destas perguntas e leva a uma ação:

| Pergunta do dono | Decisão que ela apoia |
|---|---|
| Quanto vendi e estou melhor ou pior que na semana passada? | Ajustar compras, equipe e metas |
| Quais itens puxam o faturamento e quais estão parados? | Destacar, reprecificar ou tirar itens do cardápio |
| Em que dias e horários tenho mais pedidos? | Escala da equipe, produção antecipada, horário de abrir |
| A cozinha está rápida? Onde atrasa? | Reforçar a equipe no pico, simplificar itens lentos |
| Quanto perco com recusas e com falta de item? | Estoque mínimo, pausar antes de faltar |
| As promoções funcionam? | Repetir, mudar ou encerrar promoções |
| Os adicionais vendem? | Ajustar opções e preços extras |

## 2. Como os indicadores foram escolhidos

Base: práticas usadas em gestão de restaurantes e food service (faturamento, ticket médio, mix de produtos com curva ABC, engenharia de cardápio, tempos de cozinha, ruptura). Esses indicadores foram filtrados pelo que **este sistema registra de fato** (ver seção 6). Critérios:

1. **Leva a uma ação.** Ficam de fora números que só impressionam (ex.: total acumulado desde sempre).
2. **Comparação justa.** Praça de alimentação tem semana muito marcada (sexta e sábado valem várias terças). Todo número vem comparado com o **mesmo período da semana anterior**. "Hoje até agora" compara com "o mesmo dia da semana passada até a mesma hora", nunca com o dia inteiro.
3. **Dia operacional, não dia do calendário.** Um turno que vai até 02:00 pertence ao dia em que abriu. O dia vira às **05:00** de São Paulo (configurável, ver pendências).
4. **Mediana para tempos.** Um pedido esquecido de 90 minutos distorce a média. Mostrar o **tempo típico** (mediana) e o **% acima da meta**.
5. **Só dados do próprio box** (regra 7). Nada de ranking ou números de outros restaurantes: eles são concorrentes na mesma praça.
6. **LGPD.** Clientes só em números agregados, sem lista de nomes ou telefones. Grupo com menos de 5 clientes não é exibido.
7. **Dinheiro em centavos** do começo ao fim (regra 1); reais só na tela.

## 3. Indicadores escolhidos

### Valores
| Indicador | Cálculo | Etapa |
|---|---|---|
| **Faturamento** | Soma de `subpedidos.total_centavos − estornado_centavos` dos subpedidos de pedidos pagos no período | 1 |
| **Pedidos** | Subpedidos pagos e não recusados | 1 |
| **Ticket médio** | Faturamento ÷ pedidos | 1 |
| Faturamento por dia | Barras por dia operacional, com a semana anterior em segundo plano | 1 |
| Perdido com recusas | Soma de `estornado_centavos` | 1 |
| Pix x cartão | % do faturamento por método (o cartão demora mais para cair na conta) | 2 |
| Receita de adicionais | Soma dos `preco_extra` das opções × qtd | 2 |
| Desconto concedido | Soma de (preço base − preço cobrado) nos itens com promoção | 2 |
| Valor líquido | Faturamento − taxa do Asaas | depende da decisão da taxa com split (`docs/decisoes.md`) |

### Itens
| Indicador | Cálculo | Etapa |
|---|---|---|
| **Mais vendidos** | Por item: unidades, faturamento, % do faturamento, variação vs semana anterior | 1 |
| Curva ABC | A = itens que somam 80% do faturamento, B = os 15% seguintes, C = o resto. Etiqueta ao lado de cada item | 2 |
| Sem venda | Itens à venda sem nenhum pedido nos últimos 14 dias | 2 |
| Por categoria | Faturamento por categoria do cardápio | 2 |
| Adicionais mais escolhidos | Por opção: % das unidades do item que levaram a opção (taxa de adesão) e receita | 2 |
| Efeito das promoções | Unidades/dia do item nos dias de promoção x nos mesmos dias da semana sem promoção (4 semanas antes) | 2 |
| Matriz do cardápio | Popularidade x margem em 4 grupos: *Estrela* (vende muito e dá margem), *Popular* (vende muito, margem baixa), *Oportunidade* (margem boa, vende pouco), *Repensar*. Precisa do custo de cada item; sem custo, usar o preço como aproximação | 3 |
| Itens que saem juntos | Pares mais frequentes no mesmo subpedido (sugestão de combo) | 3 |

### Operação
| Indicador | Cálculo | Etapa |
|---|---|---|
| **Tempo de preparo típico** | Mediana de `aceito → pronto` | 2 |
| Tempo até aceitar | Mediana de `enviado → aceito` | 2 |
| Tempo total | Mediana de `pago → entregue` e % acima da meta do box (ex.: 20 min) | 2 |
| Horários de pico | Mapa de calor dia da semana x hora com o número de pedidos | 2 |
| **Taxa de recusa** | Recusados ÷ subpedidos pagos, com os motivos (item indisponível, fechado, outro) e os itens que mais causaram recusa | 1 |
| Falhas de envio | Subpedidos em `falha_envio` (o PDV não respondeu) | 2 |

Os tempos só existem para quem usa o PDV de validação ou um PDV que devolve o status (`docs/02-estados-do-pedido.md`). Sem retorno, a tela diz "Seu PDV não informa os tempos" em vez de mostrar zero.

### Clientes (agregado)
| Indicador | Cálculo | Etapa |
|---|---|---|
| Clientes que voltaram | % dos pedidos de clientes que já compraram neste box nos 60 dias anteriores | 3 |
| Novos clientes | Clientes com o primeiro pedido no box dentro do período | 3 |

### O que ficou de fora, e por quê
- **Comparação com outros boxes e ranking da praça:** expõe concorrentes. Se a DCS quiser, só a média geral da praça, nunca box a box.
- **Conversão do carrinho por restaurante:** o carrinho é por conversa e o subpedido só nasce depois do pagamento. Pedidos que expiram sem pagar são assunto do admin, não de cada box.
- **Avaliação e NPS:** o sistema não coleta avaliação.
- **Mesa mais rentável:** não leva a decisão nenhuma do restaurante.
- **Margem sem custo cadastrado:** daria um número falso. Entra na etapa 3 com o campo de custo.

## 4. Layout

Nova aba **Resultados** depois de Promoções. Pedidos continua sendo a tela inicial: é a tela de trabalho. Segue a limpeza visual do painel: sem caixas coloridas decorativas e um número principal por bloco.

```
Resultados                               [Hoje] [7 dias] [30 dias] [Período]
Comparado com os 7 dias anteriores

Faturamento       Pedidos         Ticket médio     Taxa de recusa
R$ 18.420         412             R$ 44,70         2,4%
+12% vs anterior  +8%             +3%              −0,6 pp

Faturamento por dia                          Horários de pico
▂▃▅▃▇█▆ (semana anterior em cinza)           seg ░░▒▓▓▒░
                                             ...  dia x hora

Mais vendidos                                       Unid.   Fatur.   %    vs ant.
A  Pizza calabresa                                  128     R$ 6.912  38%  +15%
A  Pizza marguerita                                  97     R$ 5.044  27%  −4%
B  Refrigerante lata                                210     R$ 1.680   9%  +2%
…  ver todos · 3 itens sem venda há 14 dias

Cozinha                          Recusas                      Adicionais
Preparo típico 14 min            10 recusas, R$ 446 devolvidos  Borda recheada: 31%, R$ 1.240
Total típico 21 min              7 por item indisponível:       Tamanho grande: 44%
18% acima de 20 min              Pizza calabresa (5)

Promoções
Quarta da calabresa: 2,1x as vendas de uma quarta sem promoção, R$ 380 em desconto
```

- **Topo:** 4 números com variação, verde ou vermelho conforme o lado bom (recusa subindo é vermelho).
- **No celular:** os blocos empilham. O mapa de calor vira uma lista "seus 3 horários mais fortes".
- **Dia de hoje:** atualiza a cada minuto. Os outros períodos são fechados e podem ficar em cache.
- **Exportar CSV** dos itens: etapa 3.

## 5. Regras de cálculo (para os testes)

- **Pedido válido:** subpedido de pedido `pago` e status diferente de `recusado`. Subpedido recusado conta só na taxa de recusa e no "perdido com recusas".
- **Período:** intervalo de dias operacionais (corte às 05:00 de São Paulo), calculado no servidor.
- **Comparação:**
  - "7 dias" compara com os 7 dias anteriores;
  - "30 dias" compara com os 30 anteriores;
  - "Hoje" compara com o mesmo dia da semana passada até a mesma hora.
  - No gráfico, cada coluna compara com o mesmo dia da semana (sábado com sábado). Em "30 dias", a coluna cinza é de 4 semanas antes, para não pôr um sábado ao lado de uma quinta.
- **Variação:** em %. Taxas (como a recusa) variam em pontos percentuais (pp). Sem base anterior, mostra "novo" em vez de "+∞%".
- **Ticket médio:** divisão inteira em centavos, arredondada. Nunca float guardado.
- **Item apagado do cardápio:** continua no histórico pelo nome e preço gravados no pedido (regra 9).
- **Isolamento:** toda consulta filtra por `restaurante_id` da sessão e passa pela RLS. Teste obrigatório: o box A nunca vê números do box B.

## 6. Dados: o que existe e o que falta

O banco já tem o essencial: `pedidos.pago_em` e `metodo`; `subpedidos.total_centavos`, `estornado_centavos`, `status` e `motivo_recusa`; e `itens_pedido` com nome, preço, quantidade e opções. Faltam:

| Falta | Para quê | Mudança (nova migration) |
|---|---|---|
| Horário de cada mudança de status | Todos os tempos da cozinha. Hoje só existe `atualizado_em`, que é sobrescrito | Tabela `subpedido_eventos (subpedido_id, status, em)`, gravada junto com cada mudança de status. Serve também de auditoria |
| Promoção aplicada no item | Desconto concedido e efeito da promoção | `itens_pedido.preco_base_centavos` e `itens_pedido.promo_id` |
| Categoria no momento do pedido | Faturamento por categoria mesmo depois de mudar o cardápio | `itens_pedido.categoria_nome` (retrato, como nome e preço) |
| Item que causou a recusa | "Itens que mais causaram recusa" | `subpedidos.itens_indisponiveis uuid[]`; o contrato do PDV já prevê os itens indisponíveis na recusa |
| Custo do item | Margem e matriz do cardápio (etapa 3) | `itens.custo_centavos`, opcional, só o restaurante vê |
| Índice por data | Consultas rápidas por período | Índice em `pedidos (pago_em)` |

**Onde calcular:** funções SQL `security invoker` (respeitam a RLS) chamadas pelo painel. No volume do piloto (12 boxes, centenas de pedidos por dia), calcular na hora é suficiente. Se ficar lento, uma tarefa noturna no pg-boss grava um resumo por box e dia em `resumo_diario` e a tela soma os dias.

**Antes do banco:** as regras ficam em `apps/painel/src/lib/resultados/` como funções puras sobre uma lista de subpedidos, testadas com Vitest, como foi feito com a fila de pedidos. Enquanto não houver pedidos reais, a tela usa um histórico de exemplo de 60 dias gerado de forma determinística. Quando o banco entrar, muda só a fonte dos dados.

## 7. Etapas

| Etapa | Conteúdo | Precisa de | Estimativa |
|---|---|---|---|
| 1. Resumo | 4 números com comparação, faturamento por dia, mais vendidos, recusas (taxa, motivos, valor devolvido) | Nada novo no banco | ~10 h |
| 2. Cozinha e cardápio | Tempos, horários de pico, curva ABC, itens sem venda, categorias, adicionais, Pix x cartão, efeito das promoções | `subpedido_eventos`, colunas de promoção e categoria em `itens_pedido` | ~16 h |
| 3. Clientes e margem | Clientes que voltaram e novos, matriz do cardápio com custo, itens que saem juntos, exportar CSV | Campo de custo; regra de LGPD para os agregados | ~16 h |

## 8. Pendências para a DCS

1. **Escopo.** `docs/00-visao-geral.md` deixa "relatórios além de contagens básicas" para a Fase 2. A etapa 1 cabe no MVP como "contagens básicas"; as etapas 2 e 3 precisam de aprovação para entrar antes.
2. **Meta de tempo** por box (sugestão: 20 min do pagamento à entrega), configurável em Configurações.
3. **Hora de virada do dia operacional** (sugestão: 05:00).
4. **Valor líquido:** depende de quem paga a taxa do Asaas com split.
5. **Média da praça:** mostrar ou não a média geral (nunca box a box).
