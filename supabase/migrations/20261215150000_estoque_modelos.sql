-- Estoque de alianças: modelos adicionados pela equipe (5.37.0).
-- Os modelos da planilha continuam fixos na página; aqui ficam só os novos. Os aros e os pesos de um modelo novo
-- vão em estoque_pesos (adicionados / w), como os aros adicionados de qualquer modelo.
-- "Excluir modelo" só desliga (ativo = false): os números já contados dele continuam guardados.

create table if not exists public.estoque_modelos (
  id text primary key check (id ~ '^x-[a-z0-9-]{1,60}$'),
  nome text not null check (char_length(btrim(nome)) between 1 and 60),
  categoria text not null check (char_length(btrim(categoria)) between 1 and 40),
  ativo boolean not null default true,
  criado_em timestamptz not null default now(),
  criado_por uuid default auth.uid(),
  criado_nome text default (public.estoque_quem() ->> 'nome')
);

alter table public.estoque_modelos enable row level security;
create policy equipe on public.estoque_modelos for all to authenticated using (true) with check (true);
create policy bloqueia_cliente_portal on public.estoque_modelos as restrictive for all to authenticated
  using (not (select public.is_portal_cliente())) with check (not (select public.is_portal_cliente()));

revoke all on table public.estoque_modelos from anon;
grant select, insert, update on table public.estoque_modelos to authenticated;

alter publication supabase_realtime add table public.estoque_modelos;

-- REVERTER:
-- alter publication supabase_realtime drop table public.estoque_modelos;
-- drop table if exists public.estoque_modelos;
