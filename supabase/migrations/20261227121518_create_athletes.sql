create table public.athletes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  comments text not null default '' check (char_length(comments) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index athletes_created_at_idx on public.athletes (created_at desc);

alter table public.athletes enable row level security;

grant select, insert, update, delete on public.athletes to authenticated;

create policy "Users can read their own athletes"
  on public.athletes for select to authenticated using ((select auth.uid()) = owner_id);

create policy "Users can add their own athletes"
  on public.athletes for insert to authenticated with check ((select auth.uid()) = owner_id);

create policy "Users can update their own athletes"
  on public.athletes for update to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);

create policy "Users can delete their own athletes"
  on public.athletes for delete to authenticated using ((select auth.uid()) = owner_id);

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger set_athletes_updated_at
  before update on public.athletes
  for each row execute function public.set_updated_at();
