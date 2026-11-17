-- TrustEdu: initial schema
-- Principles: append-only event log, pseudonymous student IDs, row-level security.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- People & classes
-- ---------------------------------------------------------------------------
create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  role         text not null check (role in ('student', 'teacher', 'researcher')),
  -- Display name only (e.g. first name). No birth dates, addresses or e-mails here.
  display_name text not null,
  avatar_hue   smallint not null default 172 check (avatar_hue between 0 and 359),
  locale       text not null default 'de' check (locale in ('de', 'en')),
  -- Explicit consent for research use (GDPR Art. 6(1)(a) / Art. 9 where applicable).
  research_consent boolean not null default false,
  created_at   timestamptz not null default now()
);

create table public.classes (
  id         text primary key,
  name       text not null,
  subject_en text not null default 'Mathematics',
  subject_de text not null default 'Mathematik',
  created_at timestamptz not null default now()
);

create table public.class_members (
  class_id   text not null references public.classes (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  role       text not null check (role in ('student', 'teacher')),
  primary key (class_id, profile_id)
);

-- ---------------------------------------------------------------------------
-- Interaction events: the raw learning data (append-only)
-- ---------------------------------------------------------------------------
create table public.interaction_events (
  id          uuid primary key default gen_random_uuid(),
  student_id  uuid not null references public.profiles (id) on delete cascade,
  session_id  text not null,
  task_id     text not null,
  skill_id    text not null,
  type        text not null check (type in (
                'task_shown', 'answer_submitted', 'hint_requested',
                'explanation_viewed', 'tutor_message', 'task_skipped')),
  payload     jsonb not null default '{}'::jsonb,
  occurred_at timestamptz not null default now(),
  received_at timestamptz not null default now()
);

create index interaction_events_student_time on public.interaction_events (student_id, occurred_at);
create index interaction_events_session on public.interaction_events (session_id);
create index interaction_events_type on public.interaction_events (type);

-- Cached model output, so dashboards don't recompute on every request.
create table public.learner_snapshots (
  student_id  uuid primary key references public.profiles (id) on delete cascade,
  model       text not null,
  snapshot    jsonb not null,
  computed_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Row-level security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.classes enable row level security;
alter table public.class_members enable row level security;
alter table public.interaction_events enable row level security;
alter table public.learner_snapshots enable row level security;

-- Is the current user a teacher of a class this student belongs to?
create or replace function public.teaches(student uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1
    from class_members t
    join class_members s on s.class_id = t.class_id and s.role = 'student'
    where t.profile_id = auth.uid() and t.role = 'teacher' and s.profile_id = student
  );
$$;

-- Security-definer helpers avoid recursive policies on class_members.
create or replace function public.member_of(cls text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from class_members where class_id = cls and profile_id = auth.uid());
$$;

create or replace function public.teacher_of(cls text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from class_members where class_id = cls and profile_id = auth.uid() and role = 'teacher');
$$;

create policy "own profile" on public.profiles
  for select using (id = auth.uid() or public.teaches(id));

create policy "classes of members" on public.classes
  for select using (public.member_of(id));

create policy "memberships of own classes" on public.class_members
  for select using (profile_id = auth.uid() or public.teacher_of(class_id));

-- Students write only their own events; nobody can update or delete events (append-only).
create policy "students insert own events" on public.interaction_events
  for insert with check (student_id = auth.uid());

create policy "students read own events" on public.interaction_events
  for select using (student_id = auth.uid());

create policy "teachers read their students' events" on public.interaction_events
  for select using (public.teaches(student_id));

create policy "read own or taught snapshots" on public.learner_snapshots
  for select using (student_id = auth.uid() or public.teaches(student_id));

-- ---------------------------------------------------------------------------
-- Data retention: drop raw events after the school year (run nightly via pg_cron)
-- ---------------------------------------------------------------------------
create or replace function public.purge_old_events(retention interval default interval '13 months')
returns integer language sql security definer set search_path = public as $$
  with deleted as (delete from interaction_events where occurred_at < now() - retention returning 1)
  select count(*)::int from deleted;
$$;
