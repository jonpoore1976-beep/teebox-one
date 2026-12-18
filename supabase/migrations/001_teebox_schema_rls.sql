-- ============================================================================
-- TeeBox (teebox.one) — Production Postgres Schema, Indexes, RLS & RPCs
-- Target Region: Supabase Sydney (ap-southeast-2)
-- Run this first in Supabase SQL Editor, followed by 002_seed_victorian_clubs.sql
-- ============================================================================

create extension if not exists pgcrypto;

-- Non-exposed schema for internal RLS helper functions (never directly callable by API)
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

-- ============================================================================
-- 1. VICTORIAN CLUB & COURSE DIRECTORY
-- ============================================================================

create table if not exists public.clubs (
  id text primary key,
  name text not null unique,
  region text not null check (region in (
    'Melbourne Sandbelt',
    'Metro Melbourne',
    'Mornington Peninsula',
    'Bellarine & Surf Coast',
    'Yarra Valley & Dandenongs',
    'Gippsland',
    'Central Victoria & Murray',
    'Western & Grampians'
  )),
  suburb text not null,
  postcode text not null,
  access_type text not null check (access_type in ('Private', 'Semi-Private', 'Public')),
  verified boolean not null default false,
  tagline text,
  description text,
  website text,
  created_at timestamptz not null default now()
);

create table if not exists public.courses (
  id text primary key,
  club_id text not null references public.clubs(id) on delete cascade,
  name text not null,
  holes smallint not null check (holes in (9, 18, 27)),
  par smallint not null,
  length_metres integer,
  created_at timestamptz not null default now()
);

create table if not exists public.club_reciprocals (
  club_a_id text not null references public.clubs(id) on delete cascade,
  club_b_id text not null references public.clubs(id) on delete cascade,
  terms_note text,
  created_at timestamptz not null default now(),
  primary key (club_a_id, club_b_id),
  check (club_a_id <> club_b_id)
);

-- ============================================================================
-- 2. GOLFER PROFILES & SEPARATE PRIVATE GOLFLINK TABLE
-- ============================================================================

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  handle text not null unique check (handle ~ '^[a-z0-9._-]{3,30}$'),
  name text not null,
  avatar_initials text not null,
  avatar_bg text not null default '#164234',
  avatar_url text,
  headline text not null default 'Victorian golfer on TeeBox',
  handicap numeric(4,1),
  home_club_id text references public.clubs(id) on delete set null,
  verified_member boolean not null default false,
  is_verified_coach boolean not null default false,
  coach_academy text,
  coach_credentials text[] not null default '{}',
  instagram_handle text,
  privacy_level text not null default 'Open to Connect'
    check (privacy_level in ('Open to Connect', 'Looking for a Game', 'Club Members Only')),
  playing_preferences text[] not null default '{}',
  tier text not null default 'free' check (tier in ('free', 'golfer_plus', 'coach_pro')),
  terms_accepted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Separate RLS-protected table for opt-in GA GolfLink ID sharing
create table if not exists public.profile_golflink (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  golf_link_number text check (golf_link_number is null or golf_link_number ~ '^[0-9]{8,12}$'),
  visibility text not null default 'private'
    check (visibility in ('private', 'groups', 'connections')),
  updated_at timestamptz not null default now()
);

