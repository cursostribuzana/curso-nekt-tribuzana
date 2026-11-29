-- =====================================================================
-- Teste de isolamento por papel. Rodar depois de todas as migrações.
-- Tudo acontece numa transação desfeita no final: nada fica gravado.
-- Se alguma regra falhar, o script para com a mensagem "FALHOU: ...".
-- As conferências não dependem de quantos registros reais já existem.
-- =====================================================================
begin;

-- ---------- Massa de teste ----------
insert into auth.users (id, instance_id, aud, role, email)
select u.id::uuid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', u.email
from (values
  ('11111111-1111-1111-1111-111111111111', 'admin@teste.invalid'),
  ('22222222-2222-2222-2222-222222222222', 'agencia@teste.invalid'),
  ('33333333-3333-3333-3333-333333333333', 'cliente@teste.invalid'),
  ('44444444-4444-4444-4444-444444444444', 'inativo@teste.invalid')
) u(id, email);

insert into public.clientes (cliente_id, nome_exibicao)
values ('conexorama', 'Conexorama'), ('tribuzana', 'Tribuzana')
on conflict (cliente_id) do nothing;

insert into public.perfis (user_id, nome, email, papel, cliente_id, ativo) values
  ('11111111-1111-1111-1111-111111111111', 'Admin teste',   'admin@teste.invalid',   'admin',   null,         true),
  ('22222222-2222-2222-2222-222222222222', 'Agência teste', 'agencia@teste.invalid', 'agencia', null,         true),
  ('33333333-3333-3333-3333-333333333333', 'Cliente teste', 'cliente@teste.invalid', 'cliente', 'conexorama', true),
  ('44444444-4444-4444-4444-444444444444', 'Inativo teste', 'inativo@teste.invalid', 'cliente', 'conexorama', false);

insert into public.relatorios
  (id, cliente_id, tipo, periodo_inicio, periodo_fim, status, pdf_path, criado_por, criado_por_nome)
values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'conexorama', 'mensal', '2026-10-01', '2026-10-31', 'final',
   'conexorama/teste.pdf', '22222222-2222-2222-2222-222222222222', 'Agência teste'),
  ('aaaaaaaa-0000-0000-0000-000000000002', 'conexorama', 'mensal', '2026-09-01', '2026-09-30', 'rascunho',
   null, '22222222-2222-2222-2222-222222222222', 'Agência teste'),
  ('aaaaaaaa-0000-0000-0000-000000000003', 'conexorama', 'semanal', '2026-11-16', '2026-11-22', 'rascunho',
   null, '33333333-3333-3333-3333-333333333333', 'Cliente teste'),
  ('aaaaaaaa-0000-0000-0000-000000000004', 'tribuzana', 'mensal', '2026-10-01', '2026-10-31', 'final',
   'tribuzana/teste.pdf', '22222222-2222-2222-2222-222222222222', 'Agência teste');

insert into public.configuracoes (chave, valor) values ('openrouter_model', 'modelo/teste')
on conflict (chave) do nothing;

insert into public.ia_geracoes (cliente_id, tipo, sucesso, modelo)
values ('conexorama', 'inicial', true, 'modelo/teste');

insert into storage.objects (bucket_id, name) values
  ('logos', 'conexorama/teste.png'), ('logos', 'tribuzana/teste.png'),
  ('relatorios', 'conexorama/teste.pdf'), ('relatorios', 'tribuzana/teste.pdf'),
  ('criativos', 'conexorama/teste.jpg'), ('criativos', 'tribuzana/teste.jpg');

-- ---------- Papel: cliente ----------
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}', true);

