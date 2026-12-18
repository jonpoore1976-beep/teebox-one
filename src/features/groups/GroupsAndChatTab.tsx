import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  Clock,
  Copy,
  Flag,
  Hash,
  Lock,
  MessageSquare,
  Plus,
  Search,
  Send,
  Sparkles,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { Avatar } from '../../components/Avatar';
import { CanonicalClubPicker } from '../../components/CanonicalClubPicker';
import { GolferMultiPicker } from '../../components/GolferSearchPicker';
import { formatAuDate, formatHandicap, formatRelativeTime } from '../../components/formatTime';
import { findClubById, formatCourseFullName } from '../../data/victorianClubs';
import { useTeeBox } from '../../store/TeeBoxContext';
import type { PlayingGroup, RollCallStatus } from '../../types/teebox';

export const GroupsAndChatTab: React.FC = () => {
  const {
    state,
    activeUser,
    getUserById,
    canViewGolfLink,
    copyGolfLinkId,
    showToast,
    groupsSubTab,
    setGroupsSubTab,
    activeDirectThreadId,
    setActiveDirectThreadId,
    openProfile,
    openClubHub,
    openDirectChatWith,
    createPlayingGroup,
    joinPlayingGroup,
    inviteToPlayingGroup,
    createRollCall,
    voteRollCall,
    sendGroupMessage,
    sendDirectMessage,
    respondToProposal,
  } = useTeeBox();

  const [selectedGroupId, setSelectedGroupId] = useState<string>(
    () => state.groups[0]?.id ?? ''
  );
  const [groupMsg, setGroupMsg] = useState('');
  const [inviteOpen, setInviteOpen] = useState(false);
  const [rosterQuery, setRosterQuery] = useState('');

  // Direct messages search / new chat picker
  const [dmSearchQuery, setDmSearchQuery] = useState('');
  const [newChatOpen, setNewChatOpen] = useState(false);

  // Create Group modal
  const [newGroupOpen, setNewGroupOpen] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupTagline, setNewGroupTagline] = useState('');
  const [newGroupClubId, setNewGroupClubId] = useState(activeUser.homeClubId || '');
  const [newGroupNewcomer, setNewGroupNewcomer] = useState(true);
  const [newGroupMembers, setNewGroupMembers] = useState<string[]>([]);

  // Create Roll-Call modal
  const [newRcOpen, setNewRcOpen] = useState(false);
  const [rcTitle, setRcTitle] = useState('Weekend 4-Ball Roll-Call');
  const [rcClubId, setRcClubId] = useState(activeUser.homeClubId || 'sandhurst-club');
  const [rcCourseId, setRcCourseId] = useState('sandhurst-club__north');
  const [rcDate, setRcDate] = useState('2026-12-27');
  const [rcTime, setRcTime] = useState('07:12 AM');
  const [rcSpots, setRcSpots] = useState(4);
  const [rcNotes, setRcNotes] = useState('Walking ready golf — meet 10 mins early at the 1st tee.');

  // Direct Messages state
  const [dmInput, setDmInput] = useState('');
  const [proposeOpen, setProposeOpen] = useState(false);
  const [propClubId, setPropClubId] = useState(activeUser.homeClubId || 'sandhurst-club');
  const [propCourseId, setPropCourseId] = useState('sandhurst-club__north');
  const [propDate, setPropDate] = useState('2026-12-23');
  const [propTime, setPropTime] = useState('07:30 AM');
  const [propSpots, setPropSpots] = useState(2);
  const [propNotes, setPropNotes] = useState('Keen for a walk before work or weekend comp?');

  const selectedGroup: PlayingGroup | undefined = useMemo(
    () => state.groups.find((g) => g.id === selectedGroupId) ?? state.groups[0],
    [state.groups, selectedGroupId]
  );

  const connectedUsers = useMemo(
    () =>
      state.users.filter(
        (u) => u.id !== activeUser.id && activeUser.connections.includes(u.id)
      ),
    [state.users, activeUser]
  );

  const myThreads = useMemo(
    () =>
      state.directThreads.filter(
        (t) =>
          t.participantIds[0] === activeUser.id || t.participantIds[1] === activeUser.id
      ),
    [state.directThreads, activeUser.id]
  );

  const filteredMyThreads = useMemo(() => {
    const q = dmSearchQuery.trim().toLowerCase();
    if (!q) return myThreads;
    return myThreads.filter((t) => {
      const otherId =
        t.participantIds[0] === activeUser.id
          ? t.participantIds[1]
          : t.participantIds[0];
      const other = getUserById(otherId);
      return other
        ? other.name.toLowerCase().includes(q) || other.handle.toLowerCase().includes(q)
        : false;
    });
  }, [myThreads, dmSearchQuery, activeUser.id, getUserById]);

  const activeThread = useMemo(
    () => myThreads.find((t) => t.id === activeDirectThreadId) ?? myThreads[0],
    [myThreads, activeDirectThreadId]
  );

  const activeDmPartner = useMemo(() => {
    if (!activeThread) return undefined;
    const otherId =
      activeThread.participantIds[0] === activeUser.id
        ? activeThread.participantIds[1]
        : activeThread.participantIds[0];
    return getUserById(otherId);
  }, [activeThread, activeUser.id, getUserById]);

  const handleCreateGroup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGroupName.trim()) return;
    const id = createPlayingGroup({
      name: newGroupName,
      tagline: newGroupTagline,
      clubId: newGroupClubId || undefined,
      newcomerFriendly: newGroupNewcomer,
      memberIds: newGroupMembers,
    });
    setSelectedGroupId(id);
    setNewGroupName('');
    setNewGroupTagline('');
    setNewGroupMembers([]);
    setNewGroupOpen(false);
  };

  const handleCreateRollCall = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGroup || !rcClubId || !rcCourseId) return;
    createRollCall(selectedGroup.id, {
      title: rcTitle.trim() || 'Weekly Roll-Call',
      clubId: rcClubId,
      courseId: rcCourseId,
      date: rcDate,
      teeTime: rcTime,
      maxSpots: rcSpots,
      notes: rcNotes.trim() || undefined,
    });
    setNewRcOpen(false);
  };

  const handleSendGroupMsg = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGroup || !groupMsg.trim()) return;
    sendGroupMessage(selectedGroup.id, groupMsg);
    setGroupMsg('');
  };

  const handleSendDm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDmPartner || !dmInput.trim()) return;
    sendDirectMessage(activeDmPartner.id, dmInput);
    setDmInput('');
  };

  const handleSendProposal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDmPartner || !propClubId || !propCourseId) return;
    sendDirectMessage(activeDmPartner.id, 'Proposed a TeeBox round:', {
      clubId: propClubId,
      courseId: propCourseId,
      date: propDate,
      teeTime: propTime,
      openSpots: propSpots,
      notes: propNotes.trim() || undefined,
    });
    setProposeOpen(false);
  };

  return (
    <div className="space-y-4">
      {/* Subtab Switcher */}
      <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-[#E2E8E4] bg-white p-1.5 shadow-xs">
        <button
          type="button"
          onClick={() => setGroupsSubTab('groups')}
          className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold transition-all ${
            groupsSubTab === 'groups'
              ? 'bg-[#164234] text-white shadow-xs'
              : 'text-[#5A6B6E] hover:bg-[#F7F8F6] hover:text-[#164234]'
          }`}
        >
          <Users className={`h-4 w-4 ${groupsSubTab === 'groups' ? 'text-[#D4A359]' : ''}`} />
          Playing Groups ({state.groups.length})
        </button>
        <button
          type="button"
          onClick={() => setGroupsSubTab('dm')}
          className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold transition-all ${
            groupsSubTab === 'dm'
              ? 'bg-[#164234] text-white shadow-xs'
              : 'text-[#5A6B6E] hover:bg-[#F7F8F6] hover:text-[#164234]'
          }`}
        >
          <MessageSquare
            className={`h-4 w-4 ${groupsSubTab === 'dm' ? 'text-[#D4A359]' : ''}`}
          />
          Direct Messages ({myThreads.length})
        </button>
      </div>

      {/* ==================== PLAYING GROUPS & ROLL-CALLS ==================== */}
      {groupsSubTab === 'groups' && (
        <div className="space-y-4">
          {/* Group Selector Strip */}
          <div className="flex items-center justify-between gap-2">
            <div className="no-scrollbar flex flex-1 items-center gap-2 overflow-x-auto pb-0.5">
              {state.groups.map((grp) => {
                const active = selectedGroup?.id === grp.id;
                return (
                  <button
                    key={grp.id}
                    type="button"
                    onClick={() => setSelectedGroupId(grp.id)}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition-all ${
                      active
                        ? 'border-[#164234] bg-[#164234] text-white shadow-xs'
                        : 'border-[#E2E8E4] bg-white text-[#1E292B] hover:border-[#164234]/40'
                    }`}
                  >
                    <span>{grp.name}</span>
                    <span
                      className={`font-mono-num text-[10px] ${
                        active ? 'text-[#D4A359]' : 'text-[#5A6B6E]'
                      }`}
                    >
                      {grp.memberIds.length}
                    </span>
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => setNewGroupOpen(true)}
              className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#EDF4F1] px-3 py-1.5 text-xs font-bold text-[#164234] hover:bg-[#DFECE6]"
            >
              <Plus className="h-3.5 w-3.5" />
              New Group
            </button>
          </div>

          {!selectedGroup ? (
            <div className="rounded-2xl border border-dashed border-[#CFD9D3] bg-white p-8 text-center">
              <p className="text-sm font-bold text-[#1E292B]">No Playing Groups Yet</p>
              <p className="mt-1 text-xs text-[#5A6B6E]">
                Create a syndicate (like “The Sunday Old Boys”) to run 1-tap weekly roll-calls off
                WhatsApp.
              </p>
              <button
                type="button"
                onClick={() => setNewGroupOpen(true)}
                className="mt-3 rounded-xl bg-[#164234] px-4 py-2 text-xs font-bold text-white"
              >
                Create Your First Playing Group
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Group Header Card */}
              <section className="rounded-2xl border border-[#E2E8E4] bg-white p-4 shadow-xs">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-extrabold text-[#1E292B]">
                        {selectedGroup.name}
                      </h2>
                      {selectedGroup.newcomerFriendly && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#FBF6EC] px-2.5 py-0.5 text-[10px] font-bold text-[#8A6021] ring-1 ring-[#D4A359]/45">
                          <Sparkles className="h-3 w-3 text-[#D4A359]" />
                          Newcomer-Friendly
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-[#5A6B6E]">{selectedGroup.tagline}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                      {selectedGroup.clubId && (
                        <button
                          type="button"
                          onClick={() => openClubHub(selectedGroup.clubId!)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#EDF4F1] px-2.5 py-1 font-semibold text-[#164234] hover:bg-[#DFECE6]"
                        >
                          <Flag className="h-3 w-3 text-[#D4A359]" />
                          {findClubById(state.clubs, selectedGroup.clubId)?.name}
                        </button>
                      )}
                      <span className="font-mono-num text-[11px] font-semibold text-[#5A6B6E]">
                        {selectedGroup.memberIds.length} golfers on roster
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {!selectedGroup.memberIds.includes(activeUser.id) ? (
                      <button
                        type="button"
                        onClick={() => joinPlayingGroup(selectedGroup.id)}
                        className="rounded-xl bg-[#164234] px-3.5 py-2 text-xs font-bold text-white"
                      >
                        Join Group
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            const cId = selectedGroup.clubId || 'sandhurst-club';
                            const club = findClubById(state.clubs, cId);
                            setRcClubId(cId);
                            setRcCourseId(club?.courses[0]?.id ?? '');
                            setNewRcOpen(true);
                          }}
                          className="inline-flex items-center gap-1 rounded-xl bg-[#164234] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#1F5947]"
                        >
                          <Calendar className="h-3.5 w-3.5 text-[#D4A359]" />
                          New Roll-Call
                        </button>
                        <button
                          type="button"
                          onClick={() => setInviteOpen((v) => !v)}
                          className="inline-flex items-center gap-1 rounded-xl border border-[#E2E8E4] bg-[#F7F8F6] px-3 py-1.5 text-xs font-bold text-[#1E292B] hover:bg-[#EDF4F1]"
                        >
                          <UserPlus className="h-3.5 w-3.5 text-[#164234]" />
                          Roster
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Roster & Searchable Invite Tray */}
                {inviteOpen && (
                  <div className="mt-3.5 space-y-3 border-t border-[#F0F3F1] pt-3">
                    {selectedGroup.memberIds.length > 6 && (
                      <div className="relative">
                        <Search className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-[#5A6B6E]" />
                        <input
                          type="text"
                          value={rosterQuery}
                          onChange={(e) => setRosterQuery(e.target.value)}
                          placeholder={`Search ${selectedGroup.memberIds.length} group members...`}
                          className="w-full rounded-xl border border-[#E2E8E4] bg-[#F7F8F6] py-1.5 pr-8 pl-8.5 text-xs focus:border-[#164234] focus:bg-white focus:outline-none"
                        />
                      </div>
                    )}

                    <div className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto pr-1">
                      {selectedGroup.memberIds
                        .map((mid) => getUserById(mid))
                        .filter((m): m is NonNullable<typeof m> => {
                          if (!m) return false;
                          const q = rosterQuery.trim().toLowerCase();
                          return !q || m.name.toLowerCase().includes(q);
                        })
                        .map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => openProfile(m.id)}
                            className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E8E4] bg-[#FAFBF9] px-2.5 py-1 text-xs font-semibold text-[#1E292B] hover:border-[#164234]/40"
                          >
                            <Avatar user={m} size="xs" />
                            <span>{m.name}</span>
                            <span className="font-mono-num text-[10px] text-[#164234]">
                              {formatHandicap(m.handicap)}
                            </span>
                          </button>
                        ))}
                    </div>

                    {connectedUsers.filter((u) => !selectedGroup.memberIds.includes(u.id)).length >
                      0 && (
                      <div className="rounded-xl bg-[#F7F8F6] p-3">
                        <GolferMultiPicker
                          candidates={connectedUsers.filter(
                            (u) => !selectedGroup.memberIds.includes(u.id)
                          )}
                          selectedIds={[]}
                          onToggle={(uid) => inviteToPlayingGroup(selectedGroup.id, uid)}
                          label="Invite from Your Golf Connections"
                          placeholder="Search connections to add to this roster..."
                          actionLabel="Add"
                        />
                      </div>
                    )}
                  </div>
                )}
              </section>

              {/* WEEKLY ROLL-CALL CARDS (Interactive 1-tap IN / OUT / STANDBY) */}
              {selectedGroup.rollCalls.map((rc) => {
                const inVotes = rc.votes.filter((v) => v.status === 'IN');
                const standbyVotes = rc.votes.filter((v) => v.status === 'STANDBY');
                const outVotes = rc.votes.filter((v) => v.status === 'OUT');
                const myVote = rc.votes.find((v) => v.userId === activeUser.id)?.status;
                const isFull = inVotes.length >= rc.maxSpots;

                return (
                  <section
                    key={rc.id}
                    className="overflow-hidden rounded-2xl border-2 border-[#164234]/20 bg-white shadow-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 bg-[#164234] px-4 py-3 text-white">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#D4A359]">
                          Weekly Roll-Call · Live Tee Sheet
                        </span>
                        <h3 className="text-sm font-extrabold">{rc.title}</h3>
                      </div>
                      <div className="font-mono-num rounded-xl bg-white/15 px-3 py-1.5 text-xs font-extrabold text-white ring-1 ring-white/25">
                        {inVotes.length}/{rc.maxSpots} SPOTS
                        {standbyVotes.length > 0 && (
                          <span className="ml-1.5 text-[#F2D399]">
                            (+{standbyVotes.length} SB)
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="space-y-3.5 p-4">
                      {/* Course & Tee Time Info */}
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
                        <button
                          type="button"
                          onClick={() => openClubHub(rc.clubId)}
                          className="inline-flex items-center gap-1.5 font-bold text-[#164234] hover:underline"
                        >
                          <Flag className="h-3.5 w-3.5 text-[#D4A359]" />
                          {formatCourseFullName(state.clubs, rc.courseId)}
                        </button>
                        <span className="font-mono-num inline-flex items-center gap-1 font-semibold text-[#1E292B]">
                          <Calendar className="h-3.5 w-3.5 text-[#5A6B6E]" />
                          {formatAuDate(rc.date)}
                        </span>
                        <span className="font-mono-num inline-flex items-center gap-1 font-semibold text-[#1E292B]">
                          <Clock className="h-3.5 w-3.5 text-[#5A6B6E]" />
                          {rc.teeTime}
                        </span>
                      </div>

                      {rc.notes && (
                        <p className="rounded-xl bg-[#F7F8F6] px-3 py-2 text-xs text-[#5A6B6E]">
                          {rc.notes}
                        </p>
                      )}

                      {/* 1-Tap Vote Buttons */}
                      <div className="grid grid-cols-3 gap-2">
                        {(['IN', 'STANDBY', 'OUT'] as RollCallStatus[]).map((statusOption) => {
                          const active = myVote === statusOption;
                          const styles =
                            statusOption === 'IN'
                              ? active
                                ? 'border-[#164234] bg-[#164234] text-white shadow-xs'
                                : 'border-[#E2E8E4] bg-[#EDF4F1]/60 text-[#164234] hover:border-[#164234]'
                              : statusOption === 'STANDBY'
                              ? active
                                ? 'border-[#D4A359] bg-[#D4A359] text-[#164234] shadow-xs'
                                : 'border-[#E2E8E4] bg-[#FBF6EC] text-[#8A6021] hover:border-[#D4A359]'
                              : active
                              ? 'border-[#1E292B] bg-[#1E292B] text-white shadow-xs'
                              : 'border-[#E2E8E4] bg-[#F7F8F6] text-[#5A6B6E] hover:border-[#1E292B]/40';

                          return (
                            <button
                              key={statusOption}
                              type="button"
                              onClick={() => voteRollCall(selectedGroup.id, rc.id, statusOption)}
                              className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-extrabold tracking-wide transition-all ${styles}`}
                            >
                              {active && <Check className="h-3.5 w-3.5" />}
                              {statusOption === 'IN' && isFull && myVote !== 'IN'
                                ? 'JOIN STANDBY'
                                : statusOption}
                            </button>
                          );
                        })}
                      </div>

                      {myVote === 'IN' && standbyVotes.length > 0 && (
                        <p className="text-[11px] font-medium text-[#8A6021]">
                          Tip: Try tapping <strong>OUT</strong> to see{' '}
                          <strong>{getUserById(standbyVotes[0].userId)?.name}</strong> automatically
                          promoted from STANDBY to IN!
                        </p>
                      )}

                      {/* Live Tee-Sheet Roster Breakdown */}
                      <div className="grid grid-cols-1 gap-2.5 border-t border-[#F0F3F1] pt-3 sm:grid-cols-3">
                        {/* IN (With Opt-In GolfLink IDs & 1-Tap Copy Tee Sheet) */}
                        <div className="rounded-xl bg-[#EDF4F1]/60 p-2.5 sm:col-span-2">
                          <div className="mb-2 flex flex-wrap items-center justify-between gap-1.5 text-[11px] font-extrabold text-[#164234]">
                            <span>
                              IN (TEE SHEET){' '}
                              <span className="font-mono-num">
                                {inVotes.length}/{rc.maxSpots}
                              </span>
                            </span>
                            {(() => {
                              const shareable = inVotes
                                .map((v) => getUserById(v.userId))
                                .filter(
                                  (u): u is NonNullable<typeof u> =>
                                    Boolean(
                                      u &&
                                        canViewGolfLink(u, { groupId: selectedGroup.id }) &&
                                        u.golfLinkNumber
                                    )
                                );
                              if (shareable.length === 0) return null;
                              return (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const text = shareable
                                      .map((u) => `${u.name}: ${u.golfLinkNumber}`)
                                      .join('\n');
                                    navigator.clipboard?.writeText(text).catch(() => undefined);
                                    showToast(
                                      `Copied ${shareable.length} GolfLink ID${
                                        shareable.length > 1 ? 's' : ''
                                      } for tee-sheet booking!`,
                                      'gold'
                                    );
                                  }}
                                  className="inline-flex items-center gap-1 rounded-lg bg-[#164234] px-2 py-1 text-[10px] font-bold text-[#F2D399] hover:bg-[#1F5947]"
                                  title="Copy all shared GolfLink IDs in this tee-sheet group"
                                >
                                  <Copy className="h-3 w-3" />
                                  Copy Tee-Sheet GA #s ({shareable.length})
                                </button>
                              );
                            })()}
                          </div>
                          <div className="space-y-1.5">
                            {inVotes.map((v) => {
                              const u = getUserById(v.userId);
                              if (!u) return null;
                              const showGl = canViewGolfLink(u, { groupId: selectedGroup.id });
                              return (
                                <div
                                  key={v.userId}
                                  className="flex flex-wrap items-center justify-between gap-1.5 rounded-lg bg-white/80 px-2 py-1.5 text-xs"
                                >
                                  <div className="flex min-w-0 items-center gap-1.5">
                                    <span className="truncate font-semibold text-[#1E292B]">
                                      {u.name}
                                    </span>
                                    <span className="font-mono-num text-[10px] font-bold text-[#164234]">
                                      GA {formatHandicap(u.handicap)}
                                    </span>
                                  </div>
                                  {showGl && u.golfLinkNumber ? (
                                    <button
                                      type="button"
                                      onClick={() => copyGolfLinkId(u)}
                                      className="font-mono-num inline-flex items-center gap-1 rounded-md bg-[#FBF6EC] px-2 py-0.5 text-[10px] font-bold text-[#8A6021] ring-1 ring-[#D4A359]/40 hover:bg-[#F3E5C5]"
                                      title={`Copy ${u.name}'s GolfLink ID`}
                                    >
                                      <Hash className="h-2.5 w-2.5 text-[#D4A359]" />
                                      {u.golfLinkNumber}
                                      <Copy className="h-2.5 w-2.5 text-[#164234]" />
                                    </button>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 text-[10px] text-[#5A6B6E]">
                                      <Lock className="h-2.5 w-2.5" />
                                      GA # Private
                                    </span>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {/* STANDBY & OUT */}
                        <div className="space-y-2">
                          <div className="rounded-xl bg-[#FBF6EC]/80 p-2.5">
                            <div className="mb-1.5 flex items-center justify-between text-[11px] font-extrabold text-[#8A6021]">
                              <span>STANDBY QUEUE</span>
                              <span className="font-mono-num">{standbyVotes.length}</span>
                            </div>
                            {standbyVotes.length === 0 ? (
                              <p className="text-[11px] text-[#5A6B6E]">No standby players</p>
                            ) : (
                              <div className="space-y-1.5">
                                {standbyVotes.map((v, i) => {
                                  const u = getUserById(v.userId);
                                  return (
                                    <div
                                      key={v.userId}
                                      className="flex items-center justify-between text-xs"
                                    >
                                      <span className="truncate font-semibold text-[#1E292B]">
                                        #{i + 1} {u?.name}
                                      </span>
                                      <span className="font-mono-num text-[10px] text-[#8A6021]">
                                        Auto-in
                                      </span>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>

                          <div className="rounded-xl bg-[#F7F8F6] p-2.5">
                            <div className="mb-1 flex items-center justify-between text-[11px] font-extrabold text-[#5A6B6E]">
                              <span>OUT</span>
                              <span className="font-mono-num">{outVotes.length}</span>
                            </div>
                            {outVotes.length === 0 ? (
                              <p className="text-[11px] text-[#5A6B6E]">Nobody out</p>
                            ) : (
                              <div className="space-y-1">
                                {outVotes.map((v) => (
                                  <div key={v.userId} className="truncate text-xs text-[#5A6B6E]">
                                    {getUserById(v.userId)?.name}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </section>
                );
              })}

              {/* DEDICATED GOLF-ONLY GROUP CHAT */}
              <section className="overflow-hidden rounded-2xl border border-[#E2E8E4] bg-white shadow-xs">
                <div className="flex items-center justify-between border-b border-[#E2E8E4] bg-[#F7F8F6] px-4 py-2.5">
                  <span className="text-xs font-extrabold text-[#1E292B]">
                    Golf-Only Group Thread
                  </span>
                  <span className="text-[11px] text-[#5A6B6E]">Zero WhatsApp clutter</span>
                </div>

                <div className="max-h-72 space-y-2.5 overflow-y-auto p-4">
                  {selectedGroup.messages.map((m) => {
                    if (m.isSystem) {
                      return (
                        <div
                          key={m.id}
                          className="rounded-xl border border-[#D4A359]/45 bg-[#FBF6EC] px-3 py-2 text-center text-xs font-semibold text-[#7A5622]"
                        >
                          {m.text}
                        </div>
                      );
                    }
                    const sender = getUserById(m.senderId);
                    const isMe = m.senderId === activeUser.id;
                    return (
                      <div
                        key={m.id}
                        className={`flex items-end gap-2 ${isMe ? 'flex-row-reverse' : ''}`}
                      >
                        {!isMe && <Avatar user={sender} size="xs" />}
                        <div
                          className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed ${
                            isMe
                              ? 'rounded-br-sm bg-[#164234] text-white'
                              : 'rounded-bl-sm bg-[#F7F8F6] text-[#1E292B]'
                          }`}
                        >
                          {!isMe && (
                            <div className="mb-0.5 text-[11px] font-bold text-[#164234]">
                              {sender?.name}
                            </div>
                          )}
                          <p>{m.text}</p>
                          <div
                            className={`font-mono-num mt-1 text-[10px] ${
                              isMe ? 'text-white/65' : 'text-[#5A6B6E]'
                            }`}
                          >
                            {formatRelativeTime(m.createdAt)}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <form
                  onSubmit={handleSendGroupMsg}
                  className="flex items-center gap-2 border-t border-[#E2E8E4] bg-[#FAFBF9] p-3"
                >
                  <input
                    type="text"
                    value={groupMsg}
                    onChange={(e) => setGroupMsg(e.target.value)}
                    placeholder={`Message ${selectedGroup.name}...`}
                    className="flex-1 rounded-full border border-[#E2E8E4] bg-white px-4 py-2 text-xs focus:border-[#164234] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!groupMsg.trim()}
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-[#164234] text-white hover:bg-[#1F5947] disabled:opacity-40"
                    aria-label="Send group message"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </form>
              </section>
            </div>
          )}
        </div>
      )}

      {/* ==================== 1-ON-1 DIRECT MESSAGES & TEE-TIME INVITES ==================== */}
      {groupsSubTab === 'dm' && (
        <div className="space-y-4">
          {/* Searchable Inbox Header & New Message Picker */}
          <div className="space-y-2.5 rounded-2xl border border-[#E2E8E4] bg-white p-3.5 shadow-xs">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-[#5A6B6E]" />
                <input
                  type="text"
                  value={dmSearchQuery}
                  onChange={(e) => setDmSearchQuery(e.target.value)}
                  placeholder={`Search your ${myThreads.length} conversations...`}
                  className="w-full rounded-xl border border-[#E2E8E4] bg-[#F7F8F6] py-1.5 pr-8 pl-8.5 text-xs focus:border-[#164234] focus:bg-white focus:outline-none"
                />
                {dmSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setDmSearchQuery('')}
                    className="absolute top-2 right-2.5 text-[#5A6B6E] hover:text-[#1E292B]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => setNewChatOpen((v) => !v)}
                className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#EDF4F1] px-3 py-1.5 text-xs font-bold text-[#164234] hover:bg-[#DFECE6]"
              >
                <Plus className="h-3.5 w-3.5" />
                New Chat
              </button>
            </div>

            {newChatOpen && (
              <div className="rounded-xl bg-[#F7F8F6] p-3">
                <GolferMultiPicker
                  candidates={connectedUsers}
                  selectedIds={[]}
                  onToggle={(uid) => {
                    openDirectChatWith(uid);
                    setNewChatOpen(false);
                  }}
                  label="Start or Open Chat with a Connection"
                  placeholder="Search all your golf connections by name or club..."
                  actionLabel="Chat"
                />
              </div>
            )}

            {filteredMyThreads.length > 0 && (
              <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5">
                {filteredMyThreads.map((t) => {
                  const otherId =
                    t.participantIds[0] === activeUser.id
                      ? t.participantIds[1]
                      : t.participantIds[0];
                  const other = getUserById(otherId);
                  if (!other) return null;
                  const active = activeThread?.id === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setActiveDirectThreadId(t.id)}
                      className={`inline-flex shrink-0 items-center gap-2 rounded-full border py-1 pr-3.5 pl-1.5 text-xs font-bold transition-all ${
                        active
                          ? 'border-[#164234] bg-[#164234] text-white shadow-xs'
                          : 'border-[#E2E8E4] bg-[#FAFBF9] text-[#1E292B] hover:border-[#164234]/40'
                      }`}
                    >
                      <Avatar user={other} size="xs" />
                      <span>{other.name}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {!activeThread || !activeDmPartner ? (
            <div className="rounded-2xl border border-dashed border-[#CFD9D3] bg-white p-8 text-center">
              <p className="text-sm font-bold text-[#1E292B]">Your Golf-Only Inbox</p>
              <p className="mt-1 text-xs text-[#5A6B6E]">
                Connect via 18th-Green QR or club directories to message playing partners and
                propose follow-up tee times without sharing personal phone numbers.
              </p>
            </div>
          ) : (
            <section className="overflow-hidden rounded-2xl border border-[#E2E8E4] bg-white shadow-xs">
              {/* Thread Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8E4] bg-[#F7F8F6] px-4 py-3">
                <button
                  type="button"
                  onClick={() => openProfile(activeDmPartner.id)}
                  className="flex items-center gap-2.5 text-left"
                >
                  <Avatar user={activeDmPartner} size="sm" showRoleBadge />
                  <div>
                    <div className="text-xs font-extrabold text-[#1E292B] hover:text-[#164234] hover:underline">
                      {activeDmPartner.name}
                    </div>
                    <div className="font-mono-num text-[11px] text-[#5A6B6E]">
                      GA {formatHandicap(activeDmPartner.handicap)} · TeeBox Connection
                    </div>
                  </div>
                </button>

                <div className="flex flex-wrap items-center gap-1.5">
                  {canViewGolfLink(activeDmPartner) && activeDmPartner.golfLinkNumber && (
                    <button
                      type="button"
                      onClick={() => copyGolfLinkId(activeDmPartner)}
                      className="font-mono-num inline-flex items-center gap-1 rounded-xl border border-[#D4A359]/50 bg-[#FBF6EC] px-2.5 py-1.5 text-[11px] font-bold text-[#8A6021] hover:bg-[#F3E5C5]"
                      title={`Copy ${activeDmPartner.name}'s GolfLink ID for tee-sheet booking`}
                    >
                      <Hash className="h-3 w-3 text-[#D4A359]" />
                      {activeDmPartner.golfLinkNumber}
                      <Copy className="h-3 w-3 text-[#164234]" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setProposeOpen((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#164234] px-3 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-[#1F5947]"
                  >
                    <Flag className="h-3.5 w-3.5 text-[#D4A359]" />
                    Propose a Round
                  </button>
                </div>
              </div>

              {/* Propose a Round Card Builder */}
              {proposeOpen && (
                <form
                  onSubmit={handleSendProposal}
                  className="space-y-3 border-b border-[#E2E8E4] bg-[#FBF6EC]/70 p-4"
                >
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-extrabold text-[#164234]">
                      Propose a Round with {activeDmPartner.name}
                    </h4>
                    <button
                      type="button"
                      onClick={() => setProposeOpen(false)}
                      className="text-[#5A6B6E] hover:text-[#1E292B]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <CanonicalClubPicker
                    selectedClubId={propClubId}
                    selectedCourseId={propCourseId}
                    requireCourse
                    compact
                    label="Club & Course *"
                    onChange={(cId, crId) => {
                      setPropClubId(cId);
                      setPropCourseId(crId ?? '');
                    }}
                  />

                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-[#1E292B]">
                        Date
                      </label>
                      <input
                        type="date"
                        value={propDate}
                        onChange={(e) => setPropDate(e.target.value)}
                        className="font-mono-num w-full rounded-xl border border-[#E2E8E4] bg-white px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-[#1E292B]">
                        Tee Time
                      </label>
                      <input
                        type="text"
                        value={propTime}
                        onChange={(e) => setPropTime(e.target.value)}
                        className="font-mono-num w-full rounded-xl border border-[#E2E8E4] bg-white px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-[#1E292B]">
                        Open Spots
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={4}
                        value={propSpots}
                        onChange={(e) => setPropSpots(Number(e.target.value) || 2)}
                        className="font-mono-num w-full rounded-xl border border-[#E2E8E4] bg-white px-2.5 py-1.5 text-xs"
                      />
                    </div>
                  </div>

                  <input
                    type="text"
                    value={propNotes}
                    onChange={(e) => setPropNotes(e.target.value)}
                    placeholder="Optional note (e.g. walking 9 holes, coffee after)"
                    className="w-full rounded-xl border border-[#E2E8E4] bg-white px-3 py-1.5 text-xs"
                  />

                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setProposeOpen(false)}
                      className="rounded-lg px-3 py-1.5 text-xs font-semibold text-[#5A6B6E]"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={!propClubId || !propCourseId}
                      className="rounded-xl bg-[#164234] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#1F5947] disabled:opacity-45"
                    >
                      Send Tee-Time Invite
                    </button>
                  </div>
                </form>
              )}

              {/* Message Stream */}
              <div className="max-h-96 space-y-3 overflow-y-auto p-4">
                {activeThread.messages.length === 0 ? (
                  <p className="py-6 text-center text-xs text-[#5A6B6E]">
                    Say hello or tap “Propose a Round” to lock in a tee time!
                  </p>
                ) : (
                  activeThread.messages.map((m) => {
                    const isMe = m.senderId === activeUser.id;
                    return (
                      <div
                        key={m.id}
                        className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                            isMe
                              ? 'rounded-br-sm bg-[#164234] text-white'
                              : 'rounded-bl-sm bg-[#F7F8F6] text-[#1E292B]'
                          }`}
                        >
                          <p>{m.text}</p>

                          {/* Interactive Tee-Time Proposal Card */}
                          {m.proposal && (
                            <div className="mt-2.5 rounded-xl border border-[#D4A359]/60 bg-white p-3 text-[#1E292B] shadow-xs">
                              <div className="flex items-center justify-between gap-2">
                                <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-[#9C6D27]">
                                  <Flag className="h-3 w-3 text-[#D4A359]" />
                                  Tee-Time Proposal
                                </span>
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                                    m.proposal.status === 'accepted'
                                      ? 'bg-[#EDF4F1] text-[#164234]'
                                      : m.proposal.status === 'declined'
                                      ? 'bg-red-50 text-red-700'
                                      : 'bg-[#FBF6EC] text-[#8A6021]'
                                  }`}
                                >
                                  {m.proposal.status}
                                </span>
                              </div>
                              <div className="mt-1.5 text-xs font-extrabold text-[#164234]">
                                {formatCourseFullName(state.clubs, m.proposal.courseId)}
                              </div>
                              <div className="font-mono-num mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] font-semibold text-[#5A6B6E]">
                                <span>{formatAuDate(m.proposal.date)}</span>
                                <span>{m.proposal.teeTime}</span>
                                <span>{m.proposal.openSpots} open spots</span>
                              </div>
                              {m.proposal.notes && (
                                <p className="mt-1 text-[11px] text-[#5A6B6E]">
                                  {m.proposal.notes}
                                </p>
                              )}

                              {m.proposal.status === 'pending' && !isMe && (
                                <div className="mt-2.5 flex gap-2">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      respondToProposal(activeThread.id, m.id, 'accepted')
                                    }
                                    className="flex-1 rounded-lg bg-[#164234] py-1.5 text-[11px] font-bold text-white hover:bg-[#1F5947]"
                                  >
                                    Accept Round
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      respondToProposal(activeThread.id, m.id, 'declined')
                                    }
                                    className="flex-1 rounded-lg border border-[#E2E8E4] bg-[#F7F8F6] py-1.5 text-[11px] font-bold text-[#5A6B6E] hover:bg-red-50 hover:text-red-600"
                                  >
                                    Decline
                                  </button>
                                </div>
                              )}
                            </div>
                          )}

                          <div
                            className={`font-mono-num mt-1 text-[10px] ${
                              isMe ? 'text-white/65' : 'text-[#5A6B6E]'
                            }`}
                          >
                            {formatRelativeTime(m.createdAt)}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* DM Input */}
              <form
                onSubmit={handleSendDm}
                className="flex items-center gap-2 border-t border-[#E2E8E4] bg-[#FAFBF9] p-3"
              >
                <input
                  type="text"
                  value={dmInput}
                  onChange={(e) => setDmInput(e.target.value)}
                  placeholder={`Message ${activeDmPartner.name} on TeeBox...`}
                  className="flex-1 rounded-full border border-[#E2E8E4] bg-white px-4 py-2 text-xs focus:border-[#164234] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!dmInput.trim()}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-[#164234] text-white hover:bg-[#1F5947] disabled:opacity-40"
                  aria-label="Send message"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </section>
          )}
        </div>
      )}

      {/* CREATE NEW PLAYING GROUP MODAL */}
      {newGroupOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-[#E2E8E4] bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E2E8E4] bg-[#164234] px-5 py-4 text-white">
              <h3 className="text-sm font-bold">Create Playing Group / Syndicate</h3>
              <button
                type="button"
                onClick={() => setNewGroupOpen(false)}
                className="rounded-lg p-1 text-white/80 hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateGroup} className="space-y-4 p-5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1E292B]">
                  Group Name *
                </label>
                <input
                  type="text"
                  required
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                  placeholder="e.g. Saturday Dawn Patrol"
                  className="w-full rounded-xl border border-[#E2E8E4] px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1E292B]">Tagline</label>
                <input
                  type="text"
                  value={newGroupTagline}
                  onChange={(e) => setNewGroupTagline(e.target.value)}
                  placeholder="e.g. Walking 18 holes before 11am, all handicaps welcome"
                  className="w-full rounded-xl border border-[#E2E8E4] px-3 py-2 text-xs"
                />
              </div>

              <CanonicalClubPicker
                selectedClubId={newGroupClubId}
                requireCourse={false}
                label="Home Club Affiliation (optional — leave blank for cross-course)"
                onChange={(cId) => setNewGroupClubId(cId)}
              />

              <label className="flex items-center gap-2 text-xs font-semibold text-[#1E292B]">
                <input
                  type="checkbox"
                  checked={newGroupNewcomer}
                  onChange={(e) => setNewGroupNewcomer(e.target.checked)}
                  className="h-4 w-4 accent-[#164234]"
                />
                Mark as Newcomer-Friendly Group
              </label>

              {connectedUsers.length > 0 && (
                <GolferMultiPicker
                  candidates={connectedUsers}
                  selectedIds={newGroupMembers}
                  onToggle={(uid) =>
                    setNewGroupMembers((prev) =>
                      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
                    )
                  }
                  label="Invite Connections"
                  placeholder="Search connections by name or club..."
                />
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setNewGroupOpen(false)}
                  className="rounded-xl border border-[#E2E8E4] px-4 py-2 text-xs font-semibold text-[#5A6B6E]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#164234] px-4 py-2 text-xs font-bold text-white"
                >
                  Create Group
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CREATE NEW WEEKLY ROLL-CALL MODAL */}
      {newRcOpen && selectedGroup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-[#E2E8E4] bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E2E8E4] bg-[#164234] px-5 py-4 text-white">
              <div>
                <h3 className="text-sm font-bold">Post Weekly Roll-Call Card</h3>
                <p className="text-[11px] text-white/80">{selectedGroup.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setNewRcOpen(false)}
                className="rounded-lg p-1 text-white/80 hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateRollCall} className="space-y-4 p-5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1E292B]">
                  Roll-Call Title
                </label>
                <input
                  type="text"
                  required
                  value={rcTitle}
                  onChange={(e) => setRcTitle(e.target.value)}
                  className="w-full rounded-xl border border-[#E2E8E4] px-3 py-2 text-sm"
                />
              </div>

              <CanonicalClubPicker
                selectedClubId={rcClubId}
                selectedCourseId={rcCourseId}
                requireCourse
                label="Club & Course *"
                onChange={(cId, crId) => {
                  setRcClubId(cId);
                  setRcCourseId(crId ?? '');
                }}
              />

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-[#1E292B]">
                    Date
                  </label>
                  <input
                    type="date"
                    value={rcDate}
                    onChange={(e) => setRcDate(e.target.value)}
                    className="font-mono-num w-full rounded-xl border border-[#E2E8E4] px-2.5 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-[#1E292B]">
                    Tee Time
                  </label>
                  <input
                    type="text"
                    value={rcTime}
                    onChange={(e) => setRcTime(e.target.value)}
                    className="font-mono-num w-full rounded-xl border border-[#E2E8E4] px-2.5 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-[#1E292B]">
                    Max Spots
                  </label>
                  <input
                    type="number"
                    min={2}
                    max={16}
                    value={rcSpots}
                    onChange={(e) => setRcSpots(Number(e.target.value) || 4)}
                    className="font-mono-num w-full rounded-xl border border-[#E2E8E4] px-2.5 py-2 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1E292B]">
                  Notes (optional)
                </label>
                <input
                  type="text"
                  value={rcNotes}
                  onChange={(e) => setRcNotes(e.target.value)}
                  className="w-full rounded-xl border border-[#E2E8E4] px-3 py-2 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setNewRcOpen(false)}
                  className="rounded-xl border border-[#E2E8E4] px-4 py-2 text-xs font-semibold text-[#5A6B6E]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!rcClubId || !rcCourseId}
                  className="rounded-xl bg-[#164234] px-4 py-2 text-xs font-bold text-white disabled:opacity-45"
                >
                  Publish Roll-Call
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
