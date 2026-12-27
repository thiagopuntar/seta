create table public.training_types (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  comments text not null default '' check (char_length(comments) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index training_types_created_at_idx on public.training_types (created_at desc);
alter table public.training_types enable row level security;
grant select, insert, update, delete on public.training_types to authenticated;

create policy "Users can read their own training types" on public.training_types for select to authenticated using ((select auth.uid()) = owner_id);
create policy "Users can add their own training types" on public.training_types for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy "Users can update their own training types" on public.training_types for update to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy "Users can delete their own training types" on public.training_types for delete to authenticated using ((select auth.uid()) = owner_id);

create trigger set_training_types_updated_at before update on public.training_types for each row execute function public.set_updated_at();
