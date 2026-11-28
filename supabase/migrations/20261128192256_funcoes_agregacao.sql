-- =====================================================================
-- 05 · Funções de agregação (security invoker: respeitam a RLS)
-- Devolvem somas; as taxas (CTR, CPC, CPM, CPA, posição) são calculadas
-- no app a partir das somas do período.
-- "Carga mais recente": a Nekt nunca apaga linhas antigas, então só valem
-- as linhas com o maior atualizado_em da tabela.
-- =====================================================================

-- Meta Ads só traz a ação "lead" hoje, que vale para campanhas de lead e de
-- cadastro; os outros tipos aparecem como "—".
create function privado.conversao_disponivel(p_plataforma text, p_tipo text)
returns boolean
language sql immutable set search_path = ''
as $$ select p_plataforma <> 'meta_ads' or coalesce(p_tipo, 'lead') in ('lead', 'cadastro') $$;
revoke execute on function privado.conversao_disponivel(text, text) from public;
grant execute on function privado.conversao_disponivel(text, text) to authenticated;

-- Pago: mídia cpc/paid ou plataforma de anúncio identificada. Orgânico: mídia organic.
create function privado.grupo_trafego(p_midia text, p_plataforma_origem text)
returns text
language sql immutable set search_path = ''
as $$
  select case
    when lower(p_midia) in ('cpc', 'paid') or p_plataforma_origem in ('Google Ads', 'Meta Ads') then 'pago'
    when lower(p_midia) = 'organic' then 'organico'
    else 'outros'
  end
$$;
revoke execute on function privado.grupo_trafego(text, text) from public;
grant execute on function privado.grupo_trafego(text, text) to authenticated;

-- ===================== Mídia paga =====================

create function public.ads_resumo(
  p_inicio date, p_fim date, p_cliente text default null, p_plataforma text default null)
returns table (cliente_id text, plataforma text, tipo_conversao text, contagem_disponivel boolean,
               investimento numeric, impressoes numeric, cliques numeric, conversoes numeric,
               campanhas bigint)
language sql stable security invoker set search_path = ''
as $$
  select a.cliente_id, a.plataforma,
         coalesce(cc.tipo_conversao, 'nao_classificado'),
         privado.conversao_disponivel(a.plataforma, cc.tipo_conversao),
         sum(a.investimento), sum(a.impressoes), sum(a.cliques), sum(a.conversoes),
         count(distinct a.campanha_id)
  from public.ads_campanhas_diario a
  left join public.campanhas_config cc
    on cc.cliente_id = a.cliente_id and cc.plataforma = a.plataforma and cc.campanha_id = a.campanha_id
  where a.data >= p_inicio and a.data < p_fim + 1
    and (p_cliente is null or a.cliente_id = p_cliente)
    and (p_plataforma is null or a.plataforma = p_plataforma)
    and a.atualizado_em = (select max(x.atualizado_em) from public.ads_campanhas_diario x)
  group by a.cliente_id, a.plataforma, cc.tipo_conversao
  order by 1, 2, 3
$$;

create function public.ads_diario(
  p_inicio date, p_fim date, p_cliente text, p_plataforma text default null)
returns table (data date, plataforma text, tipo_conversao text, contagem_disponivel boolean,
               investimento numeric, impressoes numeric, cliques numeric, conversoes numeric)
language sql stable security invoker set search_path = ''
as $$
  select a.data::date, a.plataforma,
         coalesce(cc.tipo_conversao, 'nao_classificado'),
         privado.conversao_disponivel(a.plataforma, cc.tipo_conversao),
         sum(a.investimento), sum(a.impressoes), sum(a.cliques), sum(a.conversoes)
  from public.ads_campanhas_diario a
  left join public.campanhas_config cc
    on cc.cliente_id = a.cliente_id and cc.plataforma = a.plataforma and cc.campanha_id = a.campanha_id
  where a.cliente_id = p_cliente
    and a.data >= p_inicio and a.data < p_fim + 1
    and (p_plataforma is null or a.plataforma = p_plataforma)
    and a.atualizado_em = (select max(x.atualizado_em) from public.ads_campanhas_diario x)
  group by a.data::date, a.plataforma, cc.tipo_conversao
  order by 1, 2, 3
