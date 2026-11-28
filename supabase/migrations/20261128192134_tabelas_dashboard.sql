-- =====================================================================
-- 02 · Verbas, metas, classificação de campanhas, relatórios,
--      log de IA e configurações
-- =====================================================================

-- ---------- Verbas (mensais, por plataforma, com vigência) ----------
create table public.clientes_verbas (
  id             uuid primary key default gen_random_uuid(),
  cliente_id     text not null references public.clientes (cliente_id) on delete cascade,
  plataforma     text not null check (plataforma in ('google_ads', 'meta_ads')),
  verba_mensal   numeric(14,2) not null check (verba_mensal >= 0),
  vigente_desde  date not null check (extract(day from vigente_desde) = 1),
  criado_em      timestamptz not null default now(),
  atualizado_em  timestamptz not null default now(),
  unique (cliente_id, plataforma, vigente_desde)
);

-- ---------- Metas de CPC e CTR (por plataforma) ----------
create table public.clientes_metas (
  id             uuid primary key default gen_random_uuid(),
  cliente_id     text not null references public.clientes (cliente_id) on delete cascade,
  plataforma     text not null check (plataforma in ('google_ads', 'meta_ads')),
  cpc_meta       numeric(12,4) check (cpc_meta > 0),
  ctr_meta       numeric(7,6) check (ctr_meta > 0 and ctr_meta <= 1),  -- fração: 0.025 = 2,5%
  vigente_desde  date not null check (extract(day from vigente_desde) = 1),
  criado_em      timestamptz not null default now(),
  atualizado_em  timestamptz not null default now(),
  unique (cliente_id, plataforma, vigente_desde)
);

-- ---------- Metas de CPA e conversões (por plataforma e tipo) ----------
create table public.clientes_metas_conversao (
  id               uuid primary key default gen_random_uuid(),
  cliente_id       text not null references public.clientes (cliente_id) on delete cascade,
  plataforma       text not null check (plataforma in ('google_ads', 'meta_ads')),
  tipo_conversao   text not null
    check (tipo_conversao in ('lead', 'compra', 'chamada', 'mensagem', 'cadastro', 'outro')),
  cpa_meta         numeric(12,2) check (cpa_meta > 0),
  conversoes_meta  numeric(12,2) check (conversoes_meta >= 0),          -- mensal
  vigente_desde    date not null check (extract(day from vigente_desde) = 1),
  criado_em        timestamptz not null default now(),
  atualizado_em    timestamptz not null default now(),
  unique (cliente_id, plataforma, tipo_conversao, vigente_desde)
);

-- ---------- Tipo de conversão de cada campanha ----------
create table public.campanhas_config (
  id              uuid primary key default gen_random_uuid(),
  cliente_id      text not null references public.clientes (cliente_id) on delete cascade,
  plataforma      text not null check (plataforma in ('google_ads', 'meta_ads')),
  campanha_id     text not null,
  tipo_conversao  text not null
    check (tipo_conversao in ('lead', 'compra', 'chamada', 'mensagem', 'cadastro', 'outro')),
  criado_em       timestamptz not null default now(),
  atualizado_em   timestamptz not null default now(),
  unique (cliente_id, plataforma, campanha_id)
);

-- ---------- Histórico de relatórios ----------
create table public.relatorios (
  id               uuid primary key default gen_random_uuid(),
  cliente_id       text not null references public.clientes (cliente_id),
  tipo             text not null check (tipo in ('mensal', 'semanal')),
  periodo_inicio   date not null,
  periodo_fim      date not null,
  status           text not null default 'rascunho' check (status in ('rascunho', 'final')),
  dados            jsonb not null default '{}'::jsonb check (jsonb_typeof(dados) = 'object'),
  textos           jsonb not null default '{}'::jsonb check (jsonb_typeof(textos) = 'object'),
  pdf_path         text,
  criado_por       uuid references auth.users (id) on delete set null,
  criado_por_nome  text not null,   -- o usuário cliente não lê o perfil de quem gerou
  criado_em        timestamptz not null default now(),
  atualizado_em    timestamptz not null default now(),
  -- mensal: mês completo; semanal: segunda a domingo
  constraint relatorios_periodo_completo check (
    case tipo
      when 'mensal' then extract(day from periodo_inicio) = 1
        and periodo_fim = (periodo_inicio + interval '1 month - 1 day')::date
      else extract(isodow from periodo_inicio) = 1
        and periodo_fim = periodo_inicio + 6
    end),
  constraint relatorios_pdf_na_pasta check (pdf_path is null or starts_with(pdf_path, cliente_id || '/')),
  constraint relatorios_final_tem_pdf check (status <> 'final' or pdf_path is not null)
);
create index relatorios_cliente_periodo_idx on public.relatorios (cliente_id, periodo_inicio desc);
create index relatorios_criado_por_idx on public.relatorios (criado_por);

