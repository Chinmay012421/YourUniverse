-- YourUniverse Stage 2+ Upgrade Migration: Supabase Auth Profiles & Persistent User Game Libraries
-- Preserves all existing Stage 1 tables and data.

-- 1. Extend profiles for OAuth & Email authentication without storing passwords
alter table public.profiles
  add column if not exists email text,
  add column if not exists auth_provider text default 'email',
  add column if not exists favorite_games text[] default '{}',
  add column if not exists show_activity boolean default true;

create index if not exists idx_profiles_username on public.profiles(username);

-- 2. Extend user_games to support external catalogue IDs and library status lists
alter table public.user_games
  alter column game_id drop not null;

alter table public.user_games
  add column if not exists external_game_id text,
  add column if not exists provider_source text default 'rawg',
  add column if not exists game_title text,
  add column if not exists game_cover text,
  add column if not exists game_platforms text[] default '{}',
  add column if not exists list_status text default 'want_to_play'
    check (list_status in ('favorite', 'playing', 'completed', 'want_to_play', 'dropped'));

-- Unique constraint per user + external catalogue item (when using external providers)
create unique index if not exists idx_user_games_user_external
  on public.user_games(user_id, provider_source, external_game_id)
  where external_game_id is not null;

-- 3. Safely auto-provision a profile row on Supabase Auth signup (Email, Google, Discord)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  base_username text;
  final_username text;
  display text;
  avatar text;
  provider_name text;
begin
  provider_name := coalesce(new.raw_app_meta_data ->> 'provider', 'email');
  display := coalesce(
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'name',
    new.raw_user_meta_data ->> 'custom_claims' ->> 'global_name',
    split_part(coalesce(new.email, 'gamer'), '@', 1)
  );
  avatar := coalesce(
    new.raw_user_meta_data ->> 'avatar_url',
    new.raw_user_meta_data ->> 'picture'
  );
  base_username := lower(regexp_replace(
    coalesce(
      new.raw_user_meta_data ->> 'preferred_username',
      new.raw_user_meta_data ->> 'user_name',
      new.raw_user_meta_data ->> 'username',
      split_part(coalesce(new.email, 'player'), '@', 1)
    ),
    '[^a-zA-Z0-9_-]',
    '_',
    'g'
  ));
  if length(base_username) < 3 then
    base_username := 'player';
  end if;
  final_username := left(base_username, 18) || '_' || substr(replace(new.id::text, '-', ''), 1, 5);

  insert into public.profiles (
    id,
    username,
    display_name,
    email,
    avatar_url,
    auth_provider
  )
  values (
    new.id,
    final_username,
    display,
    new.email,
    avatar,
    provider_name
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 4. Row Level Security Policies for profiles & user_games
drop policy if exists "Public profiles are viewable when public or owned" on public.profiles;
create policy "Public profiles are viewable when public or owned"
  on public.profiles for select
  using (privacy_public = true or auth.uid() = id);

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "Users can view own game library and reviews" on public.user_games;
create policy "Users can view own game library and reviews"
  on public.user_games for select
  using (auth.uid() = user_id or review_text is not null);

drop policy if exists "Users can insert own game library entries" on public.user_games;
create policy "Users can insert own game library entries"
  on public.user_games for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own game library entries" on public.user_games;
create policy "Users can update own game library entries"
  on public.user_games for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own game library entries" on public.user_games;
create policy "Users can delete own game library entries"
  on public.user_games for delete
  using (auth.uid() = user_id);
