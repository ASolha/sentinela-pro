-- Rodízio: job "rodizio-lembrete" de 1 em 1 minuto para 5 em 5 minutos.
--
-- Por quê: cada execução do pg_cron abre uma conexão nova no banco (processo novo, memória na
-- instância Nano) e grava 3 vezes em cron.job_run_details, o que também gera WAL que o Realtime
-- precisa ler. São ~1.440 execuções por dia para um aviso que sai uma vez por dia.
--
-- Efeito para quem usa:
--   * O aviso das 17:30 ("Hoje é seu dia nas mensagens") pode sair até 4 min depois (até 17:34).
--   * Mensagem enfileirada continua indo na hora (rodizio_enfileirar já chama o envio direto);
--     só a nova tentativa de uma mensagem que falhou passa a ser a cada 5 min em vez de 1.
--
-- A limpeza de cron.job_run_details já existe (job "rodizio-limpa-historico", 04:17 UTC,
-- mantém 7 dias, ~10 mil linhas / 2 MB). Não precisa de outra.

select cron.alter_job(
  job_id   := (select jobid from cron.job where jobname = 'rodizio-lembrete'),
  schedule := '*/5 * * * *'
);

/* ============================== REVERTER ==============================
select cron.alter_job(
  job_id   := (select jobid from cron.job where jobname = 'rodizio-lembrete'),
  schedule := '* * * * *'
);
*/
