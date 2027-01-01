-- Neon schema. Safe to re-run. Paste into the Neon SQL editor, or:
--   psql "$DATABASE_URL" -f schema.sql
-- user_id is always the Clerk user id.

create table if not exists profiles (
  user_id          text primary key,
  email            text,
  full_name        text,
  avatar_url       text,
  legal_acceptance jsonb,
  updated_at       timestamptz not null default now()
);

create table if not exists user_metrics (
  user_id              text primary key,
  age                  int not null,
  gender               text not null,
  weight_kg            double precision not null,
  height_cm            double precision not null,
  target_weight        double precision,
  activity_level       text not null,
  health_goal          text not null,
  weekly_goal          text not null,
  daily_calorie_target int,
  cuisine_preferences  text,
  diet_preferences     text,
  allergies            text,
  injuries             text,
  updated_at           timestamptz not null default now()
);

create table if not exists weight_logs (
  user_id   text not null,
  logged_at date not null,
  weight    double precision not null,
  primary key (user_id, logged_at)
);

-- plan_days: [{ id, day_number, total_calories, meals: [...] }], always read and written whole.
create table if not exists meal_plans (
  id         uuid primary key,
  user_id    text not null,
  status     text not null check (status in ('active', 'archived')),
  start_date date not null,
  plan_days  jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists meal_plans_user_created on meal_plans (user_id, created_at desc);

create table if not exists shopping_items (
  id         bigint generated always as identity primary key,
  user_id    text not null,
  plan_id    uuid not null references meal_plans (id) on delete cascade,
  item_name  text not null,
  is_checked boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists shopping_items_plan on shopping_items (plan_id);
create index if not exists shopping_items_user on shopping_items (user_id);

create table if not exists generation_locks (
  user_id      text primary key,
  locked_until timestamptz not null
);