-- Authoritative Club Hub Admin membership (never store admin role in user_metadata!)
create table if not exists public.club_admins (
  club_id text not null references public.clubs(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role_title text not null default 'Club Administrator',
  created_at timestamptz not null default now(),
  primary key (club_id, user_id)
);

-- ============================================================================
-- 3. LIVING GOLF RESUME TABLES
-- ============================================================================

create table if not exists public.club_memberships (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  club_id text not null references public.clubs(id) on delete cascade,
  start_year smallint not null,
  end_year smallint,
  is_home_club boolean not null default false,
  verified boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.courses_played (
  user_id uuid not null references public.profiles(id) on delete cascade,
  club_id text not null references public.clubs(id) on delete cascade,
  course_id text not null references public.courses(id) on delete cascade,
  times_played integer not null default 1 check (times_played > 0),
  last_played_date date not null default current_date,
  primary key (user_id, course_id)
);

create table if not exists public.coaching_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  program_title text not null,
  institution_or_academy text not null,
  coach_user_id uuid references public.profiles(id) on delete set null,
  coach_name text not null,
  period text not null,
  focus_area text,
  created_at timestamptz not null default now()
);

create table if not exists public.endorsements (
  id uuid primary key default gen_random_uuid(),
  target_user_id uuid not null references public.profiles(id) on delete cascade,
  from_user_id uuid not null references public.profiles(id) on delete cascade,
  label text not null,
  course_id text references public.courses(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (target_user_id, from_user_id, label),
  check (target_user_id <> from_user_id)
);

create table if not exists public.played_with_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  partner_user_id uuid not null references public.profiles(id) on delete cascade,
  club_id text not null references public.clubs(id) on delete cascade,
  course_id text not null references public.courses(id) on delete cascade,
  played_date date not null default current_date,
  verified_via text not null check (verified_via in ('qr', 'round_checkin', 'group')),
  created_at timestamptz not null default now(),
  check (user_id <> partner_user_id)
);

-- ============================================================================
-- 4. CONNECTIONS, REQUESTS & COACH FOLLOWS
-- ============================================================================

create table if not exists public.connection_requests (
  id uuid primary key default gen_random_uuid(),
  from_user_id uuid not null references public.profiles(id) on delete cascade,
  to_user_id uuid not null references public.profiles(id) on delete cascade,
  note text,
  course_id text references public.courses(id) on delete set null,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'ignored')),
  created_at timestamptz not null default now(),
  check (from_user_id <> to_user_id)
);

create table if not exists public.connections (
  user_a_id uuid not null references public.profiles(id) on delete cascade,
  user_b_id uuid not null references public.profiles(id) on delete cascade,
  connected_via text not null default 'request' check (connected_via in ('request', 'qr')),
  created_at timestamptz not null default now(),
  primary key (user_a_id, user_b_id),
  check (user_a_id < user_b_id)
);

create table if not exists public.coach_follows (
  follower_id uuid not null references public.profiles(id) on delete cascade,
  coach_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, coach_id)
);

-- ============================================================================
-- 5. CLUBHOUSE FEED & ENGAGEMENT
-- ============================================================================

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('round_checkin', 'instagram', 'article', 'milestone', 'club_notice')),
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  club_id text references public.clubs(id) on delete set null,
  course_id text references public.courses(id) on delete set null,
  group_id uuid,
  tagged_partner_ids uuid[] not null default '{}',
  played_together_verified boolean not null default false,
  round_score text,
  photo_url text,
  photo_theme text,
  photo_caption text,
  instagram_meta jsonb,
  article_meta jsonb,
  milestone_meta jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.post_reactions (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('applause', 'endorse')),
  created_at timestamptz not null default now(),
  primary key (post_id, user_id, kind)
);

create table if not exists public.post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.pinned_posts (
  user_id uuid not null references public.profiles(id) on delete cascade,
  post_id uuid not null references public.posts(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, post_id)
);

-- ============================================================================
-- 6. PLAYING GROUPS, WEEKLY ROLL-CALLS & GOLF-ONLY MESSAGING
-- ============================================================================

