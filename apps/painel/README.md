# Painel (PDV de validação e admin)

Next.js 16 (App Router, Cache Components) na porta 3001.

```bash
cp .env.example .env.local   # e gere PAINEL_SESSION_SECRET (32+ caracteres aleatórios)
npm run dev:painel           # na raiz do repositório
```

## Login de desenvolvimento (provisório)

Até o Supabase Auth entrar (Fase 4), cada restaurante entra com uma conta de teste:

| Box | Restaurante | E-mail |
|---|---|---|
| 1 | Forno da Praça | restaurante1@gmail.com |
| 2 | Kaizen Sushi | restaurante2@gmail.com |
| 3 | Brasa Burger | restaurante3@gmail.com |
| 4 | Pastel da Esquina | restaurante4@gmail.com |
| 5 | Espeto Coberto | restaurante5@gmail.com |
| 6 | Massa Fina | restaurante6@gmail.com |
| 7 | Taco Sul | restaurante7@gmail.com |
| 8 | Cedro Árabe | restaurante8@gmail.com |
| 9 | Horta Viva | restaurante9@gmail.com |
| 10 | Açaí da Rua | restaurante10@gmail.com |
| 11 | Galeto do Largo | restaurante11@gmail.com |
| 12 | Café Marquise | restaurante12@gmail.com |

Senha de todas: `123456`. No código ficam só os hashes scrypt (`src/lib/auth/contas-dev.ts`).

- Funciona só fora de produção (`NODE_ENV !== "production"`), a não ser que `PAINEL_LOGIN_DEV=1` seja definido.
- Sessão em cookie `httpOnly` assinado com HMAC (`PAINEL_SESSION_SECRET`), válida por 12 h.
- 5 senhas erradas seguidas bloqueiam o e-mail por 15 minutos (em memória, por processo).
- Ao migrar para o Supabase Auth, não use endereços @gmail.com reais de terceiros: o Supabase envia e-mail de confirmação.

## Tela de pedidos

`/painel` mostra os subpedidos do restaurante em cartões, em ordem de chegada (FIFO: pago há mais tempo primeiro), com mesa, cliente, itens, opções, observações, total e tempo de espera. Aceitar, Marcar pronto, Entregue na mesa e Recusar mudam o estado só na tela.

Os pedidos são **de exemplo** (`src/lib/pedidos/exemplo.ts`), lidos por `src/lib/pedidos/fonte.ts`. Nas Fases 7 e 8 essa fonte passa a ler os subpedidos do Supabase (RLS + Realtime) e os botões chamam o fluxo do `POST /api/pdv/status`.

## Cardápio

`/painel/cardapio` é onde o restaurante cadastra o que vende:

- **Categorias** (Pizzas, Bebidas…): criar, renomear, mudar a ordem e excluir (só vazias).
- **Itens**: foto, nome, descrição, preço em reais (gravado em centavos inteiros), categoria, etiquetas (vegano, sem-gluten…) e **grupos de opção** com mínimo e máximo (Tamanho obrigatório, Borda opcional) e preço extra por opção.
- **À venda / Fora**: tira o item do cardápio até ligar de novo.
- **Pausar**: some até o fim de hoje, de amanhã ou de um dia escolhido (fuso de São Paulo) e volta sozinho.

**Fotos**: uma por item. O navegador reduz a imagem (lado maior 1280 px, WebP) antes de enviar; o servidor confere o formato pelos bytes (só JPG, PNG ou WebP, até 2 MB), grava em `.dados/fotos/<restauranteId>/` e serve em `/fotos/<restauranteId>/<arquivo>` (público, porque a atendente vai mandar no WhatsApp). O item só aceita foto enviada pelo próprio restaurante; trocar ou remover a foto, ou excluir o item, apaga o arquivo antigo. Foto enviada e não salva (formulário cancelado) fica no disco; a limpeza dessas sobras entra junto com o Supabase Storage.

Todas as alterações passam por server actions (`src/app/painel/cardapio/actions.ts`) que pegam o restaurante **da sessão**, nunca do navegador, e validam tudo de novo em `src/lib/cardapio/operacoes.ts`.

Armazenamento **provisório**: um JSON por restaurante em `apps/painel/.dados/cardapios/` (ignorado pelo git; mude a pasta com `CARDAPIO_DADOS_DIR`). Forno da Praça e Kaizen Sushi começam com o cardápio do `supabase/seed.sql`; os outros começam vazios. Apague a pasta para voltar ao início. Na Fase 4 `src/lib/cardapio/armazem.ts` passa a ler e gravar nas tabelas `categorias`, `itens`, `grupos_opcao` e `opcoes` do Supabase, e `src/lib/cardapio/fotos-armazem.ts` passa a usar o Supabase Storage (`fotoUrl` vira `itens.foto_url`).

## Promoções

`/painel/promocoes` é onde o restaurante programa descontos. O formulário tem três passos:

1. **O que entra:** um ou mais itens do cardápio ("Todos de Pizzas" marca a categoria inteira).
2. **Desconto:** porcentagem (1% a 90%) ou preço promocional (precisa ser menor que o preço do item). O desconto vale sobre o preço base; adicionais são cobrados normalmente.
3. **Quando:** *só hoje*, *toda semana* (dias da semana, com início e término opcional) ou *datas especiais* (escolhidas num calendário, até um ano à frente).

