-- ============================================================
-- LEVEL UP — Supabase Schema
-- Run this in Supabase SQL Editor
-- ============================================================

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- ============================================================
-- TABLES
-- ============================================================

-- User profiles (extends Supabase auth.users)
create table if not exists public.profiles (
  id uuid references auth.users(id) on delete cascade primary key,
  username text unique not null,
  avatar_emoji text default '⚔️',
  bio text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Categories (seeded defaults)
create table if not exists public.categories (
  id text primary key,  -- 'mind', 'strength', 'health', 'charisma'
  name text not null,
  icon text not null,
  color text not null,
  description text,
  sort_order int default 0
);

-- Tasks (both default and user-created)
create table if not exists public.tasks (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users(id) on delete cascade,  -- null = default task
  category_id text references public.categories(id) not null,
  name text not null,
  description text,
  base_xp int not null default 50,
  -- difficulty_curve: JSON describing how XP/requirements scale per level
  -- e.g. {"type": "linear", "multiplier": 1.1} or {"type": "step", "steps": [10, 15, 20, 30]}
  difficulty_curve jsonb default '{"type": "linear", "multiplier": 1.05}'::jsonb,
  unit text,          -- e.g. "reps", "minutes", "pages"
  base_requirement numeric, -- e.g. 10 (push-ups at level 1)
  is_default boolean default false,
  is_active boolean default true,
  created_at timestamptz default now()
);

-- User's enabled default tasks + custom tasks
create table if not exists public.user_tasks (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  task_id uuid references public.tasks(id) on delete cascade not null,
  is_enabled boolean default true,
  created_at timestamptz default now(),
  unique(user_id, task_id)
);

-- Per-category stats for each user
create table if not exists public.user_category_stats (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  category_id text references public.categories(id) not null,
  current_xp bigint default 0,
  level int default 1,
  total_xp_earned bigint default 0,
  streak_days int default 0,
  last_activity_date date,
  updated_at timestamptz default now(),
  unique(user_id, category_id)
);

-- Task completions log
create table if not exists public.task_completions (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  task_id uuid references public.tasks(id) on delete cascade not null,
  completed_at timestamptz default now(),
  xp_gained int not null,
  streak_multiplier numeric default 1.0,
  actual_value numeric,  -- e.g. how many reps done
  notes text
);

-- XP transactions log (gains and losses)
create table if not exists public.xp_transactions (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  category_id text references public.categories(id) not null,
  amount int not null,  -- positive = gain, negative = loss
  reason text not null, -- 'task_complete', 'streak_bonus', 'decay', 'level_up'
  created_at timestamptz default now()
);

-- AI insights cache
create table if not exists public.ai_insights (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  content text not null,
  insight_type text default 'weekly', -- 'weekly', 'achievement', 'recommendation'
  created_at timestamptz default now()
);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

alter table public.profiles enable row level security;
alter table public.user_tasks enable row level security;
alter table public.user_category_stats enable row level security;
alter table public.task_completions enable row level security;
alter table public.xp_transactions enable row level security;
alter table public.ai_insights enable row level security;

-- profiles
create policy "Users can view own profile" on public.profiles for select using (auth.uid() = id);
create policy "Users can update own profile" on public.profiles for update using (auth.uid() = id);
create policy "Users can insert own profile" on public.profiles for insert with check (auth.uid() = id);

-- categories (public read)
create policy "Anyone can read categories" on public.categories for select using (true);

-- tasks (default tasks public, user tasks private)
create policy "Anyone can read default tasks" on public.tasks for select using (is_default = true or user_id = auth.uid());
create policy "Users can insert own tasks" on public.tasks for insert with check (auth.uid() = user_id);
create policy "Users can update own tasks" on public.tasks for update using (auth.uid() = user_id);
create policy "Users can delete own tasks" on public.tasks for delete using (auth.uid() = user_id);

-- user_tasks
create policy "Users manage own user_tasks" on public.user_tasks for all using (auth.uid() = user_id);

-- user_category_stats
create policy "Users manage own stats" on public.user_category_stats for all using (auth.uid() = user_id);

-- task_completions
create policy "Users manage own completions" on public.task_completions for all using (auth.uid() = user_id);

-- xp_transactions
create policy "Users manage own xp_transactions" on public.xp_transactions for all using (auth.uid() = user_id);

-- ai_insights
create policy "Users manage own insights" on public.ai_insights for all using (auth.uid() = user_id);

-- ============================================================
-- SEED DATA
-- ============================================================

insert into public.categories (id, name, icon, color, description, sort_order) values
  ('mind', 'Разум', '🧠', '#4facfe', 'Интеллект, обучение, творческое мышление', 1),
  ('strength', 'Сила', '💪', '#f953c6', 'Физическая сила, выносливость, тело', 2),
  ('health', 'Здоровье', '❤️', '#00f260', 'Питание, сон, восстановление, иммунитет', 3),
  ('charisma', 'Харизма', '✨', '#f9c74f', 'Общение, уверенность, социальные навыки', 4)
on conflict (id) do nothing;

insert into public.tasks (user_id, category_id, name, description, base_xp, difficulty_curve, unit, base_requirement, is_default) values
  -- Mind
  (null, 'mind', 'Чтение', 'Читать книги, статьи, учебные материалы', 60, '{"type": "linear", "multiplier": 1.05}', 'мин', 20, true),
  (null, 'mind', 'Медитация', 'Практика осознанности и концентрации', 40, '{"type": "linear", "multiplier": 1.03}', 'мин', 10, true),
  (null, 'mind', 'Изучение языка', 'Занятия иностранным языком', 70, '{"type": "linear", "multiplier": 1.05}', 'мин', 15, true),
  (null, 'mind', 'Обучение / курс', 'Онлайн-курсы, лекции, туториалы', 80, '{"type": "linear", "multiplier": 1.05}', 'мин', 30, true),
  (null, 'mind', 'Журнал / рефлексия', 'Записи мыслей, анализ дня', 35, '{"type": "linear", "multiplier": 1.02}', 'мин', 10, true),
  -- Strength
  (null, 'strength', 'Отжимания', 'Классические отжимания от пола', 50, '{"type": "step", "steps": [10,15,20,25,30,35,40,50,60,70]}', 'раз', 10, true),
  (null, 'strength', 'Подтягивания', 'Подтягивания на турнике', 70, '{"type": "step", "steps": [3,5,7,10,12,15,18,20,25,30]}', 'раз', 3, true),
  (null, 'strength', 'Приседания', 'Классические приседания', 45, '{"type": "step", "steps": [20,25,30,40,50,60,70,80,100,120]}', 'раз', 20, true),
  (null, 'strength', 'Планка', 'Удержание планки', 40, '{"type": "step", "steps": [30,45,60,75,90,120,150,180,210,240]}', 'сек', 30, true),
  (null, 'strength', 'Пробежка', 'Бег на улице или беговой дорожке', 80, '{"type": "linear", "multiplier": 1.05}', 'км', 2, true),
  (null, 'strength', 'Тренировка в зале', 'Полноценная тренировка с упражнениями', 120, '{"type": "linear", "multiplier": 1.03}', 'мин', 45, true),
  -- Health
  (null, 'health', 'Правильное питание', 'День без вредной еды, сбалансированный рацион', 60, '{"type": "linear", "multiplier": 1.02}', 'день', 1, true),
  (null, 'health', 'Сон 8 часов', 'Полноценный качественный сон', 50, '{"type": "linear", "multiplier": 1.01}', 'час', 8, true),
  (null, 'health', 'Вода 2л', 'Выпить достаточно воды за день', 30, '{"type": "linear", "multiplier": 1.01}', 'л', 2, true),
  (null, 'health', 'Прогулка', 'Пешая прогулка на свежем воздухе', 35, '{"type": "linear", "multiplier": 1.03}', 'мин', 20, true),
  (null, 'health', 'Холодный душ', 'Закаливание и стимуляция нервной системы', 45, '{"type": "linear", "multiplier": 1.02}', 'сек', 30, true),
  (null, 'health', 'Витамины', 'Приём витаминов и добавок', 20, '{"type": "linear", "multiplier": 1.01}', 'день', 1, true),
  -- Charisma
  (null, 'charisma', 'Общение вживую', 'Новое знакомство или глубокий разговор', 70, '{"type": "linear", "multiplier": 1.05}', 'мин', 30, true),
  (null, 'charisma', 'Публичное выступление', 'Речь перед аудиторией любого размера', 120, '{"type": "linear", "multiplier": 1.08}', 'раз', 1, true),
  (null, 'charisma', 'Нетворкинг', 'Профессиональное общение, деловые контакты', 80, '{"type": "linear", "multiplier": 1.05}', 'контакт', 1, true),
  (null, 'charisma', 'Отказ от комфорта', 'Сделать что-то страшное / дискомфортное', 90, '{"type": "linear", "multiplier": 1.06}', 'раз', 1, true),
  (null, 'charisma', 'Помощь другому', 'Помочь кому-то значимым образом', 55, '{"type": "linear", "multiplier": 1.02}', 'раз', 1, true)
on conflict do nothing;

-- ============================================================
-- FUNCTIONS
-- ============================================================

-- Auto-create profile and stats on new user signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, username)
  values (new.id, coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1)));

  insert into public.user_category_stats (user_id, category_id)
  select new.id, id from public.categories;

  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Update updated_at timestamp
create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger profiles_updated_at before update on public.profiles
  for each row execute procedure public.handle_updated_at();

create trigger stats_updated_at before update on public.user_category_stats
  for each row execute procedure public.handle_updated_at();
