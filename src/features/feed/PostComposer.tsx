import React, { useMemo, useState } from 'react';
import {
  Award,
  FileText,
  Flag,
  ImagePlus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { Avatar } from '../../components/Avatar';
import { CanonicalClubPicker } from '../../components/CanonicalClubPicker';
import { MissingClubModal } from '../../components/ClubModals';
import { GolferMultiPicker } from '../../components/GolferSearchPicker';
import { compressPostPhoto } from '../../components/imageUtils';
import { useTeeBox } from '../../store/TeeBoxContext';
import type { FeedPostType } from '../../types/teebox';

type ComposerMode = 'round_checkin' | 'article' | 'milestone';

const MODES: { id: ComposerMode; label: string; shortLabel: string; icon: React.ReactNode }[] = [
  { id: 'round_checkin', label: 'Log Round', shortLabel: 'Log Round', icon: <Flag className="h-3.5 w-3.5" /> },
  { id: 'article', label: 'Post / Article', shortLabel: 'Post', icon: <FileText className="h-3.5 w-3.5" /> },
  { id: 'milestone', label: 'Milestone', shortLabel: 'Milestone', icon: <Award className="h-3.5 w-3.5" /> },
];

export const PostComposer: React.FC = () => {
  const { state, activeUser, createPost, showToast } = useTeeBox();
  const [expanded, setExpanded] = useState(false);
  const [mode, setMode] = useState<ComposerMode>('round_checkin');
  const [body, setBody] = useState('');
  const [clubId, setClubId] = useState(activeUser.homeClubId || '');
  const [courseId, setCourseId] = useState(() => {
    const club = state.clubs.find((c) => c.id === activeUser.homeClubId);
    return club?.courses[0]?.id ?? '';
  });
  const [taggedPartners, setTaggedPartners] = useState<string[]>([]);
  const [roundScore, setRoundScore] = useState('');
  const [photoTheme, setPhotoTheme] = useState<'sandbelt' | 'links' | 'sunrise' | 'academy' | 'peninsula'>('sandbelt');
  const [uploadedPhoto, setUploadedPhoto] = useState<string | null>(null);
  const [photoLoading, setPhotoLoading] = useState(false);

  // Article fields
  const [articleUrl, setArticleUrl] = useState('');
  const [articleTitle, setArticleTitle] = useState('');
  const [articleExcerpt, setArticleExcerpt] = useState('');

  // Milestone fields
  const [milestoneTitle, setMilestoneTitle] = useState('New Personal Best GA Handicap');
  const [milestoneMetric, setMilestoneMetric] = useState(
    activeUser.handicap !== null ? `GA ${activeUser.handicap.toFixed(1)}` : 'Milestone'
  );
  const [milestoneSubtitle, setMilestoneSubtitle] = useState('Logged on TeeBox Living Golf Resume');

  const [missingOpen, setMissingOpen] = useState(false);

  const connectedUsers = useMemo(
    () =>
      state.users.filter(
        (u) => u.id !== activeUser.id && activeUser.connections.includes(u.id)
      ),
    [state.users, activeUser]
  );

  const togglePartner = (uid: string) => {
    setTaggedPartners((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
    );
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoLoading(true);
    try {
      const compressed = await compressPostPhoto(file);
      setUploadedPhoto(compressed);
    } catch {
      showToast('Please choose a valid photo (JPG, PNG, or WebP).', 'info');
    } finally {
      setPhotoLoading(false);
      e.target.value = '';
    }
  };

  const canSubmit = () => {
    if (mode === 'round_checkin') return Boolean(clubId && courseId && body.trim());
    if (mode === 'article') return Boolean(body.trim());
    if (mode === 'milestone') return Boolean(milestoneTitle.trim() && body.trim());
    return false;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit()) return;

    const type: FeedPostType = mode;

    if (mode === 'round_checkin') {
      createPost({
        type,
        body: body.trim(),
        clubId,
        courseId,
        taggedPartnerIds: taggedPartners.length ? taggedPartners : undefined,
        playedTogetherVerified: taggedPartners.length > 0,
        roundScore: roundScore.trim() || undefined,
        photoUrl: uploadedPhoto || undefined,
        photoTheme,
        photoCaption: roundScore.trim()
          ? `Round logged · ${roundScore.trim()}`
          : 'Verified Round Check-In',
      });
    } else if (mode === 'article') {
      let domain = 'teebox.one';
      if (articleUrl.trim()) {
        try {
          domain = new URL(
            articleUrl.startsWith('http') ? articleUrl : `https://${articleUrl}`
          ).hostname.replace(/^www\./, '');
        } catch {
          domain = 'golf.org.au';
        }
      }
      createPost({
        type,
        body: body.trim(),
        clubId: clubId || undefined,
        courseId: courseId || undefined,
        photoUrl: uploadedPhoto || undefined,
        article: articleUrl.trim()
          ? {
              url: articleUrl.startsWith('http') ? articleUrl : `https://${articleUrl}`,
              title: articleTitle.trim() || 'Shared Golf Article',
              domain,
              excerpt: articleExcerpt.trim() || 'Recommended read from the TeeBox golf network.',
              readTime: '4 min read',
            }
          : undefined,
      });
    } else if (mode === 'milestone') {
      createPost({
        type,
        body: body.trim(),
        clubId: clubId || undefined,
        photoUrl: uploadedPhoto || undefined,
        milestone: {
          badge: 'TeeBox Milestone & Credential',
          title: milestoneTitle.trim(),
          metric: milestoneMetric.trim() || undefined,
          subtitle: milestoneSubtitle.trim() || undefined,
        },
      });
    }

    setBody('');
    setRoundScore('');
    setTaggedPartners([]);
    setArticleUrl('');
    setArticleTitle('');
    setArticleExcerpt('');
    setUploadedPhoto(null);
    setExpanded(false);
  };

  return (
    <div className="rounded-2xl border border-[#E2E8E4] bg-white p-4 shadow-xs">
      {/* Compact Trigger Row */}
      <div className="flex items-center gap-3">
        <Avatar user={activeUser} size="md" showRoleBadge />
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="flex-1 rounded-full border border-[#E2E8E4] bg-[#F7F8F6] px-4 py-2.5 text-left text-sm text-[#5A6B6E] transition-colors hover:border-[#164234]/40 hover:bg-[#EDF4F1]/50"
        >
          Log a round, share a photo, golf note, or milestone...
        </button>
      </div>

      {/* Mode Quick Launch Buttons */}
      <div className="mt-3 grid grid-cols-3 gap-2 border-t border-[#F0F3F1] pt-3">
        {MODES.map((m) => {
          const active = expanded && mode === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                setMode(m.id);
                setExpanded(true);
              }}
              className={`flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-semibold transition-all ${
                active
                  ? 'bg-[#164234] text-white shadow-xs'
                  : 'bg-[#F7F8F6] text-[#1E292B] hover:bg-[#EDF4F1] hover:text-[#164234]'
              }`}
            >
              <span className={active ? 'text-[#D4A359]' : 'text-[#164234]'}>{m.icon}</span>
              <span className="hidden sm:inline">{m.label}</span>
              <span className="sm:hidden">{m.shortLabel}</span>
            </button>
          );
        })}
      </div>

      {/* Expanded Composer */}
      {expanded && (
        <form onSubmit={handleSubmit} className="mt-4 space-y-4 border-t border-[#E2E8E4] pt-4">
          {/* Article / Link Fields */}
          {mode === 'article' && (
            <div className="grid grid-cols-1 gap-2.5 rounded-xl border border-[#E2E8E4] bg-[#F7F8F6] p-3.5 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#1E292B]">
                  Article Link (optional)
                </label>
                <input
                  type="text"
                  value={articleUrl}
                  onChange={(e) => setArticleUrl(e.target.value)}
                  placeholder="https://golf.org.au/..."
                  className="w-full rounded-xl border border-[#E2E8E4] bg-white px-3 py-2 text-xs focus:border-[#164234] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#1E292B]">
                  Headline (optional)
                </label>
                <input
                  type="text"
                  value={articleTitle}
                  onChange={(e) => setArticleTitle(e.target.value)}
                  placeholder="e.g. Course Management on Sandbelt Par 4s"
                  className="w-full rounded-xl border border-[#E2E8E4] bg-white px-3 py-2 text-xs focus:border-[#164234] focus:outline-none"
                />
              </div>
              {articleUrl.trim() && (
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-[11px] font-semibold text-[#1E292B]">
                    Brief Summary / Takeaway
                  </label>
                  <input
                    type="text"
                    value={articleExcerpt}
                    onChange={(e) => setArticleExcerpt(e.target.value)}
                    placeholder="Key takeaway for your playing partners..."
                    className="w-full rounded-xl border border-[#E2E8E4] bg-white px-3 py-2 text-xs focus:border-[#164234] focus:outline-none"
                  />
                </div>
              )}
            </div>
          )}

          {/* Milestone Fields */}
          {mode === 'milestone' && (
            <div className="grid grid-cols-1 gap-2.5 rounded-xl border border-[#D4A359]/45 bg-[#FBF6EC]/60 p-3.5 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-[11px] font-semibold text-[#1E292B]">
                  Milestone or Credential Title *
                </label>
                <input
                  type="text"
                  required
                  value={milestoneTitle}
                  onChange={(e) => setMilestoneTitle(e.target.value)}
                  className="w-full rounded-xl border border-[#E2E8E4] bg-white px-3 py-2 text-xs font-medium focus:border-[#164234] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#1E292B]">
                  Highlight Metric
                </label>
                <input
                  type="text"
                  value={milestoneMetric}
                  onChange={(e) => setMilestoneMetric(e.target.value)}
                  placeholder="e.g. GA 8.4"
                  className="font-mono-num w-full rounded-xl border border-[#E2E8E4] bg-white px-3 py-2 text-xs font-bold focus:border-[#164234] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="mb-1 block text-[11px] font-semibold text-[#1E292B]">
                  Subtitle / Details
                </label>
                <input
                  type="text"
                  value={milestoneSubtitle}
                  onChange={(e) => setMilestoneSubtitle(e.target.value)}
                  className="w-full rounded-xl border border-[#E2E8E4] bg-white px-3 py-2 text-xs focus:border-[#164234] focus:outline-none"
                />
              </div>
            </div>
          )}

          {/* Victorian Club & Course Selector */}
          {(mode === 'round_checkin' || mode === 'article') && (
            <CanonicalClubPicker
              selectedClubId={clubId}
              selectedCourseId={courseId}
              requireCourse={mode === 'round_checkin'}
              label={
                mode === 'round_checkin'
                  ? 'Club & Course Played * (auto-logs to your Resume)'
                  : 'Tag Victorian Club / Course (optional)'
              }
              onChange={(cId, crId) => {
                setClubId(cId);
                setCourseId(crId ?? '');
              }}
              onRequestMissing={() => setMissingOpen(true)}
            />
          )}

          {/* Round Score + Fallback Backdrop */}
          {mode === 'round_checkin' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1E292B]">
                  Score / Stableford (optional)
                </label>
                <input
                  type="text"
                  value={roundScore}
                  onChange={(e) => setRoundScore(e.target.value)}
                  placeholder="e.g. 37 pts or 81 gross"
                  className="font-mono-num w-full rounded-xl border border-[#E2E8E4] px-3 py-2 text-xs focus:border-[#164234] focus:outline-none"
                />
              </div>
              {!uploadedPhoto && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1E292B]">
                    Card Backdrop (if no photo added)
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {(['sandbelt', 'sunrise', 'links', 'peninsula', 'academy'] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setPhotoTheme(t)}
                        className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold capitalize transition-colors ${
                          photoTheme === t
                            ? 'bg-[#164234] text-white'
                            : 'bg-[#F7F8F6] text-[#5A6B6E] hover:bg-[#EDF4F1]'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Tag Playing Partners */}
          {mode === 'round_checkin' && connectedUsers.length > 0 && (
            <GolferMultiPicker
              candidates={connectedUsers}
              selectedIds={taggedPartners}
              onToggle={togglePartner}
              label="Tag Playing Partners (attaches “Played Together” badge)"
              placeholder="Search your golf connections by name, club, or @handle..."
            />
          )}

          {/* Camera Roll Photo Attachment (Available on all post types) */}
          <div className="space-y-2 rounded-xl border border-[#E2E8E4] bg-[#FAFBF9] p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold text-[#1E292B]">
                Add a Photo from Your Camera Roll (optional)
              </div>
              <div className="flex items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#EDF4F1] px-3 py-1.5 text-xs font-bold text-[#164234] hover:bg-[#DFECE6]">
                  <ImagePlus className="h-3.5 w-3.5 text-[#164234]" />
                  {photoLoading ? 'Processing...' : uploadedPhoto ? 'Change Photo' : 'Add Photo'}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                </label>
                {uploadedPhoto && (
                  <button
                    type="button"
                    onClick={() => setUploadedPhoto(null)}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                )}
              </div>
            </div>

            {uploadedPhoto && (
              <div className="overflow-hidden rounded-xl border border-[#E2E8E4] bg-white">
                <img
                  src={uploadedPhoto}
                  alt="Upload preview"
                  className="max-h-56 w-full object-cover"
                />
              </div>
            )}
          </div>

          {/* Post Body */}
          <div>
            <textarea
              rows={3}
              required
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder={
                mode === 'round_checkin'
                  ? 'How were the greens, pace of play, or standout shots today?'
                  : mode === 'milestone'
                  ? 'Share the story behind this milestone...'
                  : 'Share a course review, round report, drill reflection, or golf article...'
              }
              className="w-full resize-none rounded-xl border border-[#E2E8E4] p-3 text-sm text-[#1E292B] placeholder:text-[#5A6B6E] focus:border-[#164234] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setExpanded(false)}
              className="rounded-xl px-3 py-2 text-xs font-semibold text-[#5A6B6E] hover:bg-[#F7F8F6]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!canSubmit()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#164234] px-4 py-2 text-xs font-bold text-white shadow-xs transition-colors hover:bg-[#1F5947] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#D4A359]" />
              {mode === 'round_checkin' ? 'Log Round & Post' : 'Publish to Clubhouse'}
            </button>
          </div>
        </form>
      )}

      <MissingClubModal open={missingOpen} onClose={() => setMissingOpen(false)} />
    </div>
  );
};
