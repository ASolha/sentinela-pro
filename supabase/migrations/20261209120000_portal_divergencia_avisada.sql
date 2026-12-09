-- Pontos de atenção do portal de trocas: quando a troca chega diferente do que a cliente descreveu,
-- a equipe marca "Avisei o Bruno". Só a equipe mexe nesses campos; a cliente não vê nem altera.
alter table public.portal_itens
  add column if not exists divergencia_avisada_em timestamptz,
  add column if not exists divergencia_avisada_por text not null default '';

create or replace function public.portal_itens_avisada_guarda()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    new.divergencia_avisada_em := null;
    new.divergencia_avisada_por := '';
  elsif public.is_portal_cliente() then
    new.divergencia_avisada_em := old.divergencia_avisada_em;
    new.divergencia_avisada_por := old.divergencia_avisada_por;
  elsif new.divergencia_avisada_em is distinct from old.divergencia_avisada_em then
    new.divergencia_avisada_por := case when new.divergencia_avisada_em is null then '' else public.portal_nome_atual() end;
  end if;
  return new;
end;
$$;

drop trigger if exists portal_itens_avisada_guarda on public.portal_itens;
create trigger portal_itens_avisada_guarda
  before insert or update on public.portal_itens
  for each row execute function public.portal_itens_avisada_guarda();
