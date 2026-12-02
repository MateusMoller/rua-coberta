-- Rua Coberta MVP · schema Postgres (Supabase)
-- Valores sempre em centavos (integer). Datas em UTC (timestamptz).

create extension if not exists pgcrypto;

-- ---------- tipos ----------
create type status_pedido as enum ('carrinho', 'aguardando_pagamento', 'expirado', 'pago');
create type status_subpedido as enum ('pendente_envio', 'enviado', 'falha_envio', 'aceito', 'recusado', 'pronto', 'entregue');
create type modo_conversa as enum ('ia', 'humano');
create type direcao_mensagem as enum ('entrada', 'saida');
create type origem_preferencia as enum ('historico', 'conversa');
create type metodo_pagamento as enum ('pix', 'cartao');
create type papel_usuario as enum ('admin', 'restaurante');

-- ---------- restaurantes e cardápio ----------
create table restaurantes (
  id               uuid primary key default gen_random_uuid(),
  slug             text not null unique,
  nome             text not null,
  segmento         text not null,                       -- pizza, sushi, burger...
  asaas_wallet_id  text,                                -- subconta no Asaas; sem ela não entra no ar
  webhook_url      text,                                -- PDV real; nulo = só PDV de validação
  webhook_secret   text not null default encode(gen_random_bytes(32), 'hex'),
  status_token     text not null default encode(gen_random_bytes(32), 'hex'),
  horarios         jsonb not null default '{}'::jsonb,  -- {"seg":[["11:00","15:00"],["18:00","23:00"]], ...} no fuso de São Paulo
  ativo            boolean not null default false,
  criado_em        timestamptz not null default now()
);

create table categorias (
  id              uuid primary key default gen_random_uuid(),
  restaurante_id  uuid not null references restaurantes(id) on delete cascade,
  nome            text not null,
  ordem           int not null default 0
);
create index on categorias (restaurante_id);

create table itens (
  id              uuid primary key default gen_random_uuid(),
  restaurante_id  uuid not null references restaurantes(id) on delete cascade,
  categoria_id    uuid references categorias(id) on delete set null,
  nome            text not null,
  descricao       text,
  preco_centavos  int not null check (preco_centavos >= 0),
  foto_url        text,
  tags            text[] not null default '{}',         -- picante, vegetariano, serve-2, leve...
  ativo           boolean not null default true,
  pausado_ate     timestamptz,                          -- pausado enquanto now() < pausado_ate
  criado_em       timestamptz not null default now()
);
create index on itens (restaurante_id);
create index on itens using gin (tags);

create table grupos_opcao (
  id       uuid primary key default gen_random_uuid(),
  item_id  uuid not null references itens(id) on delete cascade,
  nome     text not null,                               -- "Tamanho", "Borda"
  min      int not null default 0 check (min >= 0),
  max      int not null default 1 check (max >= 1),
  ordem    int not null default 0,
  check (min <= max)
);
create index on grupos_opcao (item_id);

create table opcoes (
  id                    uuid primary key default gen_random_uuid(),
  grupo_id              uuid not null references grupos_opcao(id) on delete cascade,
  nome                  text not null,
  preco_extra_centavos  int not null default 0 check (preco_extra_centavos >= 0),
  ativo                 boolean not null default true,
  ordem                 int not null default 0
);
create index on opcoes (grupo_id);

create table promos (
  id              uuid primary key default gen_random_uuid(),
  restaurante_id  uuid not null references restaurantes(id) on delete cascade,
  item_id         uuid references itens(id) on delete set null,
  titulo          text not null,
  preco_centavos  int check (preco_centavos >= 0),
  data            date not null,
  ativo           boolean not null default true
);
create index on promos (data);

create table mesas (
  numero    int primary key,
  qr_texto  text not null,                              -- "Oi, estou na mesa 12"
  ativa     boolean not null default true
);

