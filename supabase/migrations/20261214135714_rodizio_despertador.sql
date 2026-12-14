-- Rodízio: o aviso diário deixa de "olhar o relógio" o dia todo e passa a ter hora marcada.
--
-- Antes: o job "rodizio-lembrete" rodava de 1 em 1 minuto (1.440 vezes/dia; 288 desde a 20261214133811)
-- só para perguntar "já é a hora do aviso?". Quase sempre a resposta era não.
--
-- Agora:
--   * rodizio_programar() lê o horário configurado (hora - aviso_min, hoje 17:30) e acerta o job
--     "rodizio-lembrete" para rodar NA HORA do aviso e mais 3 vezes, de 5 em 5 min (reenvio se o Telegram
--     falhar). Ex.: aviso 17:30 (20:30 UTC) -> '30,35,40,45 20 * * *'. São 4 execuções por dia.
--   * Às 06:00 (09:00 UTC) o job "rodizio-despertador" chama rodizio_programar(), conferindo o horário do dia.
--   * Se alguém muda o horário no celular, o gatilho em rodizio_mensagens reprograma na hora.
--   * QUEM recebe continua sendo calculado no momento do aviso (rodizio_vez é só uma conta com a data),
--     então trocar a ordem durante o dia vale para o aviso do mesmo dia. rodizio_enviar_lembrete não muda.
--
-- Efeito colateral: o "Testar aviso" do celular continua saindo na hora (rodizio_enfileirar chama o envio
-- direto). Só a NOVA TENTATIVA de um teste que falhou deixa de existir fora da janela do aviso.

create or replace function public.rodizio_programar()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.rodizio_mensagens;
  tz text := coalesce(nullif(current_setting('cron.timezone', true), ''), 'GMT');
  alvo timestamp;  -- horário do aviso no fuso do pg_cron
  m int;
  h int;
  minutos text;
  horas text;
  agenda text;
begin
  select * into c from public.rodizio_mensagens where id = 1;
  if not found then
    return null;
  end if;

  alvo := ((((now() at time zone 'America/Sao_Paulo')::date + c.hora - make_interval(mins => c.aviso_min))
            at time zone 'America/Sao_Paulo') at time zone tz);
  m := extract(minute from alvo)::int;
  h := extract(hour from alvo)::int;

  -- Na hora do aviso e mais 3 vezes, de 5 em 5 min (reenvio). Se passar da hora cheia, inclui a hora
  -- seguinte; as poucas execuções a mais saem sem fazer nada.
  select string_agg(((m + k * 5) % 60)::text, ',' order by k) into minutos from generate_series(0, 3) k;
  horas := case when m + 15 >= 60 then h || ',' || ((h + 1) % 24) else h::text end;
  agenda := minutos || ' ' || horas || ' * * *';

  perform cron.alter_job(
    job_id   := (select jobid from cron.job where jobname = 'rodizio-lembrete'),
    schedule := agenda
  );
  return agenda;
end;
$$;

revoke execute on function public.rodizio_programar() from public, anon, authenticated;

-- Mudou o horário (ou a antecedência) no celular: reprograma na hora.
create or replace function public.rodizio_mensagens_reprogramar()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.rodizio_programar();
  return null;
end;
$$;

revoke execute on function public.rodizio_mensagens_reprogramar() from public, anon, authenticated;

drop trigger if exists rodizio_mensagens_reprogramar on public.rodizio_mensagens;
create trigger rodizio_mensagens_reprogramar
  after insert or update of hora, aviso_min on public.rodizio_mensagens
  for each row execute function public.rodizio_mensagens_reprogramar();

-- Despertador das 06:00 (horário de Brasília = 09:00 UTC).
select cron.schedule('rodizio-despertador', '0 9 * * *', 'select public.rodizio_programar()');

-- Já deixa o aviso de hoje programado.
select public.rodizio_programar();

/* ============================== REVERTER ==============================
select cron.unschedule('rodizio-despertador');
drop trigger if exists rodizio_mensagens_reprogramar on public.rodizio_mensagens;
drop function if exists public.rodizio_mensagens_reprogramar();
drop function if exists public.rodizio_programar();
select cron.alter_job(
  job_id   := (select jobid from cron.job where jobname = 'rodizio-lembrete'),
  schedule := '*/5 * * * *'   -- ou '* * * * *' para voltar ao original
);
*/
