-- Dados de exemplo para desenvolvimento. Nomes, preços e cardápios fictícios.

insert into mesas (numero, qr_texto)
select n, 'Oi, estou na mesa ' || n from generate_series(1, 30) as n;

insert into restaurantes (id, slug, nome, segmento, asaas_wallet_id, horarios, ativo) values
('11111111-1111-1111-1111-111111111111', 'pizzaria', 'Forno da Praça', 'pizza', 'wallet-sandbox-pizzaria',
 '{"seg":[["18:00","23:30"]],"ter":[["18:00","23:30"]],"qua":[["18:00","23:30"]],"qui":[["18:00","23:30"]],"sex":[["11:30","14:30"],["18:00","00:00"]],"sab":[["11:30","00:00"]],"dom":[["11:30","23:00"]]}', true),
('22222222-2222-2222-2222-222222222222', 'sushi', 'Kaizen Sushi', 'sushi', 'wallet-sandbox-sushi',
 '{"ter":[["18:00","23:00"]],"qua":[["18:00","23:00"]],"qui":[["18:00","23:00"]],"sex":[["18:00","23:30"]],"sab":[["12:00","23:30"]],"dom":[["12:00","22:00"]]}', true);

-- Outros 10 restaurantes (só cadastro, para os logins do painel). Sem subconta no Asaas e sem cardápio:
-- ficam inativos até a implantação (Fase 11).
insert into restaurantes (id, slug, nome, segmento, horarios, ativo) values
('33333333-3333-3333-3333-333333333333', 'burger',   'Brasa Burger',      'burger',    '{}', false),
('44444444-4444-4444-4444-444444444444', 'pastel',   'Pastel da Esquina', 'pastel',    '{}', false),
('55555555-5555-5555-5555-555555555555', 'espeto',   'Espeto Coberto',    'espetinho', '{}', false),
('66666666-6666-6666-6666-666666666666', 'massas',   'Massa Fina',        'massas',    '{}', false),
('77777777-7777-7777-7777-777777777777', 'mexicana', 'Taco Sul',          'mexicana',  '{}', false),
('88888888-8888-8888-8888-888888888888', 'arabe',    'Cedro Árabe',       'arabe',     '{}', false),
('99999999-9999-9999-9999-999999999999', 'saudavel', 'Horta Viva',        'saudavel',  '{}', false),
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'acai',     'Açaí da Rua',       'acai',      '{}', false),
('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'galeto',   'Galeto do Largo',   'galeto',    '{}', false),
('cccccccc-cccc-cccc-cccc-cccccccccccc', 'cafe',     'Café Marquise',     'cafe',      '{}', false);

insert into categorias (id, restaurante_id, nome, ordem) values
('a1000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'Pizzas', 1),
('a1000000-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', 'Bebidas', 2),
('a2000000-0000-0000-0000-000000000001', '22222222-2222-2222-2222-222222222222', 'Combos', 1),
('a2000000-0000-0000-0000-000000000002', '22222222-2222-2222-2222-222222222222', 'Temakis', 2);

insert into itens (id, restaurante_id, categoria_id, nome, descricao, preco_centavos, tags) values
('b1000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'a1000000-0000-0000-0000-000000000001', 'Pizza marguerita', 'Molho de tomate, muçarela, tomate e manjericão', 5200, '{vegetariano,serve-2}'),
('b1000000-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', 'a1000000-0000-0000-0000-000000000001', 'Pizza calabresa', 'Calabresa fatiada, cebola e azeitona', 5400, '{serve-2}'),
('b1000000-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111111', 'a1000000-0000-0000-0000-000000000001', 'Pizza linguiça artesanal', 'Linguiça artesanal, muçarela e pimenta biquinho', 5800, '{serve-2,nova}'),
('b1000000-0000-0000-0000-000000000004', '11111111-1111-1111-1111-111111111111', 'a1000000-0000-0000-0000-000000000001', 'Pizza de camarão', 'Camarão, catupiry e alho-poró', 7200, '{serve-2,frutos-do-mar}'),
('b1000000-0000-0000-0000-000000000005', '11111111-1111-1111-1111-111111111111', 'a1000000-0000-0000-0000-000000000002', 'Refrigerante lata', '350 ml', 700, '{bebida}'),
('b2000000-0000-0000-0000-000000000001', '22222222-2222-2222-2222-222222222222', 'a2000000-0000-0000-0000-000000000001', 'Combo 20 peças', 'Sashimi, niguiri e uramaki variados', 7900, '{serve-2,peixe}'),
('b2000000-0000-0000-0000-000000000002', '22222222-2222-2222-2222-222222222222', 'a2000000-0000-0000-0000-000000000001', 'Combo vegetariano 16 peças', 'Hossomaki e uramaki de legumes', 5900, '{vegetariano}'),
('b2000000-0000-0000-0000-000000000003', '22222222-2222-2222-2222-222222222222', 'a2000000-0000-0000-0000-000000000002', 'Temaki salmão', 'Salmão, cream cheese e cebolinha', 3400, '{peixe}');

-- pizza de camarão começa pausada (teste do "item acabou")
update itens set pausado_ate = now() + interval '1 day' where id = 'b1000000-0000-0000-0000-000000000004';

-- grupos de opção das pizzas: tamanho (obrigatório) e borda (opcional)
insert into grupos_opcao (id, item_id, nome, min, max, ordem)
select gen_random_uuid(), i.id, g.nome, g.min, g.max, g.ordem
from itens i
cross join (values ('Tamanho', 1, 1, 1), ('Borda', 0, 1, 2)) as g(nome, min, max, ordem)
where i.categoria_id = 'a1000000-0000-0000-0000-000000000001';

insert into opcoes (grupo_id, nome, preco_extra_centavos, ordem)
select g.id, o.nome, o.extra, o.ordem
from grupos_opcao g
cross join (values ('Média', 0, 1), ('Grande', 1200, 2)) as o(nome, extra, ordem)
where g.nome = 'Tamanho';

insert into opcoes (grupo_id, nome, preco_extra_centavos, ordem)
select g.id, o.nome, o.extra, o.ordem
from grupos_opcao g
cross join (values ('Sem borda', 0, 1), ('Catupiry', 800, 2), ('Cheddar', 800, 3)) as o(nome, extra, ordem)
where g.nome = 'Borda';

insert into promos (restaurante_id, item_id, titulo, preco_centavos, data) values
('11111111-1111-1111-1111-111111111111', 'b1000000-0000-0000-0000-000000000001', 'Marguerita média + refri', 5900, current_date),
('22222222-2222-2222-2222-222222222222', 'b2000000-0000-0000-0000-000000000003', 'Dois temakis de salmão', 5900, current_date);
