# Estoque de alianças → Sentinela Pro

Status: rascunho para integrar. **Nada aqui vai para o `main`** (o `main` é o pacote que o AS Sentinela Updater distribui).

## O que já existe
- `estoque-aliancas.html` — sistema completo numa página só (abre direto no navegador; sem Sentinela salva no `localStorage`).
  Hoje roda publicado como artifact no Claude, com banco na nuvem do próprio Claude.
- `catalogo-pesos-julho-2026.json` — os 30 modelos, aros e pesos médios **exatamente como estavam** em `Estoque_Julho_2026.xlsx`,
  mais os pesos de estoque/caixa da contagem de Julho/2026.
  Formato de cada aro: `[aro, peso_medio, peso_estoque_g, peso_caixa_g, ref]`. Nos modelos com `"m4":1` (aba 8mm) o
  segundo número é o **peso de 4 unidades**; o peso médio é ele ÷ 4.

Regra de cálculo (igual à planilha): `qtd = ROUNDDOWN(peso_estoque / peso_medio) + ROUNDDOWN(peso_caixa / peso_medio) + avulsas`.

## Como deve ficar no Sentinela
Uma página nova da extensão, `estoque.html` + `estoque.js` + `estoque.css`, no mesmo molde de `aliancas.html` (Trocas):
- usa a sessão do Hub (`chrome.storage.local['sp_hub_session']`), `sbFetch` e renovação de token pelo background (`auth.refresh`);
- abre por uma mensagem nova no background (`"estoque.open": () => hn('estoque.html')`) e um botão nas Opções/menu, como `trocas.open`;
- telas iguais às do HTML atual: Contar · Resumo p/ Bruno (texto WhatsApp + Excel) · Pesos médios · Contagens;
- o peso médio **não aparece** na tela de contagem (só na aba Pesos médios);
- Excel: `chrome.downloads` (a extensão já tem a permissão) no lugar do download do artifact.

## Banco (Supabase do Sentinela) — migração proposta
```sql
create table public.estoque_contagens (
  id          text primary key,
  nome        text not null,
  data        date not null,
  status      text not null default 'aberta' check (status in ('aberta','enviada')),
  pesos       jsonb,                 -- pesos congelados ao marcar como enviada
  criado_em   timestamptz not null default now(),
  enviada_em  timestamptz,
  criado_por  uuid default auth.uid()
);
create table public.estoque_itens (
  contagem_id   text not null references public.estoque_contagens (id) on delete cascade,
  modelo        text not null,
  linhas        jsonb not null default '{}',   -- { "14": {"e":138,"x":558,"u":null,"p":20} }
  conferido     boolean not null default false,
  atualizado_em timestamptz not null default now(),
  atualizado_por uuid default auth.uid(),
  primary key (contagem_id, modelo)
);
create table public.estoque_pesos (          -- só as alterações; o original fica no catálogo
  modelo        text primary key,
  w             jsonb not null default '{}',  -- { "14": 5.9 }
  atualizado_em timestamptz not null default now(),
  atualizado_por uuid default auth.uid()
);
-- RLS: equipe autenticada lê e grava; cliente do portal bloqueada (mesmo padrão das outras tabelas)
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
```
Gravar uma célula sem pisar na edição de outra pessoa no mesmo modelo: `update ... set linhas = linhas || jsonb_build_object(aro, coalesce(linhas->aro,'{}') || patch)`
(uma função RPC `estoque_set_celula(contagem, modelo, aro, campo, valor)` resolve).

## Passos (no PC, na pasta do código-fonte do Sentinela)
1. Copiar esta pasta `estoque/` do branch `claude/estoque-aliancas`.
2. Criar a migração acima em `supabase/migrations/` e aplicar.
3. Criar `estoque.html/js/css` a partir de `estoque-aliancas.html`, trocando a camada de dados (`claude.use('db')`) por `sbFetch`.
4. Registrar `estoque.open` no background e o botão de abrir; subir a versão no `manifest.json`.
5. Build, testar com "Carregar sem compactação", e só então publicar no `main`.
6. Importar as contagens feitas no artifact: aba Contagens › Baixar backup (.json) → script de importação para as tabelas.

## Erros encontrados na planilha de Julho/2026 (corrigidos no sistema)
- 8mm Reta aro 10: caixa com 359 g e quantidade fixada em 0 (sem fórmula) → 32 alianças a menos.
- 6mm Original e 6mm Chan, aros 29/31/33: fórmula usava o peso de outro aro.
- 6mm Friso (aros 14–35) e Senhor dos Anéis preto (aros 18–35): fórmula dividia pelo peso da linha de baixo.
  Os pesos que a fórmula usava no 6mm Friso são idênticos aos do 6mm Reta — **confirmar qual é o certo**.
- 4mm Chan Pedra e 4mm Reta Pedra, aro 26: peso médio = 1 g (parece provisório).

## Aros por modelo (editável)

A lista de aros de cada modelo pode mudar (excluir um aro, como o 13,5 da 4mm Original Pedra, ou adicionar um novo com seu peso médio). Na página isso fica no mesmo documento dos pesos: `pesos/<modelo>` = `{w: {aro: peso}, rm: {aro: true}, add: {aro: número}}`. Na migração para o Supabase, `estoque_pesos` ganha duas colunas jsonb: `removidos` e `adicionados`. Contagens que já têm peso num aro excluído continuam mostrando esse aro (riscado), para nenhum total mudar.

## Excel para o Bruno

Uma aba por categoria; cada modelo é um bloco Aro | Estoque | Pedido. O Bruno digita o Pedido e o total do bloco soma por fórmula. A aba Resumo puxa o total de pedido de cada bloco. Por último vem "Detalhe da pesagem", para conferência.
