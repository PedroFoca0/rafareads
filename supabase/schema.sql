-- Rafa Reads — estrutura do banco no Supabase.
-- Rode este arquivo inteiro no SQL Editor do projeto Supabase (pode rodar de novo: é idempotente).
--
-- ⚠️ OBRIGATÓRIO, fora do SQL (no painel do Supabase):
--   1. Authentication > Providers > Email: DESLIGUE "Allow new users to sign up"
--      (cadastro público). Sem isso, qualquer pessoa poderia criar conta e editar o site.
--   2. Authentication > Users > Add user: crie SOMENTE o usuário da Rafaela
--      (e-mail + senha definidos por ela, direto no Supabase — nunca pelo chat).
-- Só quem está logado (authenticated) consegue gravar; qualquer visitante pode ler.

create table if not exists public.site_content (
  id         text primary key check (id = 'main'),
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.site_content enable row level security;

-- Privilégios da tabela (o RLS abaixo decide quais linhas cada papel alcança).
grant select on public.site_content to anon, authenticated;
grant insert, update on public.site_content to authenticated;

-- Leitura pública: qualquer visitante vê o conteúdo salvo.
drop policy if exists "site_content leitura publica" on public.site_content;
create policy "site_content leitura publica"
  on public.site_content
  for select
  to anon, authenticated
  using (true);

-- Escrita só para usuário logado (a conta da Rafaela).
drop policy if exists "site_content inserir logado" on public.site_content;
create policy "site_content inserir logado"
  on public.site_content
  for insert
  to authenticated
  with check (id = 'main');

drop policy if exists "site_content atualizar logado" on public.site_content;
create policy "site_content atualizar logado"
  on public.site_content
  for update
  to authenticated
  using (id = 'main')
  with check (id = 'main');

-- Sem policy de delete: ninguém apaga a linha pelo site.
