-- =====================================================================
-- 03 · Tabelas da Nekt: leitura com RLS e índices
-- Nenhuma coluna ou linha é alterada. Nada de views: uma view criaria
-- dependência e poderia fazer a sincronização da Nekt falhar.
-- =====================================================================

do $$
declare t text;
begin
  foreach t in array array[
    'ads_clientes', 'ads_campanhas_diario',
    'ga4_visao_geral', 'ga4_origem_trafego', 'ga4_campanhas', 'ga4_landing_pages', 'ga4_paginas',
    'ga4_eventos', 'ga4_dispositivos', 'ga4_localizacao', 'ga4_cliques_saida',
    'gsc_diario', 'gsc_consultas', 'gsc_paginas', 'gsc_dispositivos', 'gsc_paises'
  ] loop
    execute format('grant select on public.%I to authenticated', t);
    execute format('revoke truncate on public.%I from anon, authenticated', t);
    execute format('create policy dashboard_leitura on public.%I for select to authenticated
                    using ((select privado.eh_equipe()) or cliente_id = (select privado.cliente_atual()))', t);

    -- ads_clientes não tem as colunas data nem atualizado_em
    if t <> 'ads_clientes' then
      execute format('create index if not exists %I on public.%I (cliente_id, data)',
                     t || '_cliente_data_idx', t);
      -- usado para localizar a carga mais recente
      execute format('create index if not exists %I on public.%I (atualizado_em)',
                     t || '_atualizado_idx', t);
    end if;
  end loop;
end
$$;

-- Aviso dos advisors: função de gatilho exposta pela API. O gatilho continua funcionando.
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;

-- Verificação: se a Nekt recriar uma tabela, a política e a permissão somem.
-- Só admin e agência recebem linhas.
create function public.saude_acesso()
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
    'ads_clientes', 'ads_campanhas_diario',
    'ga4_visao_geral', 'ga4_origem_trafego', 'ga4_campanhas', 'ga4_landing_pages', 'ga4_paginas',
    'ga4_eventos', 'ga4_dispositivos', 'ga4_localizacao', 'ga4_cliques_saida',
    'gsc_diario', 'gsc_consultas', 'gsc_paginas', 'gsc_dispositivos', 'gsc_paises'
  ]) as t(nome)
  left join pg_catalog.pg_class c
    on c.relname = t.nome and c.relnamespace = 'public'::regnamespace
  where (select privado.eh_equipe())
  order by 1
$$;
revoke execute on function public.saude_acesso() from public, anon;
grant execute on function public.saude_acesso() to authenticated;
