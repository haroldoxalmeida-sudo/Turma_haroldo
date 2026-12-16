-- =====================================================================
-- Mentoria Haroldo Concurso · estrutura no Supabase da Turma
-- Só CRIA coisas novas, todas com o prefixo "mentoria".
-- Não altera nenhuma tabela, política ou bucket que a Turma já usa.
-- Mentor = quem já é administrador da Turma (privado.eh_admin(), verificado no servidor).
-- =====================================================================

-- 1) Quem participa da mentoria (só o mentor inclui ou desliga alunos)
create table public.mentoria_alunos (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  nome       text not null default '',
  ativo      boolean not null default true,
  criado_em  timestamptz not null default now()
);
alter table public.mentoria_alunos enable row level security;

create policy "mentoria: aluno ve a propria participacao" on public.mentoria_alunos
  for select to authenticated using (user_id = (select auth.uid()) or privado.eh_admin());
create policy "mentoria: mentor inclui alunos" on public.mentoria_alunos
  for insert to authenticated with check (privado.eh_admin());
create policy "mentoria: mentor altera alunos" on public.mentoria_alunos
  for update to authenticated using (privado.eh_admin()) with check (privado.eh_admin());
create policy "mentoria: mentor remove alunos" on public.mentoria_alunos
  for delete to authenticated using (privado.eh_admin());

-- Aluno ativo na mentoria? (usada nas regras abaixo)
create function privado.mentoria_ativo()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.mentoria_alunos where user_id = (select auth.uid()) and ativo);
$$;
revoke all on function privado.mentoria_ativo() from public, anon;
grant execute on function privado.mentoria_ativo() to authenticated;

-- 2) Dados da mentoria (diagnóstico, planos, registros, formulários, devolutivas, dúvidas, relatórios...)
--    Cada linha é um item de uma "coleção". so_mentor = parte que só o mentor enxerga
--    (rascunhos de plano e de devolutiva, análise de relatório ainda não publicada).
create table public.mentoria_docs (
  colecao        text not null check (colecao in ('alunos','perfil','editais','materiais','planos','registros','semanais','devolutivas','duvidas','mudancas','relatorios')),
  obj_id         text not null check (length(obj_id) between 1 and 80),
  so_mentor      boolean not null default false,
  aluno_id       uuid references public.mentoria_alunos(user_id) on delete cascade,
  dados          jsonb not null,
  atualizado_em  timestamptz not null default now(),
  atualizado_por uuid default auth.uid(),
  primary key (colecao, obj_id, so_mentor),
  check ((colecao = 'materiais') = (aluno_id is null)),
  check (colecao not in ('alunos','perfil') or obj_id = aluno_id::text),
  check (pg_column_size(dados) < 1000000)
);
create index mentoria_docs_aluno on public.mentoria_docs (aluno_id);
alter table public.mentoria_docs enable row level security;

-- Aluno lê só o que é dele (e a lista de materiais), nunca a parte do mentor
create policy "mentoria: ler docs" on public.mentoria_docs
  for select to authenticated using (
    privado.eh_admin()
    or (not so_mentor and privado.mentoria_ativo()
        and (aluno_id = (select auth.uid()) or (aluno_id is null and colecao = 'materiais')))
  );
-- Aluno só escreve nas coleções dele: perfil/diagnóstico, registros, formulário semanal, dúvidas, mudanças
create policy "mentoria: criar docs" on public.mentoria_docs
  for insert to authenticated with check (
    privado.eh_admin()
    or (not so_mentor and aluno_id = (select auth.uid()) and privado.mentoria_ativo()
        and colecao in ('perfil','registros','semanais','duvidas','mudancas'))
  );
create policy "mentoria: alterar docs" on public.mentoria_docs
  for update to authenticated
  using (
    privado.eh_admin()
    or (not so_mentor and aluno_id = (select auth.uid()) and privado.mentoria_ativo()
        and colecao in ('perfil','registros','semanais','duvidas','mudancas'))
  )
  with check (
    privado.eh_admin()
    or (not so_mentor and aluno_id = (select auth.uid()) and privado.mentoria_ativo()
        and colecao in ('perfil','registros','semanais','duvidas','mudancas'))
  );
create policy "mentoria: apagar docs" on public.mentoria_docs
  for delete to authenticated using (
    privado.eh_admin()
    or (not so_mentor and aluno_id = (select auth.uid()) and privado.mentoria_ativo()
        and colecao in ('registros','semanais','duvidas','mudancas'))
  );

-- Data e autor de cada alteração sempre preenchidos pelo servidor
create function privado.mentoria_carimbo()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.atualizado_em := now();
  new.atualizado_por := auth.uid();
  return new;
end $$;
create trigger mentoria_docs_carimbo before insert or update on public.mentoria_docs
  for each row execute function privado.mentoria_carimbo();

-- 3) PDFs da mentoria (edital do aluno, materiais) em bucket PRIVADO
--    Caminhos: materiais/<arquivo>.pdf  e  <id do aluno>/<arquivo>.pdf
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('mentoria', 'mentoria', false, 26214400, array['application/pdf']);

create policy "mentoria: mentor envia pdf" on storage.objects
  for insert to authenticated with check (bucket_id = 'mentoria' and privado.eh_admin());
create policy "mentoria: mentor altera pdf" on storage.objects
  for update to authenticated using (bucket_id = 'mentoria' and privado.eh_admin());
create policy "mentoria: mentor apaga pdf" on storage.objects
  for delete to authenticated using (bucket_id = 'mentoria' and privado.eh_admin());
create policy "mentoria: ler pdf" on storage.objects
  for select to authenticated using (
    bucket_id = 'mentoria' and (
      privado.eh_admin()
      or (privado.mentoria_ativo() and (
            (storage.foldername(name))[1] = 'materiais'
         or (storage.foldername(name))[1] = (select auth.uid())::text))
    )
  );
