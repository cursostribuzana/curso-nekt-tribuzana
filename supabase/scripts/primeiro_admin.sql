-- Transforma um usuário já criado no Supabase (Authentication > Users) no
-- primeiro admin. Troque o e-mail e o nome e rode no SQL Editor.
insert into public.perfis (user_id, nome, email, papel)
select u.id, 'Nome do admin', u.email, 'admin'
from auth.users u
where u.email = 'admin@exemplo.com.br'
on conflict (user_id) do nothing
returning user_id, nome, papel, ativo;
