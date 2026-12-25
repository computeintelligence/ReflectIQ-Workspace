-- Forms: what came with each answer (time taken, quiz score), a faster way to
-- list a form's answers, and answers that are removed together with their form.
alter table public.form_responses add column if not exists meta jsonb not null default '{}'::jsonb;
create index if not exists form_responses_form_id_created on public.form_responses (form_id, created_date desc);

-- A form's answers go with the form, wherever it is deleted from.
create or replace function public.delete_form_answers() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  delete from public.form_responses where form_id = old.id::text;
  return old;
end $$;
revoke all on function public.delete_form_answers() from public, anon, authenticated;
drop trigger if exists delete_form_answers on public.doc_files;
create trigger delete_form_answers after delete on public.doc_files for each row when (old.kind = 'form') execute function public.delete_form_answers();

notify pgrst, 'reload schema';
