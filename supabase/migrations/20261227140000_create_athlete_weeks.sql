create table public.athlete_weeks (
  id uuid primary key default gen_random_uuid(),
  athlete_id uuid not null references public.athletes (id) on delete cascade,
  week_number smallint not null check (week_number between 1 and 53),
  start_date date not null,
  end_date date not null,
  arrows_volume integer not null default 1000 check (arrows_volume >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint athlete_weeks_monday_start check (extract(isodow from start_date) = 1),
  constraint athlete_weeks_saturday_end check (end_date = start_date + 5),
  constraint athlete_weeks_number_matches_start check (week_number = extract(week from start_date)),
  constraint athlete_weeks_unique_athlete_start unique (athlete_id, start_date)
);

create index athlete_weeks_athlete_start_idx on public.athlete_weeks (athlete_id, start_date desc);

alter table public.athlete_weeks enable row level security;

grant select, insert, update, delete on public.athlete_weeks to authenticated;

create policy "Users can read their own athlete weeks"
  on public.athlete_weeks for select to authenticated
  using (exists (
    select 1 from public.athletes
    where athletes.id = athlete_weeks.athlete_id
      and athletes.owner_id = (select auth.uid())
  ));

create policy "Users can add their own athlete weeks"
  on public.athlete_weeks for insert to authenticated
  with check (exists (
    select 1 from public.athletes
    where athletes.id = athlete_weeks.athlete_id
      and athletes.owner_id = (select auth.uid())
  ));

create policy "Users can update their own athlete weeks"
  on public.athlete_weeks for update to authenticated
  using (exists (
    select 1 from public.athletes
    where athletes.id = athlete_weeks.athlete_id
      and athletes.owner_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.athletes
    where athletes.id = athlete_weeks.athlete_id
      and athletes.owner_id = (select auth.uid())
  ));

create policy "Users can delete their own athlete weeks"
  on public.athlete_weeks for delete to authenticated
  using (exists (
    select 1 from public.athletes
    where athletes.id = athlete_weeks.athlete_id
      and athletes.owner_id = (select auth.uid())
  ));

create trigger set_athlete_weeks_updated_at
  before update on public.athlete_weeks
  for each row execute function public.set_updated_at();
