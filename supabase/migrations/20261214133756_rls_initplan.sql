-- Desempenho das policies (Performance Advisor: "Auth RLS Initialization Plan").
--
-- Antes, auth.uid(), auth.jwt(), is_portal_cliente() e portal_cliente_id() eram chamados uma vez
-- POR LINHA. Com "(select ...)" o Postgres calcula uma vez por consulta (initPlan).
-- portal_cliente_id() faz até um SELECT em portal_clientes a cada chamada, então o ganho ali é maior.
--
-- A regra de acesso é a mesma: só muda COMO ela é avaliada. ALTER POLICY troca apenas a expressão;
-- nome, comando (SELECT/INSERT/...), papéis (roles) e tipo (PERMISSIVE/RESTRICTIVE) continuam iguais.
-- Para desfazer, veja o bloco "REVERTER" no fim do arquivo.

-- 1) "bloqueia_cliente_portal" (RESTRICTIVE, ALL, authenticated) nas 13 tabelas da equipe
do $$
declare
  t text;
begin
  foreach t in array array[
    'aliancas_casos', 'aliancas_resumo_regras', 'aliancas_seletores', 'gestor_etiquetas',
    'hub_user_profiles', 'order_picker_history', 'passo_largo_user_data', 'pendencias',
    'respostas_ia_exemplos', 'rodizio_avisos', 'rodizio_envios', 'rodizio_mensagens', 'rodizio_saida'
  ] loop
    execute format(
      'alter policy bloqueia_cliente_portal on public.%I
         using (not (select public.is_portal_cliente()))
         with check (not (select public.is_portal_cliente()))', t);
  end loop;
end $$;

-- 2) Dono da linha: auth.uid() = user_id
alter policy own on public.pendencias
  using ((select auth.uid()) = user_id);

alter policy owner_etiquetas on public.gestor_etiquetas
  using ((select auth.uid()) = user_id);

alter policy pl_select_own on public.passo_largo_user_data
  using ((select auth.uid()) = user_id);
alter policy pl_insert_own on public.passo_largo_user_data
  with check ((select auth.uid()) = user_id);
alter policy pl_update_own on public.passo_largo_user_data
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

alter policy order_picker_history_select_own on public.order_picker_history
  using ((select auth.uid()) = user_id);
alter policy order_picker_history_insert_own on public.order_picker_history
  with check ((select auth.uid()) = user_id);
alter policy order_picker_history_delete_own on public.order_picker_history
  using ((select auth.uid()) = user_id);

alter policy hub_user_profiles_insert_own on public.hub_user_profiles
  with check ((select auth.uid()) = user_id);
alter policy hub_user_profiles_update_own on public.hub_user_profiles
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

alter policy aliancas_casos_insert_authenticated on public.aliancas_casos
  with check ((select auth.uid()) = created_by);

-- 3) Administrador por e-mail (auth.jwt())
alter policy aliancas_seletores_admin_insert on public.aliancas_seletores
  with check (((select auth.jwt()) ->> 'email') = 'alcsolha@gmail.com');
alter policy aliancas_seletores_admin_update on public.aliancas_seletores
  using (((select auth.jwt()) ->> 'email') = 'alcsolha@gmail.com')
  with check (((select auth.jwt()) ->> 'email') = 'alcsolha@gmail.com');
alter policy aliancas_seletores_admin_delete on public.aliancas_seletores
  using (((select auth.jwt()) ->> 'email') = 'alcsolha@gmail.com');

alter policy aliancas_resumo_regras_admin_insert on public.aliancas_resumo_regras
  with check (((select auth.jwt()) ->> 'email') = 'alcsolha@gmail.com');
alter policy aliancas_resumo_regras_admin_update on public.aliancas_resumo_regras
  using (((select auth.jwt()) ->> 'email') = 'alcsolha@gmail.com')
  with check (((select auth.jwt()) ->> 'email') = 'alcsolha@gmail.com');
alter policy aliancas_resumo_regras_admin_delete on public.aliancas_resumo_regras
  using (((select auth.jwt()) ->> 'email') = 'alcsolha@gmail.com');

-- 4) Portal da Giovanna
alter policy portal_clientes_ler on public.portal_clientes
  using ((user_id = (select auth.uid())) or (not (select public.is_portal_cliente())));

alter policy portal_eventos_ler on public.portal_eventos
  using (not (select public.is_portal_cliente()));

alter policy portal_versoes_ler on public.portal_itens_versoes
  using (not (select public.is_portal_cliente()));

alter policy portal_lotes_ler on public.portal_lotes
  using ((cliente_id = (select public.portal_cliente_id())) or (not (select public.is_portal_cliente())));
alter policy portal_lotes_equipe on public.portal_lotes
  using ((not (select public.is_portal_cliente())) and (status <> 'aberto'))
  with check (not (select public.is_portal_cliente()));

alter policy portal_itens_ler on public.portal_itens
  using ((cliente_id = (select public.portal_cliente_id())) or (not (select public.is_portal_cliente())));
alter policy portal_itens_criar on public.portal_itens
  with check (
    (select public.is_portal_cliente())
    and exists (
      select 1 from public.portal_lotes l
      where l.id = portal_itens.lote_id
        and l.cliente_id = (select public.portal_cliente_id())
        and l.status = 'aberto'
    )
  );
