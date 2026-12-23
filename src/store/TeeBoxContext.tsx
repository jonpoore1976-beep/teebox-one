import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  createCleanSlateState,
  createSeedState,
  ROLE_USER_IDS,
} from '../data/seedData';
import { VICTORIAN_REGIONS } from '../data/victorianClubs';
import {
  isSupabaseConfigured,
  supabase,
  uploadAvatarDataUrl,
  uploadPostPhotoDataUrl,
} from '../lib/supabase';
import { fetchLiveTeeBoxState } from '../lib/supabaseData';
import type {
  AccessType,
  Club,
  ClubMembership,
  CoachingRecord,
  FeedPost,
  MainTab,
  PlayingGroup,
  PrivacyLevel,
  RoleMode,
  RollCallStatus,
  TeeBoxState,
  TeeTimeProposal,
  UserProfile,
  VictorianRegion,
} from '../types/teebox';

const STORAGE_KEY = 'teebox_vic_pilot_state_v4';
const PENDING_QR_HANDLE_KEY = 'teebox_pending_qr_handle_v2';
const QR_HANDLE_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours across tabs / email magic links

function savePendingQrHandle(handle: string) {
  try {
    localStorage.setItem(
      PENDING_QR_HANDLE_KEY,
      JSON.stringify({ handle, expiresAt: Date.now() + QR_HANDLE_TTL_MS })
    );
  } catch {
    // ignore
  }
}

function readStoredQrHandle(): string | null {
  try {
    const raw = localStorage.getItem(PENDING_QR_HANDLE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { handle?: string; expiresAt?: number };
    if (!parsed?.handle || (parsed.expiresAt && Date.now() > parsed.expiresAt)) {
      localStorage.removeItem(PENDING_QR_HANDLE_KEY);
      return null;
    }
    return parsed.handle;
  } catch {
    return null;
  }
}

function extractInitialQrHandle(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const pathMatch = window.location.pathname.match(/^\/connect\/@?([a-z0-9._-]+)\/?$/i);
    if (pathMatch?.[1]) {
      const h = pathMatch[1].toLowerCase();
      savePendingQrHandle(h);
      return h;
    }
    const params = new URLSearchParams(window.location.search);
    const qHandle = params.get('connect');
    if (qHandle) {
      const h = qHandle.replace(/^@/, '').toLowerCase();
      savePendingQrHandle(h);
      return h;
    }
    return readStoredQrHandle();
  } catch {
    return null;
  }
}

export interface SecondDegreeSuggestion {
  user: UserProfile;
  mutualConnections: UserProfile[];
}

export type ConnectionRelationStatus =
  | 'self'
  | 'connected'
  | 'incoming_pending'
  | 'outgoing_pending'
  | 'none';

interface ToastMessage {
  id: string;
  text: string;
  tone?: 'success' | 'info' | 'gold';
}

export type AppMode = 'sandbox' | 'live';
export type AuthPhase = 'loading' | 'signin' | 'onboarding' | 'ready';

interface TeeBoxContextValue {
  appMode: AppMode;
  authPhase: AuthPhase;
  authEmail?: string;
  authUserId?: string;
  pendingQrHandle: string | null;
  clearPendingQrHandle: () => void;
  enterSandboxMode: () => void;
  exitSandboxToLive: () => void;
  refreshLiveState: () => Promise<void>;
  signOut: () => Promise<void>;
  blockUser: (targetUserId: string) => void;
  reportContent: (params: { targetUserId?: string; targetPostId?: string; reason: string }) => void;
  deleteMyAccount: () => Promise<void>;

  state: TeeBoxState;
  activeUser: UserProfile;
  activeTab: MainTab;
  setActiveTab: (tab: MainTab) => void;
  selectedProfileId: string | null;
  setSelectedProfileId: (id: string | null) => void;
  selectedClubId: string | null;
  setSelectedClubId: (id: string | null) => void;
  settingsOpen: boolean;
  setSettingsOpen: (open: boolean) => void;
  toast: ToastMessage | null;
  showToast: (text: string, tone?: ToastMessage['tone']) => void;

  // Helpers
  getUserById: (id?: string) => UserProfile | undefined;
  canViewGolfLink: (
    targetUser?: UserProfile,
    options?: { asClubAdmin?: boolean; groupId?: string }
  ) => boolean;
  copyGolfLinkId: (targetUser: UserProfile) => void;
  openProfile: (userId: string) => void;
  openClubHub: (clubId: string) => void;
  openDirectChatWith: (userId: string) => void;
  activeDirectThreadId: string | null;
  setActiveDirectThreadId: (id: string | null) => void;
  groupsSubTab: 'groups' | 'dm';
  setGroupsSubTab: (t: 'groups' | 'dm') => void;
  connectSubTab: 'qr' | 'directory';
  setConnectSubTab: (t: 'qr' | 'directory') => void;

  // Actions
  switchRole: (role: RoleMode) => void;
  resetDemoData: () => void;
  clearDemoData: () => void;

  // Feed
  createPost: (post: Omit<FeedPost, 'id' | 'authorId' | 'createdAt' | 'applauseUserIds' | 'endorseUserIds' | 'comments'>) => void;
  toggleApplause: (postId: string) => void;
  toggleEndorsePost: (postId: string) => void;
  addComment: (postId: string, text: string) => void;
  togglePinPost: (postId: string) => void;

  // Resume / Profile
  updateActiveProfile: (
    updates: Partial<
      Pick<
        UserProfile,
        | 'headline'
        | 'handicap'
        | 'homeClubId'
        | 'golfLinkNumber'
        | 'golfLinkVisibility'
        | 'instagramHandle'
        | 'privacyLevel'
        | 'playingPreferences'
        | 'avatarImage'
      >
    >
  ) => void;
  addClubMembership: (membership: Omit<ClubMembership, 'id'>) => void;
  removeClubMembership: (membershipId: string) => void;
  toggleCoursePlayed: (clubId: string, courseId: string) => void;
  addCoachingRecord: (record: Omit<CoachingRecord, 'id'>) => void;
  removeCoachingRecord: (recordId: string) => void;
  toggleFollowCoach: (coachId: string) => void;
  endorseUser: (targetUserId: string, label: string, courseId?: string) => void;

  // QR Connect & Connections
  connectViaQr: (params: {
    partnerUserId: string;
    clubId?: string;
    courseId?: string;
    endorsementLabels: string[];
    introMessage: string;
  }) => void;
  connectWithUser: (targetUserId: string, note?: string) => void;
  sendConnectionRequest: (targetUserId: string, note?: string) => void;
  respondToConnectionRequest: (requestId: string, decision: 'accepted' | 'ignored') => void;
  cancelConnectionRequest: (targetUserId: string) => void;
  getConnectionStatus: (targetUserId: string) => ConnectionRelationStatus;
  getMutualConnections: (targetUserId: string) => UserProfile[];
  getSecondDegreeSuggestions: () => SecondDegreeSuggestion[];

  // Reciprocal Club Tee Times
  submitReciprocalRequest: (params: {
    hostClubId: string;
    courseId: string;
    preferredDate: string;
    preferredTimeWindow: string;
    playersCount: number;
    notes?: string;
  }) => void;
  decideReciprocalRequest: (
    requestId: string,
    decision: 'approved' | 'declined',
    adminResponseNote?: string
  ) => void;

  // Clubs & Directory
  submitMissingClubRequest: (req: {
    clubName: string;
    suburb: string;
    state: string;
    courseNames: string;
  }) => void;
  submitClaimClubRequest: (req: {
    clubId: string;
    contactName: string;
    contactRole: string;
    email: string;
  }) => void;
  bulkImportClubs: (rawText: string) => { added: number; skipped: number; errors: string[] };

  // Club Manager Tools
  decideVerificationRequest: (requestId: string, decision: 'approved' | 'declined') => void;
  toggleGroupNewcomerFriendly: (groupId: string) => void;
  postClubNotice: (clubId: string, text: string, courseId?: string) => void;

  // Groups & Roll-Calls
  createPlayingGroup: (params: {
    name: string;
    tagline: string;
    clubId?: string;
    newcomerFriendly: boolean;
    memberIds: string[];
  }) => string;
  joinPlayingGroup: (groupId: string) => void;
  inviteToPlayingGroup: (groupId: string, userId: string) => void;
  createRollCall: (groupId: string, params: {
    title: string;
    clubId: string;
    courseId: string;
    date: string;
    teeTime: string;
    maxSpots: number;
    notes?: string;
  }) => void;
  voteRollCall: (groupId: string, rollCallId: string, status: RollCallStatus) => void;
  sendGroupMessage: (groupId: string, text: string) => void;

