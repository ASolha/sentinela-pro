-- Índices (item 4 do diagnóstico de 14/12/2026).
--
-- Já existiam e NÃO precisam ser criados:
--   order_picker_history (user_id, selected_at desc)          -> order_picker_history_user_selected_idx
--   pendencias (user_id, is_archived, created_at desc)        -> pendencias_user_archive_idx
--   passo_largo_user_data (user_id)                           -> chave primária (3 linhas)
--
-- O que falta: a busca em todos os operadores (RPC search_order_picker_history) usa
-- LIKE '%texto%', que índice comum não atende: hoje lê a tabela inteira (~11,8 mil linhas).
-- Com pg_trgm + GIN a busca usa índice e continua rápida conforme o histórico cresce.
-- E portal_itens.cliente_id entra nas policies do portal (Advisor: chave estrangeira sem índice).

create extension if not exists pg_trgm with schema extensions;

create index if not exists order_picker_history_login_trgm_idx
  on public.order_picker_history using gin (lower(login_cliente) extensions.gin_trgm_ops);

create index if not exists order_picker_history_venda_trgm_idx
  on public.order_picker_history using gin (numero_venda extensions.gin_trgm_ops);

create index if not exists portal_itens_cliente_idx
  on public.portal_itens (cliente_id);

/* ============================== REVERTER ==============================
drop index if exists public.order_picker_history_login_trgm_idx;
drop index if exists public.order_picker_history_venda_trgm_idx;
drop index if exists public.portal_itens_cliente_idx;
-- (pg_trgm pode ficar instalada; para tirar: drop extension if exists pg_trgm;)
*/