$$;

create function public.ads_campanhas(
  p_inicio date, p_fim date, p_cliente text, p_plataforma text default null)
returns table (campanha_id text, plataforma text, campanha_nome text, campanha_status text,
               tipo_conversao text, contagem_disponivel boolean,
               investimento numeric, impressoes numeric, cliques numeric, conversoes numeric)
language sql stable security invoker set search_path = ''
as $$
  select a.campanha_id, a.plataforma,
         (array_agg(a.campanha_nome order by a.data desc))[1],
         (array_agg(a.campanha_status order by a.data desc))[1],
         coalesce(cc.tipo_conversao, 'nao_classificado'),
         privado.conversao_disponivel(a.plataforma, cc.tipo_conversao),
         sum(a.investimento), sum(a.impressoes), sum(a.cliques), sum(a.conversoes)
  from public.ads_campanhas_diario a
  left join public.campanhas_config cc
    on cc.cliente_id = a.cliente_id and cc.plataforma = a.plataforma and cc.campanha_id = a.campanha_id
  where a.cliente_id = p_cliente
    and a.data >= p_inicio and a.data < p_fim + 1
    and (p_plataforma is null or a.plataforma = p_plataforma)
    and a.atualizado_em = (select max(x.atualizado_em) from public.ads_campanhas_diario x)
  group by a.campanha_id, a.plataforma, cc.tipo_conversao
  order by sum(a.investimento) desc, 1
$$;

create function public.ads_dia_semana(
  p_inicio date, p_fim date, p_cliente text, p_plataforma text default null)
returns table (dia_semana integer, plataforma text, tipo_conversao text, contagem_disponivel boolean,
               investimento numeric, impressoes numeric, cliques numeric, conversoes numeric)
language sql stable security invoker set search_path = ''
as $$
  select extract(isodow from d.data)::integer, d.plataforma, d.tipo_conversao, d.contagem_disponivel,
         sum(d.investimento), sum(d.impressoes), sum(d.cliques), sum(d.conversoes)
  from public.ads_diario(p_inicio, p_fim, p_cliente, p_plataforma) d
  group by 1, 2, 3, 4
  order by 1, 2, 3
$$;

-- Tela de classificação: todas as campanhas do cliente, de qualquer período.
create function public.campanhas_para_classificar(p_cliente text)
returns table (campanha_id text, plataforma text, campanha_nome text, campanha_status text,
               primeira_data date, ultima_data date, investimento numeric, tipo_conversao text)
language sql stable security invoker set search_path = ''
as $$
  select a.campanha_id, a.plataforma,
         (array_agg(a.campanha_nome order by a.data desc))[1],
         (array_agg(a.campanha_status order by a.data desc))[1],
         min(a.data)::date, max(a.data)::date, sum(a.investimento),
         cc.tipo_conversao
  from public.ads_campanhas_diario a
  left join public.campanhas_config cc
    on cc.cliente_id = a.cliente_id and cc.plataforma = a.plataforma and cc.campanha_id = a.campanha_id
  where a.cliente_id = p_cliente
    and a.atualizado_em = (select max(x.atualizado_em) from public.ads_campanhas_diario x)
  group by a.campanha_id, a.plataforma, cc.tipo_conversao
  order by max(a.data) desc, 3
$$;

-- ===================== Verbas e metas =====================

-- Verba proporcional: soma, dia a dia, verba mensal vigente ÷ dias do mês.
create function public.verba_periodo(p_inicio date, p_fim date, p_cliente text default null)
returns table (cliente_id text, plataforma text, verba_periodo numeric,
               dias_sem_verba integer, verba_mensal_final numeric)
