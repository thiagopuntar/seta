create table public.training_sessions (
  id uuid primary key default gen_random_uuid(),
  athlete_id uuid not null references public.athletes (id) on delete cascade,
  training_type_id uuid not null references public.training_types (id) on delete restrict,
  training_date date not null,
  period text not null check (period in ('morning', 'afternoon')),
  planned_arrows integer not null check (planned_arrows >= 0),
  completed_arrows integer check (completed_arrows is null or completed_arrows >= 0),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index training_sessions_athlete_date_idx on public.training_sessions (athlete_id, training_date);
alter table public.training_sessions enable row level security;
grant select, insert, update, delete on public.training_sessions to authenticated;
create policy "Users can read their own training sessions" on public.training_sessions for select to authenticated using (exists (select 1 from public.athletes where athletes.id = training_sessions.athlete_id and athletes.owner_id = (select auth.uid())));
create policy "Users can add their own training sessions" on public.training_sessions for insert to authenticated with check (exists (select 1 from public.athletes where athletes.id = training_sessions.athlete_id and athletes.owner_id = (select auth.uid())));
create policy "Users can update their own training sessions" on public.training_sessions for update to authenticated using (exists (select 1 from public.athletes where athletes.id = training_sessions.athlete_id and athletes.owner_id = (select auth.uid()))) with check (exists (select 1 from public.athletes where athletes.id = training_sessions.athlete_id and athletes.owner_id = (select auth.uid())));
create policy "Users can delete their own training sessions" on public.training_sessions for delete to authenticated using (exists (select 1 from public.athletes where athletes.id = training_sessions.athlete_id and athletes.owner_id = (select auth.uid())));
create trigger set_training_sessions_updated_at before update on public.training_sessions for each row execute function public.set_updated_at();
