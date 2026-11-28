-- =====================================================================
-- 01 · Schema privado, clientes, perfis e funções de acesso
-- =====================================================================

-- Schema fora da API: o navegador não consegue chamar nada daqui.
create schema if not exists privado;
revoke all on schema privado from public;
grant usage on schema privado to authenticated, service_role;

-- ---------- Tabelas ----------
create table public.clientes (
  cliente_id     text primary key check (position('/' in cliente_id) = 0),
  nome_exibicao  text not null check (length(btrim(nome_exibicao)) between 1 and 80),
  logo_path      text,
  ativo          boolean not null default true,
  criado_em      timestamptz not null default now(),
  atualizado_em  timestamptz not null default now(),
  constraint clientes_logo_na_pasta
    check (logo_path is null or starts_with(logo_path, cliente_id || '/'))
);
comment on table public.clientes is 'Configuração do dashboard por cliente. cliente_id igual ao de ads_clientes (Nekt).';

create table public.perfis (
  user_id        uuid primary key references auth.users (id) on delete cascade,
  nome           text not null check (length(btrim(nome)) between 1 and 120),
  email          text not null,
  papel          text not null check (papel in ('admin', 'agencia', 'cliente')),
  cliente_id     text references public.clientes (cliente_id),
  ativo          boolean not null default true,
  criado_em      timestamptz not null default now(),
  atualizado_em  timestamptz not null default now(),
  -- usuário cliente pertence a exatamente uma empresa; os demais, a nenhuma
  constraint perfis_empresa_conforme_papel check ((papel = 'cliente') = (cliente_id is not null))
);
create index perfis_cliente_id_idx on public.perfis (cliente_id);

-- ---------- Funções de acesso ----------
-- Usuário desativado, ou de empresa inativa, não tem papel: a RLS bloqueia tudo.
create function privado.papel_atual()
returns text
language sql stable security definer set search_path = ''
as $$
  select p.papel
  from public.perfis p
  left join public.clientes c on c.cliente_id = p.cliente_id
  where p.user_id = (select auth.uid())
    and p.ativo
    and (p.papel <> 'cliente' or c.ativo)
$$;

create function privado.cliente_atual()
returns text
language sql stable security definer set search_path = ''
as $$
  select p.cliente_id
  from public.perfis p
  join public.clientes c on c.cliente_id = p.cliente_id
  where p.user_id = (select auth.uid())
    and p.papel = 'cliente'
    and p.ativo
    and c.ativo
$$;

create function privado.eh_equipe()
returns boolean
language sql stable security definer set search_path = ''
as $$ select coalesce(privado.papel_atual() in ('admin', 'agencia'), false) $$;

create function privado.eh_admin()
returns boolean
language sql stable security definer set search_path = ''
as $$ select coalesce(privado.papel_atual() = 'admin', false) $$;

revoke execute on function
  privado.papel_atual(), privado.cliente_atual(), privado.eh_equipe(), privado.eh_admin()
  from public;
grant execute on function
  privado.papel_atual(), privado.cliente_atual(), privado.eh_equipe(), privado.eh_admin()
  to authenticated, service_role;

-- ---------- Gatilhos ----------
create function privado.tocar_atualizado_em()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  new.atualizado_em := now();
  return new;
end
$$;

-- Agência edita nome e logo; só o admin ativa ou desativa.
create function privado.proteger_cliente()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  if new.cliente_id is distinct from old.cliente_id then
    raise exception 'O identificador do cliente não pode ser alterado.' using errcode = '42501';
  end if;
  if new.ativo is distinct from old.ativo
     and (select auth.uid()) is not null
     and not privado.eh_admin() then
    raise exception 'Somente o administrador ativa ou desativa clientes.' using errcode = '42501';
  end if;
  return new;
end
$$;

-- O admin não remove o próprio acesso.
create function privado.proteger_perfil()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  if new.user_id is distinct from old.user_id then
    raise exception 'O vínculo do perfil com o usuário não pode ser alterado.' using errcode = '42501';
  end if;
  if old.user_id = (select auth.uid())
     and (new.papel is distinct from old.papel or new.ativo is distinct from old.ativo) then
    raise exception 'Você não pode alterar o próprio papel nem desativar o próprio acesso.' using errcode = '42501';
  end if;
  return new;
end
$$;

revoke execute on function
  privado.tocar_atualizado_em(), privado.proteger_cliente(), privado.proteger_perfil()
  from public;

create trigger clientes_protecao before update on public.clientes
  for each row execute function privado.proteger_cliente();
create trigger clientes_atualizado before update on public.clientes
  for each row execute function privado.tocar_atualizado_em();
create trigger perfis_protecao before update on public.perfis
  for each row execute function privado.proteger_perfil();
create trigger perfis_atualizado before update on public.perfis
  for each row execute function privado.tocar_atualizado_em();

-- ---------- Permissões e RLS ----------
revoke all on public.clientes, public.perfis from anon, authenticated;
grant select, insert, update on public.clientes, public.perfis to authenticated;
grant select, insert, update, delete on public.clientes, public.perfis to service_role;

alter table public.clientes enable row level security;
alter table public.perfis enable row level security;

create policy clientes_leitura on public.clientes for select to authenticated
  using ((select privado.eh_equipe()) or cliente_id = (select privado.cliente_atual()));
create policy clientes_inclusao on public.clientes for insert to authenticated
  with check ((select privado.eh_admin()));
create policy clientes_alteracao on public.clientes for update to authenticated
  using ((select privado.eh_equipe()))
  with check ((select privado.eh_equipe()));

-- Cada pessoa lê o próprio perfil (mesmo desativada, para a tela avisar); o admin lê todos.
create policy perfis_leitura on public.perfis for select to authenticated
  using (user_id = (select auth.uid()) or (select privado.eh_admin()));
create policy perfis_inclusao on public.perfis for insert to authenticated
  with check ((select privado.eh_admin()));
create policy perfis_alteracao on public.perfis for update to authenticated
  using ((select privado.eh_admin()))
  with check ((select privado.eh_admin()));