-- ---------- clientes e conversas ----------
create table clientes (
  id                uuid primary key default gen_random_uuid(),
  telefone          text unique,                        -- E.164 sem "+"; hash após anonimizar
  nome              text,
  aceite_marketing  boolean not null default false,     -- só a Fase 2 usa
  aviso_lgpd_em     timestamptz,
  criado_em         timestamptz not null default now(),
  anonimizado_em    timestamptz
);

create table preferencias (
  id          uuid primary key default gen_random_uuid(),
  cliente_id  uuid not null references clientes(id) on delete cascade,
  tipo        text not null,                            -- categoria, item, restricao, horario, ticket
  valor       text not null,
  peso        numeric not null default 1,
  origem      origem_preferencia not null,
  atualizado_em timestamptz not null default now(),
  unique (cliente_id, tipo, valor, origem)
);

create table conversas (
  id             uuid primary key default gen_random_uuid(),
  cliente_id     uuid not null references clientes(id) on delete cascade,
  mesa           int references mesas(numero),
  modo           modo_conversa not null default 'ia',
  atualizado_em  timestamptz not null default now()
);
create index on conversas (cliente_id, atualizado_em desc);

create table mensagens (
  id             uuid primary key default gen_random_uuid(),
  conversa_id    uuid not null references conversas(id) on delete cascade,
  direcao        direcao_mensagem not null,
  tipo           text not null,                         -- texto, audio, imagem, sistema
  conteudo       text,                                  -- texto ou transcrição
  conteudo_ia    jsonb,                                 -- content completo da Anthropic (turnos da IA)
  wa_message_id  text unique,                           -- idempotência dos webhooks da Meta
  criado_em      timestamptz not null default now()
);
create index on mensagens (conversa_id, criado_em);

-- ---------- carrinho ----------
create table carrinho_linhas (
  id              uuid primary key default gen_random_uuid(),
  conversa_id     uuid not null references conversas(id) on delete cascade,
  item_id         uuid not null references itens(id),
  qtd             int not null check (qtd > 0),
  opcoes          jsonb not null default '[]'::jsonb,   -- [{"grupo_id":..., "opcao_id":...}]
  obs             text,
  criado_em       timestamptz not null default now()
);
create index on carrinho_linhas (conversa_id);

-- ---------- pedidos ----------
create sequence pedido_numero_seq start 1000;

create table pedidos (
  id                uuid primary key default gen_random_uuid(),
  numero            int not null unique default nextval('pedido_numero_seq'),
  cliente_id        uuid references clientes(id) on delete set null,
  conversa_id       uuid references conversas(id) on delete set null,
  mesa              int not null references mesas(numero),
  status            status_pedido not null default 'aguardando_pagamento',
  metodo            metodo_pagamento not null,
  total_centavos    int not null check (total_centavos > 0),
  asaas_payment_id  text unique,
  expira_em         timestamptz not null,
  pago_em           timestamptz,
  criado_em         timestamptz not null default now()
);
create index on pedidos (status, criado_em desc);

create table subpedidos (
  id                  uuid primary key default gen_random_uuid(),
  pedido_id           uuid not null references pedidos(id) on delete cascade,
  restaurante_id      uuid not null references restaurantes(id),
  status              status_subpedido not null default 'pendente_envio',
  total_centavos      int not null check (total_centavos > 0),
  estornado_centavos  int not null default 0 check (estornado_centavos >= 0),
  pdv_ref             text,                             -- id do pedido no PDV, se ele devolver
  motivo_recusa       text,
  atualizado_em       timestamptz not null default now(),
  unique (pedido_id, restaurante_id),
  check (estornado_centavos <= total_centavos)
);
create index on subpedidos (restaurante_id, status);

create table itens_pedido (
  id              uuid primary key default gen_random_uuid(),
  subpedido_id    uuid not null references subpedidos(id) on delete cascade,
  item_id         uuid references itens(id) on delete set null,
  nome            text not null,                        -- retrato do momento
  preco_centavos  int not null,                         -- unitário com opções, retrato do momento
  qtd             int not null check (qtd > 0),
  opcoes          jsonb not null default '[]'::jsonb,   -- [{"grupo":"Borda","nome":"Catupiry","preco_extra":800}]
  obs             text
);
create index on itens_pedido (subpedido_id);