language sql stable security invoker set search_path = ''
as $$
  with dias as (
    select g::date as dia,
           extract(day from date_trunc('month', g) + interval '1 month - 1 day')::numeric as dias_mes
    from generate_series(p_inicio::timestamp, p_fim::timestamp, interval '1 day') as g
  ),
  pares as (
    select a.cliente_id, a.plataforma from public.ads_clientes a
    union
    select v.cliente_id, v.plataforma from public.clientes_verbas v
  )
  select p.cliente_id, p.plataforma,
         sum(v.verba_mensal / d.dias_mes),
         (count(*) filter (where v.verba_mensal is null))::integer,
         (select f.verba_mensal from public.clientes_verbas f
          where f.cliente_id = p.cliente_id and f.plataforma = p.plataforma and f.vigente_desde <= p_fim
          order by f.vigente_desde desc limit 1)
  from pares p
  cross join dias d
  left join lateral (
    select x.verba_mensal from public.clientes_verbas x
    where x.cliente_id = p.cliente_id and x.plataforma = p.plataforma and x.vigente_desde <= d.dia
    order by x.vigente_desde desc limit 1
  ) v on true
  where p_cliente is null or p.cliente_id = p_cliente
  group by p.cliente_id, p.plataforma
  order by 1, 2
$$;

-- Meta de CPC e CTR vigente na data final do período.
create function public.metas_periodo(p_fim date, p_cliente text default null)
returns table (cliente_id text, plataforma text, cpc_meta numeric, ctr_meta numeric)
language sql stable security invoker set search_path = ''
as $$
  select distinct on (m.cliente_id, m.plataforma)
         m.cliente_id, m.plataforma, m.cpc_meta, m.ctr_meta
  from public.clientes_metas m
  where m.vigente_desde <= p_fim
    and (p_cliente is null or m.cliente_id = p_cliente)
  order by m.cliente_id, m.plataforma, m.vigente_desde desc
$$;

-- Meta de CPA e conversões vigente na data final; conversões rateadas pelos dias.
create function public.metas_conversao_periodo(p_inicio date, p_fim date, p_cliente text default null)
returns table (cliente_id text, plataforma text, tipo_conversao text, cpa_meta numeric,
               conversoes_meta_mensal numeric, conversoes_meta_periodo numeric)
language sql stable security invoker set search_path = ''
as $$
  with fator as (
    select sum(1 / extract(day from date_trunc('month', g) + interval '1 month - 1 day')::numeric) as f
    from generate_series(p_inicio::timestamp, p_fim::timestamp, interval '1 day') as g
  ),
  vigente as (
    select distinct on (m.cliente_id, m.plataforma, m.tipo_conversao) m.*
    from public.clientes_metas_conversao m
    where m.vigente_desde <= p_fim
      and (p_cliente is null or m.cliente_id = p_cliente)
    order by m.cliente_id, m.plataforma, m.tipo_conversao, m.vigente_desde desc
  )
  select v.cliente_id, v.plataforma, v.tipo_conversao, v.cpa_meta, v.conversoes_meta,
         v.conversoes_meta * fator.f
  from vigente v cross join fator
  order by 1, 2, 3
$$;

-- ===================== Atualização dos dados =====================

