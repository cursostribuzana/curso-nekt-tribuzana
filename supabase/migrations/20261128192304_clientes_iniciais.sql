-- =====================================================================
-- 06 · (Opcional) Cadastra os clientes que já existem em ads_clientes
-- Sem verba, sem metas e sem logo. Clientes novos continuam aparecendo
-- em "Clientes sem configuração" para o admin ativar.
-- =====================================================================
insert into public.clientes (cliente_id, nome_exibicao)
select a.cliente_id, max(a.cliente_nome)
from public.ads_clientes a
group by a.cliente_id
on conflict (cliente_id) do nothing;
