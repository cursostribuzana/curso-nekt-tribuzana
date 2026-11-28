-- =====================================================================
-- 04 · Storage: logos e relatórios (os dois privados)
-- Convenção de caminho: {cliente_id}/{arquivo}
-- =====================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('logos',      'logos',      false,  2097152, array['image/png', 'image/svg+xml']),  -- 2 MB
  ('relatorios', 'relatorios', false, 20971520, array['application/pdf'])              -- 20 MB
on conflict (id) do nothing;

-- ---------- Logos ----------
-- O usuário cliente vê só a logo da própria empresa (assim não lista os outros clientes).
create policy logos_leitura on storage.objects for select to authenticated
  using (
    bucket_id = 'logos'
    and ((select privado.eh_equipe())
         or (storage.foldername(name))[1] = (select privado.cliente_atual()))
  );
create policy logos_inclusao on storage.objects for insert to authenticated
  with check (bucket_id = 'logos' and (select privado.eh_equipe()));
create policy logos_alteracao on storage.objects for update to authenticated
  using (bucket_id = 'logos' and (select privado.eh_equipe()))
  with check (bucket_id = 'logos' and (select privado.eh_equipe()));
create policy logos_exclusao on storage.objects for delete to authenticated
  using (bucket_id = 'logos' and (select privado.eh_equipe()));

-- ---------- Relatórios ----------
-- Sem políticas de escrita: só o servidor (service role) grava os PDFs.
create policy relatorios_pdf_leitura on storage.objects for select to authenticated
  using (
    bucket_id = 'relatorios'
    and (
      (select privado.eh_equipe())
      or exists (
        select 1 from public.relatorios r
        where r.pdf_path = objects.name
          and r.status = 'final'
          and r.cliente_id = (select privado.cliente_atual())
      )
    )
  );