do $$
declare t text; n bigint; linhas integer;
begin
  foreach t in array array[
    'ads_clientes', 'ads_campanhas_diario',
    'ads_criativos', 'ads_criativos_diario', 'ads_criativos_miniaturas',
    'ga4_visao_geral', 'ga4_origem_trafego', 'ga4_campanhas', 'ga4_landing_pages', 'ga4_paginas',
    'ga4_eventos', 'ga4_dispositivos', 'ga4_localizacao', 'ga4_cliques_saida',
    'gsc_diario', 'gsc_consultas', 'gsc_paginas', 'gsc_dispositivos', 'gsc_paises'
  ] loop
    execute format('select count(*) from public.%I where cliente_id <> %L', t, 'conexorama') into n;
    assert n = 0, 'FALHOU: cliente lê outra empresa em ' || t;
    execute format('select count(*) from public.%I', t) into n;
    assert n > 0, 'FALHOU: cliente não lê a própria empresa em ' || t;
  end loop;

  assert not exists (select 1 from public.ads_resumo('2026-10-01', '2026-10-31', 'tribuzana')),
    'FALHOU: função devolve mídia de outra empresa';
  assert not exists (select 1 from public.ads_criativos_desempenho('2026-07-01', '2026-11-28', 'tribuzana')),
    'FALHOU: função devolve criativos de outra empresa';
  assert exists (select 1 from storage.objects where bucket_id = 'criativos' and name = 'conexorama/teste.jpg'),
    'FALHOU: cliente não vê a miniatura da própria empresa';
  assert not exists (select 1 from storage.objects
                     where bucket_id = 'criativos' and name not like 'conexorama/%'),
    'FALHOU: cliente vê miniaturas de outra empresa';
  assert (select sessoes from public.site_resumo('2026-10-01', '2026-10-31', 'tribuzana')) is null,
    'FALHOU: função devolve site de outra empresa';
  assert (select count(*) from public.clientes) = 1, 'FALHOU: cliente vê outras empresas';
  assert (select count(*) from public.perfis) = 1, 'FALHOU: cliente vê outros perfis';
  assert (select count(*) from public.configuracoes) = 0, 'FALHOU: cliente lê configurações';
  assert (select count(*) from public.ia_geracoes) = 0, 'FALHOU: cliente lê custos';
  assert (select count(*) from public.saude_acesso()) = 0, 'FALHOU: cliente usa a verificação de saúde';
  assert (select count(*) from public.relatorios
          where id in ('aaaaaaaa-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000003')) = 2,
    'FALHOU: cliente não vê o final da empresa ou o próprio rascunho';
  assert not exists (
    select 1 from public.relatorios
    where cliente_id <> 'conexorama'
       or (status <> 'final' and criado_por is distinct from '33333333-3333-3333-3333-333333333333')
  ), 'FALHOU: cliente vê relatório de outra empresa ou rascunho de outra pessoa';
  assert exists (select 1 from storage.objects where bucket_id = 'logos' and name = 'conexorama/teste.png'),
    'FALHOU: cliente não vê a logo da própria empresa';
  assert not exists (select 1 from storage.objects
                     where bucket_id = 'logos' and name not like 'conexorama/%'),
    'FALHOU: cliente lista logos de outras empresas';
  assert exists (select 1 from storage.objects
                 where bucket_id = 'relatorios' and name = 'conexorama/teste.pdf'),
    'FALHOU: cliente não vê o PDF final da própria empresa';
  assert not exists (select 1 from storage.objects
                     where bucket_id = 'relatorios' and name not like 'conexorama/%'),
    'FALHOU: cliente vê PDF de outra empresa';

  update public.relatorios set textos = '{"ia_semana_resumo":"ok"}'
    where id = 'aaaaaaaa-0000-0000-0000-000000000003';
  get diagnostics linhas = row_count;
  assert linhas = 1, 'FALHOU: cliente não edita o próprio rascunho';

  update public.relatorios set textos = '{}' where id = 'aaaaaaaa-0000-0000-0000-000000000002';
  get diagnostics linhas = row_count;
  assert linhas = 0, 'FALHOU: cliente edita rascunho da agência';

  begin
    update public.relatorios set status = 'final' where id = 'aaaaaaaa-0000-0000-0000-000000000003';
    raise exception 'FALHOU: cliente muda o status do relatório';
  exception when insufficient_privilege then null;
  end;

  begin
    insert into public.clientes_verbas (cliente_id, plataforma, verba_mensal, vigente_desde)
    values ('conexorama', 'google_ads', 1, '2026-11-01');
    raise exception 'FALHOU: cliente grava verba';
  exception when insufficient_privilege then null;
  end;

  begin
    delete from public.ads_campanhas_diario;
    raise exception 'FALHOU: cliente apaga dados da Nekt';
  exception when insufficient_privilege then null;
  end;

  -- relatórios: criar, finalizar, anexar PDF e registrar custos é só do servidor
  begin
    insert into public.relatorios (cliente_id, tipo, periodo_inicio, periodo_fim, criado_por_nome)
    values ('conexorama', 'mensal', '2000-01-01', '2000-01-31', 'Cliente teste');
    raise exception 'FALHOU: cliente cria relatório direto no banco';
  exception when insufficient_privilege then null;
  end;

  begin
    update public.relatorios set pdf_path = 'conexorama/outro.pdf'
      where id = 'aaaaaaaa-0000-0000-0000-000000000003';
    raise exception 'FALHOU: cliente troca o arquivo do relatório';
  exception when insufficient_privilege then null;
  end;

  begin
    update public.relatorios set dados = '{}' where id = 'aaaaaaaa-0000-0000-0000-000000000003';
    raise exception 'FALHOU: cliente altera os números do relatório';
  exception when insufficient_privilege then null;
  end;

  update public.relatorios set textos = '{}' where id = 'aaaaaaaa-0000-0000-0000-000000000001';
  get diagnostics linhas = row_count;
  assert linhas = 0, 'FALHOU: cliente edita relatório final';

  begin
    insert into public.ia_geracoes (cliente_id, tipo, sucesso, modelo)
    values ('conexorama', 'inicial', false, 'modelo/teste');
    raise exception 'FALHOU: cliente grava no registro de custos';
  exception when insufficient_privilege then null;
  end;

  begin
    insert into storage.objects (bucket_id, name) values ('relatorios', 'conexorama/forjado.pdf');
    raise exception 'FALHOU: cliente envia PDF';
  exception when insufficient_privilege then null;
  end;
