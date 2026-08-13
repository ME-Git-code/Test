-- Run this in the Supabase SQL editor (Project > SQL Editor > New query)

create extension if not exists "uuid-ossp";

create table if not exists test_attempts (
  id uuid primary key default uuid_generate_v4(),
  created_at timestamptz default now(),
  user_id uuid null,
  module text not null check (module in ('reading', 'listening')),
  test_title text not null,
  raw_score int not null,
  max_score int not null,
  theta numeric not null,
  band_score numeric not null,
  answers jsonb not null,
  item_difficulties jsonb not null
);

create table if not exists writing_attempts (
  id uuid primary key default uuid_generate_v4(),
  created_at timestamptz default now(),
  user_id uuid null,
  prompt text not null,
  essay_text text not null,
  word_count int not null,
  task_achievement numeric not null,
  coherence_cohesion numeric not null,
  lexical_resource numeric not null,
  grammar_accuracy numeric not null,
  overall_band numeric not null,
  feedback text
);

-- Enable Row Level Security
alter table test_attempts enable row level security;
alter table writing_attempts enable row level security;

-- Allow anonymous inserts + reads for demo purposes.
-- Tighten these policies once you add real authentication.
create policy "Allow public insert on test_attempts"
  on test_attempts for insert
  to anon
  with check (true);

create policy "Allow public read on test_attempts"
  on test_attempts for select
  to anon
  using (true);

create policy "Allow public insert on writing_attempts"
  on writing_attempts for insert
  to anon
  with check (true);

create policy "Allow public read on writing_attempts"
  on writing_attempts for select
  to anon
  using (true);
