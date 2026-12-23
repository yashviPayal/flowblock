-- Flowblock v1.1.0 database setup / migration.
-- Safe to run in Supabase SQL Editor on an existing Flowblock project.

create extension if not exists pgcrypto;

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 180),
  notes text not null default '',
  block text not null default 'Morning'
    check (block in ('Morning','Afternoon','Evening','Anytime')),
  start_time text not null default '09:00',
  end_time text not null default '10:00',
  status text not null default 'todo'
    check (status in ('todo','doing','done')),
  priority text not null default 'medium'
    check (priority in ('low','medium','high')),
  task_date date not null default current_date,
  position integer not null default 0,
  is_break boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Migration for databases created with Flowblock v1.0.0.
alter table public.tasks
  add column if not exists is_break boolean not null default false;

alter table public.tasks
  add column if not exists updated_at timestamptz not null default now();

create index if not exists tasks_user_date_idx
  on public.tasks(user_id, task_date);

create index if not exists tasks_user_date_time_idx
  on public.tasks(user_id, task_date, start_time);

alter table public.tasks enable row level security;

drop policy if exists "Users can view own tasks" on public.tasks;

create policy "Users can view own tasks"
  on public.tasks
  for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own tasks" on public.tasks;

create policy "Users can insert own tasks"
  on public.tasks
  for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own tasks" on public.tasks;

create policy "Users can update own tasks"
  on public.tasks
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own tasks" on public.tasks;

create policy "Users can delete own tasks"
  on public.tasks
  for delete
  using (auth.uid() = user_id);

create or replace function public.set_flowblock_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_flowblock_tasks_updated_at on public.tasks;

create trigger set_flowblock_tasks_updated_at
before update on public.tasks
for each row
execute function public.set_flowblock_updated_at();