import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Flag,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { findClubById } from '../data/victorianClubs';
import { useTeeBox } from '../store/TeeBoxContext';
import { CanonicalClubPicker } from './CanonicalClubPicker';
import { formatHandicap } from './formatTime';

interface ReciprocalRequestModalProps {
  open: boolean;
  initialHostClubId?: string;
  onClose: () => void;
}

const TIME_WINDOWS = [
  'Early Morning (7:00 – 8:30 AM)',
  'Morning (8:30 – 10:30 AM)',
  'Midday (10:30 AM – 1:00 PM)',
  'Afternoon (1:00 – 3:30 PM)',
  'Twilight (After 3:30 PM)',
];

export const ReciprocalRequestModal: React.FC<ReciprocalRequestModalProps> = ({
  open,
  initialHostClubId,
  onClose,
}) => {
  const { state, activeUser, submitReciprocalRequest } = useTeeBox();

  const homeClub = useMemo(
    () => findClubById(state.clubs, activeUser.homeClubId),
    [state.clubs, activeUser.homeClubId]
  );

  const reciprocalClubs = useMemo(() => {
    const ids = homeClub?.reciprocalClubIds ?? [];
    return ids
      .map((id) => findClubById(state.clubs, id))
      .filter((c): c is NonNullable<typeof c> => Boolean(c));
  }, [homeClub, state.clubs]);

  const [hostClubId, setHostClubId] = useState(
    initialHostClubId || reciprocalClubs[0]?.id || '13th-beach-golf-links'
  );
  const [courseId, setCourseId] = useState('');
  const [preferredDate, setPreferredDate] = useState('2026-12-30');
  const [preferredTimeWindow, setPreferredTimeWindow] = useState(TIME_WINDOWS[0]);
  const [playersCount, setPlayersCount] = useState(2);
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!open) return;
    const targetClubId =
      initialHostClubId || reciprocalClubs[0]?.id || '13th-beach-golf-links';
    setHostClubId(targetClubId);
    const found = findClubById(state.clubs, targetClubId);
    setCourseId(found?.courses[0]?.id ?? '');
  }, [open, initialHostClubId, reciprocalClubs, state.clubs]);

  if (!open) return null;

  const selectedHostClub = findClubById(state.clubs, hostClubId);
  const isOfficialReciprocal = Boolean(
    homeClub?.reciprocalClubIds?.includes(hostClubId) ||
      selectedHostClub?.reciprocalClubIds?.includes(activeUser.homeClubId)
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hostClubId || !courseId) return;
    submitReciprocalRequest({
      hostClubId,
      courseId,
      preferredDate,
      preferredTimeWindow,
      playersCount,
      notes,
    });
    setNotes('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#E2E8E4] bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E2E8E4] bg-[#164234] px-5 py-4 text-white">
          <div className="flex items-center gap-2">
            <Flag className="h-5 w-5 text-[#D4A359]" />
            <div>
              <h3 className="text-sm font-extrabold">Request Reciprocal Club Tee Time</h3>
              <p className="text-[11px] text-white/80">
                Digital Letter of Introduction — no emails or phone tag required
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-white/80 hover:bg-white/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {/* Home Club Membership Validation Card (Sent to Receiving Club Admin) */}
          <div
            className={`rounded-xl border p-3.5 ${
              activeUser.verifiedMember
                ? 'border-[#164234]/25 bg-[#EDF4F1]'
                : 'border-amber-300 bg-amber-50'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2.5">
                {activeUser.verifiedMember ? (
                  <CheckCircle2 className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#164234]" />
                ) : (
                  <AlertTriangle className="mt-0.5 h-4.5 w-4.5 shrink-0 text-amber-600" />
                )}
                <div>
                  <div className="text-xs font-extrabold text-[#1E292B]">
                    {activeUser.verifiedMember
                      ? 'Verified Home Club Credential Attached'
                      : 'Home Club Membership Not Yet Verified'}
                  </div>
                  <p className="mt-0.5 text-[11px] text-[#5A6B6E]">
                    <span className="font-bold text-[#164234]">
                      {homeClub?.name ?? 'Victorian Club'}
                    </span>{' '}
                    · GA{' '}
                    <span className="font-mono-num font-bold">
                      {formatHandicap(activeUser.handicap)}
                    </span>
                    {activeUser.golfLinkNumber && (
                      <>
                        {' · GolfLink '}
                        <span className="font-mono-num font-bold text-[#164234]">
                          #{activeUser.golfLinkNumber}
                        </span>
                      </>
                    )}{' '}
                    · {activeUser.name}
                  </p>
                  <p className="mt-1 text-[11px] text-[#5A6B6E]">
                    {activeUser.verifiedMember
                      ? 'The receiving Club Admin will instantly see your validated member status.'
                      : 'You can still submit, and the host Club Admin will see that your home club verification is pending.'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Official Reciprocal Quick-Pills */}
          {reciprocalClubs.length > 0 && (
            <div>
              <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold text-[#5A6B6E]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#D4A359]" />
                Official Reciprocal Partners of {homeClub?.name}:
              </div>
              <div className="flex flex-wrap gap-1.5">
                {reciprocalClubs.map((rc) => {
                  const active = hostClubId === rc.id;
                  return (
                    <button
                      key={rc.id}
                      type="button"
                      onClick={() => {
                        setHostClubId(rc.id);
                        setCourseId(rc.courses[0]?.id ?? '');
                      }}
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold transition-all ${
                        active
                          ? 'border-[#164234] bg-[#164234] text-white'
                          : 'border-[#E2E8E4] bg-[#FAFBF9] text-[#1E292B] hover:border-[#164234]/50'
                      }`}
                    >
                      <Building2 className="h-3 w-3 text-[#D4A359]" />
                      {rc.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Host Club & Specific Course Layout Picker */}
          <CanonicalClubPicker
            selectedClubId={hostClubId}
            selectedCourseId={courseId}
            requireCourse
            label="Host Reciprocal Club & Course *"
            onChange={(cId, crId) => {
              setHostClubId(cId);
              setCourseId(crId ?? '');
            }}
          />

          {selectedHostClub && (
            <div
              className={`rounded-lg px-3 py-1.5 text-[11px] font-semibold ${
                isOfficialReciprocal
                  ? 'bg-[#FBF6EC] text-[#8A6021] ring-1 ring-[#D4A359]/40'
                  : 'bg-[#F7F8F6] text-[#5A6B6E] ring-1 ring-[#E2E8E4]'
              }`}
            >
              {isOfficialReciprocal
                ? `Official Reciprocal Partner: ${homeClub?.name} ↔ ${selectedHostClub.name}`
                : `Visitor / Inter-Club Request to ${selectedHostClub.name} (subject to host club approval)`}
            </div>
          )}

          {/* Date, Time Window, Players */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 flex items-center gap-1 text-[11px] font-semibold text-[#1E292B]">
                <Calendar className="h-3 w-3 text-[#164234]" />
                Preferred Date *
              </label>
              <input
                type="date"
                required
                value={preferredDate}
                onChange={(e) => setPreferredDate(e.target.value)}
                className="font-mono-num w-full rounded-xl border border-[#E2E8E4] px-2.5 py-2 text-xs focus:border-[#164234] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 flex items-center gap-1 text-[11px] font-semibold text-[#1E292B]">
                <Clock className="h-3 w-3 text-[#164234]" />
                Time Window
              </label>
              <select
                value={preferredTimeWindow}
                onChange={(e) => setPreferredTimeWindow(e.target.value)}
                className="w-full rounded-xl border border-[#E2E8E4] bg-white px-2.5 py-2 text-xs focus:border-[#164234] focus:outline-none"
              >
                {TIME_WINDOWS.map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 flex items-center gap-1 text-[11px] font-semibold text-[#1E292B]">
                <Users className="h-3 w-3 text-[#164234]" />
                Players
              </label>
              <select
                value={playersCount}
                onChange={(e) => setPlayersCount(Number(e.target.value))}
                className="font-mono-num w-full rounded-xl border border-[#E2E8E4] bg-white px-2.5 py-2 text-xs font-semibold focus:border-[#164234] focus:outline-none"
              >
                {[1, 2, 3, 4].map((n) => (
                  <option key={n} value={n}>
                    {n} {n === 1 ? 'Player' : 'Players'}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#1E292B]">
              Notes for Host Club Admin / Pro Shop (optional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Walking 18 holes, visiting with 1 fellow Sandhurst verified member..."
              className="w-full resize-none rounded-xl border border-[#E2E8E4] p-2.5 text-xs focus:border-[#164234] focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#E2E8E4] px-4 py-2 text-xs font-semibold text-[#5A6B6E]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!hostClubId || !courseId}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#164234] px-4 py-2 text-xs font-bold text-white hover:bg-[#1F5947] disabled:opacity-45"
            >
              <ShieldCheck className="h-4 w-4 text-[#D4A359]" />
              Send Reciprocal Request
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