-- O atraso é medido pela data da última carga: se ela rodou hoje, os dados vão
-- até ontem e dia sem linha vale zero. atualizado_em é gravado pela Nekt em UTC.
create function public.frescor_dados(p_cliente text default null)
returns table (cliente_id text, fonte text, ultima_data date, ultima_carga timestamptz)
language sql stable security invoker set search_path = ''
as $$
  select a.cliente_id, a.plataforma, max(a.data)::date, max(a.atualizado_em) at time zone 'UTC'
  from public.ads_campanhas_diario a
  where (p_cliente is null or a.cliente_id = p_cliente)
    and a.atualizado_em = (select max(x.atualizado_em) from public.ads_campanhas_diario x)
  group by a.cliente_id, a.plataforma
  union all
  select g.cliente_id, 'ga4', max(g.data)::date, max(g.atualizado_em) at time zone 'UTC'
  from public.ga4_visao_geral g
  where (p_cliente is null or g.cliente_id = p_cliente)
    and g.atualizado_em = (select max(x.atualizado_em) from public.ga4_visao_geral x)
  group by g.cliente_id
  union all
  select s.cliente_id, 'search_console', max(s.data)::date, max(s.atualizado_em) at time zone 'UTC'
  from public.gsc_diario s
  where (p_cliente is null or s.cliente_id = p_cliente)
    and s.atualizado_em = (select max(x.atualizado_em) from public.gsc_diario x)
  group by s.cliente_id
  order by 1, 2
$$;

-- ===================== Site (GA4) =====================

create function public.site_diario(p_inicio date, p_fim date, p_cliente text)
returns table (data date, sessoes numeric, novos_usuarios numeric, visualizacoes numeric,
               sessoes_engajadas numeric, duracao_total_seg numeric)
language sql stable security invoker set search_path = ''
as $$
  select g.data::date, sum(g.sessoes), sum(g.novos_usuarios), sum(g.visualizacoes),
         sum(g.sessoes_engajadas), sum(g.duracao_total_seg)
  from public.ga4_visao_geral g
  where g.cliente_id = p_cliente and g.data >= p_inicio and g.data < p_fim + 1
    and g.atualizado_em = (select max(x.atualizado_em) from public.ga4_visao_geral x)
  group by g.data::date
  order by 1
$$;

create function public.site_resumo(p_inicio date, p_fim date, p_cliente text)
returns table (sessoes numeric, novos_usuarios numeric, visualizacoes numeric,
               sessoes_engajadas numeric, duracao_total_seg numeric)
language sql stable security invoker set search_path = ''
as $$
  select sum(d.sessoes), sum(d.novos_usuarios), sum(d.visualizacoes),
         sum(d.sessoes_engajadas), sum(d.duracao_total_seg)
  from public.site_diario(p_inicio, p_fim, p_cliente) d
$$;

create function public.site_origens(p_inicio date, p_fim date, p_cliente text, p_limite integer default 10)
returns table (origem_midia text, sessoes numeric, sessoes_engajadas numeric)
language sql stable security invoker set search_path = ''
as $$
  select coalesce(nullif(o.origem, ''), '(direto)') || ' / ' || coalesce(nullif(o.midia, ''), '(nenhuma)'),
         sum(o.sessoes), sum(o.sessoes_engajadas)
  from public.ga4_origem_trafego o
  where o.cliente_id = p_cliente and o.data >= p_inicio and o.data < p_fim + 1
    and o.atualizado_em = (select max(x.atualizado_em) from public.ga4_origem_trafego x)
  group by 1
  order by 2 desc, 1
  limit p_limite
$$;

-- Evolução diária por grupo (pago, orgânico, outros).
create function public.site_pago_organico(p_inicio date, p_fim date, p_cliente text)
returns table (data date, grupo text, sessoes numeric)
language sql stable security invoker set search_path = ''
as $$
  select o.data::date, privado.grupo_trafego(o.midia, o.plataforma_origem), sum(o.sessoes)
  from public.ga4_origem_trafego o
  where o.cliente_id = p_cliente and o.data >= p_inicio and o.data < p_fim + 1
    and o.atualizado_em = (select max(x.atualizado_em) from public.ga4_origem_trafego x)
  group by 1, 2
  order by 1, 2
$$;

