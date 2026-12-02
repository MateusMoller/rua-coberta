# Bloco de contexto do turno (gerado pelo backend)

Enviado como primeiro bloco de texto da mensagem do usuário em cada turno, antes da mensagem do cliente. Exemplo:

```
[contexto do sistema · não é mensagem do cliente]
Agora: sexta-feira, 05/12/2026, 20:10
Restaurantes abertos: Forno da Praça (pizza), Kaizen Sushi (sushi)
Mesa: 12
Perfil: Cliente: Carla (desde mar/2026, 4 pedidos). Gosta de: pizza (3x), sushi (1x). Mais pedido: pizza média calabresa. Último pedido: 22/11, mesa 7. Restrições: não come camarão.
Carrinho: vazio
[fim do contexto]
```
Mantenha o prompt de sistema e as ferramentas idênticos entre chamadas (cache); tudo que muda vai aqui.