end
$$;
reset role;

-- ---------- Usuário desativado ----------
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated"}', true);
do $$
begin
  assert (select count(*) from public.ads_campanhas_diario) = 0, 'FALHOU: desativado lê dados';
  assert (select count(*) from public.clientes) = 0, 'FALHOU: desativado lê clientes';
  assert (select count(*) from public.relatorios
          where criado_por is distinct from '44444444-4444-4444-4444-444444444444') = 0,
    'FALHOU: desativado lê relatórios';
  assert (select count(*) from storage.objects where bucket_id in ('logos', 'relatorios', 'criativos')) = 0,
    'FALHOU: desativado lê arquivos';
end
$$;
reset role;

-- ---------- Papel: agência ----------
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
do $$
declare soma_funcao numeric; soma_tabela numeric;
begin
  assert (select count(distinct cliente_id) from public.ads_campanhas_diario) >= 2,
    'FALHOU: agência não vê todos os clientes';
  assert (select count(*) from public.perfis) = 1, 'FALHOU: agência lê outros perfis';
  assert (select count(*) from public.ia_geracoes) = 0, 'FALHOU: agência lê custos';
  assert (select count(*) from public.saude_acesso()
          where rls_ligada and tem_politica and tem_leitura) = 18,
    'FALHOU: alguma tabela da Nekt sem RLS, política ou permissão';

  select sum(investimento) into soma_funcao
    from public.ads_resumo('2026-10-01', '2026-10-31', 'conexorama');
  select sum(investimento) into soma_tabela from public.ads_campanhas_diario
    where cliente_id = 'conexorama' and data >= '2026-10-01' and data < '2026-11-01'
      and atualizado_em = (select max(atualizado_em) from public.ads_campanhas_diario);
  assert soma_funcao = soma_tabela, 'FALHOU: ads_resumo diverge da tabela';

  assert privado.conversao_disponivel('meta_ads', 'cadastro')
     and privado.conversao_disponivel('meta_ads', 'lead')
     and not privado.conversao_disponivel('meta_ads', 'mensagem')
     and privado.conversao_disponivel('google_ads', 'compra'),
    'FALHOU: regra de conversões disponíveis';

  select sum(sessoes) into soma_funcao
    from public.site_origens_por_grupo('2026-10-01', '2026-10-31', 'conexorama');
  select sum(sessoes) into soma_tabela
    from public.site_pago_organico('2026-10-01', '2026-10-31', 'conexorama');
  assert soma_funcao > 0 and soma_funcao = soma_tabela,
    'FALHOU: origens por grupo divergem da evolução diária';

  insert into public.clientes_verbas (cliente_id, plataforma, verba_mensal, vigente_desde)
  values ('conexorama', 'google_ads', 3000, '2000-10-01'), ('conexorama', 'google_ads', 3100, '2000-11-01');
  -- datas antigas para não colidir com verbas reais
  -- 16 a 31/10: 16 × 3000/31 · 01 a 15/11: 15 × 3100/30
  assert (select round(verba_periodo, 2) from public.verba_periodo('2000-10-16', '2000-11-15', 'conexorama')
          where plataforma = 'google_ads') = round(16 * 3000.0 / 31 + 15 * 3100.0 / 30, 2),
    'FALHOU: verba proporcional';

  update public.clientes set nome_exibicao = nome_exibicao where cliente_id = 'conexorama';

  begin
    insert into public.relatorios (cliente_id, tipo, periodo_inicio, periodo_fim, criado_por_nome)
    values ('conexorama', 'mensal', '2000-01-01', '2000-01-31', 'Agência teste');
    raise exception 'FALHOU: agência cria relatório direto no banco';
  exception when insufficient_privilege then null;
  end;

  begin
    insert into storage.objects (bucket_id, name) values ('relatorios', 'conexorama/forjado.pdf');
    raise exception 'FALHOU: agência envia PDF';
  exception when insufficient_privilege then null;
  end;

  begin
    update public.clientes set ativo = false where cliente_id = 'conexorama';
    raise exception 'FALHOU: agência desativa cliente';
  exception when insufficient_privilege then null;
  end;

  begin
    insert into public.clientes (cliente_id, nome_exibicao) values ('novo_teste', 'Novo');
    raise exception 'FALHOU: agência cadastra cliente';
  exception when insufficient_privilege then null;
  end;

  -- exercita as demais funções de agregação
  select sum(investimento) into soma_funcao
    from public.ads_criativos_desempenho('2026-10-01', '2026-10-31', 'conexorama');
  select sum(investimento) into soma_tabela from public.ads_criativos_diario
    where cliente_id = 'conexorama' and data >= '2026-10-01' and data < '2026-11-01'
      and atualizado_em = (select max(atualizado_em) from public.ads_criativos_diario);
  assert soma_funcao = soma_tabela, 'FALHOU: ads_criativos_desempenho diverge da tabela';

  perform * from public.ads_diario('2026-10-01', '2026-10-31', 'conexorama');
  perform * from public.ads_campanhas('2026-10-01', '2026-10-31', 'conexorama');
  perform * from public.ads_dia_semana('2026-10-01', '2026-10-31', 'conexorama');
  perform * from public.campanhas_para_classificar('conexorama');
  perform * from public.metas_periodo('2026-10-31', 'conexorama');
  perform * from public.metas_conversao_periodo('2026-10-01', '2026-10-31', 'conexorama');
  perform * from public.frescor_dados();
  perform * from public.site_origens('2026-10-01', '2026-10-31', 'conexorama');
  perform * from public.site_landing_pages('2026-10-01', '2026-10-31', 'conexorama');
  perform * from public.site_dispositivos('2026-10-01', '2026-10-31', 'conexorama');
  perform * from public.site_cidades('2026-10-01', '2026-10-31', 'conexorama');
  perform * from public.busca_resumo('2026-10-01', '2026-10-31', 'conexorama');
  perform * from public.busca_consultas('2026-10-01', '2026-10-31', 'conexorama', 'a');
  perform * from public.busca_paginas('2026-10-01', '2026-10-31', 'conexorama');
  perform * from public.busca_dispositivos('2026-10-01', '2026-10-31', 'conexorama');
  perform * from public.busca_paises('2026-10-01', '2026-10-31', 'conexorama');
end
$$;
reset role;

-- ---------- Papel: admin ----------
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
do $$
begin
  assert (select count(*) from public.perfis) >= 4, 'FALHOU: admin não lê os perfis';
  assert (select count(*) from public.configuracoes) = 1, 'FALHOU: admin não lê configurações';
  assert (select count(*) from public.ia_geracoes) >= 1, 'FALHOU: admin não lê custos';
  update public.clientes set ativo = false where cliente_id = 'tribuzana';

  begin
    update public.perfis set ativo = false where user_id = '11111111-1111-1111-1111-111111111111';
    raise exception 'FALHOU: admin desativa o próprio acesso';
  exception when insufficient_privilege then null;
  end;
end
$$;
reset role;

-- ---------- Sem login ----------
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
do $$
begin
  begin
    perform count(*) from public.ads_campanhas_diario;
    raise exception 'FALHOU: anônimo lê dados';
  exception when insufficient_privilege then null;
  end;
  begin
    perform * from public.ads_resumo('2026-10-01', '2026-10-31');
    raise exception 'FALHOU: anônimo chama função';
  exception when insufficient_privilege then null;
  end;
end
$$;
reset role;

select 'OK: isolamento por papel confirmado' as resultado;
rollback;
