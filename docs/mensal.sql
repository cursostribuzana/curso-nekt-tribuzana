-- =====================================================================
-- Relatório MENSAL Tribuzana: todas as variáveis de texto
-- Retorna uma linha por variável: (variavel, valor) já formatado em pt-BR.
-- Troque somente os 2 parâmetros do bloco "p": cliente_id e o 1º dia do mês.
-- =====================================================================
with p as (
  select 'conexorama'::text as cliente_id,
         date '2026-10-01'  as ini            -- 1º dia do mês do relatório
),
d as (
  select cliente_id, ini,
         (ini + interval '1 month - 1 day')::date  as fim,
         (ini - interval '1 month')::date          as ini_ant,
         (ini - interval '1 day')::date            as fim_ant
  from (select cliente_id, date_trunc('month', ini)::date as ini from p) p  -- garante o dia 1
),
periodos as (
  select 'atual' as per, ini as i, fim as f from d
  union all select 'anterior', ini_ant, fim_ant from d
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
-- ---------- Métricas em formato longo (nome, valor, formato) ----------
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
cmp as (
  select a.nome, a.fmt, a.v atual, b.v anterior
  from m a join m b on b.nome = a.nome and b.per = 'anterior'
  where a.per = 'atual'
),
-- participação no investimento
part as (
  select g.pref||'_participacao' nome, g.inv/nullif(t.inv,0) v
  from ads g join ads t on t.per = g.per and t.pref = 'total'
  where g.per = 'atual' and g.pref in ('gads','meta')
),
-- ---------- Rankings (Top N) ----------
slots as (select generate_series(1,5) n),
canais as (
  select row_number() over (order by sum(o.sessoes) desc) n,
         coalesce(nullif(o.origem,''),'(direto)')||' / '||coalesce(nullif(o.midia,''),'(nenhuma)') nome,
         sum(o.sessoes) ses, sum(o.sessoes_engajadas)/nullif(sum(o.sessoes),0) eng
  from ga4_origem_trafego o, d
  where o.cliente_id = d.cliente_id and o.data::date between d.ini and d.fim
  group by 2
),
consultas as (
  select row_number() over (order by sum(c.cliques) desc, sum(c.impressoes) desc) n,
         c.consulta nome, sum(c.cliques) cli, sum(c.impressoes) imp,
         sum(c.posicao_x_impressoes)/nullif(sum(c.impressoes),0) pos
  from gsc_consultas c, d
  where c.cliente_id = d.cliente_id and c.data::date between d.ini and d.fim
  group by c.consulta
),
campanhas as (
  select row_number() over (order by sum(a.conversoes) desc, sum(a.investimento) desc) n,
         a.campanha_nome nome,
         case a.plataforma when 'google_ads' then 'Google Ads' else 'Meta Ads' end plat,
         sum(a.investimento) inv, sum(a.conversoes) conv, sum(a.cliques) cli, sum(a.impressoes) imp
  from ads_campanhas_diario a, d
  where a.cliente_id = d.cliente_id and a.data::date between d.ini and d.fim
  group by a.campanha_nome, a.plataforma
  having sum(a.investimento) > 0
),
-- ---------- Saída: (variavel, valor) ----------
saida as (
  -- cabeçalho
  select 'cliente_nome' variavel,
         coalesce((select max(cliente_nome) from ads_clientes c where c.cliente_id = d.cliente_id), d.cliente_id) txt,
         null::text fmt, null::numeric v, null::numeric ant from d
  union all select 'periodo_label',
         (array['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'])[extract(month from ini)::int]
         ||' de '||extract(year from ini)::int, null, null, null from d
  union all select 'periodo_anterior_label',
         (array['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'])[extract(month from ini_ant)::int]
         ||' de '||extract(year from ini_ant)::int, null, null, null from d
  union all select 'periodo_inicio', to_char(ini,'DD/MM/YYYY'), null, null, null from d
  union all select 'periodo_fim',    to_char(fim,'DD/MM/YYYY'), null, null, null from d
  union all select 'data_geracao',   to_char((now() at time zone 'America/Sao_Paulo')::date,'DD/MM/YYYY'), null, null, null
  -- métricas + variação
  union all select nome, null, fmt, atual, null from cmp
  union all select nome||'_var', null, 'var_'||fmt, atual, anterior from cmp
  union all select nome, null, 'pct', v, null from part
  -- top 5 canais do site
  union all select 'canal_'||s.n||'_nome', coalesce(c.nome,'—'), null, null, null from slots s left join canais c using (n)
  union all select 'canal_'||s.n||'_sessoes', null, 'int', c.ses, null from slots s left join canais c using (n)
  union all select 'canal_'||s.n||'_engajamento', null, 'pct', c.eng, null from slots s left join canais c using (n)
  -- top 5 consultas orgânicas
  union all select 'consulta_'||s.n||'_termo', coalesce(c.nome,'—'), null, null, null from slots s left join consultas c using (n)
  union all select 'consulta_'||s.n||'_cliques', null, 'int', c.cli, null from slots s left join consultas c using (n)
  union all select 'consulta_'||s.n||'_impressoes', null, 'int', c.imp, null from slots s left join consultas c using (n)
  union all select 'consulta_'||s.n||'_posicao', null, 'pos', c.pos, null from slots s left join consultas c using (n)
  -- top 3 campanhas
  union all select 'campanha_'||s.n||'_nome', coalesce(c.nome,'—'), null, null, null from slots s left join campanhas c using (n) where s.n <= 3
  union all select 'campanha_'||s.n||'_plataforma', coalesce(c.plat,'—'), null, null, null from slots s left join campanhas c using (n) where s.n <= 3
  union all select 'campanha_'||s.n||'_investimento', null, 'brl', c.inv, null from slots s left join campanhas c using (n) where s.n <= 3
  union all select 'campanha_'||s.n||'_conversoes', null, 'int', c.conv, null from slots s left join campanhas c using (n) where s.n <= 3
  union all select 'campanha_'||s.n||'_cpa', null, 'brl', c.inv/nullif(c.conv,0), null from slots s left join campanhas c using (n) where s.n <= 3
  union all select 'campanha_'||s.n||'_ctr', null, 'pct', c.cli/nullif(c.imp,0), null from slots s left join campanhas c using (n) where s.n <= 3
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