  // Direct Messages
  sendDirectMessage: (recipientId: string, text: string, proposal?: Omit<TeeTimeProposal, 'id' | 'status'>) => void;
  respondToProposal: (threadId: string, messageId: string, status: 'accepted' | 'declined') => void;
}

const TeeBoxContext = createContext<TeeBoxContextValue | null>(null);

function loadInitialState(): TeeBoxState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedState();
    const parsed = JSON.parse(raw) as TeeBoxState;
    if (
      !parsed ||
      !Array.isArray(parsed.clubs) ||
      !Array.isArray(parsed.users) ||
      parsed.users.length === 0
    ) {
      return createSeedState();
    }
    return {
      ...parsed,
      connectionRequests: Array.isArray(parsed.connectionRequests) ? parsed.connectionRequests : [],
      reciprocalRequests: Array.isArray(parsed.reciprocalRequests) ? parsed.reciprocalRequests : [],
    };
  } catch {
    return createSeedState();
  }
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function shouldStartInSandbox(): boolean {
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('demo') === '1' || params.get('demo') === 'true') return true;
  } catch {
    // ignore
  }
  if ((import.meta.env.VITE_DEMO_MODE as string | undefined) === 'true') return true;
  // Before Supabase keys are added in .env.local / Netlify, default cleanly to Demo Sandbox
  return !isSupabaseConfigured;
}

