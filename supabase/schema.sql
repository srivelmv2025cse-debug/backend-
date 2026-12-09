-- Run this once in Supabase SQL Editor before starting the API.
-- After creating the first account in Supabase Authentication, promote it with:
-- insert into public.users (id, email, name, role)
-- select id, email, coalesce(raw_user_meta_data->>'name', email), 'admin'
-- from auth.users where email = 'your-admin-email@example.com';
create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  name text not null,
  status boolean not null default true,
  role text not null default 'user' check (role in ('admin', 'user')),
  created_at timestamptz not null default now()
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null,
  priority text not null default 'low' check (priority in ('low', 'medium', 'high')),
  status text not null default 'pending' check (status in ('pending', 'in-progress', 'completed')),
  assigned_to uuid not null references public.users(id) on delete cascade,
  assigned_by uuid not null references public.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists tasks_assigned_to_idx on public.tasks(assigned_to);
create index if not exists tasks_assigned_by_idx on public.tasks(assigned_by);
create index if not exists tasks_status_idx on public.tasks(status);

alter table public.users enable row level security;
alter table public.tasks enable row level security;
grant all on public.users, public.tasks to service_role;
