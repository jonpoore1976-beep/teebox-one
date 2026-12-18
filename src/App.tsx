import React, { useMemo } from 'react';
import {
  Award,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Compass,
  Flag,
  MessageSquare,
  QrCode,
  Settings,
  ShieldCheck,
  User,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { Avatar, RoleBadge } from './components/Avatar';
import { formatHandicap } from './components/formatTime';
import { InstallAppBanner } from './components/InstallAppBanner';
import { findClubById } from './data/victorianClubs';
import { AuthGate } from './features/auth/AuthGate';
import { QrConnectTab } from './features/connect/QrConnectTab';
import { ClubhouseFeed } from './features/feed/ClubhouseFeed';
import { GroupsAndChatTab } from './features/groups/GroupsAndChatTab';
import { LivingGolfResume } from './features/resume/LivingGolfResume';
import { SettingsDrawer } from './features/settings/SettingsDrawer';
import { TeeBoxProvider, useTeeBox } from './store/TeeBoxContext';
import type { MainTab, RoleMode } from './types/teebox';

const NAV_TABS: { id: MainTab; label: string; shortLabel: string; icon: React.ReactNode }[] = [
  { id: 'clubhouse', label: 'Clubhouse', shortLabel: 'Clubhouse', icon: <Compass className="h-5 w-5" /> },
  { id: 'resume', label: 'My Resume', shortLabel: 'My Resume', icon: <User className="h-5 w-5" /> },
  { id: 'connect', label: 'QR Connect', shortLabel: 'QR Connect', icon: <QrCode className="h-5 w-5" /> },
  { id: 'groups', label: 'Groups & Chat', shortLabel: 'Groups', icon: <Users className="h-5 w-5" /> },
];

const ROLE_OPTIONS: {
  role: RoleMode;
  label: string;
  sublabel: string;
  tier: string;
}[] = [
  { role: 'golfer', label: 'Golfer', sublabel: 'Sam Mercer', tier: 'Free Core' },
  { role: 'coach', label: 'Coach Pro', sublabel: 'Marcus Vance, PGA', tier: 'Coach Pro' },
  { role: 'club_manager', label: 'Club Manager', sublabel: 'Claire Henderson', tier: 'Club Hub' },
];

const TeeBoxShell: React.FC = () => {
  const {
    appMode,
    authPhase,
    authEmail,
    authUserId,
    pendingQrHandle,
    enterSandboxMode,
    exitSandboxToLive,
    refreshLiveState,
    signOut,
    state,
    activeUser,
    activeTab,
    setActiveTab,
    selectedProfileId,
    setSelectedProfileId,
    setSettingsOpen,
    toast,
    getUserById,
    openProfile,
    openClubHub,
    connectWithUser,
    cancelConnectionRequest,
    respondToConnectionRequest,
    getConnectionStatus,
    getSecondDegreeSuggestions,
    switchRole,
    setConnectSubTab,
  } = useTeeBox();

  const homeClub = findClubById(state.clubs, activeUser.homeClubId);
  const inspectedProfile = selectedProfileId ? getUserById(selectedProfileId) : undefined;

  const verifiedHubs = useMemo(
    () => state.clubs.filter((c) => c.verified),
    [state.clubs]
  );

  const incomingConnectionRequests = useMemo(
    () =>
      state.connectionRequests.filter(
        (r) => r.status === 'pending' && r.toUserId === activeUser.id
      ),
    [state.connectionRequests, activeUser.id]
  );

  const secondDegreeSuggestions = useMemo(
    () => getSecondDegreeSuggestions().slice(0, 4),
    [getSecondDegreeSuggestions]
  );

  const pendingApprovalsCount = useMemo(
    () => state.pendingVerifications.filter((r) => r.status === 'pending').length,
    [state.pendingVerifications]
  );

  const pendingReciprocalForSandhurst = useMemo(
    () =>
      state.reciprocalRequests.filter(
        (r) => r.hostClubId === 'sandhurst-club' && r.status === 'pending'
      ).length,
    [state.reciprocalRequests]
  );

  const totalClubManagerPending = pendingApprovalsCount + pendingReciprocalForSandhurst;

  const handleNavClick = (tab: MainTab) => {
    setSelectedProfileId(null);
    setActiveTab(tab);
  };

  React.useEffect(() => {
    if (authPhase === 'ready' && pendingQrHandle) {
      setSelectedProfileId(null);
      setConnectSubTab('qr');
      setActiveTab('connect');
    }
  }, [authPhase, pendingQrHandle, setActiveTab, setConnectSubTab, setSelectedProfileId]);

  if (appMode === 'live' && authPhase === 'loading') {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#F7F8F6] text-sm font-bold text-[#164234]">
        Loading TeeBox Clubhouse...
      </div>
    );
  }

  if (appMode === 'live' && (authPhase === 'signin' || authPhase === 'onboarding')) {
    return (
      <AuthGate
        mode={authPhase}
        signedInEmail={authEmail}
        signedInUserId={authUserId}
        pendingQrHandle={pendingQrHandle}
        availableClubs={state.clubs}
        onEnterSandbox={enterSandboxMode}
        onOnboardingComplete={refreshLiveState}
        onSignOut={signOut}
      />
    );
  }

  return (
    <div className="min-h-dvh bg-[#F7F8F6] pb-16 lg:pb-10">
      {/* TOP UTILITY BAR: DEMO SANDBOX ROLE SWITCHER (Hidden in Live Production Mode) */}
      {appMode === 'sandbox' && (
        <div className="bg-[#0F2E24] text-white">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-3 py-1.5 sm:px-6">
            <div className="flex items-center gap-2 text-[11px]">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#D4A359]/20 px-2 py-0.5 font-bold text-[#F2D399] ring-1 ring-[#D4A359]/40">
                DEMO SANDBOX
              </span>
              <span className="hidden text-white/75 sm:inline">Switch perspective:</span>
            </div>

            <div className="flex flex-1 flex-wrap items-center justify-end gap-1 sm:flex-initial">
              {ROLE_OPTIONS.map((opt) => {
                const active = state.activeRole === opt.role;
                return (
                  <button
                    key={opt.role}
                    type="button"
                    onClick={() => switchRole(opt.role)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-bold transition-all ${
                      active
                        ? 'bg-[#D4A359] text-[#0F2E24] shadow-xs'
                        : 'bg-white/10 text-white/85 hover:bg-white/20'
                    }`}
                  >
                    <span>{opt.label}</span>
                    <span className="hidden opacity-80 md:inline">· {opt.sublabel}</span>
                    {opt.role === 'club_manager' && totalClubManagerPending > 0 && (
                      <span className="font-mono-num rounded-full bg-[#164234] px-1.5 py-0.2 text-[10px] text-[#F2D399]">
                        {totalClubManagerPending}
                      </span>
                    )}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={exitSandboxToLive}
                className="ml-1 rounded-lg border border-white/20 px-2 py-1 text-[11px] font-semibold text-white/85 hover:bg-white/15"
                title="Switch to Live Account Sign-In"
              >
                Live Sign-In
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MAIN STICKY HEADER */}
      <header className="sticky top-0 z-30 border-b border-[#E2E8E4] bg-white/95 pt-[env(safe-area-inset-top)] backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-3 py-2.5 sm:px-6">
          {/* Brand Logo */}
          <button
            type="button"
            onClick={() => handleNavClick('clubhouse')}
            className="flex items-center gap-2.5 text-left focus:outline-none"
          >
            <img
              src="/icon.svg"
              alt="TeeBox"
              className="h-9 w-9 rounded-xl shadow-xs"
            />
            <div className="leading-tight">
              <div className="flex items-center gap-1.5">
                <span className="text-base font-extrabold tracking-tight text-[#164234]">
                  TeeBox
                </span>
                <span className="hidden rounded-md bg-[#EDF4F1] px-1.5 py-0.5 text-[10px] font-bold text-[#164234] sm:inline">
                  Golf Network
                </span>
              </div>
              <p className="text-[11px] font-medium text-[#5A6B6E]">
                Your Virtual Clubhouse
              </p>
            </div>
          </button>

          {/* Desktop Navigation Tabs */}
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary Navigation">
            {NAV_TABS.map((tab) => {
              const active = activeTab === tab.id && !selectedProfileId;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleNavClick(tab.id)}
                  className={`relative flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-colors ${
                    active
                      ? 'bg-[#EDF4F1] text-[#164234]'
                      : 'text-[#5A6B6E] hover:bg-[#F7F8F6] hover:text-[#164234]'
                  }`}
                >
                  <span className={active ? 'text-[#D4A359]' : ''}>{tab.icon}</span>
                  <span>{tab.label}</span>
                  {tab.id === 'connect' && incomingConnectionRequests.length > 0 && (
                    <span className="font-mono-num rounded-full bg-[#D4A359] px-1.5 py-0.2 text-[10px] font-extrabold text-[#164234]">
                      {incomingConnectionRequests.length}
                    </span>
                  )}
                  {active && (
                    <span className="absolute right-3 -bottom-2.5 left-3 h-0.5 rounded-full bg-[#D4A359]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Utility Actions */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setSelectedProfileId(null);
                setActiveTab('connect');
                setConnectSubTab('qr');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#EDF4F1] px-2.5 py-1.5 text-xs font-bold text-[#164234] hover:bg-[#DFECE6] lg:hidden"
              title="Open 18th-Green QR Card"
            >
              <QrCode className="h-4 w-4 text-[#D4A359]" />
              <span className="hidden sm:inline">My QR</span>
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8E4] bg-white px-2.5 py-1.5 text-xs font-bold text-[#1E292B] hover:border-[#164234]/40 hover:bg-[#F7F8F6]"
              title="Settings, Bulk Club Importer & Demo Controls"
            >
              <Settings className="h-4 w-4 text-[#164234]" />
              <span className="hidden sm:inline">Data & Settings</span>
            </button>
          </div>
        </div>

        {/* MOBILE STICKY 4-TAB NAVIGATION BAR (Sits cleanly below brand header on phones) */}
        <nav
          aria-label="Mobile Navigation"
          className="border-t border-[#F0F3F1] bg-white px-2 py-1.5 lg:hidden"
        >
          <div className="mx-auto grid max-w-md grid-cols-4 gap-1">
            {NAV_TABS.map((tab) => {
              const active = activeTab === tab.id && !selectedProfileId;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleNavClick(tab.id)}
                  className={`relative flex flex-col items-center justify-center rounded-xl py-1.5 text-[11px] font-bold transition-colors ${
                    active ? 'bg-[#EDF4F1] text-[#164234]' : 'text-[#5A6B6E]'
                  }`}
                >
                  {active && (
                    <span className="absolute bottom-0 h-0.5 w-8 rounded-full bg-[#D4A359]" />
                  )}
                  <span className={`relative ${active ? 'text-[#164234]' : 'text-[#5A6B6E]'}`}>
                    {tab.id === 'groups' ? <MessageSquare className="h-4.5 w-4.5" /> : tab.icon}
                    {tab.id === 'connect' && incomingConnectionRequests.length > 0 && (
                      <span className="font-mono-num absolute -top-1 -right-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#D4A359] px-1 text-[9px] font-extrabold text-[#164234]">
                        {incomingConnectionRequests.length}
                      </span>
                    )}
                  </span>
                  <span className="mt-0.5 truncate">{tab.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </header>

      {/* Mobile Add-to-Home-Screen Prompt (Auto-hides once installed) */}
      <InstallAppBanner />

      {/* 3-COLUMN LINKEDIN-STYLE RESPONSIVE WORKSPACE */}
      <main className="mx-auto grid max-w-7xl grid-cols-1 gap-5 px-3 pt-4 sm:px-6 lg:grid-cols-12">
        {/* LEFT COLUMN (Desktop): Mini Golf Resume Card */}
        <aside className="hidden space-y-4 lg:col-span-3 lg:block">
          <div className="sticky top-20 space-y-4">
            <section className="overflow-hidden rounded-2xl border border-[#E2E8E4] bg-white shadow-xs">
              <div className="h-16 bg-gradient-to-r from-[#0F2E24] via-[#164234] to-[#235946]" />
              <div className="px-4 pb-4">
                <div className="-mt-8 flex items-end justify-between">
                  <button type="button" onClick={() => handleNavClick('resume')}>
                    <Avatar user={activeUser} size="lg" showRoleBadge />
                  </button>
                  {activeUser.handicap !== null && (
                    <span className="font-mono-num rounded-lg bg-[#EDF4F1] px-2.5 py-1 text-xs font-extrabold text-[#164234] ring-1 ring-[#164234]/15">
                      GA {formatHandicap(activeUser.handicap)}
                    </span>
                  )}
                </div>

                <div className="mt-2.5">
                  <button
                    type="button"
                    onClick={() => handleNavClick('resume')}
                    className="text-left text-sm font-extrabold text-[#1E292B] hover:text-[#164234] hover:underline"
                  >
                    {activeUser.name}
                  </button>
                  <div className="mt-1">
                    <RoleBadge user={activeUser} />
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#5A6B6E]">
                    {activeUser.headline}
                  </p>
                </div>

                {homeClub && (
                  <button
                    type="button"
                    onClick={() => openClubHub(homeClub.id)}
                    className="mt-3 flex w-full items-center justify-between rounded-xl bg-[#F7F8F6] px-3 py-2 text-left text-xs transition-colors hover:bg-[#EDF4F1]"
                  >
                    <span className="inline-flex min-w-0 items-center gap-1.5 font-bold text-[#164234]">
                      <Building2 className="h-3.5 w-3.5 shrink-0 text-[#D4A359]" />
                      <span className="truncate">{homeClub.name}</span>
                    </span>
                    {homeClub.verified && (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#164234]" />
                    )}
                  </button>
                )}

                <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[#F0F3F1] pt-3 text-center">
                  <button
                    type="button"
                    onClick={() => handleNavClick('resume')}
                    className="rounded-xl bg-[#FAFBF9] p-2 hover:bg-[#EDF4F1]"
                  >
                    <div className="font-mono-num text-sm font-extrabold text-[#164234]">
                      {activeUser.coursesPlayed.length}
                    </div>
                    <div className="text-[10px] font-semibold text-[#5A6B6E]">VIC Courses</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setConnectSubTab('qr');
                      handleNavClick('connect');
                    }}
                    className="rounded-xl bg-[#FAFBF9] p-2 hover:bg-[#EDF4F1]"
                  >
                    <div className="font-mono-num text-sm font-extrabold text-[#164234]">
                      {activeUser.connections.length}
                    </div>
                    <div className="text-[10px] font-semibold text-[#5A6B6E]">Connections</div>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setConnectSubTab('qr');
                    handleNavClick('connect');
                  }}
                  className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#164234] py-2 text-xs font-bold text-white hover:bg-[#1F5947]"
                >
                  <QrCode className="h-3.5 w-3.5 text-[#D4A359]" />
                  Show 18th-Green QR Card
                </button>
              </div>
            </section>

            {/* Quick Club Manager Console Shortcut when in Club Manager Role */}
            {activeUser.role === 'club_manager' && activeUser.managedClubId && (
              <section className="rounded-2xl border border-[#D4A359]/60 bg-[#FBF6EC] p-4 shadow-xs">
                <div className="flex items-center gap-2 text-xs font-extrabold text-[#164234]">
                  <ShieldCheck className="h-4 w-4 text-[#D4A359]" />
                  Club Manager Console
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-[#7A5622]">
                  Review <strong>{pendingReciprocalForSandhurst} reciprocal tee-time</strong> &{' '}
                  <strong>{pendingApprovalsCount} member verification</strong> requests for
                  Sandhurst Club.
                </p>
                <button
                  type="button"
                  onClick={() => openClubHub(activeUser.managedClubId!)}
                  className="mt-2.5 w-full rounded-xl bg-[#164234] py-2 text-xs font-bold text-white hover:bg-[#1F5947]"
                >
                  Open Sandhurst Hub Admin
                </button>
              </section>
            )}
          </div>
        </aside>

        {/* CENTER COLUMN: Primary Interactive Experience */}
        <section className="lg:col-span-6">
          {inspectedProfile ? (
            <LivingGolfResume
              profileUser={inspectedProfile}
              onBack={() => setSelectedProfileId(null)}
            />
          ) : (
            <>
              {activeTab === 'clubhouse' && <ClubhouseFeed />}
              {activeTab === 'resume' && <LivingGolfResume />}
              {activeTab === 'connect' && <QrConnectTab />}
              {activeTab === 'groups' && <GroupsAndChatTab />}
            </>
          )}
        </section>

        {/* RIGHT COLUMN (Desktop): Victorian Club Directory & Suggested Playing Partners */}
        <aside className="hidden space-y-4 lg:col-span-3 lg:block">
          <div className="sticky top-20 space-y-4">
            {/* Verified Victorian Club Hubs */}
            <section className="rounded-2xl border border-[#E2E8E4] bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-1.5 text-xs font-extrabold text-[#1E292B]">
                  <ShieldCheck className="h-4 w-4 text-[#D4A359]" />
                  Victorian Club Hubs
                </h3>
                <span className="font-mono-num text-[11px] font-bold text-[#164234]">
                  {state.clubs.length} VIC
                </span>
              </div>

              <div className="mt-3 space-y-2">
                {verifiedHubs.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-[#CFD9D3] bg-[#FAFBF9] p-3 text-xs text-[#5A6B6E]">
                    No Victorian clubs have claimed their Verified Club Hub yet. Browse all{' '}
                    {state.clubs.length} clubs below!
                  </p>
                ) : (
                  verifiedHubs.map((club) => (
                    <button
                      key={club.id}
                      type="button"
                      onClick={() => openClubHub(club.id)}
                      className="flex w-full items-center justify-between gap-2 rounded-xl border border-[#D4A359]/45 bg-[#FBF6EC]/50 p-2.5 text-left transition-colors hover:border-[#164234] hover:bg-[#EDF4F1]/60"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-xs font-extrabold text-[#164234]">
                          {club.name}
                        </div>
                        <div className="truncate text-[11px] text-[#5A6B6E]">
                          {club.suburb} · {club.courses.length} layout
                          {club.courses.length > 1 ? 's' : ''}
                        </div>
                      </div>
                      <ShieldCheck className="h-4 w-4 shrink-0 text-[#D4A359]" />
                    </button>
                  ))
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  setSelectedProfileId(null);
                  setConnectSubTab('directory');
                  setActiveTab('connect');
                }}
                className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#E2E8E4] bg-[#F7F8F6] py-2 text-xs font-bold text-[#164234] hover:bg-[#EDF4F1]"
              >
                <Flag className="h-3.5 w-3.5 text-[#D4A359]" />
                Browse All {state.clubs.length} Victorian Clubs
              </button>
            </section>

            {/* Pending Incoming Connection Requests Alert (Right Column) */}
            {incomingConnectionRequests.length > 0 && (
              <section className="rounded-2xl border border-[#D4A359]/60 bg-[#FBF6EC]/75 p-4 shadow-xs">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="flex items-center gap-1.5 text-xs font-extrabold text-[#164234]">
                    <UserCheck className="h-4 w-4 text-[#D4A359]" />
                    Connection Requests
                  </h3>
                  <span className="font-mono-num rounded-full bg-[#164234] px-2 py-0.5 text-[10px] font-bold text-[#D4A359]">
                    {incomingConnectionRequests.length}
                  </span>
                </div>

                <div className="mt-2.5 space-y-2">
                  {incomingConnectionRequests.slice(0, 2).map((req) => {
                    const sender = getUserById(req.fromUserId);
                    if (!sender) return null;
                    return (
                      <div
                        key={req.id}
                        className="rounded-xl border border-[#E2E8E4] bg-white p-2.5"
                      >
                        <button
                          type="button"
                          onClick={() => openProfile(sender.id)}
                          className="flex items-center gap-2 text-left"
                        >
                          <Avatar user={sender} size="xs" showRoleBadge />
                          <div className="min-w-0">
                            <div className="truncate text-xs font-bold text-[#1E292B] hover:text-[#164234] hover:underline">
                              {sender.name}
                            </div>
                            <div className="font-mono-num text-[10px] text-[#5A6B6E]">
                              GA {formatHandicap(sender.handicap)}
                            </div>
                          </div>
                        </button>
                        <div className="mt-2 flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => respondToConnectionRequest(req.id, 'accepted')}
                            className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-[#164234] py-1 text-[11px] font-bold text-white hover:bg-[#1F5947]"
                          >
                            <Check className="h-3 w-3 text-[#D4A359]" />
                            Accept
                          </button>
                          <button
                            type="button"
                            onClick={() => respondToConnectionRequest(req.id, 'ignored')}
                            className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-[#E2E8E4] bg-[#F7F8F6] py-1 text-[11px] font-semibold text-[#5A6B6E] hover:bg-white"
                          >
                            <X className="h-3 w-3" />
                            Ignore
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedProfileId(null);
                    setConnectSubTab('qr');
                    setActiveTab('connect');
                  }}
                  className="mt-2.5 w-full text-center text-[11px] font-bold text-[#164234] hover:underline"
                >
                  Review all requests →
                </button>
              </section>
            )}

            {/* 2nd-Degree Suggested Playing Partners (Connections of Your Connections) */}
            <section className="rounded-2xl border border-[#E2E8E4] bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <h3 className="flex items-center gap-1.5 text-xs font-extrabold text-[#1E292B]">
                  <Award className="h-4 w-4 text-[#D4A359]" />
                  2nd-Degree Suggestions
                </h3>
                <span className="rounded bg-[#EDF4F1] px-1.5 py-0.5 text-[10px] font-bold text-[#164234]">
                  Via Mutuals
                </span>
              </div>

              {secondDegreeSuggestions.length === 0 ? (
                <p className="mt-2.5 text-xs text-[#5A6B6E]">
                  Grow your 1st-degree connections to discover golfers connected through your
                  playing partners!
                </p>
              ) : (
                <div className="mt-3 space-y-2.5">
                  {secondDegreeSuggestions.map(({ user: u, mutualConnections }) => {
                    const c = findClubById(state.clubs, u.homeClubId);
                    const relStatus = getConnectionStatus(u.id);
                    return (
                      <div
                        key={u.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-[#E2E8E4] bg-[#FAFBF9] p-2.5"
                      >
                        <button
                          type="button"
                          onClick={() => openProfile(u.id)}
                          className="flex min-w-0 items-center gap-2 text-left"
                        >
                          <Avatar user={u} size="sm" showRoleBadge />
                          <div className="min-w-0">
                            <div className="truncate text-xs font-bold text-[#1E292B] hover:text-[#164234] hover:underline">
                              {u.name}
                            </div>
                            <div className="truncate text-[10px] text-[#5A6B6E]">
                              GA {formatHandicap(u.handicap)} · {c?.name ?? 'VIC'}
                            </div>
                            <div className="truncate text-[10px] font-semibold text-[#8A6021]">
                              Via {mutualConnections.slice(0, 2).map((m) => m.name.split(' ')[0]).join(' & ')}
                            </div>
                          </div>
                        </button>
                        {relStatus === 'outgoing_pending' ? (
                          <button
                            type="button"
                            onClick={() => cancelConnectionRequest(u.id)}
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#FBF6EC] text-[#8A6021] ring-1 ring-[#D4A359]/40"
                            title="Request sent — click to withdraw"
                          >
                            <Clock className="h-3.5 w-3.5" />
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => connectWithUser(u.id)}
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#EDF4F1] text-[#164234] hover:bg-[#164234] hover:text-white"
                            title={`Request connection with ${u.name}`}
                          >
                            <UserPlus className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        </aside>
      </main>

      {/* Settings Drawer */}
      <SettingsDrawer />

      {/* Live Feedback Toast */}
      {toast && (
        <div
          role="status"
          className="fixed right-3 bottom-6 left-3 z-50 flex justify-center pointer-events-none"
        >
          <div
            className={`pointer-events-auto flex max-w-md items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold shadow-xl ring-1 ${
              toast.tone === 'gold'
                ? 'bg-[#164234] text-[#F2D399] ring-[#D4A359]/60'
                : toast.tone === 'info'
                ? 'bg-[#1E292B] text-white ring-white/15'
                : 'bg-[#164234] text-white ring-[#D4A359]/40'
            }`}
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#D4A359]" />
            <span className="leading-snug">{toast.text}</span>
          </div>
        </div>
      )}
    </div>
  );
};

export function App() {
  return (
    <TeeBoxProvider>
      <TeeBoxShell />
    </TeeBoxProvider>
  );
}

export default App;
