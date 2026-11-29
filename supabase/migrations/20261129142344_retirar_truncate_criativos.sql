-- TRUNCATE ignora a RLS: sai de quem acessa pela API, como nas demais tabelas.
revoke truncate on public.ads_criativos, public.ads_criativos_diario,
                  public.ads_criativos_miniaturas from anon, authenticated;