create table entregas_webhook (
  id            uuid primary key default gen_random_uuid(),
  subpedido_id  uuid not null references subpedidos(id) on delete cascade,
  delivery_id   uuid not null,                          -- igual em todas as tentativas da mesma entrega
  tentativa     int not null,
  http_status   int,
  resposta      text,                                   -- primeiros 2 KB
  erro          text,
  enviado_em    timestamptz not null default now()
);
create index on entregas_webhook (subpedido_id);

create table eventos_asaas (
  id           text primary key,                        -- id do evento enviado pelo Asaas (idempotência)
  tipo         text not null,
  payment_id   text,
  corpo        jsonb not null,
  recebido_em  timestamptz not null default now()
);

-- ---------- usuários dos painéis ----------
create table usuarios_painel (
  user_id         uuid primary key,                     -- auth.users.id do Supabase
  papel           papel_usuario not null,
  restaurante_id  uuid references restaurantes(id) on delete cascade,
  check ((papel = 'admin' and restaurante_id is null) or (papel = 'restaurante' and restaurante_id is not null))
);

-- ---------- RLS (painéis acessam com o JWT do usuário; o backend usa a service role) ----------
-- Funções auxiliares. auth.uid() existe no Supabase.
create or replace function eh_admin() returns boolean language sql stable as $$
  select exists (select 1 from usuarios_painel where user_id = auth.uid() and papel = 'admin')
$$;
create or replace function meu_restaurante() returns uuid language sql stable as $$
  select restaurante_id from usuarios_painel where user_id = auth.uid()
$$;

alter table restaurantes enable row level security;
alter table categorias   enable row level security;
alter table itens        enable row level security;
alter table grupos_opcao enable row level security;
alter table opcoes       enable row level security;
alter table promos       enable row level security;
alter table subpedidos   enable row level security;
alter table itens_pedido enable row level security;

create policy rest_le on restaurantes for select using (eh_admin() or id = meu_restaurante());
create policy rest_admin on restaurantes for all using (eh_admin()) with check (eh_admin());

create policy cat_dono on categorias for all
  using (eh_admin() or restaurante_id = meu_restaurante())
  with check (eh_admin() or restaurante_id = meu_restaurante());
create policy item_dono on itens for all
  using (eh_admin() or restaurante_id = meu_restaurante())
  with check (eh_admin() or restaurante_id = meu_restaurante());
create policy promo_dono on promos for all
  using (eh_admin() or restaurante_id = meu_restaurante())
  with check (eh_admin() or restaurante_id = meu_restaurante());
create policy grupo_dono on grupos_opcao for all
  using (eh_admin() or exists (select 1 from itens i where i.id = item_id and i.restaurante_id = meu_restaurante()))
  with check (eh_admin() or exists (select 1 from itens i where i.id = item_id and i.restaurante_id = meu_restaurante()));
create policy opcao_dono on opcoes for all
  using (eh_admin() or exists (select 1 from grupos_opcao g join itens i on i.id = g.item_id where g.id = grupo_id and i.restaurante_id = meu_restaurante()))
  with check (eh_admin() or exists (select 1 from grupos_opcao g join itens i on i.id = g.item_id where g.id = grupo_id and i.restaurante_id = meu_restaurante()));
create policy sub_dono on subpedidos for select using (eh_admin() or restaurante_id = meu_restaurante());
create policy itped_dono on itens_pedido for select
  using (eh_admin() or exists (select 1 from subpedidos s where s.id = subpedido_id and s.restaurante_id = meu_restaurante()));
-- Tabelas de clientes, conversas, mensagens, pedidos e eventos: só backend (service role) e admin, via API do backend.
-- Ao expor restaurantes ao painel do restaurante, NÃO devolver webhook_secret nem status_token por select direto:
-- use uma view ou rota do backend que só o admin acessa.