-- Todas as origens e mídias que existirem no período, dentro de cada grupo.
create function public.site_origens_por_grupo(p_inicio date, p_fim date, p_cliente text)
returns table (grupo text, origem text, midia text, sessoes numeric, sessoes_engajadas numeric)
language sql stable security invoker set search_path = ''
as $$
  select privado.grupo_trafego(o.midia, o.plataforma_origem),
         coalesce(nullif(o.origem, ''), '(direto)'),
         coalesce(nullif(o.midia, ''), '(nenhuma)'),
         sum(o.sessoes), sum(o.sessoes_engajadas)
  from public.ga4_origem_trafego o
  where o.cliente_id = p_cliente and o.data >= p_inicio and o.data < p_fim + 1
    and o.atualizado_em = (select max(x.atualizado_em) from public.ga4_origem_trafego x)
  group by 1, 2, 3
  order by 1, 4 desc, 2, 3
$$;

create function public.site_landing_pages(p_inicio date, p_fim date, p_cliente text, p_limite integer default 20)
returns table (landing_page text, sessoes numeric, novos_usuarios numeric,
               eventos_chave numeric, sessoes_engajadas numeric)
language sql stable security invoker set search_path = ''
as $$
  select l.landing_page, sum(l.sessoes), sum(l.novos_usuarios), sum(l.eventos_chave), sum(l.sessoes_engajadas)
  from public.ga4_landing_pages l
  where l.cliente_id = p_cliente and l.data >= p_inicio and l.data < p_fim + 1
    and l.atualizado_em = (select max(x.atualizado_em) from public.ga4_landing_pages x)
  group by l.landing_page
  order by 2 desc, 1
  limit p_limite
$$;

create function public.site_dispositivos(p_inicio date, p_fim date, p_cliente text)
returns table (categoria text, sessoes numeric, sessoes_engajadas numeric, duracao_total_seg numeric)
language sql stable security invoker set search_path = ''
as $$
  select d.categoria, sum(d.sessoes), sum(d.sessoes_engajadas), sum(d.duracao_total_seg)
  from public.ga4_dispositivos d
  where d.cliente_id = p_cliente and d.data >= p_inicio and d.data < p_fim + 1
    and d.atualizado_em = (select max(x.atualizado_em) from public.ga4_dispositivos x)
  group by d.categoria
  order by 2 desc, 1
$$;

create function public.site_cidades(p_inicio date, p_fim date, p_cliente text, p_limite integer default 20)
returns table (cidade text, regiao text, pais text, sessoes numeric, novos_usuarios numeric)
language sql stable security invoker set search_path = ''
as $$
  select l.cidade, l.regiao, l.pais, sum(l.sessoes), sum(l.novos_usuarios)
  from public.ga4_localizacao l
  where l.cliente_id = p_cliente and l.data >= p_inicio and l.data < p_fim + 1
    and l.atualizado_em = (select max(x.atualizado_em) from public.ga4_localizacao x)
  group by l.cidade, l.regiao, l.pais
  order by 4 desc, 1
  limit p_limite
$$;

-- ===================== Busca orgânica (Search Console) =====================

create function public.busca_diario(p_inicio date, p_fim date, p_cliente text)
returns table (data date, cliques numeric, impressoes numeric, posicao_x_impressoes numeric)
language sql stable security invoker set search_path = ''
as $$
  select s.data::date, sum(s.cliques), sum(s.impressoes), sum(s.posicao_x_impressoes)
  from public.gsc_diario s
  where s.cliente_id = p_cliente and s.data >= p_inicio and s.data < p_fim + 1
    and s.atualizado_em = (select max(x.atualizado_em) from public.gsc_diario x)
  group by s.data::date
  order by 1
$$;

create function public.busca_resumo(p_inicio date, p_fim date, p_cliente text)
returns table (cliques numeric, impressoes numeric, posicao_x_impressoes numeric)
language sql stable security invoker set search_path = ''
as $$
  select sum(d.cliques), sum(d.impressoes), sum(d.posicao_x_impressoes)
  from public.busca_diario(p_inicio, p_fim, p_cliente) d
$$;

