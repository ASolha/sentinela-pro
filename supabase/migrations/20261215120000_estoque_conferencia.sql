-- Estoque de alianças: conferência separada de estoque e de caixa, com quem conferiu e quando (5.37.0).
-- estoque_itens ganha conf_estoque / conf_caixa ({por: uuid, nome: texto, em: timestamptz} ou null) e
-- atualizado_nome (nome de quem mexeu por último). "conferido" continua existindo e fica verdadeiro quando as
-- duas partes estão conferidas, para as versões antigas da página continuarem funcionando.
-- O nome vem do próprio login (user_metadata do token), não da página.

alter table public.estoque_itens
  add column if not exists conf_estoque jsonb,
  add column if not exists conf_caixa jsonb,
  add column if not exists atualizado_nome text;

-- quem está chamando, no formato guardado nas colunas conf_*
create or replace function public.estoque_quem()
returns jsonb
language sql
stable
set search_path = public
as $$
  select jsonb_build_object(
    'por', auth.uid(),
    'nome', coalesce(
      nullif(auth.jwt() -> 'user_metadata' ->> 'display_name', ''),
      nullif(auth.jwt() -> 'user_metadata' ->> 'name', ''),
      nullif(split_part(auth.jwt() ->> 'email', '@', 1), ''),
      'Usuário'),
    'em', now());
$$;

-- gravação dos aros (igual à de 20261214160000) + nome de quem mexeu.
-- p_conferido (versões até 5.36.3, botão "Modelo conferido") marca ou desmarca as duas partes juntas.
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
  q jsonb := public.estoque_quem();
begin
  insert into public.estoque_itens as i (contagem_id, modelo, linhas, conferido, conf_estoque, conf_caixa, atualizado_nome)
  values (p_contagem, p_modelo, patch, coalesce(p_conferido, false),
          case when p_conferido then q end, case when p_conferido then q end, q ->> 'nome')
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
    conf_estoque = case when p_conferido is null then i.conf_estoque when p_conferido then coalesce(i.conf_estoque, q) end,
    conf_caixa = case when p_conferido is null then i.conf_caixa when p_conferido then coalesce(i.conf_caixa, q) end,
    atualizado_em = now(),
    atualizado_por = auth.uid(),
    atualizado_nome = q ->> 'nome';
end;
$$;

-- marca ou desmarca uma parte ('estoque' ou 'caixa') de um modelo; cria a linha do modelo se ainda não existir
create or replace function public.estoque_conferir(
  p_contagem text,
  p_modelo text,
  p_parte text,
  p_ok boolean
) returns void
language plpgsql
set search_path = public
as $$
declare
  q jsonb := case when p_ok then public.estoque_quem() end;
begin
  if p_parte is null or p_parte not in ('estoque', 'caixa') then
    raise exception 'parte inválida: %', p_parte;
  end if;
  insert into public.estoque_itens as i (contagem_id, modelo, linhas, conferido, conf_estoque, conf_caixa)
  values (p_contagem, p_modelo, '{}'::jsonb, false,
          case when p_parte = 'estoque' then q end, case when p_parte = 'caixa' then q end)
  on conflict (contagem_id, modelo) do update set
    conf_estoque = case when p_parte = 'estoque' then q else i.conf_estoque end,
    conf_caixa = case when p_parte = 'caixa' then q else i.conf_caixa end,
    conferido = (case when p_parte = 'estoque' then q else i.conf_estoque end) is not null
            and (case when p_parte = 'caixa' then q else i.conf_caixa end) is not null;
end;
$$;

revoke all on function public.estoque_quem() from public, anon;
revoke all on function public.estoque_salvar_item(text, text, jsonb, boolean) from public, anon;
revoke all on function public.estoque_conferir(text, text, text, boolean) from public, anon;
grant execute on function public.estoque_quem() to authenticated;
grant execute on function public.estoque_salvar_item(text, text, jsonb, boolean) to authenticated;
grant execute on function public.estoque_conferir(text, text, text, boolean) to authenticated;

-- o que já estava "conferido" (modelo inteiro) passa a ter as duas partes conferidas por quem mexeu por último
update public.estoque_itens i set
  atualizado_nome = coalesce(nullif(u.raw_user_meta_data ->> 'display_name', ''), nullif(u.raw_user_meta_data ->> 'name', ''), split_part(u.email, '@', 1)),
  conf_estoque = case when i.conferido then jsonb_build_object('por', u.id, 'nome', coalesce(nullif(u.raw_user_meta_data ->> 'display_name', ''), split_part(u.email, '@', 1)), 'em', i.atualizado_em) end,
  conf_caixa = case when i.conferido then jsonb_build_object('por', u.id, 'nome', coalesce(nullif(u.raw_user_meta_data ->> 'display_name', ''), split_part(u.email, '@', 1)), 'em', i.atualizado_em) end
from auth.users u
where u.id = i.atualizado_por;

-- REVERTER:
-- drop function if exists public.estoque_conferir(text, text, text, boolean);
-- (recriar estoque_salvar_item como em 20261214160000_estoque_aliancas.sql)
-- drop function if exists public.estoque_quem();
-- alter table public.estoque_itens drop column if exists conf_estoque, drop column if exists conf_caixa, drop column if exists atualizado_nome;
