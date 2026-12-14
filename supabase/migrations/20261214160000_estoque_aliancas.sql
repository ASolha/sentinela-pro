-- Estoque de alianças (página estoque.html da extensão): contagem por peso, pesos médios e aros por modelo.
-- Plano: estoque/PLANO-INTEGRACAO.md (veio do branch claude/estoque-aliancas).
-- O catálogo original (30 modelos, aros e pesos de Julho/2026) fica no código da página;
-- aqui só ficam as contagens e as alterações de peso/aros.

create table if not exists public.estoque_contagens (
  id          text primary key check (id ~ '^[A-Za-z0-9_~:@+-]{1,80}$'),
  nome        text not null,
  data        date not null,
  status      text not null default 'aberta' check (status in ('aberta', 'enviada')),
  pesos       jsonb,                 -- pesos congelados ao marcar como enviada: { modelo: { aro: peso } }
  criado_em   timestamptz not null default now(),
  enviada_em  timestamptz,
  criado_por  uuid default auth.uid()
);

create table if not exists public.estoque_itens (
  contagem_id    text not null references public.estoque_contagens (id) on delete cascade,
  modelo         text not null,
  linhas         jsonb not null default '{}',   -- { "14": {"e":138,"x":558,"u":null,"p":20,"eL":[100,38]} }
  conferido      boolean not null default false,
  atualizado_em  timestamptz not null default now(),
  atualizado_por uuid default auth.uid(),
  primary key (contagem_id, modelo)
);

create table if not exists public.estoque_pesos (     -- só as alterações; o original fica no catálogo da página
  modelo         text primary key,
  w              jsonb not null default '{}',  -- { "14": 5.9 }  (null = volta ao da planilha)
  removidos      jsonb not null default '{}',  -- { "13_5": true }
  adicionados    jsonb not null default '{}',  -- { "36": 36 }   (null = tirado de novo)
  atualizado_em  timestamptz not null default now(),
  atualizado_por uuid default auth.uid()
);

-- RLS: equipe autenticada lê e grava; cliente do portal bloqueada (mesmo padrão das outras tabelas).
alter table public.estoque_contagens enable row level security;
alter table public.estoque_itens     enable row level security;
alter table public.estoque_pesos     enable row level security;

create policy equipe on public.estoque_contagens for all to authenticated using (true) with check (true);
create policy equipe on public.estoque_itens     for all to authenticated using (true) with check (true);
create policy equipe on public.estoque_pesos     for all to authenticated using (true) with check (true);

create policy bloqueia_cliente_portal on public.estoque_contagens as restrictive for all to authenticated
  using (not (select public.is_portal_cliente())) with check (not (select public.is_portal_cliente()));
create policy bloqueia_cliente_portal on public.estoque_itens as restrictive for all to authenticated
  using (not (select public.is_portal_cliente())) with check (not (select public.is_portal_cliente()));
create policy bloqueia_cliente_portal on public.estoque_pesos as restrictive for all to authenticated
  using (not (select public.is_portal_cliente())) with check (not (select public.is_portal_cliente()));

-- Grava as células de um modelo sem pisar na edição de outra pessoa no mesmo modelo:
-- p_linhas = { aro: { campo: valor } } entra campo a campo dentro de cada aro.
-- SECURITY INVOKER (padrão): as policies acima valem dentro da função.
create or replace function public.estoque_salvar_item(
  p_contagem text,
  p_modelo text,
  p_linhas jsonb default '{}',
  p_conferido boolean default null
) returns void
language plpgsql
set search_path = public
as $$
declare
  patch jsonb := case when jsonb_typeof(p_linhas) = 'object' then p_linhas else '{}'::jsonb end;
begin
  insert into public.estoque_itens as i (contagem_id, modelo, linhas, conferido)
  values (p_contagem, p_modelo, patch, coalesce(p_conferido, false))
  on conflict (contagem_id, modelo) do update set
    linhas = i.linhas || coalesce((
      select jsonb_object_agg(
        e.k,
        (case when jsonb_typeof(i.linhas -> e.k) = 'object' then i.linhas -> e.k else '{}'::jsonb end)
          || (case when jsonb_typeof(e.v) = 'object' then e.v else '{}'::jsonb end)
      )
      from jsonb_each(patch) as e(k, v)
    ), '{}'::jsonb),
    conferido = coalesce(p_conferido, i.conferido),
    atualizado_em = now(),
    atualizado_por = auth.uid();
end;
$$;

-- Pesos e aros de um modelo: cada mapa entra chave a chave.
create or replace function public.estoque_salvar_peso(
  p_modelo text,
  p_w jsonb default '{}',
  p_removidos jsonb default '{}',
  p_adicionados jsonb default '{}'
) returns void
language plpgsql
set search_path = public
as $$
declare
  v_w  jsonb := case when jsonb_typeof(p_w) = 'object' then p_w else '{}'::jsonb end;
  v_rm jsonb := case when jsonb_typeof(p_removidos) = 'object' then p_removidos else '{}'::jsonb end;
  v_ad jsonb := case when jsonb_typeof(p_adicionados) = 'object' then p_adicionados else '{}'::jsonb end;
begin
  insert into public.estoque_pesos as p (modelo, w, removidos, adicionados)
  values (p_modelo, v_w, v_rm, v_ad)
  on conflict (modelo) do update set
    w = p.w || v_w,
    removidos = p.removidos || v_rm,
    adicionados = p.adicionados || v_ad,
    atualizado_em = now(),
    atualizado_por = auth.uid();
end;
$$;

revoke execute on function public.estoque_salvar_item(text, text, jsonb, boolean) from public, anon;
revoke execute on function public.estoque_salvar_peso(text, jsonb, jsonb, jsonb) from public, anon;
grant execute on function public.estoque_salvar_item(text, text, jsonb, boolean) to authenticated;
grant execute on function public.estoque_salvar_peso(text, jsonb, jsonb, jsonb) to authenticated;

-- Tempo real: quem conta junto vê os números dos outros aparecendo.
alter publication supabase_realtime add table public.estoque_contagens, public.estoque_itens, public.estoque_pesos;

-- REVERTER:
-- alter publication supabase_realtime drop table public.estoque_contagens, public.estoque_itens, public.estoque_pesos;
-- drop function if exists public.estoque_salvar_item(text, text, jsonb, boolean);
-- drop function if exists public.estoque_salvar_peso(text, jsonb, jsonb, jsonb);
-- drop table if exists public.estoque_itens;
-- drop table if exists public.estoque_contagens;
-- drop table if exists public.estoque_pesos;
