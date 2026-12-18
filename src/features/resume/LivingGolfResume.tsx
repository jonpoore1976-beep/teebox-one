import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Ban,
  Bookmark,
  Building2,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Edit3,
  Flag,
  GraduationCap,
  Hash,
  Lock,
  MapPin,
  MessageSquare,
  Plus,
  Search,
  ShieldCheck,
  ThumbsUp,
  Trash2,
  Upload,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { Avatar, RoleBadge } from '../../components/Avatar';
import { CanonicalClubPicker } from '../../components/CanonicalClubPicker';
import { MissingClubModal } from '../../components/ClubModals';
import { ConnectionsBrowser } from '../../components/GolferSearchPicker';
import { compressProfilePhoto } from '../../components/imageUtils';
import { formatHandicap } from '../../components/formatTime';
import { ENDORSEMENT_OPTIONS, PREFERENCE_OPTIONS } from '../../data/seedData';
import {
  findClubById,
  formatCourseFullName,
  VICTORIAN_REGIONS,
} from '../../data/victorianClubs';
import { useTeeBox } from '../../store/TeeBoxContext';
import type { GolfLinkVisibility, PrivacyLevel, UserProfile, VictorianRegion } from '../../types/teebox';
import { FeedPostCard } from '../feed/FeedPostCard';

interface LivingGolfResumeProps {
  profileUser?: UserProfile;
  onBack?: () => void;
}

