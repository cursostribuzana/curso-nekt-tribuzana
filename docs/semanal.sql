-- =====================================================================
-- Relatório SEMANAL Tribuzana: todas as variáveis de texto
-- Semana = segunda a domingo. Retorna (variavel, valor) já formatado em pt-BR.
-- Troque somente os 2 parâmetros do bloco "p": cliente_id e a segunda-feira da semana.
-- s0 = semana do relatório; s1, s2, s3 = as 3 semanas anteriores.
-- =====================================================================
with p as (
  select 'conexorama'::text as cliente_id,
         date '2026-10-19'  as ini            -- segunda-feira da semana do relatório
),
d as (  -- garante segunda-feira, mesmo se vier outra data da semana
  select cliente_id, date_trunc('week', ini)::date as ini, date_trunc('week', ini)::date + 6 as fim from p
),
periodos as (
  select 's'||k as per, k, (d.ini - 7*k) as i, (d.ini - 7*k + 6) as f
  from d cross join generate_series(0,3) k
),
-- ---------- Mídia paga ----------
prefixos as (select * from (values ('gads','google_ads'),('meta','meta_ads'),('total',null)) t(pref, plataforma)),
ads as (
  select pe.per, pr.pref,
         sum(a.investimento) inv, sum(a.impressoes) imp, sum(a.cliques) cli, sum(a.conversoes) conv
  from periodos pe
  cross join prefixos pr
  cross join d
  left join ads_campanhas_diario a
         on a.cliente_id = d.cliente_id
        and a.data::date between pe.i and pe.f
        and (pr.plataforma is null or a.plataforma = pr.plataforma)
  group by pe.per, pr.pref
),
-- ---------- Site (GA4) ----------
site as (
  select pe.per,
         sum(g.sessoes) ses, sum(g.novos_usuarios) nov, sum(g.visualizacoes) vis,
         sum(g.sessoes_engajadas) eng, sum(g.duracao_total_seg) dur
  from periodos pe cross join d
  left join ga4_visao_geral g on g.cliente_id = d.cliente_id and g.data::date between pe.i and pe.f
  group by pe.per
),
-- ---------- Orgânico (Search Console) ----------
org as (
  select pe.per,
         sum(s.cliques) cli, sum(s.impressoes) imp, sum(s.posicao_x_impressoes) pxi
  from periodos pe cross join d
  left join gsc_diario s on s.cliente_id = d.cliente_id and s.data::date between pe.i and pe.f
  group by pe.per
),
-- ---------- Métricas em formato longo ----------
m as (
  select per, pref||'_'||k nome, v, fmt from ads cross join lateral (values
    ('investimento', inv, 'brl'), ('impressoes', imp, 'int'), ('cliques', cli, 'int'),
    ('conversoes', conv, 'int'), ('ctr', cli/nullif(imp,0), 'pct'), ('cpc', inv/nullif(cli,0), 'brl'),
    ('cpm', inv*1000/nullif(imp,0), 'brl'), ('cpa', inv/nullif(conv,0), 'brl')) t(k, v, fmt)
  union all
  select per, 'site_'||k, v, fmt from site cross join lateral (values
    ('sessoes', ses, 'int'), ('novos_usuarios', nov, 'int'), ('visualizacoes', vis, 'int'),
    ('taxa_engajamento', eng/nullif(ses,0), 'pct'), ('duracao_media', dur/nullif(ses,0), 'dur')) t(k, v, fmt)
  union all
  select per, 'org_'||k, v, fmt from org cross join lateral (values
    ('cliques', cli, 'int'), ('impressoes', imp, 'int'), ('ctr', cli/nullif(imp,0), 'pct'),
    ('posicao', pxi/nullif(imp,0), 'pos')) t(k, v, fmt)
),
-- semana atual (s0) contra a anterior (s1)
cmp as (
  select a.nome, a.fmt, a.v atual, b.v anterior
  from m a join m b on b.nome = a.nome and b.per = 's1'
  where a.per = 's0'
),
-- ---------- Saída ----------
mes as (select array['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'] a),
saida as (
  select 'cliente_nome' variavel,
         coalesce((select max(cliente_nome) from ads_clientes c where c.cliente_id = d.cliente_id), d.cliente_id) txt,
         null::text fmt, null::numeric v, null::numeric ant from d
  union all select 'semana_label',
         to_char(ini,'DD')
         ||case when extract(month from ini) <> extract(month from fim)
                then ' '||(select a[extract(month from ini)::int] from mes) else '' end
         ||' a '||to_char(fim,'DD')||' '||(select a[extract(month from fim)::int] from mes)
         ||' '||extract(year from fim)::int, null, null, null from d
  union all select 'semana_inicio', to_char(ini,'DD/MM/YYYY'), null, null, null from d
  union all select 'semana_fim',    to_char(fim,'DD/MM/YYYY'), null, null, null from d
  union all select 'data_geracao',  to_char((now() at time zone 'America/Sao_Paulo')::date,'DD/MM/YYYY'), null, null, null
  -- semana atual + variação contra a semana anterior
  union all select nome, null, fmt, atual, null from cmp
  union all select nome||'_var', null, 'var_'||fmt, atual, anterior from cmp
  -- comparativo de 4 semanas (s0..s3)
  union all select per||'_label', to_char(i,'DD/MM')||'–'||to_char(f,'DD/MM'), null, null, null from periodos
  union all select m.per||'_'||c.curto, null, m.fmt, m.v, null
    from m join (values ('total_investimento','investimento'), ('total_conversoes','conversoes'),
                        ('total_cpa','cpa'), ('total_cliques','cliques'), ('total_ctr','ctr'),
                        ('site_sessoes','sessoes'), ('org_cliques','org_cliques')) c(nome, curto)
      on c.nome = m.nome
)
select variavel,
  case
    when fmt is null then txt
    when fmt like 'var_%' then
      case when v is null or ant is null or (fmt <> 'var_pos' and ant = 0) then '—'
           when fmt = 'var_pos' and round(v-ant,1) = 0 then '= 0,0'
           when fmt = 'var_pos' then
             case when v > ant then '▲ ' else '▼ ' end
             || translate(to_char(abs(v-ant),'FM9990.0'),'.',',')
           when round(abs(v/ant-1)*100,1) = 0 then '= 0,0%'
           else case when v > ant then '▲ ' else '▼ ' end
             || translate(to_char(abs(v/ant-1)*100,'FM999990.0'),'.',',')||'%'
      end
    when v is null then '—'
    when fmt = 'brl' then 'R$ '||translate(to_char(v,'FM999,999,999,990.00'),',.','.,')
    when fmt = 'int' then translate(to_char(round(v),'FM999,999,999,990'),',','.')
    when fmt = 'pct' then translate(to_char(v*100,'FM990.0'),'.',',')||'%'
    when fmt = 'pos' then translate(to_char(v,'FM9990.0'),'.',',')
    when fmt = 'dur' then to_char(make_interval(secs => round(v)),'MI:SS')
  end as valor
from saida
order by variavel;
