import { SEEDED_VICTORIAN_CLUBS } from '../data/victorianClubs';
import type {
  Club,
  DirectThread,
  FeedPost,
  GolfLinkVisibility,
  PlayingGroup,
  PrivacyLevel,
  RoleMode,
  TeeBoxState,
  UserProfile,
} from '../types/teebox';
import { supabase } from './supabase';

/**
 * Loads the full authenticated user's TeeBox workspace from Supabase Postgres.
 * All rows are automatically filtered by Postgres Row Level Security (RLS),
 * including granular GolfLink ID visibility and blocked-user filtering.
 * Returns null if the signed-in user still needs to complete new-golfer onboarding.
 */
export async function fetchLiveTeeBoxState(authUserId: string): Promise<TeeBoxState | null> {
  if (!supabase) return null;

  const { data: myProfile, error: myErr } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', authUserId)
    .maybeSingle();

  if (myErr) throw myErr;
  if (!myProfile) return null; // triggers Onboarding Wizard

  const [
    clubsRes,
    coursesRes,
    reciprocalsRes,
    adminsRes,
    profilesRes,
    golflinkRes,
    membershipsRes,
    coursesPlayedRes,
    coachingRes,
    endorsementsRes,
    playedWithRes,
    connReqRes,
    connsRes,
    coachFollowsRes,
    postsRes,
    reactionsRes,
    commentsRes,
    pinnedRes,
    groupsRes,
    groupMembersRes,
    rollCallsRes,
    rollCallVotesRes,
    groupMsgsRes,
    dmThreadsRes,
    dmMsgsRes,
    mvrRes,
    recipReqRes,
  ] = await Promise.all([
    supabase.from('clubs').select('*'),
    supabase.from('courses').select('*'),
    supabase.from('club_reciprocals').select('*'),
    supabase.from('club_admins').select('*'),
    supabase.from('profiles').select('*'),
    supabase.from('profile_golflink').select('*'),
    supabase.from('club_memberships').select('*'),
    supabase.from('courses_played').select('*'),
    supabase.from('coaching_records').select('*'),
    supabase.from('endorsements').select('*'),
    supabase.from('played_with_logs').select('*').order('played_date', { ascending: false }),
    supabase.from('connection_requests').select('*').order('created_at', { ascending: false }),
    supabase.from('connections').select('*'),
    supabase.from('coach_follows').select('*'),
    supabase.from('posts').select('*').order('created_at', { ascending: false }).limit(80),
    supabase.from('post_reactions').select('*'),
    supabase.from('post_comments').select('*').order('created_at', { ascending: true }),
    supabase.from('pinned_posts').select('*'),
    supabase.from('playing_groups').select('*').order('created_at', { ascending: false }),
    supabase.from('group_members').select('*'),
    supabase.from('roll_calls').select('*').order('play_date', { ascending: true }),
    supabase.from('roll_call_votes').select('*'),
    supabase.from('group_messages').select('*').order('created_at', { ascending: true }),
    supabase.from('direct_threads').select('*').order('created_at', { ascending: false }),
    supabase.from('direct_messages').select('*').order('created_at', { ascending: true }),
    supabase.from('member_verification_requests').select('*').order('created_at', { ascending: false }),
    supabase.from('reciprocal_requests').select('*').order('created_at', { ascending: false }),
  ]);

  // 1. Hydrate Clubs & Courses (fallback to seeded list if DB table not yet seeded)
  const rawClubs = clubsRes.data ?? [];
  const rawCourses = coursesRes.data ?? [];
  const rawReciprocals = reciprocalsRes.data ?? [];

  const clubs: Club[] =
    rawClubs.length > 0
      ? rawClubs.map((c) => {
          const recipIds: string[] = [];
          for (const r of rawReciprocals) {
            if (r.club_a_id === c.id) recipIds.push(r.club_b_id);
            else if (r.club_b_id === c.id) recipIds.push(r.club_a_id);
          }
          return {
            id: c.id,
            name: c.name,
            region: c.region,
            suburb: c.suburb,
            postcode: c.postcode,
            accessType: c.access_type,
            verified: Boolean(c.verified),
            tagline: c.tagline ?? undefined,
            description: c.description ?? undefined,
            website: c.website ?? undefined,
            reciprocalClubIds: recipIds.length ? recipIds : undefined,
            courses: rawCourses
              .filter((cr) => cr.club_id === c.id)
              .map((cr) => ({
                id: cr.id,
                clubId: cr.club_id,
                name: cr.name,
                holes: cr.holes as 9 | 18 | 27,
                par: cr.par,
                lengthMetres: cr.length_metres ?? undefined,
              })),
          };
        })
      : SEEDED_VICTORIAN_CLUBS;

  // 2. Hydrate Users
  const admins = adminsRes.data ?? [];
  const golflinkMap = new Map(
    (golflinkRes.data ?? []).map((g) => [
      g.user_id as string,
      {
        golfLinkNumber: (g.golf_link_number as string | null) ?? undefined,
        golfLinkVisibility: (g.visibility as GolfLinkVisibility) ?? 'private',
      },
    ])
  );

  const conns = connsRes.data ?? [];
  const connectionsByUser = new Map<string, string[]>();
  for (const c of conns) {
    const a = c.user_a_id as string;
    const b = c.user_b_id as string;
    connectionsByUser.set(a, [...(connectionsByUser.get(a) ?? []), b]);
    connectionsByUser.set(b, [...(connectionsByUser.get(b) ?? []), a]);
  }

  const users: UserProfile[] = (profilesRes.data ?? []).map((p) => {
    const adminRow = admins.find((a) => a.user_id === p.id);
    const gl = golflinkMap.get(p.id);
    const role: RoleMode = adminRow
      ? 'club_manager'
      : p.is_verified_coach
      ? 'coach'
      : 'golfer';

    return {
      id: p.id,
      role,
      tierLabel:
        role === 'club_manager'
          ? 'Club Hub SaaS'
          : role === 'coach'
          ? 'Coach Pro'
          : 'Free Core',
      name: p.name,
      handle: p.handle,
      avatarInitials: p.avatar_initials,
      avatarBg: p.avatar_bg ?? '#164234',
      avatarImage: p.avatar_url ?? undefined,
      headline: p.headline ?? 'Victorian golfer on TeeBox',
      handicap: p.handicap !== null && p.handicap !== undefined ? Number(p.handicap) : null,
      golfLinkNumber: gl?.golfLinkNumber,
      golfLinkVisibility: gl?.golfLinkVisibility ?? 'private',
      homeClubId: p.home_club_id ?? '',
      managedClubId: adminRow?.club_id ?? undefined,
      verifiedMember: Boolean(p.verified_member),
      verifiedCoach: Boolean(p.is_verified_coach),
      coachAcademy: p.coach_academy ?? undefined,
      coachCredentials: p.coach_credentials ?? [],
      instagramHandle: p.instagram_handle ?? undefined,
      privacyLevel: (p.privacy_level as PrivacyLevel) ?? 'Open to Connect',
      playingPreferences: p.playing_preferences ?? [],
      clubHistory: (membershipsRes.data ?? [])
        .filter((m) => m.user_id === p.id)
        .map((m) => ({
          id: m.id,
          clubId: m.club_id,
          startYear: m.start_year,
          endYear: m.end_year ?? undefined,
          isHomeClub: Boolean(m.is_home_club),
          verified: Boolean(m.verified),
        })),
      coursesPlayed: (coursesPlayedRes.data ?? [])
        .filter((cp) => cp.user_id === p.id)
        .map((cp) => ({
          courseId: cp.course_id,
          clubId: cp.club_id,
          lastPlayedDate: cp.last_played_date ?? undefined,
          timesPlayed: cp.times_played ?? 1,
        })),
      coachingHistory: (coachingRes.data ?? [])
        .filter((cr) => cr.user_id === p.id)
        .map((cr) => ({
          id: cr.id,
          programTitle: cr.program_title,
          institutionOrAcademy: cr.institution_or_academy,
          coachUserId: cr.coach_user_id ?? undefined,
          coachName: cr.coach_name,
          period: cr.period,
          focusArea: cr.focus_area ?? undefined,
        })),
      endorsements: (endorsementsRes.data ?? [])
        .filter((e) => e.target_user_id === p.id)
        .map((e) => ({
          id: e.id,
          label: e.label,
          fromUserId: e.from_user_id,
          courseId: e.course_id ?? undefined,
          createdAt: e.created_at,
        })),
      playedWith: (playedWithRes.data ?? [])
        .filter((pw) => pw.user_id === p.id)
        .map((pw) => ({
          partnerUserId: pw.partner_user_id,
          clubId: pw.club_id,
          courseId: pw.course_id,
          date: pw.played_date,
          verifiedVia: pw.verified_via,
        })),
      connections: connectionsByUser.get(p.id) ?? [],
      followingCoaches: (coachFollowsRes.data ?? [])
        .filter((cf) => cf.follower_id === p.id)
        .map((cf) => cf.coach_id),
      pinnedPostIds: (pinnedRes.data ?? [])
        .filter((pp) => pp.user_id === p.id)
        .map((pp) => pp.post_id),
    };
  });

  // 3. Hydrate Feed Posts
  const reactions = reactionsRes.data ?? [];
  const comments = commentsRes.data ?? [];
  const posts: FeedPost[] = (postsRes.data ?? []).map((p) => ({
    id: p.id,
    type: p.type,
    authorId: p.author_id,
    createdAt: p.created_at,
    body: p.body,
    clubId: p.club_id ?? undefined,
    courseId: p.course_id ?? undefined,
    groupId: p.group_id ?? undefined,
    taggedPartnerIds: p.tagged_partner_ids?.length ? p.tagged_partner_ids : undefined,
    playedTogetherVerified: Boolean(p.played_together_verified),
    roundScore: p.round_score ?? undefined,
    photoUrl: p.photo_url ?? undefined,
    photoTheme: p.photo_theme ?? undefined,
    photoCaption: p.photo_caption ?? undefined,
    instagram: p.instagram_meta ?? undefined,
    article: p.article_meta ?? undefined,
    milestone: p.milestone_meta ?? undefined,
    applauseUserIds: reactions
      .filter((r) => r.post_id === p.id && r.kind === 'applause')
      .map((r) => r.user_id),
    endorseUserIds: reactions
      .filter((r) => r.post_id === p.id && r.kind === 'endorse')
      .map((r) => r.user_id),
    comments: comments
      .filter((c) => c.post_id === p.id)
      .map((c) => ({
        id: c.id,
        authorId: c.author_id,
        text: c.body,
        createdAt: c.created_at,
      })),
  }));

  // 4. Hydrate Playing Groups, Roll-Calls & Group Chat
  const groupMembers = groupMembersRes.data ?? [];
  const rollCalls = rollCallsRes.data ?? [];
  const rollCallVotes = rollCallVotesRes.data ?? [];
  const groupMessages = groupMsgsRes.data ?? [];

  const groups: PlayingGroup[] = (groupsRes.data ?? []).map((g) => ({
    id: g.id,
    name: g.name,
    tagline: g.tagline ?? '',
    clubId: g.club_id ?? undefined,
    newcomerFriendly: Boolean(g.newcomer_friendly),
    adminIds: groupMembers
      .filter((m) => m.group_id === g.id && m.is_admin)
      .map((m) => m.user_id),
    memberIds: groupMembers
      .filter((m) => m.group_id === g.id)
      .map((m) => m.user_id),
    rollCalls: rollCalls
      .filter((rc) => rc.group_id === g.id)
      .map((rc) => ({
        id: rc.id,
        title: rc.title,
        clubId: rc.club_id,
        courseId: rc.course_id,
        date: rc.play_date,
        teeTime: rc.tee_time,
        maxSpots: rc.max_spots,
        notes: rc.notes ?? undefined,
        createdBy: rc.created_by,
        votes: rollCallVotes
          .filter((v) => v.roll_call_id === rc.id)
          .map((v) => ({
            userId: v.user_id,
            status: v.status,
            updatedAt: v.updated_at,
          })),
      })),
    messages: groupMessages
      .filter((m) => m.group_id === g.id)
      .map((m) => ({
        id: m.id,
        senderId: m.sender_id ?? 'system',
        isSystem: Boolean(m.is_system),
        text: m.body,
        createdAt: m.created_at,
      })),
  }));

  // 5. Hydrate Direct Threads
  const dmMsgs = dmMsgsRes.data ?? [];
  const directThreads: DirectThread[] = (dmThreadsRes.data ?? []).map((t) => ({
    id: t.id,
    participantIds: [t.user_a_id, t.user_b_id],
    messages: dmMsgs
      .filter((m) => m.thread_id === t.id)
      .map((m) => ({
        id: m.id,
        senderId: m.sender_id,
        text: m.body,
        createdAt: m.created_at,
        proposal: m.proposal ?? undefined,
      })),
  }));

  const meHydrated = users.find((u) => u.id === authUserId);

  return {
    activeRole: meHydrated?.role ?? 'golfer',
    clubs,
    users,
    posts,
    groups,
    directThreads,
    pendingVerifications: (mvrRes.data ?? []).map((r) => ({
      id: r.id,
      clubId: r.club_id,
      userId: r.user_id,
      gaNumber: r.ga_number,
      requestedAt: r.created_at,
      note: r.note ?? undefined,
      status: r.status,
    })),
    connectionRequests: (connReqRes.data ?? []).map((r) => ({
      id: r.id,
      fromUserId: r.from_user_id,
      toUserId: r.to_user_id,
      note: r.note ?? undefined,
      courseId: r.course_id ?? undefined,
      createdAt: r.created_at,
      status: r.status,
    })),
    reciprocalRequests: (recipReqRes.data ?? []).map((r) => ({
      id: r.id,
      requesterUserId: r.requester_user_id,
      homeClubId: r.home_club_id,
      hostClubId: r.host_club_id,
      courseId: r.course_id,
      preferredDate: r.preferred_date,
      preferredTimeWindow: r.preferred_time_window,
      playersCount: r.players_count,
      notes: r.notes ?? undefined,
      status: r.status,
      adminResponseNote: r.admin_response_note ?? undefined,
      createdAt: r.created_at,
      decidedAt: r.decided_at ?? undefined,
      decidedBy: r.decided_by ?? undefined,
    })),
    missingClubRequests: [],
    claimClubRequests: [],
  };
}
