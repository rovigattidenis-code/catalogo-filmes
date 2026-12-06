-- Tabela com os filmes de cada usuário (Quero assistir, Assistido e Favoritos).
-- Cole este arquivo inteiro em Supabase -> SQL Editor e clique em Run.
create table public.filmes_usuario (
  -- dono da linha: o usuário logado, preenchido sozinho; some junto com a conta
  user_id   uuid        not null default auth.uid() references auth.users(id) on delete cascade,
  filme_id  integer     not null,                      -- id do filme no TMDB
  titulo    text        not null,
  poster    text,                                      -- pode ficar vazio
  ano       text        not null default '',
  status    text        not null check (status in ('quero', 'assistido')),
  avaliacao text        check (avaliacao in ('gostei', 'naoGostei')),
  favorito  boolean     not null default false,
  data      timestamptz not null default now(),        -- quando foi marcado
  primary key (user_id, filme_id),                     -- um filme por usuário, em um estado só
  -- assistido exige avaliação; quero não tem avaliação nem favorito
  check (
    (status = 'assistido' and avaliacao is not null) or
    (status = 'quero' and avaliacao is null and favorito = false)
  )
);

-- Liga a segurança por linha: sem política, ninguém lê nada.
alter table public.filmes_usuario enable row level security;
-- Quem está logado pode usar a tabela (as políticas abaixo limitam às próprias linhas).
grant select, insert, update, delete on public.filmes_usuario to authenticated;

-- Cada política deixa o usuário mexer só nas linhas em que user_id é o dele.
create policy "ver os meus filmes" on public.filmes_usuario
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "adicionar os meus filmes" on public.filmes_usuario
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "mudar os meus filmes" on public.filmes_usuario
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "apagar os meus filmes" on public.filmes_usuario
  for delete to authenticated using ((select auth.uid()) = user_id);