export const TeeBoxProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [appMode, setAppMode] = useState<AppMode>(() =>
    shouldStartInSandbox() ? 'sandbox' : 'live'
  );
  const [authPhase, setAuthPhase] = useState<AuthPhase>(() =>
    shouldStartInSandbox() ? 'ready' : 'loading'
  );
  const [authEmail, setAuthEmail] = useState<string | undefined>(undefined);
  const [authUserId, setAuthUserId] = useState<string | undefined>(undefined);
  const [pendingQrHandle, setPendingQrHandle] = useState<string | null>(() =>
    extractInitialQrHandle()
  );

  const clearPendingQrHandle = useCallback(() => {
    setPendingQrHandle(null);
    try {
      localStorage.removeItem(PENDING_QR_HANDLE_KEY);
      if (window.location.pathname.startsWith('/connect/')) {
        window.history.replaceState({}, '', '/');
      }
    } catch {
      // ignore
    }
  }, []);

  const [state, setState] = useState<TeeBoxState>(loadInitialState);
  const [activeTab, setActiveTab] = useState<MainTab>('clubhouse');
  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(null);
  const [selectedClubId, setSelectedClubId] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [activeDirectThreadId, setActiveDirectThreadId] = useState<string | null>(null);
  const [groupsSubTab, setGroupsSubTab] = useState<'groups' | 'dm'>('groups');
  const [connectSubTab, setConnectSubTab] = useState<'qr' | 'directory'>('qr');

  const refreshLiveState = useCallback(async () => {
    if (!supabase || !authUserId) return;
    try {
      const liveState = await fetchLiveTeeBoxState(authUserId);
      if (!liveState) {
        setAuthPhase('onboarding');
      } else {
        setState(liveState);
        setAuthPhase('ready');
      }
    } catch {
      // Fall back gracefully if tables not yet migrated
      setAuthPhase('onboarding');
    }
  }, [authUserId]);

  // Listen for Supabase Auth session changes in Live Mode
  useEffect(() => {
    if (appMode !== 'live') return;
    if (!supabase) {
      setAuthPhase('signin');
      return;
    }

    let mounted = true;

    const syncSession = async (uidVal?: string, emailVal?: string) => {
      if (!mounted) return;
      if (!uidVal) {
        setAuthUserId(undefined);
        setAuthEmail(undefined);
        setAuthPhase('signin');
        return;
      }
      setAuthUserId(uidVal);
      setAuthEmail(emailVal);
      try {
        const liveState = await fetchLiveTeeBoxState(uidVal);
        if (!mounted) return;
        if (!liveState) {
          setAuthPhase('onboarding');
        } else {
          setState(liveState);
          setAuthPhase('ready');
        }
      } catch {
        if (mounted) setAuthPhase('onboarding');
      }
    };

    supabase.auth.getSession().then(({ data }) => {
      syncSession(data.session?.user?.id, data.session?.user?.email);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      syncSession(session?.user?.id, session?.user?.email);
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [appMode]);

  useEffect(() => {
    if (appMode !== 'sandbox') return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [state, appMode]);

  const showToast = (text: string, tone: ToastMessage['tone'] = 'success') => {
    const id = uid('toast');
    setToast({ id, text, tone });
    window.setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, 3400);
  };

  const enterSandboxMode = () => {
    setAppMode('sandbox');
    setAuthPhase('ready');
    setState(loadInitialState());
    setSelectedProfileId(null);
    setSelectedClubId(null);
    showToast('Interactive Demo Sandbox active — try switching Golfer, Coach Pro & Club Hub roles!', 'gold');
  };

  const exitSandboxToLive = () => {
    setAppMode('live');
    setSelectedProfileId(null);
    setSelectedClubId(null);
    setAuthPhase(isSupabaseConfigured ? 'loading' : 'signin');
  };

  const signOut = async () => {
    if (supabase) {
      await supabase.auth.signOut().catch(() => undefined);
    }
    setAuthUserId(undefined);
    setAuthEmail(undefined);
    setAppMode('live');
    setAuthPhase('signin');
    setSettingsOpen(false);
    showToast('Signed out of TeeBox.', 'info');
  };

  const blockUser = (targetUserId: string) => {
    if (targetUserId === activeUser.id) return;
    const target = state.users.find((u) => u.id === targetUserId);
    setState((prev) => ({
      ...prev,
      users: prev.users
        .filter((u) => u.id !== targetUserId)
        .map((u) => ({
          ...u,
          connections: u.connections.filter((id) => id !== targetUserId),
        })),
      posts: prev.posts.filter((p) => p.authorId !== targetUserId),
      connectionRequests: prev.connectionRequests.filter(
        (r) => r.fromUserId !== targetUserId && r.toUserId !== targetUserId
      ),
      directThreads: prev.directThreads.filter(
        (t) => !t.participantIds.includes(targetUserId)
      ),
    }));
    setSelectedProfileId(null);

    if (appMode === 'live' && supabase && authUserId) {
      supabase
        .from('blocked_users')
        .upsert({ blocker_id: authUserId, blocked_id: targetUserId })
        .then(() => undefined);
    }
    showToast(`Blocked ${target?.name ?? 'user'}. Their posts and messages are hidden.`, 'info');
  };

  const reportContent: TeeBoxContextValue['reportContent'] = ({
    targetUserId,
    targetPostId,
    reason,
  }) => {
    if (appMode === 'live' && supabase && authUserId) {
      supabase
        .from('content_reports')
        .insert({
          reporter_id: authUserId,
          target_user_id: targetUserId ?? null,
          target_post_id: targetPostId ?? null,
          reason,
        })
        .then(() => undefined);
    }
    showToast('Report submitted for moderation review. Thank you for keeping TeeBox respectful.', 'info');
  };

  const deleteMyAccount = async () => {
    if (appMode === 'live' && supabase) {
      try {
        await supabase.functions.invoke('delete-account');
      } catch {
        // Fallback if Edge Function not deployed yet: delete profile row
        if (authUserId) {
          await supabase.from('profiles').delete().eq('id', authUserId);
        }
      }
      await supabase.auth.signOut().catch(() => undefined);
      setAuthUserId(undefined);
      setAuthEmail(undefined);
      setAuthPhase('signin');
      setSettingsOpen(false);
      showToast('Your TeeBox account and profile data have been permanently deleted.', 'info');
    } else {
      clearDemoData();
      setSettingsOpen(false);
    }
  };

  const activeUser = useMemo(() => {
    if (appMode === 'live' && authUserId) {
      return state.users.find((u) => u.id === authUserId) ?? state.users[0];
    }
    const targetId = ROLE_USER_IDS[state.activeRole];
    return state.users.find((u) => u.id === targetId) ?? state.users[0];
  }, [appMode, authUserId, state.activeRole, state.users]);

  const getUserById = (id?: string) => {
    if (!id) return undefined;
    return state.users.find((u) => u.id === id);
  };

  const canViewGolfLink: TeeBoxContextValue['canViewGolfLink'] = (targetUser, options) => {
    if (!targetUser || !targetUser.golfLinkNumber) return false;
    if (targetUser.id === activeUser.id) return true;
    if (options?.asClubAdmin && activeUser.role === 'club_manager') return true;
    const vis = targetUser.golfLinkVisibility ?? 'private';
    if (vis === 'private') return false;
    if (vis === 'connections') {
      if (activeUser.connections.includes(targetUser.id)) return true;
      // Connections level also includes playing group teammates
      return state.groups.some(
        (g) => g.memberIds.includes(activeUser.id) && g.memberIds.includes(targetUser.id)
      );
    }
    if (vis === 'groups') {
      if (options?.groupId) {
        const grp = state.groups.find((g) => g.id === options.groupId);
        return Boolean(
          grp && grp.memberIds.includes(activeUser.id) && grp.memberIds.includes(targetUser.id)
        );
      }
      return state.groups.some(
        (g) => g.memberIds.includes(activeUser.id) && g.memberIds.includes(targetUser.id)
      );
    }
    return false;
  };

  const copyGolfLinkId = (targetUser: UserProfile) => {
    if (!targetUser.golfLinkNumber) return;
    navigator.clipboard?.writeText(targetUser.golfLinkNumber).catch(() => undefined);
    showToast(`Copied ${targetUser.name}'s GolfLink ID: ${targetUser.golfLinkNumber}`, 'success');
  };

  const openProfile = (userId: string) => {
    if (userId === activeUser.id) {
      setSelectedProfileId(null);
      setActiveTab('resume');
    } else {
      setSelectedProfileId(userId);
    }
  };

  const openClubHub = (clubId: string) => {
    setSelectedClubId(clubId);
    setConnectSubTab('directory');
    setActiveTab('connect');
  };

  const openDirectChatWith = (userId: string) => {
    if (userId === activeUser.id) return;
    setState((prev) => {
      const existing = prev.directThreads.find(
        (t) =>
          (t.participantIds[0] === activeUser.id && t.participantIds[1] === userId) ||
          (t.participantIds[1] === activeUser.id && t.participantIds[0] === userId)
      );
      if (existing) {
        setActiveDirectThreadId(existing.id);
        return prev;
      }
      const newThreadId = uid('dm');
      setActiveDirectThreadId(newThreadId);
      return {
        ...prev,
        directThreads: [
          {
            id: newThreadId,
            participantIds: [activeUser.id, userId],
            messages: [],
          },
          ...prev.directThreads,
        ],
      };
    });
    setGroupsSubTab('dm');
    setActiveTab('groups');
  };

  const switchRole = (role: RoleMode) => {
    setState((prev) => ({ ...prev, activeRole: role }));
    setSelectedProfileId(null);
    const labels: Record<RoleMode, string> = {
      golfer: 'Switched to Golfer View — Sam Mercer (Free Core)',
      coach: 'Switched to Coach Pro View — Marcus Vance, PGA',
      club_manager: 'Switched to Club Hub View — Claire Henderson (Sandhurst Club)',
    };
    showToast(labels[role], 'gold');
  };

  const resetDemoData = () => {
    const fresh = createSeedState();
    setState(fresh);
    setSelectedClubId(null);
    setSelectedProfileId(null);
    showToast('Demo data restored with 100 Victorian clubs & live activity.', 'success');
  };

  const clearDemoData = () => {
    setState((prev) => createCleanSlateState(prev.activeRole));
    setSelectedClubId(null);
    setSelectedProfileId(null);
    showToast('Clean Slate active — Victorian club directory preserved.', 'info');
  };

  // ==================== FEED ====================
  const createPost: TeeBoxContextValue['createPost'] = (postInput) => {
    const newPost: FeedPost = {
      ...postInput,
      id: uid('post'),
      authorId: activeUser.id,
      createdAt: new Date().toISOString(),
      applauseUserIds: [],
      endorseUserIds: [],
      comments: [],
    };

    setState((prev) => {
      const nextUsers = prev.users.map((u) => {
        if (u.id !== activeUser.id) return u;
        let nextCourses = u.coursesPlayed;
        if (postInput.clubId && postInput.courseId) {
          const idx = nextCourses.findIndex((c) => c.courseId === postInput.courseId);
          const today = new Date().toISOString().slice(0, 10);
          if (idx >= 0) {
            nextCourses = nextCourses.map((c, i) =>
              i === idx ? { ...c, timesPlayed: c.timesPlayed + 1, lastPlayedDate: today } : c
            );
          } else {
            nextCourses = [
              {
                courseId: postInput.courseId,
                clubId: postInput.clubId,
                lastPlayedDate: today,
                timesPlayed: 1,
              },
              ...nextCourses,
            ];
          }
        }

        let nextPlayedWith = u.playedWith;
        if (
          postInput.type === 'round_checkin' &&
          postInput.clubId &&
          postInput.courseId &&
          postInput.taggedPartnerIds?.length
        ) {
          const today = new Date().toISOString().slice(0, 10);
          const newEntries = postInput.taggedPartnerIds.map((pid) => ({
            partnerUserId: pid,
            clubId: postInput.clubId!,
            courseId: postInput.courseId!,
            date: today,
            verifiedVia: 'round_checkin' as const,
          }));
          nextPlayedWith = [...newEntries, ...nextPlayedWith];
        }

        return {
          ...u,
          coursesPlayed: nextCourses,
          playedWith: nextPlayedWith,
        };
      });

      return {
        ...prev,
        users: nextUsers,
        posts: [newPost, ...prev.posts],
      };
    });

    if (appMode === 'live' && supabase && authUserId) {
      const client = supabase;
      (async () => {
        let uploadedPhotoUrl: string | null = postInput.photoUrl ?? null;
        if (postInput.photoUrl && postInput.photoUrl.startsWith('data:')) {
          try {
            const url = await uploadPostPhotoDataUrl(authUserId, postInput.photoUrl);
            if (url) uploadedPhotoUrl = url;
          } catch {
            uploadedPhotoUrl = null;
          }
        }

        const { error: postErr } = await client.from('posts').insert({
          type: postInput.type,
          author_id: authUserId,
          body: postInput.body,
          club_id: postInput.clubId ?? null,
          course_id: postInput.courseId ?? null,
          group_id: postInput.groupId ?? null,
          tagged_partner_ids: postInput.taggedPartnerIds ?? [],
          played_together_verified: Boolean(postInput.playedTogetherVerified),
          round_score: postInput.roundScore ?? null,
          photo_url: uploadedPhotoUrl,
          photo_theme: postInput.photoTheme ?? null,
          photo_caption: postInput.photoCaption ?? null,
          instagram_meta: postInput.instagram ?? null,
          article_meta: postInput.article ?? null,
          milestone_meta: postInput.milestone ?? null,
        });

        if (postErr) {
          showToast(`Could not save post: ${postErr.message}`, 'info');
          return;
        }

        if (postInput.clubId && postInput.courseId) {
          await client.from('courses_played').upsert(
            {
              user_id: authUserId,
              club_id: postInput.clubId,
              course_id: postInput.courseId,
              last_played_date: new Date().toISOString().slice(0, 10),
              times_played: 1,
            },
            { onConflict: 'user_id,course_id' }
          );
        }

        await refreshLiveState();
      })().catch(() => undefined);
    }

    if (postInput.type === 'round_checkin' && postInput.courseId) {
      showToast('Round posted & course auto-logged to your Living Golf Resume!', 'success');
    } else {
      showToast('Published to Clubhouse Feed!', 'success');
    }
  };

  const toggleApplause = (postId: string) => {
    setState((prev) => ({
      ...prev,
      posts: prev.posts.map((p) => {
        if (p.id !== postId) return p;
        const has = p.applauseUserIds.includes(activeUser.id);
        return {
          ...p,
          applauseUserIds: has
            ? p.applauseUserIds.filter((id) => id !== activeUser.id)
            : [...p.applauseUserIds, activeUser.id],
        };
      }),
    }));
  };

  const toggleEndorsePost = (postId: string) => {
    setState((prev) => ({
      ...prev,
      posts: prev.posts.map((p) => {
        if (p.id !== postId) return p;
        const has = p.endorseUserIds.includes(activeUser.id);
        return {
          ...p,
          endorseUserIds: has
            ? p.endorseUserIds.filter((id) => id !== activeUser.id)
            : [...p.endorseUserIds, activeUser.id],
        };
      }),
    }));
  };

  const addComment = (postId: string, text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setState((prev) => ({
      ...prev,
      posts: prev.posts.map((p) =>
        p.id === postId
          ? {
              ...p,
              comments: [
                ...p.comments,
                {
                  id: uid('c'),
                  authorId: activeUser.id,
                  text: trimmed,
                  createdAt: new Date().toISOString(),
                },
              ],
            }
          : p
      ),
    }));
  };

  const togglePinPost = (postId: string) => {
    let pinnedNow = false;
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) => {
        if (u.id !== activeUser.id) return u;
        const already = u.pinnedPostIds.includes(postId);
        pinnedNow = !already;
        return {
          ...u,
          pinnedPostIds: already
            ? u.pinnedPostIds.filter((id) => id !== postId)
            : [postId, ...u.pinnedPostIds],
        };
      }),
    }));
    showToast(
      pinnedNow ? 'Pinned to your Living Golf Resume!' : 'Removed from Pinned Media.',
      pinnedNow ? 'gold' : 'info'
    );
  };

  // ==================== RESUME ====================
  const updateActiveProfile: TeeBoxContextValue['updateActiveProfile'] = (updates) => {
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) => {
        if (u.id !== activeUser.id) return u;
        let nextClubHistory = u.clubHistory;
        if (updates.homeClubId && updates.homeClubId !== u.homeClubId) {
          const exists = u.clubHistory.some((h) => h.clubId === updates.homeClubId);
          nextClubHistory = exists
            ? u.clubHistory.map((h) => ({
                ...h,
                isHomeClub: h.clubId === updates.homeClubId,
              }))
            : [
                {
                  id: uid('cm'),
                  clubId: updates.homeClubId,
                  startYear: new Date().getFullYear(),
                  isHomeClub: true,
                  verified: false,
                },
                ...u.clubHistory.map((h) => ({ ...h, isHomeClub: false })),
              ];
        }
        return { ...u, ...updates, clubHistory: nextClubHistory };
      }),
    }));
    showToast('Living Golf Resume updated.', 'success');

    if (appMode === 'live' && supabase && authUserId) {
      const client = supabase;
      const syncLiveProfile = async () => {
        let finalAvatarUrl = updates.avatarImage;
        if (updates.avatarImage && updates.avatarImage.startsWith('data:')) {
          try {
            const uploadedUrl = await uploadAvatarDataUrl(authUserId, updates.avatarImage);
            if (uploadedUrl) {
              finalAvatarUrl = uploadedUrl;
              setState((prev) => ({
                ...prev,
                users: prev.users.map((u) =>
                  u.id === authUserId ? { ...u, avatarImage: uploadedUrl } : u
                ),
              }));
            }
          } catch {
            // Keep optimistic preview if Storage bucket isn't configured yet
          }
        }

        const profilePatch: Record<string, unknown> = { updated_at: new Date().toISOString() };
        if ('headline' in updates) profilePatch.headline = updates.headline;
        if ('handicap' in updates) profilePatch.handicap = updates.handicap;
        if ('homeClubId' in updates) profilePatch.home_club_id = updates.homeClubId ?? null;
        if ('instagramHandle' in updates) profilePatch.instagram_handle = updates.instagramHandle ?? null;
        if ('privacyLevel' in updates) profilePatch.privacy_level = updates.privacyLevel;
        if ('playingPreferences' in updates) profilePatch.playing_preferences = updates.playingPreferences;
        if ('avatarImage' in updates) profilePatch.avatar_url = finalAvatarUrl ?? null;

        const { error: profErr } = await client
          .from('profiles')
          .update(profilePatch)
          .eq('id', authUserId);
        if (profErr) {
          showToast(`Could not save profile: ${profErr.message}`, 'info');
          return;
        }

        if ('homeClubId' in updates && updates.homeClubId) {
          await client
            .from('club_memberships')
            .update({ is_home_club: false })
            .eq('user_id', authUserId);
          const { data: existingMem } = await client
            .from('club_memberships')
            .select('id')
            .eq('user_id', authUserId)
            .eq('club_id', updates.homeClubId)
            .maybeSingle();
          if (existingMem) {
            await client
              .from('club_memberships')
              .update({ is_home_club: true })
              .eq('id', existingMem.id);
          } else {
            await client.from('club_memberships').insert({
              user_id: authUserId,
              club_id: updates.homeClubId,
              start_year: new Date().getFullYear(),
              is_home_club: true,
              verified: false,
            });
          }
        }

        if ('golfLinkNumber' in updates || 'golfLinkVisibility' in updates) {
          const cleanGl = updates.golfLinkNumber?.replace(/\D/g, '') ?? activeUser.golfLinkNumber;
          await client.from('profile_golflink').upsert({
            user_id: authUserId,
            golf_link_number: cleanGl && cleanGl.length >= 8 ? cleanGl : null,
            visibility: updates.golfLinkVisibility ?? activeUser.golfLinkVisibility,
            updated_at: new Date().toISOString(),
          });
        }

        await refreshLiveState();
      };
      syncLiveProfile().catch((err) => {
        showToast(
          `Sync error: ${err instanceof Error ? err.message : 'Could not save to Supabase'}`,
          'info'
        );
      });
    }
  };

  const addClubMembership = (membership: Omit<ClubMembership, 'id'>) => {
    const newItem: ClubMembership = { ...membership, id: uid('cm') };
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) => {
        if (u.id !== activeUser.id) return u;
        const updatedHistory = membership.isHomeClub
          ? u.clubHistory.map((h) => ({ ...h, isHomeClub: false }))
          : u.clubHistory;
        return {
          ...u,
          homeClubId: membership.isHomeClub ? membership.clubId : u.homeClubId,
          clubHistory: [newItem, ...updatedHistory],
        };
      }),
    }));
    if (appMode === 'live' && supabase && authUserId) {
      const client = supabase;
      (async () => {
        if (membership.isHomeClub) {
          await client
            .from('club_memberships')
            .update({ is_home_club: false })
            .eq('user_id', authUserId);
          await client
            .from('profiles')
            .update({ home_club_id: membership.clubId, updated_at: new Date().toISOString() })
            .eq('id', authUserId);
        }
        await client.from('club_memberships').insert({
          user_id: authUserId,
          club_id: membership.clubId,
          start_year: membership.startYear,
          end_year: membership.endYear ?? null,
          is_home_club: Boolean(membership.isHomeClub),
          verified: false,
        });
      })().catch(() => undefined);
    }
    showToast('Club added to your Golf Resume lineage.', 'success');
  };

  const removeClubMembership = (membershipId: string) => {
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === activeUser.id
          ? { ...u, clubHistory: u.clubHistory.filter((h) => h.id !== membershipId) }
          : u
      ),
    }));
    if (appMode === 'live' && supabase && authUserId) {
      supabase
        .from('club_memberships')
        .delete()
        .eq('id', membershipId)
        .eq('user_id', authUserId)
        .then(() => undefined);
    }
  };

  const toggleCoursePlayed = (clubId: string, courseId: string) => {
    const alreadyPlayed = activeUser.coursesPlayed.some((c) => c.courseId === courseId);
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) => {
        if (u.id !== activeUser.id) return u;
        const exists = u.coursesPlayed.some((c) => c.courseId === courseId);
        return {
          ...u,
          coursesPlayed: exists
            ? u.coursesPlayed.filter((c) => c.courseId !== courseId)
            : [
                {
                  courseId,
                  clubId,
                  lastPlayedDate: new Date().toISOString().slice(0, 10),
                  timesPlayed: 1,
                },
                ...u.coursesPlayed,
              ],
        };
      }),
    }));
    if (appMode === 'live' && supabase && authUserId) {
      if (alreadyPlayed) {
        supabase
          .from('courses_played')
          .delete()
          .eq('user_id', authUserId)
          .eq('course_id', courseId)
          .then(() => undefined);
      } else {
        supabase
          .from('courses_played')
          .upsert({
            user_id: authUserId,
            club_id: clubId,
            course_id: courseId,
            last_played_date: new Date().toISOString().slice(0, 10),
            times_played: 1,
          })
          .then(() => undefined);
      }
    }
  };

  const addCoachingRecord = (record: Omit<CoachingRecord, 'id'>) => {
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === activeUser.id
          ? { ...u, coachingHistory: [{ ...record, id: uid('cr') }, ...u.coachingHistory] }
          : u
      ),
    }));
    showToast('Coaching credential added to your Resume.', 'success');
  };

  const removeCoachingRecord = (recordId: string) => {
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === activeUser.id
          ? { ...u, coachingHistory: u.coachingHistory.filter((c) => c.id !== recordId) }
          : u
      ),
    }));
  };

  const toggleFollowCoach = (coachId: string) => {
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) => {
        if (u.id !== activeUser.id) return u;
        const following = u.followingCoaches.includes(coachId);
        return {
          ...u,
          followingCoaches: following
            ? u.followingCoaches.filter((id) => id !== coachId)
            : [...u.followingCoaches, coachId],
        };
      }),
    }));
  };

  const endorseUser = (targetUserId: string, label: string, courseId?: string) => {
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) => {
        if (u.id !== targetUserId) return u;
        const duplicate = u.endorsements.some(
          (e) => e.fromUserId === activeUser.id && e.label === label
        );
        if (duplicate) return u;
        return {
          ...u,
          endorsements: [
            {
              id: uid('end'),
              label,
              fromUserId: activeUser.id,
              courseId,
              createdAt: new Date().toISOString(),
            },
            ...u.endorsements,
          ],
        };
      }),
    }));
    showToast(`Endorsed for "${label}"!`, 'gold');
  };

  // ==================== QR CONNECT ====================
  const connectViaQr: TeeBoxContextValue['connectViaQr'] = ({
    partnerUserId,
    clubId,
    courseId,
    endorsementLabels,
    introMessage,
  }) => {
    const today = new Date().toISOString().slice(0, 10);
    const nowIso = new Date().toISOString();

    const hasCourse = Boolean(clubId && courseId);

    setState((prev) => {
      const nextUsers = prev.users.map((u) => {
        if (u.id === activeUser.id) {
          const alreadyConn = u.connections.includes(partnerUserId);
          const alreadyPlayed = hasCourse && u.coursesPlayed.some((c) => c.courseId === courseId);
          return {
            ...u,
            connections: alreadyConn ? u.connections : [partnerUserId, ...u.connections],
            coursesPlayed: !hasCourse
              ? u.coursesPlayed
              : alreadyPlayed
              ? u.coursesPlayed.map((c) =>
                  c.courseId === courseId
                    ? { ...c, timesPlayed: c.timesPlayed + 1, lastPlayedDate: today }
                    : c
                )
              : [{ courseId: courseId!, clubId: clubId!, lastPlayedDate: today, timesPlayed: 1 }, ...u.coursesPlayed],
            playedWith: hasCourse
              ? [
                  {
                    partnerUserId,
                    clubId: clubId!,
                    courseId: courseId!,
                    date: today,
                    verifiedVia: 'qr' as const,
                  },
                  ...u.playedWith,
                ]
              : u.playedWith,
          };
        }

        if (u.id === partnerUserId) {
          const alreadyConn = u.connections.includes(activeUser.id);
          const newEndorsements = endorsementLabels.map((label) => ({
            id: uid('end'),
            label,
            fromUserId: activeUser.id,
            courseId: hasCourse ? courseId : undefined,
            createdAt: nowIso,
          }));
          return {
            ...u,
            connections: alreadyConn ? u.connections : [activeUser.id, ...u.connections],
            endorsements: [...newEndorsements, ...u.endorsements],
            playedWith: hasCourse
              ? [
                  {
                    partnerUserId: activeUser.id,
                    clubId: clubId!,
                    courseId: courseId!,
                    date: today,
                    verifiedVia: 'qr' as const,
                  },
                  ...u.playedWith,
                ]
              : u.playedWith,
          };
        }

        return u;
      });

      let nextThreads = [...prev.directThreads];
      const trimmedMsg = introMessage.trim();
      if (trimmedMsg) {
        const existingIdx = nextThreads.findIndex(
          (t) =>
            (t.participantIds[0] === activeUser.id && t.participantIds[1] === partnerUserId) ||
            (t.participantIds[1] === activeUser.id && t.participantIds[0] === partnerUserId)
        );
        const msg = {
          id: uid('dm-msg'),
          senderId: activeUser.id,
          text: trimmedMsg,
          createdAt: nowIso,
        };
        if (existingIdx >= 0) {
          nextThreads[existingIdx] = {
            ...nextThreads[existingIdx],
            messages: [...nextThreads[existingIdx].messages, msg],
          };
          setActiveDirectThreadId(nextThreads[existingIdx].id);
        } else {
          const newId = uid('dm');
          nextThreads = [
            {
              id: newId,
              participantIds: [activeUser.id, partnerUserId],
              messages: [msg],
            },
            ...nextThreads,
          ];
          setActiveDirectThreadId(newId);
        }
      }

      return {
        ...prev,
        users: nextUsers,
        directThreads: nextThreads,
      };
    });

    const partner = getUserById(partnerUserId);
    showToast(`18th-Green QR Connected with ${partner?.name ?? 'playing partner'}!`, 'gold');

    if (appMode === 'live' && supabase && authUserId) {
      const client = supabase;
      (async () => {
        const { error } = await client.rpc('connect_via_qr', {
          p_partner_id: partnerUserId,
          p_club_id: hasCourse ? clubId : null,
          p_course_id: hasCourse ? courseId : null,
          p_endorsements: endorsementLabels,
          p_intro_message: introMessage.trim() || null,
        });
        if (error) {
          // Graceful fallback if 003_qr_connect_rpc.sql hasn't been executed yet
          await client.from('connection_requests').insert({
            from_user_id: authUserId,
            to_user_id: partnerUserId,
            note: introMessage.trim() || 'Scanned your TeeBox QR card!',
            course_id: hasCourse ? courseId : null,
            status: 'pending',
          });
        }
        await refreshLiveState();
      })().catch(() => undefined);
    }
  };

  const getConnectionStatus = (targetUserId: string): ConnectionRelationStatus => {
    if (targetUserId === activeUser.id) return 'self';
    if (activeUser.connections.includes(targetUserId)) return 'connected';
    const incoming = state.connectionRequests.some(
      (r) =>
        r.status === 'pending' &&
        r.fromUserId === targetUserId &&
        r.toUserId === activeUser.id
    );
    if (incoming) return 'incoming_pending';
    const outgoing = state.connectionRequests.some(
      (r) =>
        r.status === 'pending' &&
        r.fromUserId === activeUser.id &&
        r.toUserId === targetUserId
    );
    if (outgoing) return 'outgoing_pending';
    return 'none';
  };

  const getMutualConnections = (targetUserId: string): UserProfile[] => {
    const target = state.users.find((u) => u.id === targetUserId);
    if (!target) return [];
    const mySet = new Set(activeUser.connections);
    return target.connections
      .filter((id) => mySet.has(id) && id !== activeUser.id && id !== targetUserId)
      .map((id) => state.users.find((u) => u.id === id))
      .filter((u): u is UserProfile => Boolean(u));
  };

  const getSecondDegreeSuggestions = (): SecondDegreeSuggestion[] => {
    const mySet = new Set(activeUser.connections);
    const results: SecondDegreeSuggestion[] = [];

    for (const candidate of state.users) {
      if (candidate.id === activeUser.id || mySet.has(candidate.id)) continue;
      // Exclude people who already sent us an incoming request (they appear in the Pending Review queue)
      const hasIncoming = state.connectionRequests.some(
        (r) =>
          r.status === 'pending' &&
          r.fromUserId === candidate.id &&
          r.toUserId === activeUser.id
      );
      if (hasIncoming) continue;

      const mutualConnections = candidate.connections
        .filter((id) => mySet.has(id))
        .map((id) => state.users.find((u) => u.id === id))
        .filter((u): u is UserProfile => Boolean(u));

      if (mutualConnections.length > 0) {
        results.push({ user: candidate, mutualConnections });
      }
    }

    return results.sort((a, b) => b.mutualConnections.length - a.mutualConnections.length);
  };

  const sendConnectionRequest = (targetUserId: string, note?: string) => {
    if (targetUserId === activeUser.id) return;
    if (activeUser.connections.includes(targetUserId)) return;

    // If they already sent us a pending request, accept it immediately!
    const existingIncoming = state.connectionRequests.find(
      (r) =>
        r.status === 'pending' &&
        r.fromUserId === targetUserId &&
        r.toUserId === activeUser.id
    );
    if (existingIncoming) {
      respondToConnectionRequest(existingIncoming.id, 'accepted');
      return;
    }

    const alreadySent = state.connectionRequests.some(
      (r) =>
        r.status === 'pending' &&
        r.fromUserId === activeUser.id &&
        r.toUserId === targetUserId
    );
    if (alreadySent) {
      showToast('Connection request already sent.', 'info');
      return;
    }

    setState((prev) => ({
      ...prev,
      connectionRequests: [
        {
          id: uid('conn-req'),
          fromUserId: activeUser.id,
          toUserId: targetUserId,
          note: note?.trim() || undefined,
          createdAt: new Date().toISOString(),
          status: 'pending',
        },
        ...prev.connectionRequests,
      ],
    }));

    if (appMode === 'live' && supabase && authUserId) {
      supabase
        .from('connection_requests')
        .insert({
          from_user_id: authUserId,
          to_user_id: targetUserId,
          note: note?.trim() || null,
          status: 'pending',
        })
        .then(() => undefined);
    }

    const target = getUserById(targetUserId);
    showToast(`Connection request sent to ${target?.name ?? 'golfer'}!`, 'success');
  };

  const respondToConnectionRequest = (
    requestId: string,
    decision: 'accepted' | 'ignored'
  ) => {
    const req = state.connectionRequests.find((r) => r.id === requestId);
    if (!req) return;
    const sender = getUserById(req.fromUserId);

    setState((prev) => ({
      ...prev,
      connectionRequests: prev.connectionRequests.map((r) =>
        r.id === requestId ? { ...r, status: decision } : r
      ),
      users:
        decision === 'accepted'
          ? prev.users.map((u) => {
              if (u.id === req.toUserId && !u.connections.includes(req.fromUserId)) {
                return { ...u, connections: [req.fromUserId, ...u.connections] };
              }
              if (u.id === req.fromUserId && !u.connections.includes(req.toUserId)) {
                return { ...u, connections: [req.toUserId, ...u.connections] };
              }
              return u;
            })
          : prev.users,
    }));

    if (appMode === 'live' && supabase) {
      if (decision === 'accepted') {
        supabase.rpc('accept_connection_request', { p_request_id: requestId }).then(() => undefined);
      } else {
        supabase
          .from('connection_requests')
          .update({ status: 'ignored' })
          .eq('id', requestId)
          .then(() => undefined);
      }
    }

    showToast(
      decision === 'accepted'
        ? `Connected with ${sender?.name ?? 'golfer'}!`
        : `Ignored request from ${sender?.name ?? 'golfer'}.`,
      decision === 'accepted' ? 'gold' : 'info'
    );
  };

  const cancelConnectionRequest = (targetUserId: string) => {
    setState((prev) => ({
      ...prev,
      connectionRequests: prev.connectionRequests.filter(
        (r) =>
          !(
            r.status === 'pending' &&
            r.fromUserId === activeUser.id &&
            r.toUserId === targetUserId
          )
      ),
    }));
    showToast('Connection request withdrawn.', 'info');
  };

  const connectWithUser = (targetUserId: string, note?: string) => {
    sendConnectionRequest(targetUserId, note);
  };

  // ==================== RECIPROCAL CLUB TEE TIMES ====================
  const submitReciprocalRequest: TeeBoxContextValue['submitReciprocalRequest'] = (params) => {
    const newReq = {
      id: uid('rec'),
      requesterUserId: activeUser.id,
      homeClubId: activeUser.homeClubId,
      ...params,
      status: 'pending' as const,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      reciprocalRequests: [newReq, ...prev.reciprocalRequests],
    }));
    if (appMode === 'live' && supabase && authUserId) {
      supabase
        .from('reciprocal_requests')
        .insert({
          requester_user_id: authUserId,
          home_club_id: activeUser.homeClubId,
          host_club_id: params.hostClubId,
          course_id: params.courseId,
          preferred_date: params.preferredDate,
          preferred_time_window: params.preferredTimeWindow,
          players_count: params.playersCount,
          notes: params.notes?.trim() || null,
          status: 'pending',
        })
        .then(() => undefined);
    }

    const hostClub = state.clubs.find((c) => c.id === params.hostClubId);
    showToast(
      `Reciprocal tee-time request sent to ${hostClub?.name ?? 'club'} admin!`,
      'gold'
    );
  };

  const decideReciprocalRequest: TeeBoxContextValue['decideReciprocalRequest'] = (
    requestId,
    decision,
    adminResponseNote
  ) => {
    setState((prev) => ({
      ...prev,
      reciprocalRequests: prev.reciprocalRequests.map((r) =>
        r.id === requestId
          ? {
              ...r,
              status: decision,
              adminResponseNote: adminResponseNote?.trim() || undefined,
              decidedAt: new Date().toISOString(),
              decidedBy: activeUser.name,
            }
          : r
      ),
    }));
    if (appMode === 'live' && supabase && authUserId) {
      supabase
        .from('reciprocal_requests')
        .update({
          status: decision,
          admin_response_note: adminResponseNote?.trim() || null,
          decided_by: authUserId,
          decided_at: new Date().toISOString(),
        })
        .eq('id', requestId)
        .then(() => undefined);
    }

    showToast(
      decision === 'approved'
        ? 'Reciprocal tee time approved & golfer notified!'
        : 'Reciprocal tee-time request declined.',
      decision === 'approved' ? 'gold' : 'info'
    );
  };

  // ==================== CLUBS & IMPORT ====================
  const submitMissingClubRequest: TeeBoxContextValue['submitMissingClubRequest'] = (req) => {
    setState((prev) => ({
      ...prev,
      missingClubRequests: [
        {
          id: uid('mcr'),
          ...req,
          submittedBy: activeUser.name,
          submittedAt: new Date().toISOString(),
        },
        ...prev.missingClubRequests,
      ],
    }));
    showToast(`Submitted "${req.clubName}" for directory verification.`, 'info');
  };

  const submitClaimClubRequest: TeeBoxContextValue['submitClaimClubRequest'] = (req) => {
    setState((prev) => ({
      ...prev,
      claimClubRequests: [
        {
          id: uid('ccr'),
          ...req,
          submittedAt: new Date().toISOString(),
        },
        ...prev.claimClubRequests,
      ],
    }));
    showToast('Club Hub claim inquiry sent — our Victorian onboarding team will verify within 24h.', 'gold');
  };

  const bulkImportClubs = (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed) return { added: 0, skipped: 0, errors: ['Paste valid JSON or CSV club rows first.'] };

    const errors: string[] = [];
    const parsedClubs: Club[] = [];

    const validRegion = (r: string): VictorianRegion => {
      const match = VICTORIAN_REGIONS.find((reg) => reg.toLowerCase() === r.trim().toLowerCase());
      return match ?? 'Central Victoria & Murray';
    };

    const validAccess = (a: string): AccessType => {
      const lower = a.trim().toLowerCase();
      if (lower === 'private') return 'Private';
      if (lower === 'public') return 'Public';
      return 'Semi-Private';
    };

    try {
      if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
        const json = JSON.parse(trimmed);
        const list = Array.isArray(json) ? json : [json];
        for (const item of list) {
          if (!item?.name) {
            errors.push('Skipped JSON entry missing "name".');
            continue;
          }
          const slugId =
            item.id ||
            String(item.name)
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, '-')
              .replace(/(^-|-$)/g, '');
          const rawCourses = Array.isArray(item.courses) && item.courses.length > 0
            ? item.courses
            : [{ name: '18-Hole Course', holes: 18, par: 72 }];
          parsedClubs.push({
            id: slugId,
            name: String(item.name).trim(),
            region: validRegion(String(item.region ?? 'Metro Melbourne')),
            suburb: String(item.suburb ?? 'Victoria').trim(),
            postcode: String(item.postcode ?? '3000').trim(),
            accessType: validAccess(String(item.access_type ?? item.accessType ?? 'Semi-Private')),
            verified: Boolean(item.verified),
            courses: rawCourses.map((c: { name?: string; holes?: number; par?: number; lengthMetres?: number }, idx: number) => {
              const cName = String(c.name || `Course ${idx + 1}`).trim();
              const cSlug = cName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
              return {
                id: `${slugId}__${cSlug || idx + 1}`,
                clubId: slugId,
                name: cName,
                holes: c.holes === 9 ? 9 : c.holes === 27 ? 27 : 18,
                par: Number(c.par) || (c.holes === 9 ? 35 : 72),
                lengthMetres: Number(c.lengthMetres) || (c.holes === 9 ? 2900 : 6050),
              };
            }),
          });
        }
      } else {
        // CSV format: name,region,suburb,postcode,access_type,courses (pipe-separated)
        const lines = trimmed.split(/\r?\n/).filter((l) => l.trim().length > 0);
        const startIdx = lines[0].toLowerCase().includes('name') && lines[0].includes(',') ? 1 : 0;
        for (let i = startIdx; i < lines.length; i++) {
          const cols = lines[i].split(',').map((s) => s.trim());
          if (cols.length < 2 || !cols[0]) {
            errors.push(`Row ${i + 1}: Needs at least Club Name and Region.`);
            continue;
          }
          const [name, region = 'Metro Melbourne', suburb = 'Victoria', postcode = '3000', access = 'Semi-Private', courseStr = '18-Hole Course'] = cols;
          const slugId = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
          const courseNames = courseStr.split('|').map((s) => s.trim()).filter(Boolean);
          parsedClubs.push({
            id: slugId,
            name,
            region: validRegion(region),
            suburb,
            postcode,
            accessType: validAccess(access),
            verified: false,
            courses: (courseNames.length ? courseNames : ['18-Hole Course']).map((cn, idx) => ({
              id: `${slugId}__${cn.toLowerCase().replace(/[^a-z0-9]+/g, '-') || idx + 1}`,
              clubId: slugId,
              name: cn,
              holes: cn.includes('9') ? 9 : 18,
              par: cn.includes('9') ? 35 : 72,
              lengthMetres: cn.includes('9') ? 2850 : 6040,
            })),
          });
        }
      }
    } catch (e) {
      return {
        added: 0,
        skipped: 0,
        errors: [`Parse error: ${e instanceof Error ? e.message : 'Invalid format'}`],
      };
    }

    let added = 0;
    let skipped = 0;

    setState((prev) => {
      const existingNames = new Set(prev.clubs.map((c) => c.name.toLowerCase()));
      const existingIds = new Set(prev.clubs.map((c) => c.id.toLowerCase()));
      const toAdd: Club[] = [];
      for (const c of parsedClubs) {
        if (existingNames.has(c.name.toLowerCase()) || existingIds.has(c.id.toLowerCase())) {
          skipped++;
        } else {
          existingNames.add(c.name.toLowerCase());
          existingIds.add(c.id.toLowerCase());
          toAdd.push(c);
          added++;
        }
      }
      if (toAdd.length === 0) return prev;
      return { ...prev, clubs: [...prev.clubs, ...toAdd] };
    });

    if (added > 0) {
      showToast(`Imported ${added} Victorian club${added > 1 ? 's' : ''} (${skipped} duplicates skipped).`, 'success');
    }
    return { added, skipped, errors };
  };

  // ==================== CLUB MANAGER ====================
  const decideVerificationRequest = (requestId: string, decision: 'approved' | 'declined') => {
    setState((prev) => {
      const req = prev.pendingVerifications.find((r) => r.id === requestId);
      if (!req) return prev;
      return {
        ...prev,
        pendingVerifications: prev.pendingVerifications.map((r) =>
          r.id === requestId ? { ...r, status: decision } : r
        ),
        users: prev.users.map((u) => {
          if (u.id !== req.userId) return u;
          if (decision !== 'approved') return u;
          const hasClub = u.clubHistory.some((h) => h.clubId === req.clubId);
          return {
            ...u,
            homeClubId: req.clubId,
            verifiedMember: true,
            clubHistory: hasClub
              ? u.clubHistory.map((h) =>
                  h.clubId === req.clubId ? { ...h, verified: true, isHomeClub: true } : { ...h, isHomeClub: false }
                )
              : [
                  {
                    id: uid('cm'),
                    clubId: req.clubId,
                    startYear: new Date().getFullYear(),
                    isHomeClub: true,
                    verified: true,
                  },
                  ...u.clubHistory.map((h) => ({ ...h, isHomeClub: false })),
                ],
          };
        }),
      };
    });
    showToast(
      decision === 'approved' ? 'Member verified & badge granted!' : 'Verification request declined.',
      decision === 'approved' ? 'gold' : 'info'
    );
  };

  const toggleGroupNewcomerFriendly = (groupId: string) => {
    setState((prev) => ({
      ...prev,
      groups: prev.groups.map((g) =>
        g.id === groupId ? { ...g, newcomerFriendly: !g.newcomerFriendly } : g
      ),
    }));
    showToast('Updated newcomer-friendly club feature flag.', 'success');
  };

  const postClubNotice = (clubId: string, text: string, courseId?: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const notice: FeedPost = {
      id: uid('post'),
      type: 'club_notice',
      authorId: activeUser.id,
      createdAt: new Date().toISOString(),
      body: trimmed,
      clubId,
      courseId,
      photoTheme: 'clubhouse',
      photoCaption: 'Verified Club Hub Notice',
      applauseUserIds: [],
      endorseUserIds: [],
      comments: [],
    };
    setState((prev) => ({ ...prev, posts: [notice, ...prev.posts] }));
    showToast('Club-wide notice published to Club Hub & Member Feeds!', 'gold');
  };

  // ==================== GROUPS & ROLL-CALLS ====================
  const createPlayingGroup: TeeBoxContextValue['createPlayingGroup'] = (params) => {
    const newGroupId = uid('grp');
    const uniqueMembers = Array.from(new Set([activeUser.id, ...params.memberIds]));
    const newGroup: PlayingGroup = {
      id: newGroupId,
      name: params.name.trim(),
      tagline: params.tagline.trim() || 'Regular golf crew on TeeBox.',
      clubId: params.clubId || undefined,
      newcomerFriendly: params.newcomerFriendly,
      adminIds: [activeUser.id],
      memberIds: uniqueMembers,
      rollCalls: [],
      messages: [
        {
          id: uid('gm'),
          senderId: 'system',
          isSystem: true,
          text: `${activeUser.name} created "${params.name.trim()}". Post a Weekly Roll-Call to lock in your next tee time!`,
          createdAt: new Date().toISOString(),
        },
      ],
    };
    setState((prev) => ({ ...prev, groups: [newGroup, ...prev.groups] }));
    showToast(`Playing group "${newGroup.name}" created!`, 'success');
    return newGroupId;
  };

  const joinPlayingGroup = (groupId: string) => {
    setState((prev) => ({
      ...prev,
      groups: prev.groups.map((g) => {
        if (g.id !== groupId || g.memberIds.includes(activeUser.id)) return g;
        return {
          ...g,
          memberIds: [...g.memberIds, activeUser.id],
          messages: [
            ...g.messages,
            {
              id: uid('gm'),
              senderId: 'system',
              isSystem: true,
              text: `${activeUser.name} joined the playing group.`,
              createdAt: new Date().toISOString(),
            },
          ],
        };
      }),
    }));
    showToast('Joined playing group!', 'success');
  };

  const inviteToPlayingGroup = (groupId: string, userId: string) => {
    const invited = getUserById(userId);
    setState((prev) => ({
      ...prev,
      groups: prev.groups.map((g) => {
        if (g.id !== groupId || g.memberIds.includes(userId)) return g;
        return {
          ...g,
          memberIds: [...g.memberIds, userId],
          messages: [
            ...g.messages,
            {
              id: uid('gm'),
              senderId: 'system',
              isSystem: true,
              text: `${activeUser.name} added ${invited?.name ?? 'a golfer'} to the roster.`,
              createdAt: new Date().toISOString(),
            },
          ],
        };
      }),
    }));
    showToast(`Added ${invited?.name ?? 'golfer'} to group roster.`, 'success');
  };

  const createRollCall: TeeBoxContextValue['createRollCall'] = (groupId, params) => {
    const newRc = {
      id: uid('rc'),
      ...params,
      createdBy: activeUser.id,
      votes: [
        {
          userId: activeUser.id,
          status: 'IN' as RollCallStatus,
          updatedAt: new Date().toISOString(),
        },
      ],
    };
    setState((prev) => ({
      ...prev,
      groups: prev.groups.map((g) =>
        g.id === groupId
          ? {
              ...g,
              rollCalls: [newRc, ...g.rollCalls],
              messages: [
                ...g.messages,
                {
                  id: uid('gm'),
                  senderId: 'system',
                  isSystem: true,
                  text: `New Weekly Roll-Call posted: ${params.title} (${params.date} at ${params.teeTime}, ${params.maxSpots} spots).`,
                  createdAt: new Date().toISOString(),
                },
              ],
            }
          : g
      ),
    }));
    showToast('Weekly Roll-Call card posted!', 'gold');
  };

  const voteRollCall = (groupId: string, rollCallId: string, status: RollCallStatus) => {
    let promotedName: string | null = null;

    setState((prev) => ({
      ...prev,
      groups: prev.groups.map((g) => {
        if (g.id !== groupId) return g;
        const nextMessages = [...g.messages];
        const nextRollCalls = g.rollCalls.map((rc) => {
          if (rc.id !== rollCallId) return rc;
          const prevVote = rc.votes.find((v) => v.userId === activeUser.id);
          const nowIso = new Date().toISOString();

          const currentInCount = rc.votes.filter(
            (v) => v.status === 'IN' && v.userId !== activeUser.id
          ).length;

          // If tapping IN when full, put them on STANDBY automatically
          const effectiveStatus: RollCallStatus =
            status === 'IN' && currentInCount >= rc.maxSpots ? 'STANDBY' : status;

          let nextVotes = prevVote
            ? rc.votes.map((v) =>
                v.userId === activeUser.id ? { ...v, status: effectiveStatus, updatedAt: nowIso } : v
              )
            : [...rc.votes, { userId: activeUser.id, status: effectiveStatus, updatedAt: nowIso }];

          // Auto-promote first STANDBY player if an IN player pulls OUT!
          if (prevVote?.status === 'IN' && effectiveStatus === 'OUT') {
            const standbyQueue = nextVotes
              .filter((v) => v.status === 'STANDBY')
              .sort((a, b) => a.updatedAt.localeCompare(b.updatedAt));
            const nextInLine = standbyQueue[0];
            if (nextInLine) {
              const promotedUser = prev.users.find((u) => u.id === nextInLine.userId);
              promotedName = promotedUser?.name ?? 'Standby player';
              nextVotes = nextVotes.map((v) =>
                v.userId === nextInLine.userId ? { ...v, status: 'IN', updatedAt: nowIso } : v
              );
              nextMessages.push({
                id: uid('gm'),
                senderId: 'system',
                isSystem: true,
                text: `Spot opened! ${activeUser.name} switched to OUT — ${promotedName} was automatically promoted from STANDBY to IN and notified.`,
                createdAt: nowIso,
              });
            }
          }

          return { ...rc, votes: nextVotes };
        });

        return {
          ...g,
          rollCalls: nextRollCalls,
          messages: nextMessages,
        };
      }),
    }));

    if (appMode === 'live' && supabase) {
      supabase
        .rpc('vote_roll_call', { p_roll_call_id: rollCallId, p_status: status })
        .then(() => undefined);
    }

    if (promotedName) {
      showToast(`Spot filled: ${promotedName} auto-promoted from Standby to IN!`, 'gold');
    } else {
      showToast(`Roll-Call updated: You are ${status}.`, 'success');
    }
  };

  const sendGroupMessage = (groupId: string, text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setState((prev) => ({
      ...prev,
      groups: prev.groups.map((g) =>
        g.id === groupId
          ? {
              ...g,
              messages: [
                ...g.messages,
                {
                  id: uid('gm'),
                  senderId: activeUser.id,
                  text: trimmed,
                  createdAt: new Date().toISOString(),
                },
              ],
            }
          : g
      ),
    }));
    if (appMode === 'live' && supabase && authUserId) {
      supabase
        .from('group_messages')
        .insert({
          group_id: groupId,
          sender_id: authUserId,
          is_system: false,
          body: trimmed,
        })
        .then(() => undefined);
    }
  };

  // ==================== DIRECT MESSAGES ====================
  const sendDirectMessage: TeeBoxContextValue['sendDirectMessage'] = (recipientId, text, proposal) => {
    const trimmed = text.trim();
    if (!trimmed && !proposal) return;
    const nowIso = new Date().toISOString();
    const newMsg = {
      id: uid('dm-msg'),
      senderId: activeUser.id,
      text: trimmed || 'Proposed a round on TeeBox:',
      createdAt: nowIso,
      proposal: proposal
        ? { ...proposal, id: uid('prop'), status: 'pending' as const }
        : undefined,
    };

    setState((prev) => {
      const idx = prev.directThreads.findIndex(
        (t) =>
          (t.participantIds[0] === activeUser.id && t.participantIds[1] === recipientId) ||
          (t.participantIds[1] === activeUser.id && t.participantIds[0] === recipientId)
      );
      if (idx >= 0) {
        const nextThreads = [...prev.directThreads];
        nextThreads[idx] = {
          ...nextThreads[idx],
          messages: [...nextThreads[idx].messages, newMsg],
        };
        setActiveDirectThreadId(nextThreads[idx].id);
        return { ...prev, directThreads: nextThreads };
      }
      const newThreadId = uid('dm');
      setActiveDirectThreadId(newThreadId);
      return {
        ...prev,
        directThreads: [
          {
            id: newThreadId,
            participantIds: [activeUser.id, recipientId],
            messages: [newMsg],
          },
          ...prev.directThreads,
        ],
      };
    });

    if (proposal) {
      showToast('Tee-Time Proposal card sent!', 'gold');
    }
  };

  const respondToProposal = (
    threadId: string,
    messageId: string,
    status: 'accepted' | 'declined'
  ) => {
    setState((prev) => ({
      ...prev,
      directThreads: prev.directThreads.map((t) =>
        t.id === threadId
          ? {
              ...t,
              messages: t.messages.map((m) =>
                m.id === messageId && m.proposal
                  ? { ...m, proposal: { ...m.proposal, status } }
                  : m
              ),
            }
          : t
      ),
    }));
    showToast(
      status === 'accepted' ? 'Round accepted — see you on the 1st tee!' : 'Round proposal declined.',
      status === 'accepted' ? 'success' : 'info'
    );
  };

    return (
    <TeeBoxContext.Provider
      value={{
        appMode,
        authPhase,
        authEmail,
        authUserId,
        pendingQrHandle,
        clearPendingQrHandle,
        enterSandboxMode,
        exitSandboxToLive,
        refreshLiveState,
        signOut,
        blockUser,
        reportContent,
        deleteMyAccount,
        state,
        activeUser,
        activeTab,
        setActiveTab,
        selectedProfileId,
        setSelectedProfileId,
        selectedClubId,
        setSelectedClubId,
        settingsOpen,
        setSettingsOpen,
        toast,
        showToast,
        getUserById,
        canViewGolfLink,
        copyGolfLinkId,
        openProfile,
        openClubHub,
        openDirectChatWith,
        activeDirectThreadId,
        setActiveDirectThreadId,
        groupsSubTab,
        setGroupsSubTab,
        connectSubTab,
        setConnectSubTab,
        switchRole,
        resetDemoData,
        clearDemoData,
        createPost,
        toggleApplause,
        toggleEndorsePost,
        addComment,
        togglePinPost,
        updateActiveProfile,
        addClubMembership,
        removeClubMembership,
        toggleCoursePlayed,
        addCoachingRecord,
        removeCoachingRecord,
        toggleFollowCoach,
        endorseUser,
        connectViaQr,
        connectWithUser,
        sendConnectionRequest,
        respondToConnectionRequest,
        cancelConnectionRequest,
        getConnectionStatus,
        getMutualConnections,
        getSecondDegreeSuggestions,
        submitReciprocalRequest,
        decideReciprocalRequest,
        submitMissingClubRequest,
        submitClaimClubRequest,
        bulkImportClubs,
        decideVerificationRequest,
        toggleGroupNewcomerFriendly,
        postClubNotice,
        createPlayingGroup,
        joinPlayingGroup,
        inviteToPlayingGroup,
        createRollCall,
        voteRollCall,
        sendGroupMessage,
        sendDirectMessage,
        respondToProposal,
      }}
    >
      {children}
    </TeeBoxContext.Provider>
  );
};

export function useTeeBox(): TeeBoxContextValue {
  const ctx = useContext(TeeBoxContext);
  if (!ctx) throw new Error('useTeeBox must be used inside TeeBoxProvider');
  return ctx;
}
