-- ============================================================================
-- TeeBox (teebox.one) — Atomic 18th-Green QR Connect RPC
-- Run once in Supabase SQL Editor to enable instant mutual QR connections
-- ============================================================================

create or replace function public.connect_via_qr(
  p_partner_id uuid,
  p_club_id text,
  p_course_id text,
  p_endorsements text[] default '{}',
  p_intro_message text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_a uuid;
  v_b uuid;
  v_thread_id uuid;
  v_label text;
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;
  if p_partner_id is null or p_partner_id = v_uid then
    raise exception 'Invalid partner ID';
  end if;
  if private.is_blocked_between(v_uid, p_partner_id) then
    raise exception 'Cannot connect with this user';
  end if;

  v_a := least(v_uid, p_partner_id);
  v_b := greatest(v_uid, p_partner_id);

  -- 1. Create instant mutual 18th-green connection
  insert into public.connections (user_a_id, user_b_id, connected_via)
  values (v_a, v_b, 'qr')
  on conflict do nothing;

  -- Mark any pending connection request between the pair as accepted
  update public.connection_requests
  set status = 'accepted'
  where status = 'pending'
    and ((from_user_id = v_uid and to_user_id = p_partner_id)
      or (from_user_id = p_partner_id and to_user_id = v_uid));

  -- 2. Log course played for caller & Played-With for both golfers
  if p_club_id is not null and p_course_id is not null then
    insert into public.courses_played (user_id, club_id, course_id, last_played_date, times_played)
    values (v_uid, p_club_id, p_course_id, current_date, 1)
    on conflict (user_id, course_id)
    do update set
      times_played = public.courses_played.times_played + 1,
      last_played_date = current_date;

    insert into public.played_with_logs (user_id, partner_user_id, club_id, course_id, played_date, verified_via)
    values
      (v_uid, p_partner_id, p_club_id, p_course_id, current_date, 'qr'),
      (p_partner_id, v_uid, p_club_id, p_course_id, current_date, 'qr');
  end if;

  -- 3. Add optional peer endorsements
  if p_endorsements is not null then
    foreach v_label in array p_endorsements loop
      insert into public.endorsements (target_user_id, from_user_id, label, course_id)
      values (p_partner_id, v_uid, v_label, p_course_id)
      on conflict (target_user_id, from_user_id, label) do nothing;
    end loop;
  end if;

  -- 4. Send optional first golf-only DM
  if p_intro_message is not null and length(trim(p_intro_message)) > 0 then
    insert into public.direct_threads (user_a_id, user_b_id)
    values (v_a, v_b)
    on conflict (user_a_id, user_b_id) do nothing;

    select id into v_thread_id
    from public.direct_threads
    where user_a_id = v_a and user_b_id = v_b;

    if v_thread_id is not null then
      insert into public.direct_messages (thread_id, sender_id, body)
      values (v_thread_id, v_uid, trim(p_intro_message));
    end if;
  end if;

  return jsonb_build_object('connected', true, 'thread_id', v_thread_id);
end;
$$;

revoke execute on function public.connect_via_qr(uuid, text, text, text[], text) from public;
grant execute on function public.connect_via_qr(uuid, text, text, text[], text) to authenticated;
