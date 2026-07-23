-- Impulse Control schema
-- Apply once in the Supabase SQL editor (or via supabase db push)

create extension if not exists "pgcrypto";

-- Profiles (1:1 with auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  currency text not null default 'USD'
    check (currency in ('USD', 'EUR', 'GBP', 'CAD', 'AUD')),
  theme text not null default 'system'
    check (theme in ('system', 'light', 'dark')),
  timezone text not null default 'America/New_York',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  amount_cents integer not null check (amount_cents > 0),
  category text not null
    check (category in ('food', 'clothes', 'shopping', 'fun', 'pure_impulse', 'fun_drink')),
  notes text,
  "trigger" text
    check ("trigger" is null or "trigger" in ('bored', 'stress', 'work', 'celebration', 'friends', 'habit', 'other')),
  entry_date date not null, -- always set by the app using the user's timezone; do not rely on DB default
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists entries_user_date_idx on public.entries (user_id, entry_date desc);
create index if not exists entries_user_category_idx on public.entries (user_id, category);

create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  target_amount_cents integer not null check (target_amount_cents > 0),
  allocated_amount_cents integer not null default 0 check (allocated_amount_cents >= 0),
  is_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (allocated_amount_cents <= target_amount_cents)
);

create index if not exists goals_user_idx on public.goals (user_id);

create table if not exists public.achievements (
  id text primary key,
  title text not null,
  description text not null,
  icon text not null,
  criteria_type text not null
    check (criteria_type in ('entry_count', 'total_cents', 'category_count', 'streak_days')),
  criteria_value integer not null,
  criteria_meta text,
  sort_order integer not null default 0
);

create table if not exists public.user_achievements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  achievement_id text not null references public.achievements (id) on delete cascade,
  unlocked_at timestamptz not null default now(),
  unique (user_id, achievement_id)
);

create index if not exists user_achievements_user_idx on public.user_achievements (user_id);

-- updated_at helper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists entries_set_updated_at on public.entries;
create trigger entries_set_updated_at
  before update on public.entries
  for each row execute function public.set_updated_at();

drop trigger if exists goals_set_updated_at on public.goals;
create trigger goals_set_updated_at
  before update on public.goals
  for each row execute function public.set_updated_at();

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1))
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Atomic allocate with row lock + budget check
create or replace function public.allocate_to_goal(p_goal_id uuid, p_amount integer)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_user_id uuid;
  v_allocated integer;
  v_target integer;
  v_total_saved integer;
  v_total_allocated integer;
  v_unallocated integer;
  v_room integer;
  v_next integer;
begin
  if p_amount is null or p_amount <= 0 then
    raise exception 'Allocation must be a positive amount';
  end if;

  select user_id, allocated_amount_cents, target_amount_cents
    into v_user_id, v_allocated, v_target
  from public.goals
  where id = p_goal_id
  for update;

  if not found then
    raise exception 'Goal not found';
  end if;

  if auth.uid() is distinct from v_user_id then
    raise exception 'Unauthorized';
  end if;

  select coalesce(sum(amount_cents), 0) into v_total_saved
  from public.entries
  where user_id = v_user_id;

  select coalesce(sum(allocated_amount_cents), 0) into v_total_allocated
  from public.goals
  where user_id = v_user_id;

  v_unallocated := v_total_saved - v_total_allocated;
  v_room := v_target - v_allocated;

  if p_amount > least(v_unallocated, v_room) then
    raise exception 'Allocation exceeds available unallocated savings or goal room';
  end if;

  v_next := v_allocated + p_amount;

  update public.goals
  set
    allocated_amount_cents = v_next,
    is_completed = v_next >= v_target
  where id = p_goal_id;
end;
$$;

revoke all on function public.allocate_to_goal(uuid, integer) from public;
grant execute on function public.allocate_to_goal(uuid, integer) to authenticated;

-- Claw back allocations when savings drop below allocated total
create or replace function public.rebalance_goal_allocations(p_user_id uuid)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_total_saved integer;
  v_excess integer;
  g record;
  v_reduce integer;
  v_next integer;
