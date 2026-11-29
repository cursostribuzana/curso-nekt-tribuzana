-- =====================================================================
-- Criativos do Meta Ads: desempenho por anúncio no período.
-- Mesmas regras das demais funções de agregação: security invoker (a RLS
-- decide o que cada um vê), só a carga mais recente e apenas somas; as
-- taxas são calculadas no app.
-- Depende das tabelas ads_criativos* (migração criar_tabelas_criativos_meta).
-- =====================================================================

create index if not exists ads_criativos_diario_atualizado_idx
  on public.ads_criativos_diario (atualizado_em);

create function public.ads_criativos_desempenho(p_inicio date, p_fim date, p_cliente text)
returns table (
  anuncio_id text, anuncio_nome text, campanha_id text, campanha_nome text, conjunto_nome text,
  tipo_conversao text, contagem_disponivel boolean,
  investimento numeric, impressoes numeric, cliques numeric, conversoes numeric, engajamento numeric,
  video_reproducoes numeric, video_thruplay numeric,
  video_p25 numeric, video_p50 numeric, video_p75 numeric, video_p100 numeric,
  dias_com_entrega bigint,
  ranking_qualidade text, ranking_engajamento text, ranking_conversao text)
language sql stable security invoker set search_path = ''
as $$
  select a.anuncio_id,
         (array_agg(a.anuncio_nome order by a.data desc))[1],
         a.campanha_id,
         (array_agg(a.campanha_nome order by a.data desc))[1],
         (array_agg(a.conjunto_nome order by a.data desc))[1],
         coalesce(cc.tipo_conversao, 'nao_classificado'),
         privado.conversao_disponivel(a.plataforma, cc.tipo_conversao),
         sum(a.investimento), sum(a.impressoes), sum(a.cliques), sum(a.conversoes),
         sum(a.engajamento_post),
         sum(a.video_reproducoes), sum(a.video_thruplay),
         sum(a.video_p25), sum(a.video_p50), sum(a.video_p75), sum(a.video_p100),
         count(*) filter (where a.impressoes > 0),
         -- a avaliação do Meta vale a última informada no período
         (array_agg(a.ranking_qualidade order by a.data desc)
            filter (where a.ranking_qualidade <> 'UNKNOWN'))[1],
         (array_agg(a.ranking_engajamento order by a.data desc)
            filter (where a.ranking_engajamento <> 'UNKNOWN'))[1],
         (array_agg(a.ranking_conversao order by a.data desc)
            filter (where a.ranking_conversao <> 'UNKNOWN'))[1]
  from public.ads_criativos_diario a
  left join public.campanhas_config cc
    on cc.cliente_id = a.cliente_id and cc.plataforma = a.plataforma and cc.campanha_id = a.campanha_id
  where a.cliente_id = p_cliente
    and a.data >= p_inicio and a.data < p_fim + 1
    and a.atualizado_em = (select max(x.atualizado_em) from public.ads_criativos_diario x)
  group by a.anuncio_id, a.campanha_id, a.plataforma, cc.tipo_conversao
  order by sum(a.investimento) desc, 1
$$;

revoke execute on function public.ads_criativos_desempenho(date, date, text) from public, anon;
grant execute on function public.ads_criativos_desempenho(date, date, text) to authenticated;

-- A verificação de saúde passa a cobrir as tabelas de criativos da Nekt.
create or replace function public.saude_acesso()
returns table (tabela text, rls_ligada boolean, tem_politica boolean, tem_leitura boolean)
language sql stable security invoker set search_path = ''
as $$
  select t.nome,
         coalesce(c.relrowsecurity, false),
         exists (select 1 from pg_catalog.pg_policies p
                 where p.schemaname = 'public' and p.tablename = t.nome
                   and p.policyname = 'dashboard_leitura'),
         coalesce(pg_catalog.has_table_privilege('authenticated', c.oid, 'select'), false)
  from unnest(array[
    'ads_clientes', 'ads_campanhas_diario', 'ads_criativos', 'ads_criativos_diario',
    'ga4_visao_geral', 'ga4_origem_trafego', 'ga4_campanhas', 'ga4_landing_pages', 'ga4_paginas',
    'ga4_eventos', 'ga4_dispositivos', 'ga4_localizacao', 'ga4_cliques_saida',
    'gsc_diario', 'gsc_consultas', 'gsc_paginas', 'gsc_dispositivos', 'gsc_paises'
  ]) as t(nome)
  left join pg_catalog.pg_class c
    on c.relname = t.nome and c.relnamespace = 'public'::regnamespace
  where (select privado.eh_equipe())
  order by 1
$$;
