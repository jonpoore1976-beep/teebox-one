import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  Hash,
  KeyRound,
  Lock,
  Mail,
  Play,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { SEEDED_VICTORIAN_CLUBS } from '../../data/victorianClubs';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import type { Club, GolfLinkVisibility } from '../../types/teebox';

interface AuthGateProps {
  mode: 'signin' | 'onboarding';
  signedInEmail?: string;
  signedInUserId?: string;
  pendingQrHandle?: string | null;
  availableClubs?: Club[];
  onEnterSandbox: () => void;
  onOnboardingComplete: () => Promise<void>;
  onSignOut?: () => Promise<void>;
}

export const AuthGate: React.FC<AuthGateProps> = ({
  mode,
  signedInEmail,
  signedInUserId,
  pendingQrHandle,
  availableClubs,
  onEnterSandbox,
  onOnboardingComplete,
  onSignOut,
}) => {
  const clubs = availableClubs && availableClubs.length > 0 ? availableClubs : SEEDED_VICTORIAN_CLUBS;

  // Email 6-Digit OTP state
  const [email, setEmail] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  // Onboarding state
  const [fullName, setFullName] = useState('');
  const [handle, setHandle] = useState('');
  const [clubQuery, setClubQuery] = useState('');
  const [homeClubId, setHomeClubId] = useState('');
  const [clubListOpen, setClubListOpen] = useState(false);
  const [handicap, setHandicap] = useState('');
  const [golfLinkNumber, setGolfLinkNumber] = useState('');
  const [golfLinkVisibility, setGolfLinkVisibility] = useState<GolfLinkVisibility>('groups');
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const selectedHomeClub = useMemo(
    () => clubs.find((c) => c.id === homeClubId),
    [clubs, homeClubId]
  );

  const filteredClubs = useMemo(() => {
    const q = clubQuery.trim().toLowerCase();
    if (!q) return clubs.slice(0, 30);
    return clubs
      .filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.suburb.toLowerCase().includes(q) ||
          c.region.toLowerCase().includes(q)
      )
      .slice(0, 30);
  }, [clubs, clubQuery]);

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !email.trim()) return;
    setBusy(true);
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim().toLowerCase(),
        options: {
          shouldCreateUser: true,
        },
      });
      if (error) throw error;
      setOtpSent(true);
      setInfoMsg(`We sent a one-time login code to ${email.trim().toLowerCase()}.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not send login code.');
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !email.trim() || !otpCode.trim()) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const { error } = await supabase.auth.verifyOtp({
        email: email.trim().toLowerCase(),
        token: otpCode.trim(),
        type: 'email',
      });
      if (error) throw error;
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Invalid or expired login code.');
    } finally {
      setBusy(false);
    }
  };

  const handleCompleteOnboarding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !signedInUserId || !fullName.trim() || !acceptedTerms) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const cleanHandle = (
        handle.trim() ||
        fullName
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '')
      )
        .toLowerCase()
        .replace(/[^a-z0-9._-]/g, '')
        .slice(0, 24);

      const finalHandle = cleanHandle.length >= 3 ? cleanHandle : `golfer${Date.now().toString().slice(-4)}`;

      const parts = fullName.trim().split(/\s+/);
      const initials =
        parts.length >= 2
          ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
          : fullName.trim().slice(0, 2).toUpperCase();

      const parsedHcp = handicap.trim() === '' ? null : Number(handicap);

      const { error: profileErr } = await supabase.from('profiles').upsert({
        id: signedInUserId,
        handle: finalHandle,
        name: fullName.trim(),
        avatar_initials: initials,
        avatar_bg: '#164234',
        headline: 'Victorian golfer on TeeBox',
        handicap: parsedHcp !== null && !Number.isNaN(parsedHcp) ? parsedHcp : null,
        home_club_id: homeClubId || null,
        verified_member: false,
        privacy_level: 'Open to Connect',
        playing_preferences: ['Walker', 'Ready Golf / Fast Pace'],
        terms_accepted_at: new Date().toISOString(),
      });
      if (profileErr) throw profileErr;

      if (homeClubId) {
        await supabase.from('club_memberships').insert({
          user_id: signedInUserId,
          club_id: homeClubId,
          start_year: new Date().getFullYear(),
          is_home_club: true,
          verified: false,
        });
      }

      const cleanGl = golfLinkNumber.replace(/\D/g, '');
      await supabase.from('profile_golflink').upsert({
        user_id: signedInUserId,
        golf_link_number: cleanGl.length >= 8 ? cleanGl : null,
        visibility: golfLinkVisibility,
      });

      await onOnboardingComplete();
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Could not save your profile. Try a different @handle.'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-[#F7F8F6] px-4 py-8">
      <div className="w-full max-w-md space-y-4">
        {/* Brand Header */}
        <div className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#164234] shadow-md ring-2 ring-[#D4A359]/40">
            <img src="/icon.svg" alt="TeeBox" className="h-11 w-11 rounded-xl" />
          </div>
          <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-[#164234]">
            TeeBox
          </h1>
          <p className="text-sm font-semibold text-[#5A6B6E]">
            Your Virtual Clubhouse · <span className="text-[#164234]">teebox.one</span>
          </p>
          {pendingQrHandle && (
            <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#D4A359]/60 bg-[#FBF6EC] px-3.5 py-1.5 text-xs font-bold text-[#164234]">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#D4A359]" />
              18th-Green QR scanned for @{pendingQrHandle} — sign in to connect!
            </div>
          )}
        </div>

        {/* SIGN-IN CARD */}
        {mode === 'signin' && (
          <div className="overflow-hidden rounded-2xl border border-[#E2E8E4] bg-white shadow-sm">
            <div className="bg-gradient-to-r from-[#0F2E24] via-[#164234] to-[#235946] px-5 py-4 text-white">
              <div className="flex items-center gap-2 text-xs font-bold text-[#F2D399]">
                <ShieldCheck className="h-4 w-4 text-[#D4A359]" />
                Passwordless Sign-In · Australian Data Residency
              </div>
              <p className="mt-1 text-xs text-white/85">
                Sign in with a one-time email code—zero passwords, zero phone numbers shared.
              </p>
            </div>

            <div className="space-y-4 p-5">
              {!isSupabaseConfigured ? (
                <div className="space-y-3 rounded-xl border border-[#D4A359]/50 bg-[#FBF6EC] p-4 text-xs">
                  <div className="font-extrabold text-[#164234]">
                    Supabase Environment Not Connected Yet
                  </div>
                  <p className="leading-relaxed text-[#7A5622]">
                    Add <code className="font-mono-num font-bold">VITE_SUPABASE_URL</code> and{' '}
                    <code className="font-mono-num font-bold">VITE_SUPABASE_PUBLISHABLE_KEY</code>{' '}
                    to <code className="font-mono-num font-bold">.env.local</code> (or Netlify env
                    vars) to activate live accounts—or launch the full Interactive Demo Sandbox
                    below right now.
                  </p>
                </div>
              ) : !otpSent ? (
                <form onSubmit={handleSendOtp} className="space-y-3">
                  <div>
                    <label className="mb-1 flex items-center gap-1.5 text-xs font-bold text-[#1E292B]">
                      <Mail className="h-3.5 w-3.5 text-[#164234]" />
                      Email Address
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com.au"
                      className="w-full rounded-xl border border-[#E2E8E4] px-3.5 py-2.5 text-sm focus:border-[#164234] focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={busy || !email.trim()}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#164234] py-2.5 text-xs font-bold text-white shadow-xs hover:bg-[#1F5947] disabled:opacity-50"
                  >
                    {busy ? 'Sending Login Code...' : 'Send Login Code'}
                    <ArrowRight className="h-4 w-4 text-[#D4A359]" />
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyOtp} className="space-y-3">
                  <div>
                    <label className="mb-1 flex items-center gap-1.5 text-xs font-bold text-[#1E292B]">
                      <KeyRound className="h-3.5 w-3.5 text-[#D4A359]" />
                      Enter Login Code Sent to {email}
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      required
                      maxLength={10}
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/\s+/g, ''))}
                      placeholder="Enter code"
                      className="font-mono-num w-full rounded-xl border border-[#E2E8E4] px-3.5 py-2.5 text-center text-lg font-bold tracking-[0.22em] focus:border-[#164234] focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={busy || otpCode.trim().length < 6}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#164234] py-2.5 text-xs font-bold text-white shadow-xs hover:bg-[#1F5947] disabled:opacity-50"
                  >
                    {busy ? 'Verifying...' : 'Verify & Enter Clubhouse'}
                    <CheckCircle2 className="h-4 w-4 text-[#D4A359]" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOtpSent(false);
                      setOtpCode('');
                      setErrorMsg(null);
                    }}
                    className="w-full text-center text-xs font-semibold text-[#5A6B6E] hover:text-[#164234]"
                  >
                    Use a different email address
                  </button>
                </form>
              )}

              {infoMsg && (
                <p className="rounded-xl bg-[#EDF4F1] px-3 py-2 text-xs font-semibold text-[#164234]">
                  {infoMsg}
                </p>
              )}
              {errorMsg && (
                <p className="rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
                  {errorMsg}
                </p>
              )}

              {/* Interactive Demo Sandbox Launcher */}
              <div className="border-t border-[#F0F3F1] pt-4">
                <button
                  type="button"
                  onClick={onEnterSandbox}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#D4A359]/60 bg-[#FBF6EC] py-2.5 text-xs font-extrabold text-[#164234] transition-colors hover:bg-[#F4E6C6]"
                >
                  <Play className="h-3.5 w-3.5 fill-[#164234]" />
                  Explore Interactive Demo Sandbox
                </button>
                <p className="mt-1.5 text-center text-[11px] text-[#5A6B6E]">
                  Test Golfer, Coach Pro & Club Manager views with 100 seeded Victorian clubs.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* NEW GOLFER ONBOARDING WIZARD */}
        {mode === 'onboarding' && (
          <div className="overflow-hidden rounded-2xl border border-[#E2E8E4] bg-white shadow-sm">
            <div className="bg-gradient-to-r from-[#0F2E24] via-[#164234] to-[#235946] px-5 py-4 text-white">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#F2D399]">
                  <Sparkles className="h-4 w-4 text-[#D4A359]" />
                  Create Your Living Golf Resume
                </span>
                {onSignOut && (
                  <button
                    type="button"
                    onClick={onSignOut}
                    className="text-[11px] text-white/75 underline hover:text-white"
                  >
                    Sign out
                  </button>
                )}
              </div>
              <p className="mt-1 text-xs text-white/85">
                Signed in as {signedInEmail}. Pick your Victorian home club—takes 30 seconds.
              </p>
            </div>

            <form onSubmit={handleCompleteOnboarding} className="space-y-3.5 p-5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#1E292B]">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      if (!handle) {
                        setHandle(
                          e.target.value
                            .toLowerCase()
                            .replace(/[^a-z0-9]+/g, '')
                            .slice(0, 20)
                        );
                      }
                    }}
                    placeholder="Your full name"
                    className="w-full rounded-xl border border-[#E2E8E4] px-3 py-2 text-sm focus:border-[#164234] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#1E292B]">
                    TeeBox @handle *
                  </label>
                  <input
                    type="text"
                    required
                    value={handle}
                    onChange={(e) =>
                      setHandle(e.target.value.toLowerCase().replace(/[^a-z0-9._-]/g, ''))
                    }
                    placeholder="yourhandle"
                    className="font-mono-num w-full rounded-xl border border-[#E2E8E4] px-3 py-2 text-sm focus:border-[#164234] focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-[#1E292B]">
                  Victorian Home Club * (Self-Declared on Day 1)
                </label>

                {selectedHomeClub && (
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-[#164234]/30 bg-[#EDF4F1] px-3 py-2 text-xs">
                    <div className="flex min-w-0 items-center gap-2">
                      <Building2 className="h-4 w-4 shrink-0 text-[#164234]" />
                      <div className="min-w-0">
                        <div className="truncate font-extrabold text-[#164234]">
                          {selectedHomeClub.name}
                        </div>
                        <div className="truncate text-[11px] text-[#5A6B6E]">
                          {selectedHomeClub.suburb} · {selectedHomeClub.region}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setHomeClubId('');
                        setClubQuery('');
                        setClubListOpen(true);
                      }}
                      className="rounded-lg px-2 py-1 text-[11px] font-bold text-[#164234] hover:bg-white/70"
                    >
                      Change
                    </button>
                  </div>
                )}

                {(!selectedHomeClub || clubListOpen) && (
                  <div className="space-y-1.5">
                    <div className="relative">
                      <Search className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-[#5A6B6E]" />
                      <input
                        type="text"
                        value={clubQuery}
                        onFocus={() => setClubListOpen(true)}
                        onChange={(e) => {
                          setClubQuery(e.target.value);
                          setClubListOpen(true);
                        }}
                        placeholder="Search 100 Victorian clubs (e.g. The National, Sandhurst)..."
                        className="w-full rounded-xl border border-[#E2E8E4] bg-[#F7F8F6] py-2 pr-8 pl-8.5 text-xs focus:border-[#164234] focus:bg-white focus:outline-none"
                      />
                      {clubQuery && (
                        <button
                          type="button"
                          onClick={() => setClubQuery('')}
                          className="absolute top-2.5 right-2.5 text-[#5A6B6E] hover:text-[#1E292B]"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="max-h-44 divide-y divide-[#F0F3F1] overflow-y-auto rounded-xl border border-[#E2E8E4] bg-white">
                      {filteredClubs.length === 0 ? (
                        <p className="p-3 text-center text-xs text-[#5A6B6E]">
                          No Victorian club matched “{clubQuery}”.
                        </p>
                      ) : (
                        filteredClubs.map((c) => {
                          const picked = c.id === homeClubId;
                          return (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => {
                                setHomeClubId(c.id);
                                setClubQuery('');
                                setClubListOpen(false);
                              }}
                              className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs transition-colors hover:bg-[#EDF4F1] ${
                                picked ? 'bg-[#EDF4F1] font-bold text-[#164234]' : 'text-[#1E292B]'
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="truncate font-semibold">{c.name}</div>
                                <div className="truncate text-[11px] text-[#5A6B6E]">
                                  {c.suburb} · {c.region}
                                </div>
                              </div>
                              {picked && <Check className="h-4 w-4 shrink-0 text-[#164234]" />}
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#1E292B]">
                    GA Handicap (optional)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={handicap}
                    onChange={(e) => setHandicap(e.target.value)}
                    placeholder="e.g. 12.4"
                    className="font-mono-num w-full rounded-xl border border-[#E2E8E4] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 flex items-center gap-1 text-xs font-bold text-[#1E292B]">
                    <Hash className="h-3 w-3 text-[#D4A359]" />
                    GA GolfLink # (optional)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={12}
                    value={golfLinkNumber}
                    onChange={(e) => setGolfLinkNumber(e.target.value)}
                    placeholder="10-digit ID"
                    className="font-mono-num w-full rounded-xl border border-[#E2E8E4] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 flex items-center gap-1 text-xs font-bold text-[#1E292B]">
                  <Lock className="h-3 w-3 text-[#164234]" />
                  GolfLink ID Sharing Preference
                </label>
                <select
                  value={golfLinkVisibility}
                  onChange={(e) => setGolfLinkVisibility(e.target.value as GolfLinkVisibility)}
                  className="w-full rounded-xl border border-[#E2E8E4] bg-white px-3 py-2 text-xs font-semibold"
                >
                  <option value="private">Private (Me & Club Admins Only)</option>
                  <option value="groups">My Playing Groups (for tee-sheet bookings)</option>
                  <option value="connections">All My TeeBox Connections</option>
                </select>
              </div>

              <label className="flex items-start gap-2 rounded-xl bg-[#F7F8F6] p-3 text-[11px] leading-relaxed text-[#5A6B6E]">
                <input
                  type="checkbox"
                  required
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#164234]"
                />
                <span>
                  I agree to the <strong>TeeBox Community Guidelines & Privacy Policy</strong>{' '}
                  (respectful clubhouse conduct; zero tolerance for abuse; Australian data
                  protection).
                </span>
              </label>

              {errorMsg && (
                <p className="rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
                  {errorMsg}
                </p>
              )}

              <button
                type="submit"
                disabled={busy || !fullName.trim() || !homeClubId || !acceptedTerms}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#164234] py-2.5 text-xs font-bold text-white hover:bg-[#1F5947] disabled:opacity-45"
              >
                {busy ? 'Creating Resume...' : 'Enter Your Virtual Clubhouse'}
                <ArrowRight className="h-4 w-4 text-[#D4A359]" />
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
