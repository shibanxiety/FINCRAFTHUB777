create table if not exists public.fch_saved_calculations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  tool_id text not null check (tool_id ~ '^[a-z0-9-]{1,80}$'),
  title text not null check (char_length(title) between 1 and 160),
  category text not null check (char_length(category) between 1 and 80),
  summary text not null default '' check (char_length(summary) <= 1000),
  input_data jsonb not null default '{}'::jsonb check (jsonb_typeof(input_data) = 'object' and pg_column_size(input_data) < 131072),
  output_data jsonb not null default '{}'::jsonb check (jsonb_typeof(output_data) = 'object' and pg_column_size(output_data) < 131072),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists fch_saved_calculations_user_created_idx on public.fch_saved_calculations (user_id, created_at desc);
alter table public.fch_saved_calculations enable row level security;
create policy fch_saved_calculations_select_own on public.fch_saved_calculations for select to authenticated using (user_id = (select auth.uid()) and (select private.is_active_user()));
create policy fch_saved_calculations_insert_own on public.fch_saved_calculations for insert to authenticated with check (user_id = (select auth.uid()) and (select private.is_active_user()));
create policy fch_saved_calculations_update_own on public.fch_saved_calculations for update to authenticated using (user_id = (select auth.uid()) and (select private.is_active_user())) with check (user_id = (select auth.uid()) and (select private.is_active_user()));
create policy fch_saved_calculations_delete_own on public.fch_saved_calculations for delete to authenticated using (user_id = (select auth.uid()) and (select private.is_active_user()));
grant select, insert, update, delete on public.fch_saved_calculations to authenticated;
create table if not exists public.fch_workspace_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  theme text not null default 'dark' check (theme in ('dark','light')),
  home_module text not null default 'overview' check (home_module in ('overview','tools','calendar','saved')),
  preferred_currency text not null default 'INR' check (preferred_currency ~ '^[A-Z]{3}$'),
  updated_at timestamptz not null default now()
);
alter table public.fch_workspace_preferences enable row level security;
create policy fch_workspace_preferences_select_own on public.fch_workspace_preferences for select to authenticated using (user_id = (select auth.uid()) and (select private.is_active_user()));
create policy fch_workspace_preferences_insert_own on public.fch_workspace_preferences for insert to authenticated with check (user_id = (select auth.uid()) and (select private.is_active_user()));
create policy fch_workspace_preferences_update_own on public.fch_workspace_preferences for update to authenticated using (user_id = (select auth.uid()) and (select private.is_active_user())) with check (user_id = (select auth.uid()) and (select private.is_active_user()));
grant select, insert, update on public.fch_workspace_preferences to authenticated;