O nome é opcional (sem nome, o sistema sugere um, como "15% em Pizzas"). Antes de salvar, um resumo mostra o preço de cada item e as próximas datas, e avisa se outra promoção pega os mesmos itens nos mesmos dias. Nesse caso **vale o menor preço** para o cliente.

A tela mostra os próximos 7 dias e separa as promoções em *valendo hoje*, *programadas*, *desligadas* e *encerradas*. Dá para ligar e desligar, editar, duplicar e excluir. Na aba Cardápio, o item com promoção no dia mostra o preço riscado e o preço com desconto.

As regras ficam em `src/lib/cardapio/promos.ts` (`melhorPromo` e `promosDoDia` são a base da ferramenta `promos_do_dia` e do preço que `adicionar_item` vai gravar na Fase 5). As promoções ficam no mesmo arquivo JSON do cardápio. A pizzaria começa com duas promoções de exemplo.

## Configurações

A engrenagem ao lado do **Sair** abre `/painel/configuracoes`, com três partes:

- **Restaurante:** logo (aparece no topo do painel no lugar do número do box) e nome do restaurante. O número do box só muda pela administração.
- **Horário de funcionamento:** dias abertos com até 3 turnos por dia, no fuso de São Paulo. Turno como 18:00 às 02:00 termina no dia seguinte. O topo mostra se o box está aberto agora. Mesmo formato da coluna `restaurantes.horarios`; as regras ficam em `src/lib/conta/horarios.ts`.
- **Acesso ao painel:** trocar o e-mail de acesso e a senha. As duas trocas pedem a senha atual (5 erros seguidos bloqueiam por 15 minutos). A senha nova precisa ter 8 caracteres ou mais. Ao trocar, as outras telas abertas com o mesmo box saem e pedem login de novo; a tela que fez a troca continua conectada.

Tudo provisório em arquivo, um por box: `.dados/perfis/<restauranteId>.json` (nome, logo, horários) e `.dados/contas/<restauranteId>.json` (e-mail, hash da senha e a versão do acesso, que invalida sessões antigas). Sem arquivo, valem os dados de exemplo e as contas de teste acima. **Para voltar à senha de teste**, apague o arquivo do box em `.dados/contas/`. Na Fase 4, nome e horários vão para a tabela `restaurantes`, o logo para o Storage e o acesso para o Supabase Auth.

## Resultados

`/painel/resultados` é o resumo de vendas do box (etapa 1 de `docs/10-resultados.md`). Por enquanto usa um **histórico de exemplo** de cerca de 60 dias, gerado sempre igual para cada box e cada dia (`src/lib/resultados/historico-exemplo.ts`). Sem relação com os pedidos de exemplo da aba Pedidos.

- **Períodos:** Hoje, 7 dias (padrão), 30 dias e Período (datas escolhidas, até 62 dias). O dia vira às 05:00: um pedido pago à 01:00 conta para o dia anterior.
- **Comparação:** "Hoje" compara com o mesmo dia da semana passada até a mesma hora. "7 dias" compara com os 7 dias anteriores, "30 dias" com os 30 anteriores, e o período escolhido com o mesmo número de dias logo antes. No gráfico, cada coluna compara com o mesmo dia da semana (sábado com sábado). Por isso, em 30 dias a coluna cinza é de 4 semanas antes.
- **Números do topo:**
  - faturamento: total menos estornos, só pedidos pagos e não recusados;
  - pedidos;
  - ticket médio;
  - taxa de recusa, que varia em pontos percentuais.
- **Blocos:** faturamento por dia (por hora em "Hoje", e a tela recarrega a cada minuto), mais vendidos com unidades e variação, e recusas por motivo com o valor devolvido.

Os cálculos são funções puras em `src/lib/resultados/` (`periodo.ts` e `calculo.ts`), testadas em `test/resultados.test.ts`. `fonte.ts` é o único ponto de leitura e recebe só o restaurante da sessão; com o banco, ele passa a consultar `subpedidos` desse restaurante.

## Histórico

`/painel/historico` lista os pedidos pagos do box nos últimos 60 dias, do mais recente para o mais antigo. Usa o mesmo histórico de exemplo da aba Resultados.

- **Dia:** setas para o dia anterior e o seguinte, ou um calendário. O padrão é hoje, que recarrega a cada minuto. O dia vira às 05:00, como em Resultados.
- **Situação:** Todos, Entregues ou Recusados. O resumo do dia (pedidos, faturamento, recusados) não muda com esse filtro.
- **Busca:** número do pedido, mesa, nome do cliente ou item, sem diferença de acento, em todos os 60 dias. Mostra até 100 resultados, os mais recentes.
- **Detalhe do pedido:** tocar num pedido mostra itens, opções, observações e pagamento; se foi recusado, também o motivo e o valor devolvido.

Regras e filtros em `src/lib/historico/filtros.ts`, testados em `test/historico.test.ts`; `fonte.ts` lê só o restaurante da sessão. No celular a faixa de abas rola para o lado.