export const LivingGolfResume: React.FC<LivingGolfResumeProps> = ({
  profileUser,
  onBack,
}) => {
  const {
    state,
    activeUser,
    getUserById,
    canViewGolfLink,
    copyGolfLinkId,
    openProfile,
    openClubHub,
    openDirectChatWith,
    setActiveTab,
    updateActiveProfile,
    showToast,
    addClubMembership,
    removeClubMembership,
    toggleCoursePlayed,
    addCoachingRecord,
    removeCoachingRecord,
    toggleFollowCoach,
    connectWithUser,
    cancelConnectionRequest,
    respondToConnectionRequest,
    getConnectionStatus,
    getMutualConnections,
    endorseUser,
    blockUser,
    reportContent,
  } = useTeeBox();

  const user = profileUser ?? activeUser;
  const isOwn = user.id === activeUser.id;
  const isConnected = activeUser.connections.includes(user.id);
  const relStatus = getConnectionStatus(user.id);
  const incomingReqFromUser = useMemo(
    () =>
      state.connectionRequests.find(
        (r) => r.status === 'pending' && r.fromUserId === user.id && r.toUserId === activeUser.id
      ),
    [state.connectionRequests, user.id, activeUser.id]
  );
  const mutualWithUser = useMemo(
    () => (isOwn ? [] : getMutualConnections(user.id)),
    [isOwn, getMutualConnections, user.id]
  );
  const isFollowingCoach = activeUser.followingCoaches.includes(user.id);

  // Edit profile state
  const [editingProfile, setEditingProfile] = useState(false);
  const [editHeadline, setEditHeadline] = useState(user.headline);
  const [editHomeClubId, setEditHomeClubId] = useState(user.homeClubId);
  const [editHandicap, setEditHandicap] = useState(
    user.handicap !== null ? String(user.handicap) : ''
  );
  const [editGolfLink, setEditGolfLink] = useState(user.golfLinkNumber ?? '');
  const [editGolfLinkVis, setEditGolfLinkVis] = useState<GolfLinkVisibility>(
    user.golfLinkVisibility ?? 'private'
  );
  const [editIg, setEditIg] = useState(user.instagramHandle ?? '');
  const [editPrivacy, setEditPrivacy] = useState<PrivacyLevel>(user.privacyLevel);
  const [editPrefs, setEditPrefs] = useState<string[]>(user.playingPreferences);
  const [editPhoto, setEditPhoto] = useState<string | undefined>(user.avatarImage);
  const [photoUrlInput, setPhotoUrlInput] = useState('');

  // Add club membership state
  const [addingClub, setAddingClub] = useState(false);
  const [newClubId, setNewClubId] = useState('');
  const [newStartYear, setNewStartYear] = useState('2024');
  const [newEndYear, setNewEndYear] = useState('');
  const [newIsHome, setNewIsHome] = useState(false);

  // Courses played checklist modal/panel
  const [showChecklist, setShowChecklist] = useState(false);
  const [checklistRegion, setChecklistRegion] = useState<VictorianRegion | 'ALL'>('ALL');
  const [checklistQuery, setChecklistQuery] = useState('');

  // Add coaching record state
  const [addingCoaching, setAddingCoaching] = useState(false);
  const [programTitle, setProgramTitle] = useState('');
  const [academyName, setAcademyName] = useState('');
  const [selectedCoachId, setSelectedCoachId] = useState('custom');
  const [customCoachName, setCustomCoachName] = useState('');
  const [coachPeriod, setCoachPeriod] = useState('2026 – Present');
  const [coachFocus, setCoachFocus] = useState('');

  // Endorse another user & connections/played-with search
  const [endorseMenuOpen, setEndorseMenuOpen] = useState(false);
  const [missingModalOpen, setMissingModalOpen] = useState(false);
  const [connectionsModalOpen, setConnectionsModalOpen] = useState(false);
  const [playedWithQuery, setPlayedWithQuery] = useState('');
  const [playedWithVisible, setPlayedWithVisible] = useState(6);

  const connectedUserObjects = useMemo(
    () => state.users.filter((u) => user.connections.includes(u.id)),
    [state.users, user.connections]
  );

  const filteredPlayedWith = useMemo(() => {
    const q = playedWithQuery.trim().toLowerCase();
    if (!q) return user.playedWith;
    return user.playedWith.filter((rec) => {
      const partner = getUserById(rec.partnerUserId);
      const courseName = formatCourseFullName(state.clubs, rec.courseId);
      return (
        (partner && partner.name.toLowerCase().includes(q)) ||
        courseName.toLowerCase().includes(q) ||
        rec.date.includes(q)
      );
    });
  }, [user.playedWith, playedWithQuery, getUserById, state.clubs]);

  const homeClub = findClubById(state.clubs, user.homeClubId);
  const coaches = useMemo(() => state.users.filter((u) => u.verifiedCoach), [state.users]);

  const userGroups = useMemo(
    () => state.groups.filter((g) => g.memberIds.includes(user.id)),
    [state.groups, user.id]
  );

  const totalVicCourses = useMemo(
    () => state.clubs.reduce((acc, c) => acc + c.courses.length, 0),
    [state.clubs]
  );

  const regionsExplored = useMemo(() => {
    const set = new Set<VictorianRegion>();
    user.coursesPlayed.forEach((cp) => {
      const club = findClubById(state.clubs, cp.clubId);
      if (club) set.add(club.region);
    });
    return set;
  }, [user.coursesPlayed, state.clubs]);

  const endorsementCounts = useMemo(() => {
    const map = new Map<string, { count: number; fromNames: string[] }>();
    user.endorsements.forEach((e) => {
      const existing = map.get(e.label) ?? { count: 0, fromNames: [] };
      const from = getUserById(e.fromUserId)?.name ?? 'Member';
      map.set(e.label, {
        count: existing.count + 1,
        fromNames: existing.fromNames.includes(from)
          ? existing.fromNames
          : [...existing.fromNames, from],
      });
    });
    return Array.from(map.entries()).sort((a, b) => b[1].count - a[1].count);
  }, [user.endorsements, getUserById]);

  const pinnedPosts = useMemo(() => {
    const pinnedSet = new Set(user.pinnedPostIds);
    const explicit = state.posts.filter((p) => pinnedSet.has(p.id));
    if (explicit.length > 0) return explicit;
    return state.posts.filter((p) => p.authorId === user.id).slice(0, 2);
  }, [state.posts, user.pinnedPostIds, user.id]);

  const playedCourseIds = useMemo(
    () => new Set(user.coursesPlayed.map((c) => c.courseId)),
    [user.coursesPlayed]
  );

  const checklistClubs = useMemo(() => {
    const q = checklistQuery.trim().toLowerCase();
    return state.clubs.filter((c) => {
      if (checklistRegion !== 'ALL' && c.region !== checklistRegion) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.suburb.toLowerCase().includes(q) ||
        c.courses.some((cr) => cr.name.toLowerCase().includes(q))
      );
    });
  }, [state.clubs, checklistRegion, checklistQuery]);

  const openEditProfile = () => {
    setEditHeadline(user.headline);
    setEditHomeClubId(user.homeClubId);
    setEditHandicap(user.handicap !== null ? String(user.handicap) : '');
    setEditGolfLink(user.golfLinkNumber ?? '');
    setEditGolfLinkVis(user.golfLinkVisibility ?? 'private');
    setEditIg(user.instagramHandle ?? '');
    setEditPrivacy(user.privacyLevel);
    setEditPrefs(user.playingPreferences);
    setEditPhoto(user.avatarImage);
    setPhotoUrlInput(user.avatarImage && !user.avatarImage.startsWith('data:') ? user.avatarImage : '');
    setEditingProfile(true);
  };

  const handleQuickPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressProfilePhoto(file);
      updateActiveProfile({ avatarImage: compressed });
      setEditPhoto(compressed);
    } catch {
      showToast('Please choose a valid image file (JPG, PNG, or WebP).', 'info');
    } finally {
      e.target.value = '';
    }
  };

  const handleEditPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressProfilePhoto(file);
      setEditPhoto(compressed);
      setPhotoUrlInput('');
    } catch {
      showToast('Please choose a valid image file (JPG, PNG, or WebP).', 'info');
    } finally {
      e.target.value = '';
    }
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedHcp = editHandicap.trim() === '' ? null : Number(editHandicap);
    const resolvedPhoto = photoUrlInput.trim() || editPhoto || undefined;
    updateActiveProfile({
      headline: editHeadline.trim() || user.headline,
      homeClubId: editHomeClubId || user.homeClubId,
      handicap: parsedHcp !== null && !Number.isNaN(parsedHcp) ? parsedHcp : user.handicap,
      golfLinkNumber: editGolfLink.replace(/\s+/g, '').trim() || undefined,
      golfLinkVisibility: editGolfLinkVis,
      instagramHandle: editIg.replace(/^@/, '').trim() || undefined,
      privacyLevel: editPrivacy,
      playingPreferences: editPrefs,
      avatarImage: resolvedPhoto,
    });
    setEditingProfile(false);
  };

  const handleAddClub = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClubId) return;
    addClubMembership({
      clubId: newClubId,
      startYear: Number(newStartYear) || new Date().getFullYear(),
      endYear: newEndYear.trim() ? Number(newEndYear) : undefined,
      isHomeClub: newIsHome,
      verified: findClubById(state.clubs, newClubId)?.verified,
    });
    setNewClubId('');
    setNewEndYear('');
    setNewIsHome(false);
    setAddingClub(false);
  };

  const handleAddCoaching = (e: React.FormEvent) => {
    e.preventDefault();
    if (!programTitle.trim()) return;
    const coachObj = coaches.find((c) => c.id === selectedCoachId);
    addCoachingRecord({
      programTitle: programTitle.trim(),
      institutionOrAcademy: academyName.trim() || coachObj?.coachAcademy || 'Victorian Golf Academy',
      coachUserId: selectedCoachId !== 'custom' ? coachObj?.id : undefined,
      coachName:
        selectedCoachId !== 'custom'
          ? coachObj?.name ?? 'PGA Teaching Professional'
          : customCoachName.trim() || 'PGA Teaching Professional',
      period: coachPeriod.trim() || '2026',
      focusArea: coachFocus.trim() || undefined,
    });
    setProgramTitle('');
    setAcademyName('');
    setCustomCoachName('');
    setCoachFocus('');
    setAddingCoaching(false);
  };

  return (
    <div className="space-y-4">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8E4] bg-white px-3 py-1.5 text-xs font-semibold text-[#164234] shadow-xs hover:bg-[#EDF4F1]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to previous view
        </button>
      )}

      {/* 1. HEADER & IDENTITY CARD */}
      <section className="overflow-hidden rounded-2xl border border-[#E2E8E4] bg-white shadow-xs">
        <div className="relative h-24 bg-gradient-to-r from-[#0F2E24] via-[#164234] to-[#245C49] px-5 pt-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#F2D399] backdrop-blur-xs">
              Living Golf Resume · {user.tierLabel}
            </span>
            {isOwn && (
              <button
                type="button"
                onClick={openEditProfile}
                className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-xs transition-colors hover:bg-white/25"
              >
                <Edit3 className="h-3.5 w-3.5" />
                Edit Resume
              </button>
            )}
          </div>
        </div>

        <div className="px-5 pb-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="relative z-10 -mt-10 shrink-0">
              <Avatar user={user} size="xl" showRoleBadge />
              {isOwn && (
                <label
                  title="Upload profile photo"
                  className="absolute -right-1 bottom-0 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-[#164234] text-[#D4A359] shadow-md ring-2 ring-white transition-transform hover:scale-105 hover:bg-[#1F5947]"
                >
                  <Camera className="h-3.5 w-3.5" />
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleQuickPhotoUpload}
                    className="hidden"
                  />
                </label>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-3">
              {user.handicap !== null && (
                <div className="rounded-xl border border-[#E2E8E4] bg-[#F7F8F6] px-3 py-1.5 text-center">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#5A6B6E]">
                    GA Handicap
                  </div>
                  <div className="font-mono-num text-base font-extrabold text-[#164234]">
                    {formatHandicap(user.handicap)}
                  </div>
                </div>
              )}
              <div className="rounded-xl border border-[#E2E8E4] bg-[#F7F8F6] px-3 py-1.5 text-center">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#5A6B6E]">
                  VIC Courses
                </div>
                <div className="font-mono-num text-base font-extrabold text-[#164234]">
                  {user.coursesPlayed.length}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setConnectionsModalOpen(true)}
                className="rounded-xl border border-[#E2E8E4] bg-[#F7F8F6] px-3 py-1.5 text-center transition-colors hover:border-[#164234]/40 hover:bg-[#EDF4F1]"
                title="Browse & search golf connections"
              >
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#5A6B6E]">
                  Connections
                </div>
                <div className="font-mono-num text-base font-extrabold text-[#164234]">
                  {user.connections.length}
                </div>
              </button>
            </div>
          </div>

          <div className="mt-3">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-extrabold tracking-tight text-[#1E292B]">{user.name}</h2>
              <RoleBadge user={user} />
            </div>
            <p className="mt-1 text-sm text-[#5A6B6E]">{user.headline}</p>

            {/* Home Club, Instagram, Privacy */}
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
              {homeClub && (
                <button
                  type="button"
                  onClick={() => openClubHub(homeClub.id)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#EDF4F1] px-3 py-1 font-semibold text-[#164234] ring-1 ring-[#164234]/20 hover:bg-[#DFECE6]"
                >
                  <Building2 className="h-3.5 w-3.5 text-[#164234]" />
                  <span>{homeClub.name}</span>
                  {user.verifiedMember && (
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#D4A359]" />
                  )}
                </button>
              )}

              {user.instagramHandle && (
                <a
                  href={`https://www.instagram.com/${user.instagramHandle}/`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#FAF5F8] px-3 py-1 font-semibold text-[#8A2D5D] ring-1 ring-[#DD2A7B]/25 hover:bg-[#F5E8F0]"
                >
                  <Camera className="h-3.5 w-3.5 text-[#DD2A7B]" />@{user.instagramHandle}
                </a>
              )}

              <span className="inline-flex items-center gap-1 rounded-full bg-[#F7F8F6] px-2.5 py-1 font-medium text-[#5A6B6E] ring-1 ring-[#E2E8E4]">
                {user.privacyLevel}
              </span>

              {/* Opt-In GolfLink ID Pill with 1-Tap Copy */}
              {canViewGolfLink(user) && user.golfLinkNumber ? (
                <button
                  type="button"
                  onClick={() => copyGolfLinkId(user)}
                  title="Copy GA GolfLink ID for tee-sheet bookings"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#FBF6EC] px-3 py-1 font-semibold text-[#8A6021] ring-1 ring-[#D4A359]/45 transition-colors hover:bg-[#F5E9CE]"
                >
                  <Hash className="h-3 w-3 text-[#D4A359]" />
                  <span>GolfLink:</span>
                  <span className="font-mono-num font-extrabold text-[#164234]">
                    {user.golfLinkNumber}
                  </span>
                  <Copy className="h-3 w-3 text-[#164234]" />
                  {isOwn && (
                    <span className="rounded-full bg-white/80 px-1.5 py-0.2 text-[10px] font-bold text-[#5A6B6E]">
                      {user.golfLinkVisibility === 'private'
                        ? 'Private'
                        : user.golfLinkVisibility === 'groups'
                        ? 'Groups'
                        : 'Connections'}
                    </span>
                  )}
                </button>
              ) : (
                !isOwn &&
                user.golfLinkNumber && (
                  <span
                    title="This golfer keeps their GolfLink ID private or restricted to Playing Groups"
                    className="inline-flex items-center gap-1 rounded-full bg-[#F7F8F6] px-2.5 py-1 text-[11px] font-medium text-[#5A6B6E] ring-1 ring-[#E2E8E4]"
                  >
                    <Lock className="h-3 w-3" />
                    GolfLink ID Private
                  </span>
                )
              )}
            </div>

            {/* Coach Pro Credentials */}
            {user.verifiedCoach && user.coachCredentials && user.coachCredentials.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {user.coachCredentials.map((cred) => (
                  <span
                    key={cred}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#FBF6EC] px-2.5 py-1 text-[11px] font-semibold text-[#8A6021] ring-1 ring-[#D4A359]/40"
                  >
                    <Award className="h-3 w-3 text-[#D4A359]" />
                    {cred}
                  </span>
                ))}
              </div>
            )}

            {/* Playing Preferences Badges */}
            <div className="mt-3 flex flex-wrap gap-1.5">
              {user.playingPreferences.map((pref) => (
                <span
                  key={pref}
                  className="rounded-lg bg-[#F7F8F6] px-2.5 py-1 text-[11px] font-semibold text-[#1E292B] ring-1 ring-[#E2E8E4]"
                >
                  {pref}
                </span>
              ))}
            </div>

            {/* Visitor Action Buttons */}
            {!isOwn && (
              <div className="mt-4 space-y-2.5 border-t border-[#F0F3F1] pt-3.5">
                {mutualWithUser.length > 0 && (
                  <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#164234]">
                    <Users className="h-3.5 w-3.5 text-[#D4A359]" />
                    {mutualWithUser.length} mutual connection
                    {mutualWithUser.length > 1 ? 's' : ''}:{' '}
                    {mutualWithUser
                      .slice(0, 3)
                      .map((m) => m.name)
                      .join(', ')}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  {relStatus === 'incoming_pending' && incomingReqFromUser ? (
                    <>
                      <button
                        type="button"
                        onClick={() => respondToConnectionRequest(incomingReqFromUser.id, 'accepted')}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#164234] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#1F5947]"
                      >
                        <Check className="h-3.5 w-3.5 text-[#D4A359]" />
                        Accept Request
                      </button>
                      <button
                        type="button"
                        onClick={() => respondToConnectionRequest(incomingReqFromUser.id, 'ignored')}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8E4] bg-white px-3.5 py-2 text-xs font-bold text-[#5A6B6E] hover:bg-[#F7F8F6]"
                      >
                        <X className="h-3.5 w-3.5" />
                        Ignore
                      </button>
                    </>
                  ) : relStatus === 'outgoing_pending' ? (
                    <button
                      type="button"
                      onClick={() => cancelConnectionRequest(user.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4A359]/60 bg-[#FBF6EC] px-3.5 py-2 text-xs font-bold text-[#8A6021] hover:bg-red-50 hover:text-red-700"
                    >
                      <Clock className="h-3.5 w-3.5" />
                      Request Sent (Withdraw)
                    </button>
                  ) : !isConnected ? (
                    <button
                      type="button"
                      onClick={() => connectWithUser(user.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#164234] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#1F5947]"
                    >
                      <UserPlus className="h-3.5 w-3.5 text-[#D4A359]" />
                      Request Connection
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => openDirectChatWith(user.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#164234] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#1F5947]"
                    >
                      <MessageSquare className="h-3.5 w-3.5 text-[#D4A359]" />
                      Message / Propose Round
                    </button>
                  )}

                {user.verifiedCoach && (
                  <button
                    type="button"
                    onClick={() => toggleFollowCoach(user.id)}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors ${
                      isFollowingCoach
                        ? 'border-[#D4A359] bg-[#FBF6EC] text-[#8A6021]'
                        : 'border-[#E2E8E4] bg-white text-[#1E292B] hover:bg-[#F7F8F6]'
                    }`}
                  >
                    <Award className="h-3.5 w-3.5 text-[#D4A359]" />
                    {isFollowingCoach ? 'Following Coach Pro' : 'Follow Coach Pro'}
                  </button>
                )}

                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setEndorseMenuOpen((o) => !o)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8E4] bg-white px-3.5 py-2 text-xs font-bold text-[#1E292B] hover:border-[#164234]/40 hover:bg-[#EDF4F1]/40"
                  >
                    <ThumbsUp className="h-3.5 w-3.5 text-[#164234]" />
                    Endorse Partner
                  </button>
                  {endorseMenuOpen && (
                    <div className="absolute left-0 z-30 mt-1.5 w-56 rounded-xl border border-[#E2E8E4] bg-white p-1.5 shadow-xl">
                      {ENDORSEMENT_OPTIONS.map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => {
                            endorseUser(user.id, opt);
                            setEndorseMenuOpen(false);
                          }}
                          className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-semibold text-[#1E292B] hover:bg-[#EDF4F1] hover:text-[#164234]"
                        >
                          {opt}
                          <Plus className="h-3.5 w-3.5 text-[#D4A359]" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="ml-auto flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      reportContent({
                        targetUserId: user.id,
                        reason: 'User profile reported via Living Golf Resume',
                      })
                    }
                    className="rounded-xl border border-[#E2E8E4] bg-white px-2.5 py-2 text-[11px] font-semibold text-[#5A6B6E] hover:bg-[#F7F8F6] hover:text-[#1E292B]"
                    title="Report golfer to moderation"
                  >
                    Report
                  </button>
                  <button
                    type="button"
                    onClick={() => blockUser(user.id)}
                    className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-white px-2.5 py-2 text-[11px] font-semibold text-red-600 hover:bg-red-50"
                    title="Block golfer and hide their posts & messages"
                  >
                    <Ban className="h-3 w-3" />
                    Block
                  </button>
                </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Edit Profile Inline Drawer */}
      {editingProfile && isOwn && (
        <form
          onSubmit={handleSaveProfile}
          className="space-y-4 rounded-2xl border border-[#164234]/30 bg-white p-5 shadow-md"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#164234]">Edit Living Golf Resume</h3>
            <button
              type="button"
              onClick={() => setEditingProfile(false)}
              className="rounded-lg p-1 text-[#5A6B6E] hover:bg-[#F7F8F6]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Profile Photo Uploader */}
          <div className="flex flex-col gap-3 rounded-xl border border-[#E2E8E4] bg-[#F7F8F6] p-3.5 sm:flex-row sm:items-center">
            <Avatar
              user={{ ...user, avatarImage: photoUrlInput.trim() || editPhoto }}
              size="lg"
            />
            <div className="flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#164234] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#1F5947]">
                  <Upload className="h-3.5 w-3.5 text-[#D4A359]" />
                  Upload Photo
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleEditPhotoUpload}
                    className="hidden"
                  />
                </label>
                {(editPhoto || photoUrlInput.trim()) && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditPhoto(undefined);
                      setPhotoUrlInput('');
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8E4] bg-white px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove Photo
                  </button>
                )}
              </div>
              <input
                type="url"
                value={photoUrlInput}
                onChange={(e) => setPhotoUrlInput(e.target.value)}
                placeholder="Or paste an image URL (https://...)"
                className="w-full rounded-lg border border-[#E2E8E4] bg-white px-2.5 py-1.5 text-xs focus:border-[#164234] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#1E292B]">Headline</label>
            <input
              type="text"
              value={editHeadline}
              onChange={(e) => setEditHeadline(e.target.value)}
              className="w-full rounded-xl border border-[#E2E8E4] px-3 py-2 text-sm focus:border-[#164234] focus:outline-none"
            />
          </div>

          <CanonicalClubPicker
            selectedClubId={editHomeClubId}
            requireCourse={false}
            label="Home Club"
            onChange={(cId) => setEditHomeClubId(cId)}
            onRequestMissing={() => setMissingModalOpen(true)}
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1E292B]">
                GA Handicap Index
              </label>
              <input
                type="number"
                step="0.1"
                value={editHandicap}
                onChange={(e) => setEditHandicap(e.target.value)}
                placeholder="8.4"
                className="font-mono-num w-full rounded-xl border border-[#E2E8E4] px-3 py-2 text-sm focus:border-[#164234] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1E292B]">
                Instagram Handle
              </label>
              <input
                type="text"
                value={editIg}
                onChange={(e) => setEditIg(e.target.value)}
                placeholder="Enter your Instagram handle (without @)"
                className="w-full rounded-xl border border-[#E2E8E4] px-3 py-2 text-sm focus:border-[#164234] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1E292B]">
                Directory Privacy
              </label>
              <select
                value={editPrivacy}
                onChange={(e) => setEditPrivacy(e.target.value as PrivacyLevel)}
                className="w-full rounded-xl border border-[#E2E8E4] bg-white px-3 py-2 text-sm focus:border-[#164234] focus:outline-none"
              >
                <option value="Open to Connect">Open to Connect</option>
                <option value="Looking for a Game">Looking for a Game</option>
                <option value="Club Members Only">Club Members Only</option>
              </select>
            </div>
          </div>

          {/* Opt-In GolfLink ID & Sharing Privacy */}
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#D4A359]/40 bg-[#FBF6EC]/50 p-3.5 sm:grid-cols-2">
            <div>
              <label className="mb-1 flex items-center gap-1 text-xs font-bold text-[#164234]">
                <Hash className="h-3.5 w-3.5 text-[#D4A359]" />
                GA GolfLink Number (10 digits)
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={12}
                value={editGolfLink}
                onChange={(e) => setEditGolfLink(e.target.value)}
                placeholder="e.g. 3091428810"
                className="font-mono-num w-full rounded-xl border border-[#E2E8E4] bg-white px-3 py-2 text-sm font-semibold focus:border-[#164234] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 flex items-center gap-1 text-xs font-bold text-[#164234]">
                <Lock className="h-3.5 w-3.5 text-[#D4A359]" />
                Who Can See & Copy My GolfLink ID?
              </label>
              <select
                value={editGolfLinkVis}
                onChange={(e) => setEditGolfLinkVis(e.target.value as GolfLinkVisibility)}
                className="w-full rounded-xl border border-[#E2E8E4] bg-white px-3 py-2 text-xs font-semibold text-[#1E292B] focus:border-[#164234] focus:outline-none"
              >
                <option value="private">Private (Me & Club Admins Only)</option>
                <option value="groups">My Playing Groups (for tee-sheet bookings)</option>
                <option value="connections">All My TeeBox Connections</option>
              </select>
            </div>
            <p className="text-[11px] text-[#7A5622] sm:col-span-2">
              Sharing with Playing Groups or Connections lets playing partners 1-tap copy your
              GolfLink ID when booking club tee sheets—no more chasing numbers on WhatsApp.
            </p>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#1E292B]">
              Playing Preferences
            </label>
            <div className="flex flex-wrap gap-1.5">
              {PREFERENCE_OPTIONS.map((pref) => {
                const active = editPrefs.includes(pref);
                return (
                  <button
                    key={pref}
                    type="button"
                    onClick={() =>
                      setEditPrefs((prev) =>
                        prev.includes(pref) ? prev.filter((p) => p !== pref) : [...prev, pref]
                      )
                    }
                    className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                      active
                        ? 'border-[#164234] bg-[#164234] text-white'
                        : 'border-[#E2E8E4] bg-[#F7F8F6] text-[#5A6B6E]'
                    }`}
                  >
                    {pref}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingProfile(false)}
              className="rounded-xl border border-[#E2E8E4] px-4 py-2 text-xs font-semibold text-[#5A6B6E]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#164234] px-4 py-2 text-xs font-bold text-white hover:bg-[#1F5947]"
            >
              Save Changes
            </button>
          </div>
        </form>
      )}

      {/* 2. CLUB & COURSE LINEAGE */}
      <section className="rounded-2xl border border-[#E2E8E4] bg-white p-5 shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Building2 className="h-4.5 w-4.5 text-[#164234]" />
            <h3 className="text-sm font-extrabold text-[#1E292B]">Victorian Club History</h3>
          </div>
          {isOwn && (
            <button
              type="button"
              onClick={() => setAddingClub((v) => !v)}
              className="inline-flex items-center gap-1 rounded-lg bg-[#EDF4F1] px-2.5 py-1 text-xs font-bold text-[#164234] hover:bg-[#DFECE6]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Club
            </button>
          )}
        </div>

        {addingClub && isOwn && (
          <form
            onSubmit={handleAddClub}
            className="mt-3 space-y-3 rounded-xl border border-[#E2E8E4] bg-[#F7F8F6] p-3.5"
          >
            <CanonicalClubPicker
              selectedClubId={newClubId}
              requireCourse={false}
              label="Select Victorian Club *"
              onChange={(cId) => setNewClubId(cId)}
              onRequestMissing={() => setMissingModalOpen(true)}
            />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#1E292B]">
                  Start Year
                </label>
                <input
                  type="number"
                  value={newStartYear}
                  onChange={(e) => setNewStartYear(e.target.value)}
                  className="font-mono-num w-full rounded-xl border border-[#E2E8E4] bg-white px-3 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#1E292B]">
                  End Year (blank = Present)
                </label>
                <input
                  type="number"
                  value={newEndYear}
                  onChange={(e) => setNewEndYear(e.target.value)}
                  placeholder="Present"
                  className="font-mono-num w-full rounded-xl border border-[#E2E8E4] bg-white px-3 py-1.5 text-xs"
                />
              </div>
              <label className="col-span-2 flex items-center gap-2 pt-4 text-xs font-semibold text-[#1E292B] sm:col-span-1">
                <input
                  type="checkbox"
                  checked={newIsHome}
                  onChange={(e) => setNewIsHome(e.target.checked)}
                  className="h-4 w-4 accent-[#164234]"
                />
                Set as Home Club
              </label>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAddingClub(false)}
                className="rounded-lg px-3 py-1.5 text-xs font-semibold text-[#5A6B6E]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!newClubId}
                className="rounded-lg bg-[#164234] px-3.5 py-1.5 text-xs font-bold text-white disabled:opacity-40"
              >
                Save Club History
              </button>
            </div>
          </form>
        )}

        <div className="mt-3 space-y-2.5">
          {user.clubHistory.map((item) => {
            const club = findClubById(state.clubs, item.clubId);
            if (!club) return null;
            return (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[#E2E8E4] bg-[#FAFBF9] px-3.5 py-2.5"
              >
                <button
                  type="button"
                  onClick={() => openClubHub(club.id)}
                  className="min-w-0 text-left group"
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-sm font-bold text-[#1E292B] group-hover:text-[#164234] group-hover:underline">
                      {club.name}
                    </span>
                    {item.isHomeClub && (
                      <span className="rounded-full bg-[#164234] px-2 py-0.5 text-[10px] font-bold text-[#D4A359]">
                        Home Club
                      </span>
                    )}
                    {club.verified && (
                      <ShieldCheck className="h-3.5 w-3.5 text-[#D4A359]" />
                    )}
                  </div>
                  <p className="text-xs text-[#5A6B6E]">
                    {club.region} · {club.suburb} ·{' '}
                    <span className="font-mono-num font-semibold text-[#1E292B]">
                      {item.startYear}–{item.endYear ?? 'Present'}
                    </span>
                  </p>
                </button>
                {isOwn && user.clubHistory.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeClubMembership(item.id)}
                    className="rounded-lg p-1.5 text-[#5A6B6E] hover:bg-red-50 hover:text-red-600"
                    title="Remove club entry"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Courses Played Checklist & Visual Badge Grid */}
        <div className="mt-5 border-t border-[#F0F3F1] pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="flex items-center gap-1.5 text-sm font-extrabold text-[#1E292B]">
                <Flag className="h-4 w-4 text-[#D4A359]" />
                Victorian Courses Played
              </h4>
              <p className="text-xs text-[#5A6B6E]">
                <span className="font-mono-num font-bold text-[#164234]">
                  {user.coursesPlayed.length}
                </span>{' '}
                of <span className="font-mono-num">{totalVicCourses}</span> Victorian courses ·{' '}
                <span className="font-mono-num font-bold text-[#164234]">
                  {regionsExplored.size}/8
                </span>{' '}
                Victorian regions explored
              </p>
            </div>
            {isOwn && (
              <button
                type="button"
                onClick={() => setShowChecklist((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#164234] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#1F5947]"
              >
                <Check className="h-3.5 w-3.5 text-[#D4A359]" />
                {showChecklist ? 'Hide Checklist' : 'Tick Courses Played'}
              </button>
            )}
          </div>

          {/* Interactive Regional Checklist */}
          {showChecklist && isOwn && (
            <div className="mt-3 space-y-3 rounded-xl border border-[#164234]/25 bg-[#F7F8F6] p-3.5">
              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-[#5A6B6E]" />
                  <input
                    type="text"
                    value={checklistQuery}
                    onChange={(e) => setChecklistQuery(e.target.value)}
                    placeholder="Filter Victorian clubs or courses..."
                    className="w-full rounded-xl border border-[#E2E8E4] bg-white py-2 pr-3 pl-8 text-xs focus:border-[#164234] focus:outline-none"
                  />
                </div>
                <select
                  value={checklistRegion}
                  onChange={(e) => setChecklistRegion(e.target.value as VictorianRegion | 'ALL')}
                  className="rounded-xl border border-[#E2E8E4] bg-white px-3 py-2 text-xs font-semibold text-[#1E292B] focus:border-[#164234] focus:outline-none"
                >
                  <option value="ALL">All 8 Victorian Regions</option>
                  {VICTORIAN_REGIONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
                {checklistClubs.map((club) => (
                  <div
                    key={club.id}
                    className="rounded-xl border border-[#E2E8E4] bg-white p-2.5"
                  >
                    <div className="mb-1.5 flex items-center justify-between text-xs">
                      <span className="font-bold text-[#1E292B]">{club.name}</span>
                      <span className="text-[11px] text-[#5A6B6E]">{club.region}</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {club.courses.map((course) => {
                        const ticked = playedCourseIds.has(course.id);
                        return (
                          <button
                            key={course.id}
                            type="button"
                            onClick={() => toggleCoursePlayed(club.id, course.id)}
                            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-all ${
                              ticked
                                ? 'border-[#164234] bg-[#164234] text-white'
                                : 'border-[#E2E8E4] bg-[#F7F8F6] text-[#1E292B] hover:border-[#164234]/50'
                            }`}
                          >
                            <span
                              className={`flex h-3.5 w-3.5 items-center justify-center rounded-sm ${
                                ticked ? 'bg-[#D4A359] text-[#164234]' : 'border border-[#B7C4BC]'
                              }`}
                            >
                              {ticked && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                            </span>
                            {course.name}
                            <span className="font-mono-num text-[10px] opacity-80">
                              Par {course.par}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Visual Badge Grid of Played Courses */}
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {user.coursesPlayed.map((cp) => {
              const club = findClubById(state.clubs, cp.clubId);
              const fullName = formatCourseFullName(state.clubs, cp.courseId);
              return (
                <button
                  key={cp.courseId}
                  type="button"
                  onClick={() => club && openClubHub(club.id)}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#E2E8E4] bg-[#FAFBF9] px-3 py-2 text-left transition-colors hover:border-[#164234]/40 hover:bg-[#EDF4F1]/60"
                >
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold text-[#1E292B]">{fullName}</div>
                    <div className="flex items-center gap-1 text-[11px] text-[#5A6B6E]">
                      <MapPin className="h-3 w-3 shrink-0 text-[#D4A359]" />
                      <span className="truncate">{club?.region}</span>
                    </div>
                  </div>
                  <span className="font-mono-num shrink-0 rounded-lg bg-[#EDF4F1] px-2 py-0.5 text-[11px] font-bold text-[#164234]">
                    {cp.timesPlayed}×
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. COACHING & DEVELOPMENT HISTORY */}
      <section className="rounded-2xl border border-[#E2E8E4] bg-white p-5 shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <GraduationCap className="h-4.5 w-4.5 text-[#164234]" />
            <h3 className="text-sm font-extrabold text-[#1E292B]">
              Coaching & Development Lineage
            </h3>
          </div>
          {isOwn && (
            <button
              type="button"
              onClick={() => setAddingCoaching((v) => !v)}
              className="inline-flex items-center gap-1 rounded-lg bg-[#EDF4F1] px-2.5 py-1 text-xs font-bold text-[#164234] hover:bg-[#DFECE6]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Program
            </button>
          )}
        </div>

        {addingCoaching && isOwn && (
          <form
            onSubmit={handleAddCoaching}
            className="mt-3 space-y-3 rounded-xl border border-[#E2E8E4] bg-[#F7F8F6] p-3.5"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-[11px] font-semibold text-[#1E292B]">
                  Program or Clinic Title *
                </label>
                <input
                  type="text"
                  required
                  value={programTitle}
                  onChange={(e) => setProgramTitle(e.target.value)}
                  placeholder="e.g. Australian PGA Academy — Golf Development Program"
                  className="w-full rounded-xl border border-[#E2E8E4] bg-white px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#1E292B]">
                  Swing Coach (Coach Pro)
                </label>
                <select
                  value={selectedCoachId}
                  onChange={(e) => setSelectedCoachId(e.target.value)}
                  className="w-full rounded-xl border border-[#E2E8E4] bg-white px-3 py-2 text-xs"
                >
                  {coaches.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.coachAcademy})
                    </option>
                  ))}
                  <option value="custom">Other PGA Coach...</option>
                </select>
              </div>
              {selectedCoachId === 'custom' ? (
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-[#1E292B]">
                    Coach Name
                  </label>
                  <input
                    type="text"
                    value={customCoachName}
                    onChange={(e) => setCustomCoachName(e.target.value)}
                    placeholder="e.g. Jamie Patel, PGA"
                    className="w-full rounded-xl border border-[#E2E8E4] bg-white px-3 py-2 text-xs"
                  />
                </div>
              ) : (
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-[#1E292B]">
                    Period
                  </label>
                  <input
                    type="text"
                    value={coachPeriod}
                    onChange={(e) => setCoachPeriod(e.target.value)}
                    className="w-full rounded-xl border border-[#E2E8E4] bg-white px-3 py-2 text-xs"
                  />
                </div>
              )}
              <div className="sm:col-span-2">
                <label className="mb-1 block text-[11px] font-semibold text-[#1E292B]">
                  Focus Area / Notes
                </label>
                <input
                  type="text"
                  value={coachFocus}
                  onChange={(e) => setCoachFocus(e.target.value)}
                  placeholder="e.g. Wedge distance control (50m–100m), course strategy"
                  className="w-full rounded-xl border border-[#E2E8E4] bg-white px-3 py-2 text-xs"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAddingCoaching(false)}
                className="rounded-lg px-3 py-1.5 text-xs font-semibold text-[#5A6B6E]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#164234] px-3.5 py-1.5 text-xs font-bold text-white"
              >
                Add Credential
              </button>
            </div>
          </form>
        )}

        {user.coachingHistory.length === 0 ? (
          <p className="mt-3 text-xs text-[#5A6B6E]">No coaching programs logged yet.</p>
        ) : (
          <div className="mt-3 space-y-2.5">
            {user.coachingHistory.map((rec) => {
              const coachObj = rec.coachUserId ? getUserById(rec.coachUserId) : undefined;
              return (
                <div
                  key={rec.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-[#E2E8E4] bg-[#FAFBF9] p-3.5"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[#1E292B]">{rec.programTitle}</div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#5A6B6E]">
                      <span>{rec.institutionOrAcademy}</span>
                      <span>·</span>
                      {coachObj ? (
                        <button
                          type="button"
                          onClick={() => openProfile(coachObj.id)}
                          className="inline-flex items-center gap-1 font-bold text-[#164234] hover:underline"
                        >
                          <Award className="h-3 w-3 text-[#D4A359]" />
                          {coachObj.name}
                        </button>
                      ) : (
                        <span className="font-semibold text-[#1E292B]">{rec.coachName}</span>
                      )}
                      <span>·</span>
                      <span className="font-mono-num">{rec.period}</span>
                    </div>
                    {rec.focusArea && (
                      <p className="mt-1 text-xs text-[#5A6B6E]">Focus: {rec.focusArea}</p>
                    )}
                  </div>
                  {isOwn && (
                    <button
                      type="button"
                      onClick={() => removeCoachingRecord(rec.id)}
                      className="rounded-lg p-1 text-[#5A6B6E] hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 4. PLAYING GROUPS, PEER ENDORSEMENTS & PLAYED-WITH GRAPH */}
      <section className="rounded-2xl border border-[#E2E8E4] bg-white p-5 shadow-xs space-y-4">
        <div className="flex items-center gap-2">
          <Users className="h-4.5 w-4.5 text-[#164234]" />
          <h3 className="text-sm font-extrabold text-[#1E292B]">
            Playing Groups, Peer Endorsements & Playing Partners
          </h3>
        </div>

        {/* Playing Groups */}
        {userGroups.length > 0 && (
          <div>
            <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-[#5A6B6E]">
              Active Playing Groups
            </div>
            <div className="flex flex-wrap gap-2">
              {userGroups.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setActiveTab('groups')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#164234]/20 bg-[#EDF4F1] px-3 py-1.5 text-xs font-bold text-[#164234] hover:bg-[#DFECE6]"
                >
                  <Users className="h-3.5 w-3.5 text-[#D4A359]" />
                  {g.name}
                  <span className="font-mono-num text-[10px] opacity-75">
                    ({g.memberIds.length})
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Peer Endorsements */}
        <div>
          <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-[#5A6B6E]">
            Peer Endorsements
          </div>
          {endorsementCounts.length === 0 ? (
            <p className="text-xs text-[#5A6B6E]">
              Swap 18th-Green QR cards after rounds to collect verified playing-partner
              endorsements.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {endorsementCounts.map(([label, info]) => (
                <span
                  key={label}
                  title={`Endorsed by ${info.fromNames.join(', ')}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#D4A359]/45 bg-[#FBF6EC] px-3 py-1 text-xs font-bold text-[#8A6021]"
                >
                  <ThumbsUp className="h-3 w-3 text-[#D4A359]" />
                  {label}
                  <span className="font-mono-num rounded-full bg-[#164234] px-1.5 py-0.2 text-[10px] text-white">
                    {info.count}
                  </span>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Verified Played-With Graph (Searchable + Paginated) */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#5A6B6E]">
              Verified “Played With” History ({user.playedWith.length})
            </div>
            <button
              type="button"
              onClick={() => setConnectionsModalOpen(true)}
              className="text-xs font-bold text-[#164234] hover:underline"
            >
              Browse All {user.connections.length} Connections →
            </button>
          </div>

          {user.playedWith.length === 0 ? (
            <p className="text-xs text-[#5A6B6E]">
              Tag playing partners in Round Check-Ins or scan QR cards on the 18th green to grow
              your golf network.
            </p>
          ) : (
            <>
              <div className="relative">
                <Search className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-[#5A6B6E]" />
                <input
                  type="text"
                  value={playedWithQuery}
                  onChange={(e) => {
                    setPlayedWithQuery(e.target.value);
                    setPlayedWithVisible(6);
                  }}
                  placeholder="Search partners played with or course name..."
                  className="w-full rounded-xl border border-[#E2E8E4] bg-[#F7F8F6] py-1.5 pr-8 pl-8.5 text-xs focus:border-[#164234] focus:bg-white focus:outline-none"
                />
                {playedWithQuery && (
                  <button
                    type="button"
                    onClick={() => setPlayedWithQuery('')}
                    className="absolute top-2 right-2.5 text-[#5A6B6E] hover:text-[#1E292B]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {filteredPlayedWith.length === 0 ? (
                <p className="py-3 text-center text-xs text-[#5A6B6E]">
                  No verified rounds matched “{playedWithQuery}”.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {filteredPlayedWith.slice(0, playedWithVisible).map((rec, idx) => {
                    const partner = getUserById(rec.partnerUserId);
                    if (!partner) return null;
                    return (
                      <button
                        key={`${rec.partnerUserId}-${rec.courseId}-${idx}`}
                        type="button"
                        onClick={() => openProfile(partner.id)}
                        className="flex items-center gap-2.5 rounded-xl border border-[#E2E8E4] bg-[#FAFBF9] p-2.5 text-left transition-colors hover:border-[#164234]/40 hover:bg-[#EDF4F1]/50"
                      >
                        <Avatar user={partner} size="sm" showRoleBadge />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-xs font-bold text-[#1E292B]">
                              {partner.name}
                            </span>
                            <span className="font-mono-num text-[10px] font-semibold text-[#164234]">
                              GA {formatHandicap(partner.handicap)}
                            </span>
                          </div>
                          <p className="truncate text-[11px] text-[#5A6B6E]">
                            {formatCourseFullName(state.clubs, rec.courseId)}
                          </p>
                          <span className="font-mono-num text-[10px] text-[#5A6B6E]">
                            {rec.date} ·{' '}
                            {rec.verifiedVia === 'qr'
                              ? '18th-Green QR'
                              : rec.verifiedVia === 'group'
                              ? 'Playing Group'
                              : 'Round Check-In'}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {filteredPlayedWith.length > playedWithVisible && (
                <button
                  type="button"
                  onClick={() => setPlayedWithVisible((c) => c + 6)}
                  className="w-full rounded-xl border border-[#E2E8E4] bg-[#F7F8F6] py-2 text-xs font-bold text-[#164234] hover:bg-[#EDF4F1]"
                >
                  Show more rounds ({filteredPlayedWith.length - playedWithVisible} remaining)
                </button>
              )}
            </>
          )}
        </div>
      </section>

      {/* 5. FEATURED & PINNED MEDIA */}
      <section className="space-y-3">
        <div className="flex items-center gap-2 px-1">
          <Bookmark className="h-4 w-4 text-[#D4A359]" />
          <h3 className="text-sm font-extrabold text-[#1E292B]">
            Featured & Pinned Media (Rounds, Articles & IG Clips)
          </h3>
        </div>
        {pinnedPosts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#CFD9D3] bg-white p-6 text-center text-xs text-[#5A6B6E]">
            Pin any round recap, shared article, or Instagram Reel from the Clubhouse Feed to
            showcase it on your Living Golf Resume.
          </div>
        ) : (
          <div className="space-y-3">
            {pinnedPosts.map((post) => (
              <FeedPostCard key={post.id} post={post} />
            ))}
          </div>
        )}
      </section>

      {/* Searchable Playing Graph Connections Modal */}
      {connectionsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#E2E8E4] bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E2E8E4] bg-[#164234] px-5 py-4 text-white">
              <div>
                <h3 className="text-sm font-extrabold">{user.name}’s Golf Connections</h3>
                <p className="text-[11px] text-white/80">
                  Search by golfer name, home club, region, or availability
                </p>
              </div>
              <button
                type="button"
                onClick={() => setConnectionsModalOpen(false)}
                className="rounded-lg p-1 text-white/80 hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="overflow-y-auto p-5">
              <ConnectionsBrowser
                users={connectedUserObjects}
                pageSize={8}
                homeClubIdForFilter={user.homeClubId}
                showConnectAction={!isOwn}
                showMessageAction
                onSelectUser={(uid) => {
                  setConnectionsModalOpen(false);
                  openProfile(uid);
                }}
                emptyMessage="No golf connections match your search."
              />
            </div>
          </div>
        </div>
      )}

      <MissingClubModal open={missingModalOpen} onClose={() => setMissingModalOpen(false)} />
    </div>
  );
};