alter policy portal_itens_alterar on public.portal_itens
  using (
    ((select public.is_portal_cliente()) and cliente_id = (select public.portal_cliente_id())
      and status = any (array['rascunho', 'enviada']))
    or ((not (select public.is_portal_cliente())) and status <> 'rascunho')
  )
  with check (
    ((select public.is_portal_cliente()) and cliente_id = (select public.portal_cliente_id()))
    or (not (select public.is_portal_cliente()))
  );
alter policy portal_itens_excluir on public.portal_itens
  using ((select public.is_portal_cliente()) and cliente_id = (select public.portal_cliente_id())
    and status = 'rascunho');

/* ============================== REVERTER ==============================
   Volta exatamente às expressões de 14/12/2026 (lidas de pg_policies antes da mudança).

begin;
do $$
declare t text;
begin
  foreach t in array array[
    'aliancas_casos','aliancas_resumo_regras','aliancas_seletores','gestor_etiquetas',
    'hub_user_profiles','order_picker_history','passo_largo_user_data','pendencias',
    'respostas_ia_exemplos','rodizio_avisos','rodizio_envios','rodizio_mensagens','rodizio_saida'
  ] loop
    execute format('alter policy bloqueia_cliente_portal on public.%I
      using (not is_portal_cliente()) with check (not is_portal_cliente())', t);
  end loop;
end $$;
alter policy own on public.pendencias using (auth.uid() = user_id);
alter policy owner_etiquetas on public.gestor_etiquetas using (auth.uid() = user_id);
alter policy pl_select_own on public.passo_largo_user_data using (auth.uid() = user_id);
alter policy pl_insert_own on public.passo_largo_user_data with check (auth.uid() = user_id);
alter policy pl_update_own on public.passo_largo_user_data using (auth.uid() = user_id) with check (auth.uid() = user_id);
alter policy order_picker_history_select_own on public.order_picker_history using (auth.uid() = user_id);
alter policy order_picker_history_insert_own on public.order_picker_history with check (auth.uid() = user_id);
alter policy order_picker_history_delete_own on public.order_picker_history using (auth.uid() = user_id);
alter policy hub_user_profiles_insert_own on public.hub_user_profiles with check (auth.uid() = user_id);
alter policy hub_user_profiles_update_own on public.hub_user_profiles using (auth.uid() = user_id) with check (auth.uid() = user_id);
alter policy aliancas_casos_insert_authenticated on public.aliancas_casos with check (auth.uid() = created_by);
alter policy aliancas_seletores_admin_insert on public.aliancas_seletores with check ((auth.jwt() ->> 'email') = 'alcsolha@gmail.com');
alter policy aliancas_seletores_admin_update on public.aliancas_seletores using ((auth.jwt() ->> 'email') = 'alcsolha@gmail.com') with check ((auth.jwt() ->> 'email') = 'alcsolha@gmail.com');
alter policy aliancas_seletores_admin_delete on public.aliancas_seletores using ((auth.jwt() ->> 'email') = 'alcsolha@gmail.com');
alter policy aliancas_resumo_regras_admin_insert on public.aliancas_resumo_regras with check ((auth.jwt() ->> 'email') = 'alcsolha@gmail.com');
alter policy aliancas_resumo_regras_admin_update on public.aliancas_resumo_regras using ((auth.jwt() ->> 'email') = 'alcsolha@gmail.com') with check ((auth.jwt() ->> 'email') = 'alcsolha@gmail.com');
alter policy aliancas_resumo_regras_admin_delete on public.aliancas_resumo_regras using ((auth.jwt() ->> 'email') = 'alcsolha@gmail.com');
alter policy portal_clientes_ler on public.portal_clientes using ((user_id = auth.uid()) or (not is_portal_cliente()));
alter policy portal_eventos_ler on public.portal_eventos using (not is_portal_cliente());
alter policy portal_versoes_ler on public.portal_itens_versoes using (not is_portal_cliente());
alter policy portal_lotes_ler on public.portal_lotes using ((cliente_id = portal_cliente_id()) or (not is_portal_cliente()));
alter policy portal_lotes_equipe on public.portal_lotes using ((not is_portal_cliente()) and (status <> 'aberto')) with check (not is_portal_cliente());
alter policy portal_itens_ler on public.portal_itens using ((cliente_id = portal_cliente_id()) or (not is_portal_cliente()));
alter policy portal_itens_criar on public.portal_itens with check (is_portal_cliente() and exists (select 1 from public.portal_lotes l where l.id = portal_itens.lote_id and l.cliente_id = portal_cliente_id() and l.status = 'aberto'));
alter policy portal_itens_alterar on public.portal_itens
  using ((is_portal_cliente() and cliente_id = portal_cliente_id() and status = any (array['rascunho','enviada'])) or ((not is_portal_cliente()) and status <> 'rascunho'))
  with check ((is_portal_cliente() and cliente_id = portal_cliente_id()) or (not is_portal_cliente()));
alter policy portal_itens_excluir on public.portal_itens using (is_portal_cliente() and cliente_id = portal_cliente_id() and status = 'rascunho');
commit;
*/
