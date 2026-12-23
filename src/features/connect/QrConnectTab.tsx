import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Flag,
  MapPin,
  PlusCircle,
  QrCode,
  ScanLine,
  Search,
  ShieldCheck,
  Sparkles,
  ThumbsUp,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { Avatar, RoleBadge } from '../../components/Avatar';
import { CanonicalClubPicker } from '../../components/CanonicalClubPicker';
import { MissingClubModal } from '../../components/ClubModals';
import { ConnectionsBrowser } from '../../components/GolferSearchPicker';
import { ReciprocalRequestModal } from '../../components/ReciprocalRequestModal';
import { formatAuDate, formatHandicap, formatRelativeTime } from '../../components/formatTime';
import { QrCodeSvg } from '../../components/QrCodeSvg';
import { ENDORSEMENT_OPTIONS } from '../../data/seedData';
import { findClubById, formatCourseFullName, VICTORIAN_REGIONS } from '../../data/victorianClubs';
import { useTeeBox } from '../../store/TeeBoxContext';
import type { AccessType, VictorianRegion } from '../../types/teebox';
import { ClubHubDetail } from './ClubHubDetail';

export const QrConnectTab: React.FC = () => {
  const {
    appMode,
    pendingQrHandle,
    clearPendingQrHandle,
    state,
    activeUser,
    getUserById,
    connectSubTab,
    setConnectSubTab,
    selectedClubId,
    setSelectedClubId,
    connectViaQr,
    sendConnectionRequest,
    respondToConnectionRequest,
    cancelConnectionRequest,
    getConnectionStatus,
    getMutualConnections,
    getSecondDegreeSuggestions,
    openProfile,
    showToast,
  } = useTeeBox();

  // Directory filters & reciprocal modal
  const [searchQuery, setSearchQuery] = useState('');
  const [regionFilter, setRegionFilter] = useState<VictorianRegion | 'ALL'>('ALL');
  const [accessFilter, setAccessFilter] = useState<AccessType | 'ALL'>('ALL');
  const [verifiedFilter, setVerifiedFilter] = useState<'all' | 'verified' | 'unclaimed'>('all');
  const [missingOpen, setMissingOpen] = useState(false);
  const [reciprocalModalOpen, setReciprocalModalOpen] = useState(false);
  const [secondDegreeQuery, setSecondDegreeQuery] = useState('');

  const incomingRequests = useMemo(
    () =>
      state.connectionRequests.filter(
        (r) => r.status === 'pending' && r.toUserId === activeUser.id
      ),
    [state.connectionRequests, activeUser.id]
  );

  const secondDegreeSuggestions = useMemo(() => {
    const all = getSecondDegreeSuggestions();
    const q = secondDegreeQuery.trim().toLowerCase();
    if (!q) return all;
    return all.filter(({ user, mutualConnections }) => {
      const c = findClubById(state.clubs, user.homeClubId);
      return (
        user.name.toLowerCase().includes(q) ||
        (c && c.name.toLowerCase().includes(q)) ||
        mutualConnections.some((m) => m.name.toLowerCase().includes(q))
      );
    });
  }, [getSecondDegreeSuggestions, secondDegreeQuery, state.clubs]);

  const myReciprocalRequests = useMemo(
    () => state.reciprocalRequests.filter((r) => r.requesterUserId === activeUser.id),
    [state.reciprocalRequests, activeUser.id]
  );

  // Simulated 18th-Green QR Scan modal
  const [scanModalOpen, setScanModalOpen] = useState(false);
  const scannableCandidates = useMemo(() => {
    const unconnected = state.users.filter(
      (u) => u.id !== activeUser.id && !activeUser.connections.includes(u.id)
    );
    if (unconnected.length > 0) {
      // Prioritize Liam O'Connor first for the classic demo flow
      return [...unconnected].sort((a, b) =>
        a.id === 'liam-oconnor' ? -1 : b.id === 'liam-oconnor' ? 1 : 0
      );
    }
    return state.users.filter((u) => u.id !== activeUser.id);
  }, [state.users, activeUser]);

  const [scanPartnerId, setScanPartnerId] = useState<string>('');
  const [includeRoundToday, setIncludeRoundToday] = useState(false);
  const [scanClubId, setScanClubId] = useState(activeUser.homeClubId || '');
  const [scanCourseId, setScanCourseId] = useState(() => {
    const club = findClubById(state.clubs, activeUser.homeClubId);
    return club?.courses[0]?.id ?? '';
  });
  const [scanEndorsements, setScanEndorsements] = useState<string[]>(['Great Playing Partner']);
  const [scanMessage, setScanMessage] = useState(
    'Great meeting you! Awesome to stay connected on TeeBox — let’s lock in a round soon.'
  );

  const discoverableGolfers = useMemo(
    () =>
      state.users
        .filter((u) => u.id !== activeUser.id && !activeUser.connections.includes(u.id))
        .sort((a, b) => a.name.localeCompare(b.name)),
    [state.users, activeUser.id, activeUser.connections]
  );

  const activeScanPartner =
    state.users.find((u) => u.id === scanPartnerId) ?? scannableCandidates[0];

  // Auto-open the QR Connect modal when arriving via a real scanned QR URL (/connect/@handle)!
  useEffect(() => {
    if (!pendingQrHandle) return;
    const match = state.users.find(
      (u) => u.handle.toLowerCase() === pendingQrHandle.toLowerCase()
    );
    if (match && match.id !== activeUser.id) {
      setScanPartnerId(match.id);
      setIncludeRoundToday(false);
      setScanModalOpen(true);
      clearPendingQrHandle();
    } else if (match && match.id === activeUser.id) {
      showToast('That’s your own TeeBox QR card!', 'info');
      clearPendingQrHandle();
    }
  }, [pendingQrHandle, state.users, activeUser.id, clearPendingQrHandle, showToast]);

  const homeClub = findClubById(state.clubs, activeUser.homeClubId);
  const selectedClub = useMemo(
    () => state.clubs.find((c) => c.id === selectedClubId) ?? null,
    [state.clubs, selectedClubId]
  );

  const filteredClubs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return state.clubs
      .filter((c) => {
        if (regionFilter !== 'ALL' && c.region !== regionFilter) return false;
        if (accessFilter !== 'ALL' && c.accessType !== accessFilter) return false;
        if (verifiedFilter === 'verified' && !c.verified) return false;
        if (verifiedFilter === 'unclaimed' && c.verified) return false;
        if (!q) return true;
        return (
          c.name.toLowerCase().includes(q) ||
          c.suburb.toLowerCase().includes(q) ||
          c.postcode.includes(q) ||
          c.courses.some((cr) => cr.name.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => {
        if (a.verified !== b.verified) return a.verified ? -1 : 1;
        return a.name.localeCompare(b.name);
      });
  }, [state.clubs, searchQuery, regionFilter, accessFilter, verifiedFilter]);

  const totalCoursesCount = useMemo(
    () => state.clubs.reduce((acc, c) => acc + c.courses.length, 0),
    [state.clubs]
  );

  const handleCopyInvite = () => {
    const inviteUrl = `https://teebox.one/connect/@${activeUser.handle}`;
    navigator.clipboard?.writeText(inviteUrl).catch(() => undefined);
    showToast(`Copied invite link: ${inviteUrl}`, 'success');
  };

  const openScanModal = () => {
    const first = scannableCandidates[0];
    setScanPartnerId(first?.id ?? '');
    setIncludeRoundToday(false);
    setScanModalOpen(true);
  };

  const handleToggleRoundToday = () => {
    setIncludeRoundToday((prev) => {
      const next = !prev;
      if (next && !scanClubId) {
        const defaultClubId = activeUser.homeClubId || state.clubs[0]?.id || '';
        const defaultClub = findClubById(state.clubs, defaultClubId);
        setScanClubId(defaultClubId);
        setScanCourseId(defaultClub?.courses[0]?.id ?? '');
      }
      return next;
    });
  };

  const handleCompleteQrConnect = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeScanPartner) return;
    const loggingRound = includeRoundToday && Boolean(scanClubId && scanCourseId);
    connectViaQr({
      partnerUserId: activeScanPartner.id,
      clubId: loggingRound ? scanClubId : undefined,
      courseId: loggingRound ? scanCourseId : undefined,
      endorsementLabels: scanEndorsements,
      introMessage: scanMessage,
    });
    setScanModalOpen(false);
  };

  if (selectedClub && connectSubTab === 'directory') {
    return <ClubHubDetail club={selectedClub} onBack={() => setSelectedClubId(null)} />;
  }

  return (
    <div className="space-y-4">
      {/* Segmented Control */}
      <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-[#E2E8E4] bg-white p-1.5 shadow-xs">
        <button
          type="button"
          onClick={() => setConnectSubTab('qr')}
          className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold transition-all ${
            connectSubTab === 'qr'
              ? 'bg-[#164234] text-white shadow-xs'
              : 'text-[#5A6B6E] hover:bg-[#F7F8F6] hover:text-[#164234]'
          }`}
        >
          <QrCode className={`h-4 w-4 ${connectSubTab === 'qr' ? 'text-[#D4A359]' : ''}`} />
          <span>QR & Network</span>
          {incomingRequests.length > 0 && (
            <span className="font-mono-num rounded-full bg-[#D4A359] px-1.5 py-0.2 text-[10px] font-extrabold text-[#164234]">
              {incomingRequests.length}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setConnectSubTab('directory')}
          className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold transition-all ${
            connectSubTab === 'directory'
              ? 'bg-[#164234] text-white shadow-xs'
              : 'text-[#5A6B6E] hover:bg-[#F7F8F6] hover:text-[#164234]'
          }`}
        >
          <Building2
            className={`h-4 w-4 ${connectSubTab === 'directory' ? 'text-[#D4A359]' : ''}`}
          />
          VIC Club Directory ({state.clubs.length})
        </button>
      </div>

      {/* SUBTAB A: 18TH-GREEN QR CONNECT, INCOMING REQUESTS & 2ND-DEGREE GRAPH */}
      {connectSubTab === 'qr' && (
        <div className="space-y-4">
          {/* 1. INCOMING CONNECTION REQUESTS (ACCEPT / IGNORE) */}
          {incomingRequests.length > 0 && (
            <section className="space-y-3 rounded-2xl border-2 border-[#D4A359]/70 bg-gradient-to-b from-[#FBF6EC]/75 to-white p-5 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <UserCheck className="h-4.5 w-4.5 text-[#164234]" />
                  <div>
                    <h3 className="text-sm font-extrabold text-[#1E292B]">
                      Connection Requests ({incomingRequests.length})
                    </h3>
                    <p className="text-[11px] text-[#5A6B6E]">
                      Review golfers asking to join your golf network
                    </p>
                  </div>
                </div>
                <span className="font-mono-num rounded-full bg-[#164234] px-2.5 py-0.5 text-[11px] font-bold text-[#D4A359]">
                  Pending Review
                </span>
              </div>

              <div className="space-y-2.5">
                {incomingRequests.map((req) => {
                  const sender = getUserById(req.fromUserId);
                  if (!sender) return null;
                  const senderClub = findClubById(state.clubs, sender.homeClubId);
                  const mutuals = getMutualConnections(sender.id);

                  return (
                    <div
                      key={req.id}
                      className="rounded-xl border border-[#E2E8E4] bg-white p-3.5 shadow-2xs"
                    >
                      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                        <div className="flex min-w-0 items-start gap-3">
                          <button
                            type="button"
                            onClick={() => openProfile(sender.id)}
                            className="shrink-0"
                          >
                            <Avatar user={sender} size="md" showRoleBadge />
                          </button>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openProfile(sender.id)}
                                className="text-xs font-extrabold text-[#1E292B] hover:text-[#164234] hover:underline"
                              >
                                {sender.name}
                              </button>
                              <RoleBadge user={sender} compact />
                              <span className="font-mono-num text-[11px] font-bold text-[#164234]">
                                GA {formatHandicap(sender.handicap)}
                              </span>
                            </div>
                            <p className="mt-0.5 text-[11px] text-[#5A6B6E]">
                              {senderClub?.name ?? 'Victoria'} ·{' '}
                              <span className="font-mono-num">
                                {formatRelativeTime(req.createdAt)}
                              </span>
                            </p>
                            {mutuals.length > 0 && (
                              <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-[#164234]">
                                <Users className="h-3 w-3 text-[#D4A359]" />
                                {mutuals.length} mutual connection
                                {mutuals.length > 1 ? 's' : ''}:{' '}
                                {mutuals
                                  .slice(0, 2)
                                  .map((m) => m.name)
                                  .join(', ')}
                                {mutuals.length > 2 ? ` +${mutuals.length - 2}` : ''}
                              </p>
                            )}
                            {req.note && (
                              <p className="mt-1.5 rounded-lg bg-[#F7F8F6] px-2.5 py-1.5 text-xs italic text-[#1E292B]">
                                “{req.note}”
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5 sm:flex-col sm:items-stretch">
                          <button
                            type="button"
                            onClick={() => respondToConnectionRequest(req.id, 'accepted')}
                            className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-[#164234] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#1F5947]"
                          >
                            <Check className="h-3.5 w-3.5 text-[#D4A359]" />
                            Accept
                          </button>
                          <button
                            type="button"
                            onClick={() => respondToConnectionRequest(req.id, 'ignored')}
                            className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-[#E2E8E4] bg-white px-3.5 py-2 text-xs font-semibold text-[#5A6B6E] hover:bg-[#F7F8F6] hover:text-[#1E292B]"
                          >
                            <X className="h-3.5 w-3.5" />
                            Ignore
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          <section className="overflow-hidden rounded-2xl border border-[#E2E8E4] bg-white shadow-xs">
            <div className="bg-gradient-to-br from-[#0F2E24] via-[#164234] to-[#235946] px-5 py-5 text-center text-white">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold text-[#F2D399]">
                <Sparkles className="h-3.5 w-3.5" />
                Zero Phone Numbers · Instant Post-Round Handshake
              </span>
              <h2 className="mt-2.5 text-lg font-extrabold tracking-tight">
                Your TeeBox QR Card
              </h2>
              <p className="mt-1 text-xs text-white/80">
                Scan on the 1st tee, 18th green, or in the clubhouse to connect instantly and keep
                golf chats off personal SMS.
              </p>
            </div>

            <div className="flex flex-col items-center p-6">
              <QrCodeSvg value={`https://teebox.one/connect/@${activeUser.handle}`} size={204} />

              <div className="mt-4 text-center">
                <div className="text-base font-extrabold text-[#1E292B]">{activeUser.name}</div>
                <div className="font-mono-num text-xs font-semibold text-[#164234]">
                  @{activeUser.handle} · GA {formatHandicap(activeUser.handicap)}
                </div>
                {homeClub && (
                  <div className="mt-1 inline-flex items-center gap-1 text-xs text-[#5A6B6E]">
                    <Building2 className="h-3.5 w-3.5 text-[#D4A359]" />
                    {homeClub.name}
                  </div>
                )}
              </div>

              <div className="mt-5 grid w-full max-w-sm grid-cols-1 gap-2.5 sm:grid-cols-2">
                {appMode === 'sandbox' ? (
                  <button
                    type="button"
                    onClick={openScanModal}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#164234] px-4 py-2.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-[#1F5947]"
                  >
                    <ScanLine className="h-4 w-4 text-[#D4A359]" />
                    Simulate 18th-Green Scan
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleCopyInvite}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#164234] px-4 py-2.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-[#1F5947]"
                  >
                    <Copy className="h-4 w-4 text-[#D4A359]" />
                    Copy QR Invite Link
                  </button>
                )}
                {appMode === 'sandbox' ? (
                  <button
                    type="button"
                    onClick={handleCopyInvite}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#E2E8E4] bg-[#F7F8F6] px-4 py-2.5 text-xs font-bold text-[#1E292B] transition-colors hover:border-[#164234]/40 hover:bg-[#EDF4F1]"
                  >
                    <Copy className="h-4 w-4 text-[#164234]" />
                    Copy Invite Link
                  </button>
                ) : (
                  <div className="flex items-center justify-center rounded-xl border border-[#E2E8E4] bg-[#F7F8F6] px-3 py-2 text-center text-[11px] font-semibold text-[#5A6B6E]">
                    Point any phone camera at this QR code to connect
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* 2ND-DEGREE SUGGESTED CONNECTIONS (CONNECTIONS OF YOUR CONNECTIONS) */}
          <section className="space-y-3 rounded-2xl border border-[#E2E8E4] bg-white p-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-[#1E292B]">
                  <Users className="h-4 w-4 text-[#D4A359]" />
                  Suggested Connections (2nd-Degree Network)
                </h3>
                <p className="mt-0.5 text-xs text-[#5A6B6E]">
                  Connections of your connections — golfers who already play with your partners
                </p>
              </div>
              <span className="font-mono-num rounded-full bg-[#FBF6EC] px-2.5 py-0.5 text-[11px] font-bold text-[#8A6021] ring-1 ring-[#D4A359]/40">
                {secondDegreeSuggestions.length} suggested
              </span>
            </div>

            {secondDegreeSuggestions.length > 0 && (
              <div className="relative">
                <Search className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-[#5A6B6E]" />
                <input
                  type="text"
                  value={secondDegreeQuery}
                  onChange={(e) => setSecondDegreeQuery(e.target.value)}
                  placeholder="Search 2nd-degree golfers by name, club, or mutual partner..."
                  className="w-full rounded-xl border border-[#E2E8E4] bg-[#F7F8F6] py-2 pr-8 pl-8.5 text-xs focus:border-[#164234] focus:bg-white focus:outline-none"
                />
              </div>
            )}

            {secondDegreeSuggestions.length === 0 ? (
              <p className="rounded-xl border border-dashed border-[#CFD9D3] p-4 text-center text-xs text-[#5A6B6E]">
                No 2nd-degree suggestions match right now — connect with more golfers to discover
                friends of your playing partners!
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {secondDegreeSuggestions.map(({ user, mutualConnections }) => {
                  const club = findClubById(state.clubs, user.homeClubId);
                  const relStatus = getConnectionStatus(user.id);
                  return (
                    <div
                      key={user.id}
                      className="flex flex-col justify-between gap-2.5 rounded-xl border border-[#E2E8E4] bg-[#FAFBF9] p-3.5"
                    >
                      <button
                        type="button"
                        onClick={() => openProfile(user.id)}
                        className="flex items-start gap-2.5 text-left"
                      >
                        <Avatar user={user} size="sm" showRoleBadge />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="truncate text-xs font-extrabold text-[#1E292B] hover:text-[#164234] hover:underline">
                              {user.name}
                            </span>
                            <span className="rounded bg-[#EDF4F1] px-1.5 py-0.5 text-[10px] font-bold text-[#164234]">
                              2nd
                            </span>
                          </div>
                          <div className="mt-0.5 truncate text-[11px] text-[#5A6B6E]">
                            <span className="font-mono-num font-bold text-[#164234]">
                              GA {formatHandicap(user.handicap)}
                            </span>
                            {' · '}
                            {club?.name ?? 'Victoria'}
                            {user.verifiedMember && ' ✓'}
                          </div>
                          <div className="mt-1.5 inline-flex items-center gap-1 rounded-lg bg-[#FBF6EC] px-2 py-0.5 text-[10px] font-semibold text-[#8A6021] ring-1 ring-[#D4A359]/35">
                            <Users className="h-2.5 w-2.5 shrink-0 text-[#D4A359]" />
                            <span className="truncate">
                              Via{' '}
                              {mutualConnections
                                .slice(0, 2)
                                .map((m) => m.name.split(' ')[0])
                                .join(' & ')}
                              {mutualConnections.length > 2
                                ? ` +${mutualConnections.length - 2}`
                                : ''}
                            </span>
                          </div>
                        </div>
                      </button>

                      {relStatus === 'outgoing_pending' ? (
                        <button
                          type="button"
                          onClick={() => cancelConnectionRequest(user.id)}
                          className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#D4A359]/60 bg-[#FBF6EC] py-1.5 text-xs font-bold text-[#8A6021] hover:bg-red-50 hover:text-red-700"
                        >
                          <Clock className="h-3.5 w-3.5" />
                          Request Sent (Withdraw)
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => sendConnectionRequest(user.id)}
                          className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#164234] py-1.5 text-xs font-bold text-white hover:bg-[#1F5947]"
                        >
                          <UserPlus className="h-3.5 w-3.5 text-[#D4A359]" />
                          Request Connection
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* FIND GOLFERS ON TEEBOX (SEARCHABLE DIRECTORY) */}
          <section className="rounded-2xl border border-[#E2E8E4] bg-white p-5 shadow-xs">
            <ConnectionsBrowser
              users={discoverableGolfers}
              title="Find Golfers on TeeBox"
              subtitle="Search anyone on TeeBox by name, @handle, or home club to send a connection request."
              pageSize={6}
              homeClubIdForFilter={activeUser.homeClubId}
              showConnectAction
              showMessageAction={false}
              emptyMessage="You’re connected with everyone matching that search — share your QR card above to invite more golfers!"
            />
          </section>

          {/* Searchable, Filterable & Paginated Connections Directory */}
          <section className="rounded-2xl border border-[#E2E8E4] bg-white p-5 shadow-xs">
            <ConnectionsBrowser
              users={state.users.filter((u) => activeUser.connections.includes(u.id))}
              title="Your Golf Connections"
              subtitle="Search your golf connections by name, home club, or availability — ready for 1-tap tee-time invites."
              pageSize={6}
              homeClubIdForFilter={activeUser.homeClubId}
              showMessageAction
              emptyMessage="Scan a golfer’s QR card or use Find Golfers above to start building your golf network."
            />
          </section>
        </div>
      )}

      {/* SUBTAB B: VICTORIAN CLUB DIRECTORY */}
      {connectSubTab === 'directory' && (
        <div className="space-y-4">
          <section className="rounded-2xl border border-[#E2E8E4] bg-white p-4 shadow-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-extrabold text-[#1E292B]">
                  Victorian State Club & Course Directory
                </h2>
                <p className="text-xs text-[#5A6B6E]">
                  <span className="font-mono-num font-bold text-[#164234]">
                    {state.clubs.length}
                  </span>{' '}
                  Victorian clubs ·{' '}
                  <span className="font-mono-num font-bold text-[#164234]">
                    {totalCoursesCount}
                  </span>{' '}
                  courses across all 8 Victorian regions
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setReciprocalModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#164234] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#1F5947]"
                >
                  <Flag className="h-3.5 w-3.5 text-[#D4A359]" />
                  Request Reciprocal Tee Time
                </button>
                <button
                  type="button"
                  onClick={() => setMissingOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#164234]/25 bg-[#EDF4F1] px-3 py-1.5 text-xs font-bold text-[#164234] hover:bg-[#DFECE6]"
                >
                  <PlusCircle className="h-3.5 w-3.5" />
                  Request Missing Club
                </button>
              </div>
            </div>

            {/* Search & Filters */}
            <div className="relative">
              <Search className="pointer-events-none absolute top-2.5 left-3.5 h-4 w-4 text-[#5A6B6E]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Victorian clubs, suburbs, postcodes, or course layouts..."
                className="w-full rounded-xl border border-[#E2E8E4] bg-[#F7F8F6] py-2 pr-4 pl-10 text-sm focus:border-[#164234] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <select
                value={regionFilter}
                onChange={(e) => setRegionFilter(e.target.value as VictorianRegion | 'ALL')}
                className="rounded-xl border border-[#E2E8E4] bg-white px-3 py-2 text-xs font-semibold text-[#1E292B]"
              >
                <option value="ALL">All 8 Victorian Regions</option>
                {VICTORIAN_REGIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>

              <select
                value={accessFilter}
                onChange={(e) => setAccessFilter(e.target.value as AccessType | 'ALL')}
                className="rounded-xl border border-[#E2E8E4] bg-white px-3 py-2 text-xs font-semibold text-[#1E292B]"
              >
                <option value="ALL">All Access Types</option>
                <option value="Public">Public</option>
                <option value="Semi-Private">Semi-Private</option>
                <option value="Private">Private</option>
              </select>

              <select
                value={verifiedFilter}
                onChange={(e) =>
                  setVerifiedFilter(e.target.value as 'all' | 'verified' | 'unclaimed')
                }
                className="rounded-xl border border-[#E2E8E4] bg-white px-3 py-2 text-xs font-semibold text-[#1E292B]"
              >
                <option value="all">All Hubs & Listings</option>
                <option value="verified">Verified Club Hubs Only</option>
                <option value="unclaimed">Unclaimed Listings Only</option>
              </select>
            </div>
          </section>

          {/* My Reciprocal Tee-Time Requests Tracker */}
          {myReciprocalRequests.length > 0 && (
            <section className="space-y-2.5 rounded-2xl border border-[#D4A359]/50 bg-[#FBF6EC]/60 p-4 shadow-xs">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-1.5 text-xs font-extrabold text-[#164234]">
                  <Calendar className="h-4 w-4 text-[#D4A359]" />
                  My Reciprocal Tee-Time Requests ({myReciprocalRequests.length})
                </h3>
                <button
                  type="button"
                  onClick={() => setReciprocalModalOpen(true)}
                  className="text-xs font-bold text-[#164234] underline"
                >
                  + New Request
                </button>
              </div>
              <div className="space-y-2">
                {myReciprocalRequests.map((r) => (
                  <div
                    key={r.id}
                    className="rounded-xl border border-[#E2E8E4] bg-white p-3 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-extrabold text-[#164234]">
                        {formatCourseFullName(state.clubs, r.courseId)}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${
                          r.status === 'approved'
                            ? 'bg-[#EDF4F1] text-[#164234]'
                            : r.status === 'declined'
                            ? 'bg-red-50 text-red-700'
                            : 'bg-[#FBF6EC] text-[#8A6021] ring-1 ring-[#D4A359]/40'
                        }`}
                      >
                        {r.status}
                      </span>
                    </div>
                    <div className="font-mono-num mt-1 flex flex-wrap gap-x-3 text-[11px] font-semibold text-[#5A6B6E]">
                      <span>{formatAuDate(r.preferredDate)}</span>
                      <span>{r.preferredTimeWindow}</span>
                      <span>
                        {r.playersCount} {r.playersCount === 1 ? 'player' : 'players'}
                      </span>
                    </div>
                    {r.adminResponseNote && (
                      <div className="mt-2 flex items-start gap-1.5 rounded-lg bg-[#EDF4F1] px-2.5 py-1.5 text-[11px] font-medium text-[#164234]">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#164234]" />
                        <span>
                          <strong>Club Reply:</strong> {r.adminResponseNote}
                        </span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Directory Results */}
          <div className="space-y-2.5">
            {filteredClubs.map((club) => {
              const memberCount = state.users.filter((u) => u.homeClubId === club.id).length;
              return (
                <button
                  key={club.id}
                  type="button"
                  onClick={() => setSelectedClubId(club.id)}
                  className={`flex w-full items-start justify-between gap-3 rounded-2xl border bg-white p-4 text-left shadow-xs transition-all hover:shadow-sm ${
                    club.verified
                      ? 'border-[#D4A359]/60 hover:border-[#164234]'
                      : 'border-[#E2E8E4] hover:border-[#164234]/50'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm font-extrabold text-[#1E292B]">{club.name}</span>
                      {club.verified ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#FBF6EC] px-2 py-0.5 text-[10px] font-bold text-[#8A6021] ring-1 ring-[#D4A359]/50">
                          <ShieldCheck className="h-3 w-3 text-[#D4A359]" />
                          Verified Club Hub
                        </span>
                      ) : (
                        <span className="rounded-full bg-[#F7F8F6] px-2 py-0.5 text-[10px] font-semibold text-[#5A6B6E] ring-1 ring-[#E2E8E4]">
                          Unclaimed Listing
                        </span>
                      )}
                    </div>

                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#5A6B6E]">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3 text-[#D4A359]" />
                        {club.suburb} {club.postcode}
                      </span>
                      <span>·</span>
                      <span>{club.region}</span>
                      <span>·</span>
                      <span className="font-semibold text-[#164234]">{club.accessType}</span>
                    </div>

                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {club.courses.map((cr) => (
                        <span
                          key={cr.id}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#F7F8F6] px-2 py-0.5 text-[11px] font-medium text-[#1E292B] ring-1 ring-[#E2E8E4]"
                        >
                          <Flag className="h-2.5 w-2.5 text-[#164234]" />
                          {cr.name}
                          <span className="font-mono-num text-[10px] text-[#5A6B6E]">
                            ({cr.holes}h · Par {cr.par})
                          </span>
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    {memberCount > 0 && (
                      <div className="font-mono-num rounded-lg bg-[#EDF4F1] px-2 py-1 text-[11px] font-bold text-[#164234]">
                        {memberCount} member{memberCount > 1 ? 's' : ''}
                      </div>
                    )}
                    <div className="mt-1.5 text-[11px] font-bold text-[#164234]">
                      {club.verified ? 'Open Hub →' : 'View / Claim →'}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* SIMULATED 18TH-GREEN SCAN MODAL */}
      {scanModalOpen && activeScanPartner && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#E2E8E4] bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E2E8E4] bg-[#164234] px-5 py-4 text-white">
              <div className="flex items-center gap-2">
                <ScanLine className="h-5 w-5 text-[#D4A359]" />
                <div>
                  <h3 className="text-sm font-bold">TeeBox QR Scanned!</h3>
                  <p className="text-[11px] text-white/80">
                    Connect instantly without swapping personal phone numbers
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setScanModalOpen(false)}
                className="rounded-lg p-1 text-white/80 hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCompleteQrConnect} className="space-y-4 p-5">
              {/* Scanned Golfer Card */}
              <div className="flex items-center justify-between gap-3 rounded-xl border border-[#D4A359]/45 bg-[#FBF6EC]/70 p-3.5">
                <div className="flex items-center gap-3">
                  <Avatar user={activeScanPartner} size="md" showRoleBadge />
                  <div>
                    <div className="text-sm font-extrabold text-[#1E292B]">
                      {activeScanPartner.name}
                    </div>
                    <div className="font-mono-num text-xs font-bold text-[#164234]">
                      GA {formatHandicap(activeScanPartner.handicap)} · @{activeScanPartner.handle}
                    </div>
                    <p className="text-[11px] text-[#5A6B6E]">{activeScanPartner.headline}</p>
                  </div>
                </div>
                {appMode === 'sandbox' && scannableCandidates.length > 1 && (
                  <select
                    aria-label="Choose simulated scanned golfer"
                    value={activeScanPartner.id}
                    onChange={(e) => setScanPartnerId(e.target.value)}
                    className="rounded-lg border border-[#E2E8E4] bg-white px-2 py-1 text-[11px] font-semibold"
                  >
                    {scannableCandidates.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({formatHandicap(c.handicap)})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Optional Course Played Today */}
              <div className="rounded-xl border border-[#E2E8E4] bg-[#F7F8F6] p-3">
                <button
                  type="button"
                  onClick={handleToggleRoundToday}
                  className="flex w-full items-center justify-between gap-3 text-left"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#1E292B]">
                      <Flag className="h-3.5 w-3.5 text-[#164234]" />
                      Log a round played together today (optional)
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#5A6B6E]">
                      Leave off if you met in the clubhouse or before teeing off
                    </p>
                  </div>
                  <span
                    className={`flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors ${
                      includeRoundToday ? 'bg-[#164234]' : 'bg-[#CFD9D3]'
                    }`}
                  >
                    <span
                      className={`h-4 w-4 rounded-full bg-white shadow-xs transition-transform ${
                        includeRoundToday ? 'translate-x-4' : 'translate-x-0'
                      }`}
                    />
                  </span>
                </button>

                {includeRoundToday && (
                  <div className="mt-3 border-t border-[#E2E8E4] pt-3">
                    <CanonicalClubPicker
                      selectedClubId={scanClubId}
                      selectedCourseId={scanCourseId}
                      requireCourse
                      label="Course Played Together Today"
                      onChange={(cId, crId) => {
                        setScanClubId(cId);
                        setScanCourseId(crId ?? '');
                      }}
                    />
                  </div>
                )}
              </div>

              {/* Peer Endorsements */}
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#1E292B]">
                  <ThumbsUp className="h-3.5 w-3.5 text-[#D4A359]" />
                  Add Peer Endorsements (optional)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {ENDORSEMENT_OPTIONS.map((label) => {
                    const active = scanEndorsements.includes(label);
                    return (
                      <button
                        key={label}
                        type="button"
                        onClick={() =>
                          setScanEndorsements((prev) =>
                            prev.includes(label)
                              ? prev.filter((l) => l !== label)
                              : [...prev, label]
                          )
                        }
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold transition-all ${
                          active
                            ? 'border-[#164234] bg-[#164234] text-white'
                            : 'border-[#E2E8E4] bg-[#F7F8F6] text-[#5A6B6E]'
                        }`}
                      >
                        {active && <Check className="h-3 w-3 text-[#D4A359]" />}
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* First In-App Message */}
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1E292B]">
                  Send First TeeBox Message (no SMS required)
                </label>
                <textarea
                  rows={2}
                  value={scanMessage}
                  onChange={(e) => setScanMessage(e.target.value)}
                  className="w-full resize-none rounded-xl border border-[#E2E8E4] p-2.5 text-xs focus:border-[#164234] focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setScanModalOpen(false)}
                  className="rounded-xl border border-[#E2E8E4] px-4 py-2 text-xs font-semibold text-[#5A6B6E]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={includeRoundToday && (!scanClubId || !scanCourseId)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#164234] px-4 py-2 text-xs font-bold text-white hover:bg-[#1F5947] disabled:opacity-45"
                >
                  <Check className="h-4 w-4 text-[#D4A359]" />
                  {includeRoundToday ? 'Connect & Log Round' : 'Connect on TeeBox'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ReciprocalRequestModal
        open={reciprocalModalOpen}
        onClose={() => setReciprocalModalOpen(false)}
      />

      <MissingClubModal open={missingOpen} onClose={() => setMissingOpen(false)} />
    </div>
  );
};
