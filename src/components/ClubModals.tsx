import React, { useState } from 'react';
import { Building2, ShieldCheck, X } from 'lucide-react';
import { useTeeBox } from '../store/TeeBoxContext';
import type { Club } from '../types/teebox';

export const MissingClubModal: React.FC<{
  open: boolean;
  onClose: () => void;
}> = ({ open, onClose }) => {
  const { submitMissingClubRequest } = useTeeBox();
  const [clubName, setClubName] = useState('');
  const [suburb, setSuburb] = useState('');
  const [stateCode, setStateCode] = useState('VIC');
  const [courseNames, setCourseNames] = useState('');

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clubName.trim()) return;
    submitMissingClubRequest({
      clubName: clubName.trim(),
      suburb: suburb.trim() || 'Regional',
      state: stateCode,
      courseNames: courseNames.trim() || '18-Hole Course',
    });
    setClubName('');
    setSuburb('');
    setCourseNames('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-[#E2E8E4] bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E2E8E4] bg-[#F7F8F6] px-5 py-4">
          <div className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-[#164234]" />
            <h3 className="text-sm font-bold text-[#1E292B]">Request Missing Club or Course</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-[#5A6B6E] hover:bg-white hover:text-[#1E292B]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <p className="text-xs leading-relaxed text-[#5A6B6E]">
            To keep TeeBox free of spelling duplicates, new rural Victorian or interstate venues are
            reviewed before entering the official club directory.
          </p>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#1E292B]">
              Club or Venue Name *
            </label>
            <input
              type="text"
              required
              value={clubName}
              onChange={(e) => setClubName(e.target.value)}
              placeholder="e.g. Barnbougle Dunes or Mansfield Golf Club"
              className="w-full rounded-xl border border-[#E2E8E4] px-3 py-2 text-sm focus:border-[#164234] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#1E292B]">
                Suburb / Town
              </label>
              <input
                type="text"
                value={suburb}
                onChange={(e) => setSuburb(e.target.value)}
                placeholder="e.g. Mansfield"
                className="w-full rounded-xl border border-[#E2E8E4] px-3 py-2 text-sm focus:border-[#164234] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1E292B]">State</label>
              <select
                value={stateCode}
                onChange={(e) => setStateCode(e.target.value)}
                className="w-full rounded-xl border border-[#E2E8E4] bg-white px-3 py-2 text-sm focus:border-[#164234] focus:outline-none"
              >
                {['VIC', 'NSW', 'TAS', 'SA', 'QLD', 'WA', 'ACT', 'NT'].map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#1E292B]">
              Course Layout(s) (optional)
            </label>
            <input
              type="text"
              value={courseNames}
              onChange={(e) => setCourseNames(e.target.value)}
              placeholder="e.g. 18-Hole Course, or North / South"
              className="w-full rounded-xl border border-[#E2E8E4] px-3 py-2 text-sm focus:border-[#164234] focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#E2E8E4] px-4 py-2 text-xs font-semibold text-[#5A6B6E] hover:bg-[#F7F8F6]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#164234] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1F5947]"
            >
              Submit Venue Request
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const ClaimClubModal: React.FC<{
  club: Club | null;
  onClose: () => void;
}> = ({ club, onClose }) => {
  const { submitClaimClubRequest } = useTeeBox();
  const [contactName, setContactName] = useState('');
  const [contactRole, setContactRole] = useState('General Manager / Club Secretary');
  const [email, setEmail] = useState('');

  if (!club) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactName.trim() || !email.trim()) return;
    submitClaimClubRequest({
      clubId: club.id,
      contactName: contactName.trim(),
      contactRole: contactRole.trim(),
      email: email.trim(),
    });
    setContactName('');
    setEmail('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-[#E2E8E4] bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E2E8E4] bg-[#164234] px-5 py-4 text-white">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#D4A359]" />
            <div>
              <h3 className="text-sm font-bold">Claim Verified Club Hub</h3>
              <p className="text-[11px] text-white/80">{club.name}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-white/80 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <div className="rounded-xl bg-[#FBF6EC] p-3 text-xs leading-relaxed text-[#7A5622] ring-1 ring-[#D4A359]/35">
            Unlock verified member badges, newcomer-friendly playing groups, club-wide notices, and
            resident PGA Coach Pro listings for <strong>{club.name}</strong>.
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#1E292B]">Your Name *</label>
            <input
              type="text"
              required
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              placeholder="e.g. Alex Taylor"
              className="w-full rounded-xl border border-[#E2E8E4] px-3 py-2 text-sm focus:border-[#164234] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#1E292B]">
              Club Role / Committee Title
            </label>
            <input
              type="text"
              value={contactRole}
              onChange={(e) => setContactRole(e.target.value)}
              className="w-full rounded-xl border border-[#E2E8E4] px-3 py-2 text-sm focus:border-[#164234] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#1E292B]">
              Official Club Email *
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="manager@yourclub.com.au"
              className="w-full rounded-xl border border-[#E2E8E4] px-3 py-2 text-sm focus:border-[#164234] focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#E2E8E4] px-4 py-2 text-xs font-semibold text-[#5A6B6E] hover:bg-[#F7F8F6]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#164234] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1F5947]"
            >
              Request Club Hub Verification
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
