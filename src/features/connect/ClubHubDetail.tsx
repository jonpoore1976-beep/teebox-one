import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Flag,
  Hash,
  Lock,
  MapPin,
  Megaphone,
  MessageSquare,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { Avatar, RoleBadge } from '../../components/Avatar';
import { ClaimClubModal } from '../../components/ClubModals';
import { ReciprocalRequestModal } from '../../components/ReciprocalRequestModal';
import { formatAuDate, formatHandicap, formatRelativeTime } from '../../components/formatTime';
import { findClubById, formatCourseFullName } from '../../data/victorianClubs';
import { useTeeBox } from '../../store/TeeBoxContext';
import type { Club } from '../../types/teebox';

export const ClubHubDetail: React.FC<{
  club: Club;
  onBack: () => void;
}> = ({ club, onBack }) => {
  const {
    state,
    activeUser,
    getUserById,
    copyGolfLinkId,
    openProfile,
    openClubHub,
    openDirectChatWith,
    connectWithUser,
    getConnectionStatus,
    cancelConnectionRequest,
    joinPlayingGroup,
    decideVerificationRequest,
    decideReciprocalRequest,
    toggleGroupNewcomerFriendly,
    postClubNotice,
    switchRole,
    setActiveTab,
  } = useTeeBox();

  const [claimOpen, setClaimOpen] = useState(false);
  const [reciprocalOpen, setReciprocalOpen] = useState(false);
  const [reciprocalTargetClubId, setReciprocalTargetClubId] = useState<string | undefined>(undefined);
  const [adminNotes, setAdminNotes] = useState<Record<string, string>>({});
  const [noticeText, setNoticeText] = useState('');
  const [noticeCourseId, setNoticeCourseId] = useState(club.courses[0]?.id ?? '');
  const [memberQuery, setMemberQuery] = useState('');
  const [memberPrivacyFilter, setMemberPrivacyFilter] = useState<'all' | 'looking' | 'open'>('all');
  const [memberVisibleCount, setMemberVisibleCount] = useState(8);

  const isClubManagerHere =
    activeUser.role === 'club_manager' && activeUser.managedClubId === club.id;
  const isMemberHere =
    activeUser.homeClubId === club.id ||
    activeUser.clubHistory.some((h) => h.clubId === club.id);

  const clubMembers = useMemo(
    () =>
      state.users.filter(
        (u) =>
          u.homeClubId === club.id || u.clubHistory.some((h) => h.clubId === club.id && !h.endYear)
      ),
    [state.users, club.id]
  );

  const filteredClubMembers = useMemo(() => {
    const q = memberQuery.trim().toLowerCase();
    return clubMembers.filter((m) => {
      if (memberPrivacyFilter === 'looking' && m.privacyLevel !== 'Looking for a Game') return false;
      if (memberPrivacyFilter === 'open' && m.privacyLevel === 'Club Members Only') return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.handle.toLowerCase().includes(q) ||
        m.headline.toLowerCase().includes(q)
      );
    });
  }, [clubMembers, memberQuery, memberPrivacyFilter]);

  const residentCoaches = useMemo(
    () => clubMembers.filter((u) => u.verifiedCoach),
    [clubMembers]
  );

  const clubGroups = useMemo(
    () => state.groups.filter((g) => g.clubId === club.id),
    [state.groups, club.id]
  );

  const clubNotices = useMemo(
    () => state.posts.filter((p) => p.type === 'club_notice' && p.clubId === club.id),
    [state.posts, club.id]
  );

  const pendingReqs = useMemo(
    () =>
      state.pendingVerifications.filter(
        (r) => r.clubId === club.id && r.status === 'pending'
      ),
    [state.pendingVerifications, club.id]
  );

  const incomingReciprocalReqs = useMemo(
    () =>
      state.reciprocalRequests.filter(
        (r) => r.hostClubId === club.id && r.status === 'pending'
      ),
    [state.reciprocalRequests, club.id]
  );

  const reciprocalPartners = useMemo(
    () =>
      (club.reciprocalClubIds ?? [])
        .map((id) => findClubById(state.clubs, id))
        .filter((c): c is NonNullable<typeof c> => Boolean(c)),
    [club.reciprocalClubIds, state.clubs]
  );

  const activeUserHomeClub = findClubById(state.clubs, activeUser.homeClubId);
  const isReciprocalWithUserHome = Boolean(
    activeUser.homeClubId !== club.id &&
      (club.reciprocalClubIds?.includes(activeUser.homeClubId) ||
        activeUserHomeClub?.reciprocalClubIds?.includes(club.id))
  );

  const handlePublishNotice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noticeText.trim()) return;
    postClubNotice(club.id, noticeText, noticeCourseId || undefined);
    setNoticeText('');
  };

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8E4] bg-white px-3 py-1.5 text-xs font-semibold text-[#164234] shadow-xs hover:bg-[#EDF4F1]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Victorian Club Directory
      </button>

      {/* Club Header Card */}
      <section className="overflow-hidden rounded-2xl border border-[#E2E8E4] bg-white shadow-xs">
        <div
          className={`px-5 py-6 text-white ${
            club.verified
              ? 'bg-gradient-to-br from-[#0F2E24] via-[#164234] to-[#235946]'
              : 'bg-gradient-to-br from-[#2C3E3B] via-[#3A514D] to-[#4F6863]'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold ${
                club.verified
                  ? 'bg-[#D4A359] text-[#164234]'
                  : 'bg-white/15 text-white/90'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              {club.verified ? 'Verified Club Hub' : 'Unclaimed Directory Listing'}
            </span>
            <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-white">
              {club.accessType} · {club.region}
            </span>
          </div>

          <h2 className="mt-3 text-xl font-extrabold tracking-tight">{club.name}</h2>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-white/85">
            <MapPin className="h-3.5 w-3.5 text-[#D4A359]" />
            {club.suburb}, VIC {club.postcode}
          </p>
          {club.tagline && (
            <p className="mt-2 text-xs font-medium text-[#F2D399]">{club.tagline}</p>
          )}
        </div>

        <div className="space-y-4 p-5">
          {club.description && (
            <p className="text-sm leading-relaxed text-[#5A6B6E]">{club.description}</p>
          )}

          {/* Unclaimed Club Growth Loop Banner */}
          {!club.verified && (
            <div className="rounded-xl border border-[#D4A359]/55 bg-[#FBF6EC] p-4">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#164234]">
                    <ShieldCheck className="h-4 w-4 text-[#D4A359]" />
                    Claim This Club Hub
                  </div>
                  <p className="text-xs leading-relaxed text-[#7A5622]">
                    Are you a Club Secretary or Committee Member at <strong>{club.name}</strong>?
                    Claim your Verified Club Hub to manage your member directory and playing groups.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setClaimOpen(true)}
                  className="shrink-0 rounded-xl bg-[#164234] px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#1F5947]"
                >
                  Claim This Club Hub
                </button>
              </div>
            </div>
          )}

          {/* Courses at the Facility */}
          <div>
            <h3 className="mb-2 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#5A6B6E]">
              <Flag className="h-3.5 w-3.5 text-[#D4A359]" />
              Courses & Layouts ({club.courses.length})
            </h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {club.courses.map((course) => (
                <div
                  key={course.id}
                  className="flex items-center justify-between rounded-xl border border-[#E2E8E4] bg-[#F7F8F6] px-3.5 py-2.5"
                >
                  <div>
                    <div className="text-sm font-bold text-[#1E292B]">{course.name}</div>
                    <div className="font-mono-num text-xs text-[#5A6B6E]">
                      {course.holes} holes · Par {course.par}
                    </div>
                  </div>
                  {course.lengthMetres && (
                    <span className="font-mono-num rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-[#164234] ring-1 ring-[#E2E8E4]">
                      {course.lengthMetres.toLocaleString()}m
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Reciprocal Club Tee-Time Access & Partner Network */}
          <div className="rounded-xl border border-[#E2E8E4] bg-[#FAFBF9] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="flex items-center gap-1.5 text-xs font-extrabold text-[#164234]">
                  <Building2 className="h-4 w-4 text-[#D4A359]" />
                  Reciprocal Club Network & Visiting Tee Times
                </h3>
                <p className="mt-0.5 text-[11px] text-[#5A6B6E]">
                  {activeUser.homeClubId === club.id
                    ? `As a ${activeUser.verifiedMember ? 'verified' : ''} ${club.name} member, request tee times at official reciprocal partner clubs.`
                    : isReciprocalWithUserHome
                    ? `${club.name} has an official reciprocal arrangement with your home club (${activeUserHomeClub?.name}).`
                    : `Visiting from ${activeUserHomeClub?.name ?? 'another Victorian club'}? Submit a reciprocal / inter-club tee-time request with your verified member credential.`}
                </p>
              </div>
              {activeUser.homeClubId !== club.id && (
                <button
                  type="button"
                  onClick={() => {
                    setReciprocalTargetClubId(club.id);
                    setReciprocalOpen(true);
                  }}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#164234] px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#1F5947]"
                >
                  <Calendar className="h-3.5 w-3.5 text-[#D4A359]" />
                  Request Reciprocal Tee Time
                </button>
              )}
            </div>

            {reciprocalPartners.length > 0 && (
              <div>
                <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-[#5A6B6E]">
                  Official Reciprocal Partners ({reciprocalPartners.length})
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {reciprocalPartners.map((partner) => (
                    <div
                      key={partner.id}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E8E4] bg-white py-1 pr-1.5 pl-2.5 text-xs font-semibold text-[#1E292B]"
                    >
                      <button
                        type="button"
                        onClick={() => openClubHub(partner.id)}
                        className="hover:text-[#164234] hover:underline"
                      >
                        {partner.name}
                      </button>
                      {activeUser.homeClubId === club.id && (
                        <button
                          type="button"
                          onClick={() => {
                            setReciprocalTargetClubId(partner.id);
                            setReciprocalOpen(true);
                          }}
                          className="rounded-full bg-[#EDF4F1] px-2 py-0.5 text-[10px] font-bold text-[#164234] hover:bg-[#164234] hover:text-white"
                        >
                          Request Tee Time
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* CLUB MANAGER TOOLS (Active when switched to Club Manager role on Sandhurst Club) */}
      {isClubManagerHere && (
        <section className="space-y-4 rounded-2xl border-2 border-[#D4A359] bg-gradient-to-b from-[#FBF6EC]/70 to-white p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#164234] text-[#D4A359]">
                <ShieldCheck className="h-4.5 w-4.5" />
              </span>
              <div>
                <h3 className="text-sm font-extrabold text-[#164234]">
                  Club Hub SaaS Admin Console
                </h3>
                <p className="text-[11px] text-[#5A6B6E]">
                  Signed in as {activeUser.name} · Official Manager of {club.name}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <span className="font-mono-num rounded-full bg-[#164234] px-2.5 py-1 text-[11px] font-bold text-[#D4A359]">
                {incomingReciprocalReqs.length} Reciprocal
              </span>
              <span className="font-mono-num rounded-full bg-[#EDF4F1] px-2.5 py-1 text-[11px] font-bold text-[#164234] ring-1 ring-[#164234]/20">
                {pendingReqs.length} Member Checks
              </span>
            </div>
          </div>

          {/* 1. Incoming Reciprocal Tee-Time Requests (With Live Home Club Verification!) */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h4 className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#164234]">
                <Calendar className="h-3.5 w-3.5 text-[#D4A359]" />
                Incoming Reciprocal Tee-Time Requests ({incomingReciprocalReqs.length})
              </h4>
              <span className="text-[11px] text-[#5A6B6E]">Live home-club member validation</span>
            </div>

            {incomingReciprocalReqs.length === 0 ? (
              <div className="rounded-xl border border-[#E2E8E4] bg-white p-3.5 text-xs text-[#5A6B6E]">
                No pending reciprocal tee-time requests for {club.name}.
              </div>
            ) : (
              incomingReciprocalReqs.map((req) => {
                const requester = getUserById(req.requesterUserId);
                const homeClub = findClubById(state.clubs, req.homeClubId);
                const isValidatedMember = Boolean(
                  requester?.verifiedMember && requester.homeClubId === req.homeClubId
                );
                const isOfficialReciprocal = Boolean(
                  club.reciprocalClubIds?.includes(req.homeClubId) ||
                    homeClub?.reciprocalClubIds?.includes(club.id)
                );

                return (
                  <div
                    key={req.id}
                    className="space-y-3 rounded-xl border border-[#E2E8E4] bg-white p-4 shadow-2xs"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => requester && openProfile(requester.id)}
                        className="flex items-start gap-2.5 text-left"
                      >
                        <Avatar user={requester} size="sm" showRoleBadge />
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-xs font-extrabold text-[#1E292B] hover:text-[#164234] hover:underline">
                              {requester?.name ?? 'Visiting Golfer'}
                            </span>
                            <span className="font-mono-num rounded bg-[#F7F8F6] px-1.5 py-0.5 text-[10px] font-bold text-[#164234] ring-1 ring-[#E2E8E4]">
                              GA {formatHandicap(requester?.handicap ?? null)}
                            </span>
                            {requester?.golfLinkNumber && (
                              <span
                                role="button"
                                tabIndex={0}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  copyGolfLinkId(requester);
                                }}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.stopPropagation();
                                    copyGolfLinkId(requester);
                                  }
                                }}
                                className="font-mono-num inline-flex items-center gap-1 rounded bg-[#FBF6EC] px-1.5 py-0.5 text-[10px] font-bold text-[#8A6021] ring-1 ring-[#D4A359]/45 hover:bg-[#F3E5C5]"
                                title="Copy visiting golfer's GolfLink ID"
                              >
                                <Hash className="h-2.5 w-2.5 text-[#D4A359]" />
                                {requester.golfLinkNumber}
                                <Copy className="h-2.5 w-2.5 text-[#164234]" />
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-[#5A6B6E]">
                            Home Club: <strong>{homeClub?.name ?? 'Unknown Club'}</strong>
                          </p>
                        </div>
                      </button>

                      {/* LIVE MEMBER VALIDATION STATUS BADGES */}
                      <div className="flex flex-wrap items-center gap-1.5">
                        {isValidatedMember ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#EDF4F1] px-2.5 py-1 text-[11px] font-extrabold text-[#164234] ring-1 ring-[#164234]/25">
                            <CheckCircle2 className="h-3.5 w-3.5 text-[#164234]" />
                            Validated Member of {homeClub?.name}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-extrabold text-amber-800 ring-1 ring-amber-300">
                            <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                            Unverified Home Club Membership
                          </span>
                        )}
                        {isOfficialReciprocal && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#FBF6EC] px-2 py-0.5 text-[10px] font-bold text-[#8A6021] ring-1 ring-[#D4A359]/45">
                            <ShieldCheck className="h-3 w-3 text-[#D4A359]" />
                            Reciprocal Partner
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Requested Tee-Time Details */}
                    <div className="rounded-xl bg-[#F7F8F6] p-3 text-xs">
                      <div className="font-bold text-[#164234]">
                        {formatCourseFullName(state.clubs, req.courseId)}
                      </div>
                      <div className="font-mono-num mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] font-semibold text-[#5A6B6E]">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {formatAuDate(req.preferredDate)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {req.preferredTimeWindow}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3 w-3" />
                          {req.playersCount} {req.playersCount === 1 ? 'player' : 'players'}
                        </span>
                      </div>
                      {req.notes && (
                        <p className="mt-1.5 text-[11px] italic text-[#5A6B6E]">“{req.notes}”</p>
                      )}
                    </div>

                    {/* Admin Response + Approve / Decline */}
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                      <input
                        type="text"
                        value={adminNotes[req.id] ?? ''}
                        onChange={(e) =>
                          setAdminNotes((prev) => ({ ...prev, [req.id]: e.target.value }))
                        }
                        placeholder="Optional Pro Shop tee-time confirmation note (e.g. Confirmed 8:04 AM)..."
                        className="flex-1 rounded-xl border border-[#E2E8E4] px-3 py-1.5 text-xs focus:border-[#164234] focus:outline-none"
                      />
                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            decideReciprocalRequest(
                              req.id,
                              'approved',
                              adminNotes[req.id] ||
                                `Confirmed on ${formatCourseFullName(state.clubs, req.courseId)} — please check in at the Pro Shop 15 mins prior.`
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-xl bg-[#164234] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#1F5947]"
                        >
                          <Check className="h-3.5 w-3.5 text-[#D4A359]" />
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            decideReciprocalRequest(
                              req.id,
                              'declined',
                              adminNotes[req.id] ||
                                'Unable to accommodate this tee window — please contact Golf Operations for alternative times.'
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-xl border border-[#E2E8E4] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#5A6B6E] hover:bg-red-50 hover:text-red-600"
                        >
                          <X className="h-3.5 w-3.5" />
                          Decline
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* 2. Pending Member Verification Queue */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#5A6B6E]">
              Member Verification Requests
            </h4>
            {pendingReqs.length === 0 ? (
              <div className="rounded-xl border border-[#E2E8E4] bg-white p-3.5 text-xs text-[#5A6B6E]">
                All member verification requests are up to date.
              </div>
            ) : (
              pendingReqs.map((req) => {
                const applicant = getUserById(req.userId);
                return (
                  <div
                    key={req.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-[#E2E8E4] bg-white p-3.5 sm:flex-row sm:items-center"
                  >
                    <div className="flex items-start gap-2.5">
                      <Avatar user={applicant} size="sm" />
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-bold text-[#1E292B]">
                            {applicant?.name}
                          </span>
                          <span className="font-mono-num rounded bg-[#F7F8F6] px-1.5 py-0.5 text-[10px] font-semibold text-[#164234] ring-1 ring-[#E2E8E4]">
                            GA #{req.gaNumber}
                          </span>
                        </div>
                        {req.note && <p className="mt-0.5 text-xs text-[#5A6B6E]">{req.note}</p>}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => decideVerificationRequest(req.id, 'approved')}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#164234] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#1F5947]"
                      >
                        <Check className="h-3.5 w-3.5 text-[#D4A359]" />
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => decideVerificationRequest(req.id, 'declined')}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8E4] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#5A6B6E] hover:bg-red-50 hover:text-red-600"
                      >
                        <X className="h-3.5 w-3.5" />
                        Decline
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* 2. Post Club-Wide Notice */}
          <form onSubmit={handlePublishNotice} className="space-y-2 rounded-xl border border-[#E2E8E4] bg-white p-3.5">
            <h4 className="flex items-center gap-1.5 text-xs font-bold text-[#164234]">
              <Megaphone className="h-3.5 w-3.5 text-[#D4A359]" />
              Post Club-Wide Notice
            </h4>
            <textarea
              rows={2}
              value={noticeText}
              onChange={(e) => setNoticeText(e.target.value)}
              placeholder="Announce pennant times, course renovations, or newcomer 9-hole mixers..."
              className="w-full resize-none rounded-xl border border-[#E2E8E4] p-2.5 text-xs focus:border-[#164234] focus:outline-none"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <select
                value={noticeCourseId}
                onChange={(e) => setNoticeCourseId(e.target.value)}
                className="rounded-lg border border-[#E2E8E4] bg-[#F7F8F6] px-2.5 py-1.5 text-xs font-medium"
              >
                <option value="">All Courses at {club.name}</option>
                {club.courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                disabled={!noticeText.trim()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#164234] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#1F5947] disabled:opacity-45"
              >
                <Send className="h-3.5 w-3.5 text-[#D4A359]" />
                Publish Notice
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Subtle hint for Golfer/Coach viewing Sandhurst Club */}
      {club.id === 'sandhurst-club' && !isClubManagerHere && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E2E8E4] bg-[#FBF6EC]/70 px-4 py-2.5 text-xs">
          <span className="text-[#7A5622]">
            Want to test member approvals, club notices, and featured groups?
          </span>
          <button
            type="button"
            onClick={() => switchRole('club_manager')}
            className="font-bold text-[#164234] underline hover:text-[#B5833B]"
          >
            Switch to Club Manager View (Claire Henderson)
          </button>
        </div>
      )}

      {/* Official Club Notices */}
      {clubNotices.length > 0 && (
        <section className="rounded-2xl border border-[#E2E8E4] bg-white p-5 shadow-xs">
          <h3 className="mb-3 flex items-center gap-1.5 text-sm font-extrabold text-[#1E292B]">
            <Megaphone className="h-4 w-4 text-[#D4A359]" />
            Club-Wide Notices
          </h3>
          <div className="space-y-2.5">
            {clubNotices.map((n) => (
              <div
                key={n.id}
                className="rounded-xl border border-[#164234]/15 bg-[#EDF4F1]/60 p-3.5"
              >
                <p className="text-xs leading-relaxed text-[#1E292B]">{n.body}</p>
                <div className="mt-1.5 font-mono-num text-[10px] font-semibold text-[#5A6B6E]">
                  Posted {formatRelativeTime(n.createdAt)} · Official Club Hub
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Resident Coach Pro Profiles */}
      {residentCoaches.length > 0 && (
        <section className="rounded-2xl border border-[#E2E8E4] bg-white p-5 shadow-xs">
          <h3 className="mb-3 flex items-center gap-1.5 text-sm font-extrabold text-[#1E292B]">
            <Award className="h-4 w-4 text-[#D4A359]" />
            Resident PGA Coach Pro Directory
          </h3>
          <div className="space-y-2.5">
            {residentCoaches.map((coach) => (
              <div
                key={coach.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D4A359]/40 bg-[#FBF6EC]/50 p-3.5"
              >
                <button
                  type="button"
                  onClick={() => openProfile(coach.id)}
                  className="flex min-w-0 items-center gap-3 text-left"
                >
                  <Avatar user={coach} size="md" showRoleBadge />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm font-bold text-[#1E292B] hover:text-[#164234] hover:underline">
                        {coach.name}
                      </span>
                      <RoleBadge user={coach} compact />
                    </div>
                    <p className="truncate text-xs text-[#5A6B6E]">{coach.coachAcademy}</p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => openProfile(coach.id)}
                  className="rounded-xl bg-[#164234] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#1F5947]"
                >
                  View Coach Pro
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Active Internal Playing Groups */}
      {clubGroups.length > 0 && (
        <section className="rounded-2xl border border-[#E2E8E4] bg-white p-5 shadow-xs">
          <h3 className="mb-3 flex items-center gap-1.5 text-sm font-extrabold text-[#1E292B]">
            <Users className="h-4 w-4 text-[#164234]" />
            Active Club Playing Groups
          </h3>
          <div className="space-y-2.5">
            {clubGroups.map((group) => {
              const isMember = group.memberIds.includes(activeUser.id);
              return (
                <div
                  key={group.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-[#E2E8E4] bg-[#FAFBF9] p-3.5 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm font-bold text-[#1E292B]">{group.name}</span>
                      {group.newcomerFriendly && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#FBF6EC] px-2 py-0.5 text-[10px] font-bold text-[#8A6021] ring-1 ring-[#D4A359]/45">
                          <Sparkles className="h-2.5 w-2.5 text-[#D4A359]" />
                          Newcomer-Friendly
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-[#5A6B6E]">{group.tagline}</p>
                    <span className="font-mono-num text-[11px] font-semibold text-[#164234]">
                      {group.memberIds.length} golfers
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {isClubManagerHere && (
                      <button
                        type="button"
                        onClick={() => toggleGroupNewcomerFriendly(group.id)}
                        className="rounded-lg border border-[#D4A359] bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#8A6021] hover:bg-[#FBF6EC]"
                      >
                        {group.newcomerFriendly ? 'Unfeature' : 'Feature Newcomer'}
                      </button>
                    )}
                    {isMember ? (
                      <button
                        type="button"
                        onClick={() => setActiveTab('groups')}
                        className="rounded-xl bg-[#EDF4F1] px-3 py-1.5 text-xs font-bold text-[#164234] hover:bg-[#DFECE6]"
                      >
                        Open Group
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => joinPlayingGroup(group.id)}
                        className="rounded-xl bg-[#164234] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#1F5947]"
                      >
                        Join Group
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Verified Member Directory (Searchable, Filterable & Paginated — Respects Privacy Controls) */}
      <section className="space-y-3 rounded-2xl border border-[#E2E8E4] bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-[#1E292B]">
            <UserCheck className="h-4 w-4 text-[#164234]" />
            Smart Member Directory ({filteredClubMembers.length}
            {filteredClubMembers.length !== clubMembers.length ? ` / ${clubMembers.length}` : ''})
          </h3>
          <span className="text-[11px] text-[#5A6B6E]">Respects member privacy settings</span>
        </div>

        {clubMembers.length > 0 && (
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-[#5A6B6E]" />
              <input
                type="text"
                value={memberQuery}
                onChange={(e) => {
                  setMemberQuery(e.target.value);
                  setMemberVisibleCount(8);
                }}
                placeholder={`Search ${club.name} members by name or @handle...`}
                className="w-full rounded-xl border border-[#E2E8E4] bg-[#F7F8F6] py-2 pr-8 pl-8.5 text-xs focus:border-[#164234] focus:bg-white focus:outline-none"
              />
              {memberQuery && (
                <button
                  type="button"
                  onClick={() => setMemberQuery('')}
                  className="absolute top-2.5 right-2.5 text-[#5A6B6E] hover:text-[#1E292B]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            <select
              value={memberPrivacyFilter}
              onChange={(e) => {
                setMemberPrivacyFilter(e.target.value as 'all' | 'looking' | 'open');
                setMemberVisibleCount(8);
              }}
              className="rounded-xl border border-[#E2E8E4] bg-white px-3 py-2 text-xs font-semibold text-[#1E292B]"
            >
              <option value="all">All Members</option>
              <option value="looking">Looking for a Game</option>
              <option value="open">Open to Connect</option>
            </select>
          </div>
        )}

        {clubMembers.length === 0 ? (
          <p className="text-xs text-[#5A6B6E]">
            No TeeBox members have listed {club.name} as their current home club yet.
          </p>
        ) : filteredClubMembers.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[#CFD9D3] p-4 text-center text-xs text-[#5A6B6E]">
            No members matched “{memberQuery}”.
          </p>
        ) : (
          <div className="space-y-2.5">
            {filteredClubMembers.slice(0, memberVisibleCount).map((member) => {
              const isSelf = member.id === activeUser.id;
              const isConn = activeUser.connections.includes(member.id);
              const restricted =
                member.privacyLevel === 'Club Members Only' && !isMemberHere && !isSelf;

              return (
                <div
                  key={member.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8E4] bg-[#FAFBF9] p-3"
                >
                  <button
                    type="button"
                    onClick={() => openProfile(member.id)}
                    className="flex min-w-0 items-center gap-3 text-left"
                  >
                    <Avatar user={member} size="sm" showRoleBadge />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-bold text-[#1E292B] hover:text-[#164234] hover:underline">
                          {member.name}
                        </span>
                        {member.verifiedMember && (
                          <CheckCircle2 className="h-3.5 w-3.5 text-[#164234]" />
                        )}
                        {member.handicap !== null && (
                          <span className="font-mono-num text-[11px] font-semibold text-[#164234]">
                            GA {formatHandicap(member.handicap)}
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#5A6B6E]">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            member.privacyLevel === 'Looking for a Game'
                              ? 'bg-[#EDF4F1] text-[#164234]'
                              : member.privacyLevel === 'Club Members Only'
                              ? 'bg-[#F0F3F1] text-[#5A6B6E]'
                              : 'bg-[#FBF6EC] text-[#8A6021]'
                          }`}
                        >
                          {member.privacyLevel === 'Club Members Only' && (
                            <Lock className="h-2.5 w-2.5" />
                          )}
                          {member.privacyLevel}
                        </span>
                      </div>
                    </div>
                  </button>

                  {!isSelf && (
                    <div>
                      {restricted ? (
                        <span className="inline-flex items-center gap-1 rounded-lg bg-[#F0F3F1] px-2.5 py-1 text-[11px] font-semibold text-[#5A6B6E]">
                          <Lock className="h-3 w-3" />
                          Club Members Only
                        </span>
                      ) : isConn ? (
                        <button
                          type="button"
                          onClick={() => openDirectChatWith(member.id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#EDF4F1] px-2.5 py-1.5 text-xs font-bold text-[#164234] hover:bg-[#DFECE6]"
                        >
                          <MessageSquare className="h-3.5 w-3.5" />
                          Message
                        </button>
                      ) : getConnectionStatus(member.id) === 'outgoing_pending' ? (
                        <button
                          type="button"
                          onClick={() => cancelConnectionRequest(member.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#D4A359]/60 bg-[#FBF6EC] px-2.5 py-1.5 text-xs font-bold text-[#8A6021]"
                        >
                          <Clock className="h-3 w-3" />
                          Requested
                        </button>
                      ) : getConnectionStatus(member.id) === 'incoming_pending' ? (
                        <button
                          type="button"
                          onClick={() => connectWithUser(member.id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#D4A359] px-3 py-1.5 text-xs font-bold text-[#164234]"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Accept
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => connectWithUser(member.id)}
                          className="rounded-lg bg-[#164234] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#1F5947]"
                        >
                          Connect
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            {filteredClubMembers.length > memberVisibleCount && (
              <button
                type="button"
                onClick={() => setMemberVisibleCount((c) => c + 8)}
                className="w-full rounded-xl border border-[#E2E8E4] bg-[#F7F8F6] py-2 text-xs font-bold text-[#164234] hover:bg-[#EDF4F1]"
              >
                Show more members ({filteredClubMembers.length - memberVisibleCount} remaining)
              </button>
            )}
          </div>
        )}
      </section>

      <ReciprocalRequestModal
        open={reciprocalOpen}
        initialHostClubId={reciprocalTargetClubId}
        onClose={() => setReciprocalOpen(false)}
      />

      <ClaimClubModal club={claimOpen ? club : null} onClose={() => setClaimOpen(false)} />
    </div>
  );
};