-- ---------- Log das gerações por IA (custo) ----------
create table public.ia_geracoes (
  id              uuid primary key default gen_random_uuid(),
  relatorio_id    uuid references public.relatorios (id) on delete set null,
  cliente_id      text not null references public.clientes (cliente_id),
  tipo            text not null check (tipo in ('inicial', 'regeracao')),
  chave           text,   -- variável ia_ regerada; vazio na geração inicial
  tentativa       smallint not null default 1 check (tentativa > 0),
  sucesso         boolean not null,
  modelo          text not null,
  tokens_entrada  integer check (tokens_entrada >= 0),
  tokens_saida    integer check (tokens_saida >= 0),
  custo_usd       numeric(12,6) check (custo_usd >= 0),
  criado_por      uuid references auth.users (id) on delete set null,
  criado_em       timestamptz not null default now(),
  constraint ia_geracoes_chave_na_regeracao check (tipo <> 'regeracao' or chave is not null)
);
create index ia_geracoes_relatorio_chave_idx on public.ia_geracoes (relatorio_id, chave);
create index ia_geracoes_cliente_idx on public.ia_geracoes (cliente_id);
create index ia_geracoes_criado_por_idx on public.ia_geracoes (criado_por);

-- ---------- Configurações do sistema (editáveis pelo admin) ----------
create table public.configuracoes (
  chave           text primary key check (chave in ('openrouter_model')),
  valor           text not null check (length(btrim(valor)) between 1 and 200),
  atualizado_por  uuid references auth.users (id) on delete set null,
  atualizado_em   timestamptz not null default now()
);
create index configuracoes_atualizado_por_idx on public.configuracoes (atualizado_por);

-- ---------- Gatilhos, permissões e RLS ----------
do $$
declare t text;
begin
  foreach t in array array['clientes_verbas', 'clientes_metas', 'clientes_metas_conversao',
                           'campanhas_config', 'relatorios', 'configuracoes'] loop
    execute format('create trigger %I before update on public.%I
                    for each row execute function privado.tocar_atualizado_em()', t || '_atualizado', t);
  end loop;

  foreach t in array array['clientes_verbas', 'clientes_metas', 'clientes_metas_conversao',
                           'campanhas_config', 'relatorios', 'ia_geracoes', 'configuracoes'] loop
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to service_role', t);
    execute format('alter table public.%I enable row level security', t);
  end loop;

  -- configurações por cliente: o cliente lê as da própria empresa (aparecem no painel);
  -- só admin e agência gravam
  foreach t in array array['clientes_verbas', 'clientes_metas', 'clientes_metas_conversao',
                           'campanhas_config'] loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy %I on public.%I for select to authenticated
                    using ((select privado.eh_equipe()) or cliente_id = (select privado.cliente_atual()))',
                   t || '_leitura', t);
    execute format('create policy %I on public.%I for insert to authenticated
                    with check ((select privado.eh_equipe()))', t || '_inclusao', t);
    execute format('create policy %I on public.%I for update to authenticated
                    using ((select privado.eh_equipe())) with check ((select privado.eh_equipe()))',
                   t || '_alteracao', t);
    execute format('create policy %I on public.%I for delete to authenticated
                    using ((select privado.eh_equipe()))', t || '_exclusao', t);
  end loop;
end
$$;

-- Relatórios: o navegador só lê e edita os textos de rascunhos.
-- Criar, finalizar e anexar o PDF acontecem no servidor, depois de conferir a permissão.
grant select on public.relatorios to authenticated;
grant update (textos) on public.relatorios to authenticated;

create policy relatorios_leitura on public.relatorios for select to authenticated
  using (
    (select privado.eh_equipe())
    or (cliente_id = (select privado.cliente_atual())
        and (status = 'final' or criado_por = (select auth.uid())))
  );
create policy relatorios_edicao_rascunho on public.relatorios for update to authenticated
  using (
    status = 'rascunho'
    and ((select privado.eh_equipe())
         or (cliente_id = (select privado.cliente_atual()) and criado_por = (select auth.uid())))
  )
  with check (
    status = 'rascunho'
    and ((select privado.eh_equipe())
         or (cliente_id = (select privado.cliente_atual()) and criado_por = (select auth.uid())))
  );

grant select on public.ia_geracoes to authenticated;
create policy ia_geracoes_leitura on public.ia_geracoes for select to authenticated
  using ((select privado.eh_admin()));

grant select, insert, update on public.configuracoes to authenticated;
create policy configuracoes_leitura on public.configuracoes for select to authenticated
  using ((select privado.eh_admin()));
create policy configuracoes_inclusao on public.configuracoes for insert to authenticated
  with check ((select privado.eh_admin()));
create policy configuracoes_alteracao on public.configuracoes for update to authenticated
  using ((select privado.eh_admin()))
  with check ((select privado.eh_admin()));
