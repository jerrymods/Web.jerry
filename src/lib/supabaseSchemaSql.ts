export const SUPABASE_SETUP_SQL = `-- Karuna College of Nursing — Supabase Schema & Secure Host RPC Setup
-- Paste and run this once in Supabase Dashboard -> SQL Editor -> New Query

create table if not exists public.invitations (
  id text primary key,
  college_name text not null,
  event_title text not null,
  event_subtitle text not null default '',
  course_name text not null,
  academic_year text not null,
  default_semester text not null,
  event_date text not null,
  event_time text not null,
  venue text not null,
  host_name text not null,
  host_role text not null default '',
  welcome_message text not null default '',
  dress_code_title text not null,
  dress_code_description text not null default '',
  dress_code_colors jsonb not null default '["#111010","#7A1E2E","#C89D4C","#F4EFE6"]'::jsonb,
  highlights jsonb not null default '[]'::jsonb,
  rsvp_deadline text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists public.rsvps (
  id text primary key,
  invite_id text not null,
  guest_name text not null,
  semester text not null,
  course text not null,
  batch_year text not null,
  status text not null check (status in ('attending', 'maybe', 'declined')),
  outfit_vibe text not null default '',
  song_request text not null default '',
  note_to_seniors text not null default '',
  checked_in boolean not null default false,
  pass_code text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_rsvps_invite_created
  on public.rsvps (invite_id, created_at desc);

alter table public.invitations enable row level security;
alter table public.rsvps enable row level security;

drop policy if exists "Public can read invitations" on public.invitations;
create policy "Public can read invitations"
  on public.invitations
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Public can insert rsvps" on public.rsvps;
create policy "Public can insert rsvps"
  on public.rsvps
  for insert
  to anon, authenticated
  with check (
    char_length(trim(guest_name)) >= 1
    and char_length(guest_name) <= 80
    and checked_in = false
    and status in ('attending', 'maybe', 'declined')
  );

create or replace function public._kcn_verify_host(p_user text, p_pass text)
returns boolean
language sql
immutable
set search_path = public, pg_catalog
as $$
  select encode(
    sha256(convert_to(coalesce(trim(p_user), '') || ':' || coalesce(p_pass, ''), 'UTF8')),
    'hex'
  ) = '073d5fad47bc4141f028c5a1e9464fec555729a8bf65864fa40341099b5a2bdf';
$$;

create or replace function public.host_verify_login(p_user text, p_pass text)
returns boolean
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
begin
  return public._kcn_verify_host(p_user, p_pass);
end;
$$;

create or replace function public.host_list_rsvps(
  p_invite_id text,
  p_user text,
  p_pass text
)
returns setof public.rsvps
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
begin
  if not public._kcn_verify_host(p_user, p_pass) then
    raise exception 'Unauthorized host credentials' using errcode = '42501';
  end if;

  return query
  select *
  from public.rsvps
  where invite_id = p_invite_id
  order by created_at desc
  limit 250;
end;
$$;

create or replace function public.host_upsert_invitation(
  p_id text,
  p_college_name text,
  p_event_title text,
  p_event_subtitle text,
  p_course_name text,
  p_academic_year text,
  p_default_semester text,
  p_event_date text,
  p_event_time text,
  p_venue text,
  p_host_name text,
  p_host_role text,
  p_welcome_message text,
  p_dress_code_title text,
  p_dress_code_description text,
  p_dress_code_colors jsonb,
  p_highlights jsonb,
  p_rsvp_deadline text,
  p_user text,
  p_pass text
)
returns public.invitations
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_row public.invitations;
begin
  if not public._kcn_verify_host(p_user, p_pass) then
    raise exception 'Unauthorized host credentials' using errcode = '42501';
  end if;

  insert into public.invitations (
    id, college_name, event_title, event_subtitle, course_name, academic_year,
    default_semester, event_date, event_time, venue, host_name, host_role,
    welcome_message, dress_code_title, dress_code_description, dress_code_colors,
    highlights, rsvp_deadline, updated_at
  )
  values (
    p_id, p_college_name, p_event_title, coalesce(p_event_subtitle, ''), p_course_name,
    p_academic_year, p_default_semester, p_event_date, p_event_time, p_venue,
    p_host_name, coalesce(p_host_role, ''), coalesce(p_welcome_message, ''),
    p_dress_code_title, coalesce(p_dress_code_description, ''),
    coalesce(p_dress_code_colors, '[]'::jsonb), coalesce(p_highlights, '[]'::jsonb),
    coalesce(p_rsvp_deadline, ''), now()
  )
  on conflict (id) do update set
    college_name = excluded.college_name,
    event_title = excluded.event_title,
    event_subtitle = excluded.event_subtitle,
    course_name = excluded.course_name,
    academic_year = excluded.academic_year,
    default_semester = excluded.default_semester,
    event_date = excluded.event_date,
    event_time = excluded.event_time,
    venue = excluded.venue,
    host_name = excluded.host_name,
    host_role = excluded.host_role,
    welcome_message = excluded.welcome_message,
    dress_code_title = excluded.dress_code_title,
    dress_code_description = excluded.dress_code_description,
    dress_code_colors = excluded.dress_code_colors,
    highlights = excluded.highlights,
    rsvp_deadline = excluded.rsvp_deadline,
    updated_at = now()
  returning * into v_row;

  return v_row;
end;
$$;

create or replace function public.host_update_rsvp(
  p_invite_id text,
  p_rsvp_id text,
  p_checked_in boolean,
  p_status text,
  p_user text,
  p_pass text
)
returns public.rsvps
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_row public.rsvps;
begin
  if not public._kcn_verify_host(p_user, p_pass) then
    raise exception 'Unauthorized host credentials' using errcode = '42501';
  end if;

  update public.rsvps
  set
    checked_in = coalesce(p_checked_in, checked_in),
    status = case
      when p_status in ('attending', 'maybe', 'declined') then p_status
      else status
    end
  where id = p_rsvp_id and invite_id = p_invite_id
  returning * into v_row;

  return v_row;
end;
$$;

create or replace function public.host_delete_rsvp(
  p_invite_id text,
  p_rsvp_id text,
  p_user text,
  p_pass text
)
returns boolean
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
begin
  if not public._kcn_verify_host(p_user, p_pass) then
    raise exception 'Unauthorized host credentials' using errcode = '42501';
  end if;

  delete from public.rsvps
  where id = p_rsvp_id and invite_id = p_invite_id;

  return found;
end;
$$;

grant usage on schema public to anon, authenticated;
grant execute on function public.host_verify_login(text, text) to anon, authenticated;
grant execute on function public.host_list_rsvps(text, text, text) to anon, authenticated;
grant execute on function public.host_upsert_invitation(
  text, text, text, text, text, text, text, text, text, text, text, text, text, text, text, jsonb, jsonb, text, text, text
) to anon, authenticated;
grant execute on function public.host_update_rsvp(text, text, boolean, text, text, text) to anon, authenticated;
grant execute on function public.host_delete_rsvp(text, text, text, text) to anon, authenticated;

notify pgrst, 'reload schema';
`;