create table if not exists public.playing_groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  tagline text not null default '',
  club_id text references public.clubs(id) on delete set null,
  newcomer_friendly boolean not null default true,
  created_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.group_members (
  group_id uuid not null references public.playing_groups(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  is_admin boolean not null default false,
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

create table if not exists public.roll_calls (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.playing_groups(id) on delete cascade,
  title text not null,
  club_id text not null references public.clubs(id) on delete cascade,
  course_id text not null references public.courses(id) on delete cascade,
  play_date date not null,
  tee_time text not null,
  max_spots smallint not null default 4 check (max_spots between 2 and 32),
  notes text,
  created_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.roll_call_votes (
  roll_call_id uuid not null references public.roll_calls(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  status text not null check (status in ('IN', 'OUT', 'STANDBY')),
  updated_at timestamptz not null default now(),
  primary key (roll_call_id, user_id)
);

create table if not exists public.group_messages (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.playing_groups(id) on delete cascade,
  sender_id uuid references public.profiles(id) on delete set null,
  is_system boolean not null default false,
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.direct_threads (
  id uuid primary key default gen_random_uuid(),
  user_a_id uuid not null references public.profiles(id) on delete cascade,
  user_b_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_a_id, user_b_id),
  check (user_a_id < user_b_id)
);

create table if not exists public.direct_messages (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references public.direct_threads(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  proposal jsonb,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- 7. CLUB ADMIN VERIFICATION, RECIPROCAL TEE TIMES & DIRECTORY QUEUES
-- ============================================================================

create table if not exists public.member_verification_requests (
  id uuid primary key default gen_random_uuid(),
  club_id text not null references public.clubs(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  ga_number text not null,
  note text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'declined')),
  decided_by uuid references public.profiles(id) on delete set null,
  decided_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.reciprocal_requests (
  id uuid primary key default gen_random_uuid(),
  requester_user_id uuid not null references public.profiles(id) on delete cascade,
  home_club_id text not null references public.clubs(id) on delete cascade,
  host_club_id text not null references public.clubs(id) on delete cascade,
  course_id text not null references public.courses(id) on delete cascade,
  preferred_date date not null,
  preferred_time_window text not null,
  players_count smallint not null default 2 check (players_count between 1 and 4),
  notes text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'declined')),
  admin_response_note text,
  decided_by uuid references public.profiles(id) on delete set null,
  decided_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.missing_club_requests (
  id uuid primary key default gen_random_uuid(),
  club_name text not null,
  suburb text not null,
  state text not null default 'VIC',
  course_names text,
  submitted_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.claim_club_requests (
  id uuid primary key default gen_random_uuid(),
  club_id text not null references public.clubs(id) on delete cascade,
  contact_name text not null,
  contact_role text not null,
  email text not null,
  submitted_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- 8. APP STORE SAFETY (BLOCK & REPORT) + COMMERCIAL ENTITLEMENTS
-- ============================================================================

create table if not exists public.blocked_users (
  blocker_id uuid not null references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

create table if not exists public.content_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  target_user_id uuid references public.profiles(id) on delete set null,
  target_post_id uuid references public.posts(id) on delete set null,
  reason text not null,
  details text,
  status text not null default 'open' check (status in ('open', 'reviewed', 'resolved')),
  created_at timestamptz not null default now()
);

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  owner_type text not null check (owner_type in ('user', 'club')),
  owner_id text not null,
  plan_code text not null check (plan_code in ('golfer_plus', 'coach_pro', 'club_hub_starter', 'club_hub_pro')),
  provider text not null check (provider in ('stripe', 'apple_iap', 'google_play', 'club_perk', 'pilot_free')),
  external_customer_id text,
  external_subscription_id text,
  status text not null check (status in ('active', 'trialing', 'past_due', 'canceled')),
  current_period_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================================
-- 9. INDEXES FOR FAST QUERIES & RLS EVALUATION
-- ============================================================================

create index if not exists idx_courses_club on public.courses(club_id);
create index if not exists idx_profiles_home_club on public.profiles(home_club_id);
create index if not exists idx_club_admins_user on public.club_admins(user_id);
create index if not exists idx_club_memberships_user on public.club_memberships(user_id);
create index if not exists idx_courses_played_club on public.courses_played(club_id);
create index if not exists idx_conn_req_to_status on public.connection_requests(to_user_id, status);
create index if not exists idx_conn_req_from_status on public.connection_requests(from_user_id, status);
create index if not exists idx_connections_b on public.connections(user_b_id);
create index if not exists idx_posts_created on public.posts(created_at desc);
create index if not exists idx_posts_author on public.posts(author_id);
create index if not exists idx_posts_club on public.posts(club_id);
create index if not exists idx_post_comments_post on public.post_comments(post_id, created_at);
create index if not exists idx_group_members_user on public.group_members(user_id);
create index if not exists idx_roll_calls_group on public.roll_calls(group_id, play_date);
create index if not exists idx_group_messages_group on public.group_messages(group_id, created_at);
create index if not exists idx_dm_thread on public.direct_messages(thread_id, created_at);
create index if not exists idx_mvr_club_status on public.member_verification_requests(club_id, status);
create index if not exists idx_reciprocal_host_status on public.reciprocal_requests(host_club_id, status);
create index if not exists idx_reciprocal_requester on public.reciprocal_requests(requester_user_id);
create index if not exists idx_blocked_blocked on public.blocked_users(blocked_id);
create index if not exists idx_subscriptions_owner on public.subscriptions(owner_type, owner_id, status);

-- ============================================================================
-- 10. PRIVATE RLS HELPER FUNCTIONS (NON-EXPOSED SCHEMA)
-- ============================================================================

create or replace function private.is_connected(p_u1 uuid, p_u2 uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.connections c
    where (c.user_a_id = least(p_u1, p_u2) and c.user_b_id = greatest(p_u1, p_u2))
  );
$$;

create or replace function private.shares_playing_group(p_u1 uuid, p_u2 uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.group_members gm1
    join public.group_members gm2 on gm1.group_id = gm2.group_id
    where gm1.user_id = p_u1 and gm2.user_id = p_u2
  );
$$;

create or replace function private.is_group_member(p_group_id uuid, p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.group_members gm
    where gm.group_id = p_group_id and gm.user_id = p_user_id
  );
$$;

create or replace function private.is_club_admin(p_club_id text, p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.club_admins ca
    where ca.club_id = p_club_id and ca.user_id = p_user_id
  );
$$;

create or replace function private.is_blocked_between(p_u1 uuid, p_u2 uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.blocked_users b
    where (b.blocker_id = p_u1 and b.blocked_id = p_u2)
       or (b.blocker_id = p_u2 and b.blocked_id = p_u1)
  );
$$;

grant execute on function private.is_connected(uuid, uuid) to authenticated;
grant execute on function private.shares_playing_group(uuid, uuid) to authenticated;
grant execute on function private.is_group_member(uuid, uuid) to authenticated;
grant execute on function private.is_club_admin(text, uuid) to authenticated;
grant execute on function private.is_blocked_between(uuid, uuid) to authenticated;

-- ============================================================================
-- 11. ENABLE ROW LEVEL SECURITY ON EVERY PUBLIC TABLE
-- ============================================================================

alter table public.clubs enable row level security;
alter table public.courses enable row level security;
alter table public.club_reciprocals enable row level security;
alter table public.club_admins enable row level security;
alter table public.profiles enable row level security;
alter table public.profile_golflink enable row level security;
alter table public.club_memberships enable row level security;
alter table public.courses_played enable row level security;
alter table public.coaching_records enable row level security;
alter table public.endorsements enable row level security;
alter table public.played_with_logs enable row level security;
alter table public.connection_requests enable row level security;
alter table public.connections enable row level security;
alter table public.coach_follows enable row level security;
alter table public.posts enable row level security;
alter table public.post_reactions enable row level security;
alter table public.post_comments enable row level security;
alter table public.pinned_posts enable row level security;
alter table public.playing_groups enable row level security;
alter table public.group_members enable row level security;
alter table public.roll_calls enable row level security;
alter table public.roll_call_votes enable row level security;
alter table public.group_messages enable row level security;
alter table public.direct_threads enable row level security;
alter table public.direct_messages enable row level security;
alter table public.member_verification_requests enable row level security;
alter table public.reciprocal_requests enable row level security;
alter table public.missing_club_requests enable row level security;
alter table public.claim_club_requests enable row level security;
alter table public.blocked_users enable row level security;
alter table public.content_reports enable row level security;
alter table public.subscriptions enable row level security;

-- ============================================================================
-- 12. RLS POLICIES
-- ============================================================================

-- Clubs & Courses: readable by all authenticated & anon users (for onboarding picker)
create policy "clubs_read_all" on public.clubs for select to anon, authenticated using (true);
create policy "courses_read_all" on public.courses for select to anon, authenticated using (true);
create policy "reciprocals_read_all" on public.club_reciprocals for select to authenticated using (true);
create policy "club_admins_read_auth" on public.club_admins for select to authenticated using (true);

-- Profiles: readable by authenticated users unless blocked
create policy "profiles_select_not_blocked" on public.profiles
  for select to authenticated
  using (not private.is_blocked_between((select auth.uid()), id));

create policy "profiles_insert_own" on public.profiles
  for insert to authenticated
  with check ((select auth.uid()) = id);

create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Granular Opt-In GolfLink ID RLS (Private / Groups / Connections / Club Admin Review)
create policy "golflink_select_granular" on public.profile_golflink
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or (
      not private.is_blocked_between((select auth.uid()), user_id)
      and (
        (visibility = 'connections' and (
          private.is_connected((select auth.uid()), user_id)
          or private.shares_playing_group((select auth.uid()), user_id)
        ))
        or (visibility = 'groups' and private.shares_playing_group((select auth.uid()), user_id))
        or exists (
          select 1 from public.reciprocal_requests rr
          where rr.requester_user_id = profile_golflink.user_id
            and private.is_club_admin(rr.host_club_id, (select auth.uid()))
        )
        or exists (
          select 1 from public.member_verification_requests mv
          where mv.user_id = profile_golflink.user_id
            and private.is_club_admin(mv.club_id, (select auth.uid()))
        )
      )
    )
  );

create policy "golflink_insert_own" on public.profile_golflink
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "golflink_update_own" on public.profile_golflink
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Resume tables
create policy "club_memberships_select" on public.club_memberships for select to authenticated using (true);
create policy "club_memberships_manage_own" on public.club_memberships for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create policy "courses_played_select" on public.courses_played for select to authenticated using (true);
create policy "courses_played_manage_own" on public.courses_played for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create policy "coaching_records_select" on public.coaching_records for select to authenticated using (true);
create policy "coaching_records_manage_own" on public.coaching_records for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create policy "endorsements_select" on public.endorsements for select to authenticated using (true);
create policy "endorsements_insert_own" on public.endorsements for insert to authenticated
  with check ((select auth.uid()) = from_user_id);

create policy "played_with_select" on public.played_with_logs for select to authenticated using (true);
create policy "played_with_insert_own" on public.played_with_logs for insert to authenticated
  with check ((select auth.uid()) = user_id);

-- Connection requests & connections
create policy "conn_req_select_party" on public.connection_requests for select to authenticated
  using ((select auth.uid()) = from_user_id or (select auth.uid()) = to_user_id);

create policy "conn_req_insert_sender" on public.connection_requests for insert to authenticated
  with check (
    (select auth.uid()) = from_user_id
    and not private.is_blocked_between((select auth.uid()), to_user_id)
  );

create policy "conn_req_update_recipient" on public.connection_requests for update to authenticated
  using ((select auth.uid()) = to_user_id)
  with check ((select auth.uid()) = to_user_id);

create policy "conn_req_delete_sender" on public.connection_requests for delete to authenticated
  using ((select auth.uid()) = from_user_id and status = 'pending');

create policy "connections_select_auth" on public.connections for select to authenticated
  using (not private.is_blocked_between((select auth.uid()), user_a_id)
     and not private.is_blocked_between((select auth.uid()), user_b_id));

create policy "coach_follows_manage_own" on public.coach_follows for all to authenticated
  using ((select auth.uid()) = follower_id) with check ((select auth.uid()) = follower_id);

-- Clubhouse Feed
create policy "posts_select_not_blocked" on public.posts for select to authenticated
  using (not private.is_blocked_between((select auth.uid()), author_id));

create policy "posts_insert_own" on public.posts for insert to authenticated
  with check ((select auth.uid()) = author_id);

create policy "posts_delete_own" on public.posts for delete to authenticated
  using ((select auth.uid()) = author_id);

create policy "post_reactions_select" on public.post_reactions for select to authenticated using (true);
create policy "post_reactions_manage_own" on public.post_reactions for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create policy "post_comments_select" on public.post_comments for select to authenticated
  using (not private.is_blocked_between((select auth.uid()), author_id));
create policy "post_comments_insert_own" on public.post_comments for insert to authenticated
  with check ((select auth.uid()) = author_id);

create policy "pinned_posts_select" on public.pinned_posts for select to authenticated using (true);
create policy "pinned_posts_manage_own" on public.pinned_posts for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Playing Groups, Roll-Calls & Group Chat
create policy "groups_select_auth" on public.playing_groups for select to authenticated using (true);
create policy "groups_insert_auth" on public.playing_groups for insert to authenticated
  with check ((select auth.uid()) = created_by);
create policy "groups_update_admin" on public.playing_groups for update to authenticated
  using (
    (select auth.uid()) = created_by
    or (club_id is not null and private.is_club_admin(club_id, (select auth.uid())))
  )
  with check (
    (select auth.uid()) = created_by
    or (club_id is not null and private.is_club_admin(club_id, (select auth.uid())))
  );

create policy "group_members_select_auth" on public.group_members for select to authenticated using (true);
create policy "group_members_insert_self_or_member" on public.group_members for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    or private.is_group_member(group_id, (select auth.uid()))
  );

create policy "roll_calls_select_member" on public.roll_calls for select to authenticated
  using (private.is_group_member(group_id, (select auth.uid())));
create policy "roll_calls_insert_member" on public.roll_calls for insert to authenticated
  with check (
    (select auth.uid()) = created_by
    and private.is_group_member(group_id, (select auth.uid()))
  );

create policy "roll_call_votes_select_member" on public.roll_call_votes for select to authenticated
  using (exists (
    select 1 from public.roll_calls rc
    where rc.id = roll_call_votes.roll_call_id
      and private.is_group_member(rc.group_id, (select auth.uid()))
  ));

create policy "group_messages_select_member" on public.group_messages for select to authenticated
  using (private.is_group_member(group_id, (select auth.uid())));
create policy "group_messages_insert_member" on public.group_messages for insert to authenticated
  with check (
    (select auth.uid()) = sender_id
    and is_system = false
    and private.is_group_member(group_id, (select auth.uid()))
  );

-- Direct Messages (strictly limited to the two participants)
create policy "dm_threads_select_party" on public.direct_threads for select to authenticated
  using ((select auth.uid()) = user_a_id or (select auth.uid()) = user_b_id);
create policy "dm_threads_insert_party" on public.direct_threads for insert to authenticated
  with check (
    ((select auth.uid()) = user_a_id or (select auth.uid()) = user_b_id)
    and not private.is_blocked_between(user_a_id, user_b_id)
  );

create policy "dm_messages_select_party" on public.direct_messages for select to authenticated
  using (exists (
    select 1 from public.direct_threads dt
    where dt.id = direct_messages.thread_id
      and ((select auth.uid()) = dt.user_a_id or (select auth.uid()) = dt.user_b_id)
  ));
create policy "dm_messages_insert_party" on public.direct_messages for insert to authenticated
  with check (
    (select auth.uid()) = sender_id
    and exists (
      select 1 from public.direct_threads dt
      where dt.id = direct_messages.thread_id
        and ((select auth.uid()) = dt.user_a_id or (select auth.uid()) = dt.user_b_id)
        and not private.is_blocked_between(dt.user_a_id, dt.user_b_id)
    )
  );
create policy "dm_messages_update_proposal" on public.direct_messages for update to authenticated
  using (exists (
    select 1 from public.direct_threads dt
    where dt.id = direct_messages.thread_id
      and ((select auth.uid()) = dt.user_a_id or (select auth.uid()) = dt.user_b_id)
  ))
  with check (exists (
    select 1 from public.direct_threads dt
    where dt.id = direct_messages.thread_id
      and ((select auth.uid()) = dt.user_a_id or (select auth.uid()) = dt.user_b_id)
  ));

-- Club Verification & Reciprocal Tee-Time Requests
create policy "mvr_select_owner_or_admin" on public.member_verification_requests for select to authenticated
  using ((select auth.uid()) = user_id or private.is_club_admin(club_id, (select auth.uid())));
create policy "mvr_insert_own" on public.member_verification_requests for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "mvr_update_admin" on public.member_verification_requests for update to authenticated
  using (private.is_club_admin(club_id, (select auth.uid())))
  with check (private.is_club_admin(club_id, (select auth.uid())));

create policy "reciprocal_select_owner_or_admin" on public.reciprocal_requests for select to authenticated
  using ((select auth.uid()) = requester_user_id or private.is_club_admin(host_club_id, (select auth.uid())));
create policy "reciprocal_insert_own" on public.reciprocal_requests for insert to authenticated
  with check ((select auth.uid()) = requester_user_id);
create policy "reciprocal_update_admin" on public.reciprocal_requests for update to authenticated
  using (private.is_club_admin(host_club_id, (select auth.uid())))
  with check (private.is_club_admin(host_club_id, (select auth.uid())));

-- Missing / Claim Club Requests
create policy "missing_clubs_insert_auth" on public.missing_club_requests for insert to authenticated
  with check ((select auth.uid()) = submitted_by);
create policy "missing_clubs_select_own" on public.missing_club_requests for select to authenticated
  using ((select auth.uid()) = submitted_by);

create policy "claim_clubs_insert_auth" on public.claim_club_requests for insert to authenticated
  with check ((select auth.uid()) = submitted_by);
create policy "claim_clubs_select_own" on public.claim_club_requests for select to authenticated
  using ((select auth.uid()) = submitted_by);

-- App Store Safety (Block & Report) & Subscriptions
create policy "blocked_manage_own" on public.blocked_users for all to authenticated
  using ((select auth.uid()) = blocker_id) with check ((select auth.uid()) = blocker_id);

create policy "reports_insert_own" on public.content_reports for insert to authenticated
  with check ((select auth.uid()) = reporter_id);
create policy "reports_select_own" on public.content_reports for select to authenticated
  using ((select auth.uid()) = reporter_id);

create policy "subscriptions_select_owner" on public.subscriptions for select to authenticated
  using (
    (owner_type = 'user' and owner_id = (select auth.uid())::text)
    or (owner_type = 'club' and private.is_club_admin(owner_id, (select auth.uid())))
  );

-- ============================================================================
-- 13. ATOMIC RPCs (ROLL-CALL STANDBY PROMOTION, CONNECTION ACCEPT, 2ND DEGREE)
-- ============================================================================

create or replace function public.accept_connection_request(p_request_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_req public.connection_requests%rowtype;
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  select * into v_req
  from public.connection_requests
  where id = p_request_id and to_user_id = v_uid and status = 'pending'
  for update;

  if not found then
    raise exception 'Pending connection request not found';
  end if;

  update public.connection_requests
  set status = 'accepted'
  where id = p_request_id;

  insert into public.connections (user_a_id, user_b_id, connected_via)
  values (least(v_req.from_user_id, v_req.to_user_id), greatest(v_req.from_user_id, v_req.to_user_id), 'request')
  on conflict do nothing;
end;
$$;

create or replace function public.vote_roll_call(p_roll_call_id uuid, p_status text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_rc public.roll_calls%rowtype;
  v_prev_status text;
  v_in_count integer;
  v_effective text := p_status;
  v_promoted_uid uuid;
  v_voter_name text;
  v_promoted_name text;
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;
  if p_status not in ('IN', 'OUT', 'STANDBY') then
    raise exception 'Invalid roll-call status';
  end if;

  select * into v_rc from public.roll_calls where id = p_roll_call_id for update;
  if not found then
    raise exception 'Roll-call not found';
  end if;
  if not private.is_group_member(v_rc.group_id, v_uid) then
    raise exception 'Not a member of this playing group';
  end if;

  select status into v_prev_status
  from public.roll_call_votes
  where roll_call_id = p_roll_call_id and user_id = v_uid;

  select count(*) into v_in_count
  from public.roll_call_votes
  where roll_call_id = p_roll_call_id and status = 'IN' and user_id <> v_uid;

  if p_status = 'IN' and v_in_count >= v_rc.max_spots then
    v_effective := 'STANDBY';
  end if;

  insert into public.roll_call_votes (roll_call_id, user_id, status, updated_at)
  values (p_roll_call_id, v_uid, v_effective, now())
  on conflict (roll_call_id, user_id)
  do update set status = excluded.status, updated_at = now();

  -- Auto-promote earliest STANDBY player when an IN player switches to OUT
  if v_prev_status = 'IN' and v_effective = 'OUT' then
    select user_id into v_promoted_uid
    from public.roll_call_votes
    where roll_call_id = p_roll_call_id and status = 'STANDBY'
    order by updated_at asc
    limit 1;

    if v_promoted_uid is not null then
      update public.roll_call_votes
      set status = 'IN', updated_at = now()
      where roll_call_id = p_roll_call_id and user_id = v_promoted_uid;

      select name into v_voter_name from public.profiles where id = v_uid;
      select name into v_promoted_name from public.profiles where id = v_promoted_uid;

      insert into public.group_messages (group_id, sender_id, is_system, body)
      values (
        v_rc.group_id,
        null,
        true,
        format('Spot opened! %s switched to OUT — %s was automatically promoted from STANDBY to IN.', v_voter_name, v_promoted_name)
      );
    end if;
  end if;

  return jsonb_build_object(
    'effective_status', v_effective,
    'promoted_user_id', v_promoted_uid,
    'promoted_name', v_promoted_name
  );
end;
$$;

create or replace function public.decide_member_verification(p_request_id uuid, p_decision text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_req public.member_verification_requests%rowtype;
begin
  if v_uid is null then raise exception 'Not authenticated'; end if;
  if p_decision not in ('approved', 'declined') then raise exception 'Invalid decision'; end if;

  select * into v_req from public.member_verification_requests where id = p_request_id for update;
  if not found then raise exception 'Request not found'; end if;
  if not private.is_club_admin(v_req.club_id, v_uid) then raise exception 'Not authorized'; end if;

  update public.member_verification_requests
  set status = p_decision, decided_by = v_uid, decided_at = now()
  where id = p_request_id;

  if p_decision = 'approved' then
    update public.profiles
    set verified_member = true, home_club_id = v_req.club_id, updated_at = now()
    where id = v_req.user_id;
  end if;
end;
$$;

revoke execute on function public.accept_connection_request(uuid) from public;
revoke execute on function public.vote_roll_call(uuid, text) from public;
revoke execute on function public.decide_member_verification(uuid, text) from public;
grant execute on function public.accept_connection_request(uuid) to authenticated;
grant execute on function public.vote_roll_call(uuid, text) to authenticated;
grant execute on function public.decide_member_verification(uuid, text) to authenticated;

-- ============================================================================
-- 14. STORAGE BUCKETS & POLICIES (AVATARS & ROUND PHOTOS)
-- ============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('avatars', 'avatars', true, 2097152, array['image/jpeg', 'image/png', 'image/webp']),
  ('round-photos', 'round-photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- Avatars: public read, owner-scoped insert + select + update + delete (required for upsert!)
create policy "avatars_public_read" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'avatars');

create policy "avatars_owner_insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "avatars_owner_update" on storage.objects
  for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "avatars_owner_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "round_photos_public_read" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'round-photos');

create policy "round_photos_owner_insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'round-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "round_photos_owner_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'round-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