begin
  if auth.uid() is distinct from p_user_id then
    raise exception 'Unauthorized';
  end if;

  select coalesce(sum(amount_cents), 0) into v_total_saved
  from public.entries
  where user_id = p_user_id;

  select coalesce(sum(allocated_amount_cents), 0) - v_total_saved into v_excess
  from public.goals
  where user_id = p_user_id;

  if v_excess is null or v_excess <= 0 then
    return;
  end if;

  for g in
    select id, allocated_amount_cents, target_amount_cents
    from public.goals
    where user_id = p_user_id
      and allocated_amount_cents > 0
    order by updated_at desc
    for update
  loop
    exit when v_excess <= 0;
    v_reduce := least(g.allocated_amount_cents, v_excess);
    v_next := g.allocated_amount_cents - v_reduce;
    v_excess := v_excess - v_reduce;

    update public.goals
    set
      allocated_amount_cents = v_next,
      is_completed = v_next >= g.target_amount_cents
    where id = g.id;
  end loop;
end;
$$;

-- RLS
alter table public.profiles enable row level security;
alter table public.entries enable row level security;
alter table public.goals enable row level security;
alter table public.achievements enable row level security;
alter table public.user_achievements enable row level security;

drop policy if exists "Profiles are viewable by owner" on public.profiles;
create policy "Profiles are viewable by owner"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "Profiles are updatable by owner" on public.profiles;
create policy "Profiles are updatable by owner"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "Profiles are insertable by owner" on public.profiles;
create policy "Profiles are insertable by owner"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "Profiles are deletable by owner" on public.profiles;
create policy "Profiles are deletable by owner"
  on public.profiles for delete
  using (auth.uid() = id);

drop policy if exists "Entries are viewable by owner" on public.entries;
create policy "Entries are viewable by owner"
  on public.entries for select
  using (auth.uid() = user_id);

drop policy if exists "Entries are insertable by owner" on public.entries;
create policy "Entries are insertable by owner"
  on public.entries for insert
  with check (auth.uid() = user_id);

drop policy if exists "Entries are updatable by owner" on public.entries;
create policy "Entries are updatable by owner"
  on public.entries for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Entries are deletable by owner" on public.entries;
create policy "Entries are deletable by owner"
  on public.entries for delete
  using (auth.uid() = user_id);

drop policy if exists "Goals are viewable by owner" on public.goals;
create policy "Goals are viewable by owner"
  on public.goals for select
  using (auth.uid() = user_id);

drop policy if exists "Goals are insertable by owner" on public.goals;
create policy "Goals are insertable by owner"
  on public.goals for insert
  with check (auth.uid() = user_id);

drop policy if exists "Goals are updatable by owner" on public.goals;
create policy "Goals are updatable by owner"
  on public.goals for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Goals are deletable by owner" on public.goals;
create policy "Goals are deletable by owner"
  on public.goals for delete
  using (auth.uid() = user_id);

drop policy if exists "Achievements readable by authenticated" on public.achievements;
create policy "Achievements readable by authenticated"
  on public.achievements for select
  to authenticated
  using (true);

drop policy if exists "User achievements viewable by owner" on public.user_achievements;
create policy "User achievements viewable by owner"
  on public.user_achievements for select
  using (auth.uid() = user_id);

drop policy if exists "User achievements insertable by owner" on public.user_achievements;
create policy "User achievements insertable by owner"
  on public.user_achievements for insert
  with check (auth.uid() = user_id);

drop policy if exists "User achievements deletable by owner" on public.user_achievements;
create policy "User achievements deletable by owner"
  on public.user_achievements for delete
  using (auth.uid() = user_id);

-- Seed achievements
insert into public.achievements (id, title, description, icon, criteria_type, criteria_value, criteria_meta, sort_order)
values
  ('first_save', 'First Save', 'Log your first resisted purchase.', 'sparkles', 'entry_count', 1, null, 1),
  ('saved_100', 'Saved $100', 'Reach $100 in total savings.', 'coins', 'total_cents', 10000, null, 2),
  ('saved_500', 'Saved $500', 'Reach $500 in total savings.', 'piggy-bank', 'total_cents', 50000, null, 3),
  ('drinks_10', '10 Fun Drinks Skipped', 'Skip 10 fun drink buys.', 'cup-soda', 'category_count', 10, 'fun_drink', 4),
  ('entries_50', '50 Entries', 'Log 50 impulse saves.', 'list-checks', 'entry_count', 50, null, 5),
  ('streak_7', '7-Day Streak', 'Save on 7 consecutive days.', 'flame', 'streak_days', 7, null, 6),
  ('streak_30', '30-Day Streak', 'Save on 30 consecutive days.', 'trophy', 'streak_days', 30, null, 7)
on conflict (id) do update set
  title = excluded.title,
  description = excluded.description,
  icon = excluded.icon,
  criteria_type = excluded.criteria_type,
  criteria_value = excluded.criteria_value,
  criteria_meta = excluded.criteria_meta,
  sort_order = excluded.sort_order;