create function public.busca_consultas(
  p_inicio date, p_fim date, p_cliente text, p_filtro text default null, p_limite integer default 50)
returns table (consulta text, cliques numeric, impressoes numeric, posicao_x_impressoes numeric)
language sql stable security invoker set search_path = ''
as $$
  select c.consulta, sum(c.cliques), sum(c.impressoes), sum(c.posicao_x_impressoes)
  from public.gsc_consultas c
  where c.cliente_id = p_cliente and c.data >= p_inicio and c.data < p_fim + 1
    and (p_filtro is null or strpos(lower(c.consulta), lower(p_filtro)) > 0)
    and c.atualizado_em = (select max(x.atualizado_em) from public.gsc_consultas x)
  group by c.consulta
  order by 2 desc, 3 desc, 1
  limit p_limite
$$;

create function public.busca_paginas(
  p_inicio date, p_fim date, p_cliente text, p_filtro text default null, p_limite integer default 50)
returns table (pagina text, cliques numeric, impressoes numeric, posicao_x_impressoes numeric)
language sql stable security invoker set search_path = ''
as $$
  select p.pagina, sum(p.cliques), sum(p.impressoes), sum(p.posicao_x_impressoes)
  from public.gsc_paginas p
  where p.cliente_id = p_cliente and p.data >= p_inicio and p.data < p_fim + 1
    and (p_filtro is null or strpos(lower(p.pagina), lower(p_filtro)) > 0)
    and p.atualizado_em = (select max(x.atualizado_em) from public.gsc_paginas x)
  group by p.pagina
  order by 2 desc, 3 desc, 1
  limit p_limite
$$;

create function public.busca_dispositivos(p_inicio date, p_fim date, p_cliente text)
returns table (dispositivo text, cliques numeric, impressoes numeric, posicao_x_impressoes numeric)
language sql stable security invoker set search_path = ''
as $$
  select d.dispositivo, sum(d.cliques), sum(d.impressoes), sum(d.posicao_x_impressoes)
  from public.gsc_dispositivos d
  where d.cliente_id = p_cliente and d.data >= p_inicio and d.data < p_fim + 1
    and d.atualizado_em = (select max(x.atualizado_em) from public.gsc_dispositivos x)
  group by d.dispositivo
  order by 2 desc, 1
$$;

create function public.busca_paises(p_inicio date, p_fim date, p_cliente text, p_limite integer default 20)
returns table (pais_codigo text, cliques numeric, impressoes numeric, posicao_x_impressoes numeric)
language sql stable security invoker set search_path = ''
as $$
  select p.pais_codigo, sum(p.cliques), sum(p.impressoes), sum(p.posicao_x_impressoes)
  from public.gsc_paises p
  where p.cliente_id = p_cliente and p.data >= p_inicio and p.data < p_fim + 1
    and p.atualizado_em = (select max(x.atualizado_em) from public.gsc_paises x)
  group by p.pais_codigo
  order by 2 desc, 3 desc, 1
  limit p_limite
$$;

-- ===================== Permissões =====================
-- Só usuários logados chamam as funções; a RLS decide o que cada um vê.
do $$
declare f regprocedure;
begin
  for f in
    select p.oid::regprocedure
    from pg_catalog.pg_proc p
    where p.pronamespace = 'public'::regnamespace
      and p.proname = any (array[
        'ads_resumo', 'ads_diario', 'ads_campanhas', 'ads_dia_semana', 'campanhas_para_classificar',
        'verba_periodo', 'metas_periodo', 'metas_conversao_periodo', 'frescor_dados',
        'site_diario', 'site_resumo', 'site_origens', 'site_pago_organico', 'site_origens_por_grupo',
        'site_landing_pages', 'site_dispositivos', 'site_cidades',
        'busca_diario', 'busca_resumo', 'busca_consultas', 'busca_paginas', 'busca_dispositivos',
        'busca_paises'])
  loop
    execute format('revoke execute on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end
$$;
