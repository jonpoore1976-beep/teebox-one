import React, { useMemo, useState } from 'react';
import {
  Award,
  Camera,
  FileText,
  Flag,
  ImagePlus,
  Sparkles,
  Trash2,
  Wand2,
} from 'lucide-react';
import { Avatar } from '../../components/Avatar';
import { CanonicalClubPicker } from '../../components/CanonicalClubPicker';
import { MissingClubModal } from '../../components/ClubModals';
import { GolferMultiPicker } from '../../components/GolferSearchPicker';
import { compressPostPhoto } from '../../components/imageUtils';
import { SAMPLE_IG_REELS } from '../../data/seedData';
import { useTeeBox } from '../../store/TeeBoxContext';
import type { FeedPostType, ResumeMediaCategory } from '../../types/teebox';

type ComposerMode = 'round_checkin' | 'instagram' | 'article' | 'milestone';

const MODES: { id: ComposerMode; label: string; shortLabel: string; icon: React.ReactNode }[] = [
  { id: 'round_checkin', label: 'Round Check-In', shortLabel: 'Round', icon: <Flag className="h-3.5 w-3.5" /> },
  { id: 'instagram', label: 'Share from IG', shortLabel: 'Instagram', icon: <Camera className="h-3.5 w-3.5" /> },
  { id: 'article', label: 'Article / Thought', shortLabel: 'Article', icon: <FileText className="h-3.5 w-3.5" /> },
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

  // Instagram fields
  const [igUrl, setIgUrl] = useState('');
  const [igCategory, setIgCategory] = useState<ResumeMediaCategory>('Swing Clip');
  const [igSampleIndex, setIgSampleIndex] = useState(0);

  // Article fields
  const [articleUrl, setArticleUrl] = useState('');
  const [articleTitle, setArticleTitle] = useState('');
  const [articleExcerpt, setArticleExcerpt] = useState('');

  // Milestone fields
  const [milestoneTitle, setMilestoneTitle] = useState('Completed Australian PGA Academy — Golf Development Program');
  const [milestoneMetric, setMilestoneMetric] = useState(
    activeUser.handicap !== null ? `GA ${activeUser.handicap.toFixed(1)}` : 'Verified'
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

  const handlePasteSampleIg = () => {
    const sample = SAMPLE_IG_REELS[igSampleIndex % SAMPLE_IG_REELS.length];
    setIgSampleIndex((i) => i + 1);
    setIgUrl(sample.url);
    setIgCategory(sample.category);
    setClubId(sample.clubId);
    setCourseId(sample.courseId);
    setBody(sample.caption);
    setPhotoTheme(sample.thumbnailTheme);
  };

  const canSubmit = () => {
    if (mode === 'round_checkin') return Boolean(clubId && courseId && body.trim());
    if (mode === 'instagram') return Boolean(igUrl.trim() && body.trim());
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
        photoCaption: roundScore.trim() ? `Round logged · ${roundScore.trim()}` : 'Verified Round Check-In',
      });
    } else if (mode === 'instagram') {
      const isReel = igUrl.toLowerCase().includes('/reel');
      createPost({
        type,
        body: body.trim(),
        clubId: clubId || undefined,
        courseId: courseId || undefined,
        taggedPartnerIds: taggedPartners.length ? taggedPartners : undefined,
        playedTogetherVerified: taggedPartners.length > 0,
        photoUrl: uploadedPhoto || undefined,
        instagram: {
          url: igUrl.trim(),
          handle: activeUser.instagramHandle || activeUser.handle,
          category: igCategory,
          isReel,
          thumbnailTheme: photoTheme,
          duration: isReel ? '0:28' : undefined,
          likesHint: 'Shared from Instagram',
        },
      });
    } else if (mode === 'article') {
      let domain = 'teebox.golf';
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
        milestone: {
          badge: 'TeeBox Milestone & Credential',
          title: milestoneTitle.trim(),
          metric: milestoneMetric.trim() || undefined,
          subtitle: milestoneSubtitle.trim() || undefined,
        },
      });
    }

    // Reset form
    setBody('');
    setRoundScore('');
    setTaggedPartners([]);
    setIgUrl('');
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
          Share a round, Instagram Reel, swing thought, or milestone...
        </button>
      </div>

      {/* Mode Quick Launch Buttons */}
      <div className="mt-3 grid grid-cols-4 gap-1.5 border-t border-[#F0F3F1] pt-3">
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
              className={`flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-semibold transition-all ${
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

      {/* Expanded Rich Composer */}
      {expanded && (
        <form onSubmit={handleSubmit} className="mt-4 space-y-4 border-t border-[#E2E8E4] pt-4">
          {/* Instagram Helper Bar */}
          {mode === 'instagram' && (
            <div className="space-y-3 rounded-xl border border-[#D4A359]/40 bg-[#FBF6EC]/70 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-xs font-bold text-[#164234]">
                    Post on IG, Share to TeeBox
                  </h4>
                  <p className="text-[11px] text-[#5A6B6E]">
                    Keep growing your Instagram audience while enriching your Golf Resume with
                    official course tags.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handlePasteSampleIg}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#164234] px-3 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-[#1F5947]"
                >
                  <Wand2 className="h-3.5 w-3.5 text-[#D4A359]" />
                  Paste Sample IG Reel
                </button>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-[11px] font-semibold text-[#1E292B]">
                    Instagram Post or Reel URL *
                  </label>
                  <input
                    type="url"
                    required
                    value={igUrl}
                    onChange={(e) => setIgUrl(e.target.value)}
                    placeholder="https://www.instagram.com/reel/..."
                    className="w-full rounded-xl border border-[#E2E8E4] bg-white px-3 py-2 text-xs focus:border-[#164234] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-[#1E292B]">
                    Resume Category
                  </label>
                  <select
                    value={igCategory}
                    onChange={(e) => setIgCategory(e.target.value as ResumeMediaCategory)}
                    className="w-full rounded-xl border border-[#E2E8E4] bg-white px-3 py-2 text-xs font-medium focus:border-[#164234] focus:outline-none"
                  >
                    <option value="Swing Clip">Swing Clip</option>
                    <option value="Course Photo">Course Photo</option>
                    <option value="Round Highlight">Round Highlight</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* Article / Link Fields */}
          {mode === 'article' && (
            <div className="grid grid-cols-1 gap-2.5 rounded-xl border border-[#E2E8E4] bg-[#F7F8F6] p-3.5 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#1E292B]">
                  External Article URL (optional)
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
                  Article Headline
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
                  Subtitle / Program Details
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

          {/* Canonical Victorian Club & Course Selector */}
          {(mode === 'round_checkin' || mode === 'instagram' || mode === 'article') && (
            <CanonicalClubPicker
              selectedClubId={clubId}
              selectedCourseId={courseId}
              requireCourse={mode === 'round_checkin' || mode === 'instagram'}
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

          {/* Round Score + Photo Mood */}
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
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1E292B]">
                  Round Backdrop Card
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
            </div>
          )}

          {/* Tag Playing Partners (Scalable Searchable Picker) */}
          {(mode === 'round_checkin' || mode === 'instagram') && connectedUsers.length > 0 && (
            <GolferMultiPicker
              candidates={connectedUsers}
              selectedIds={taggedPartners}
              onToggle={togglePartner}
              label="Tag Playing Partners (attaches “Played Together” badge)"
              placeholder="Search your golf connections by name, club, or @handle..."
            />
          )}

          {/* Real Photo Attachment (Round Check-In, Article / Report, or Private IG Cover) */}
          {(mode === 'round_checkin' || mode === 'article' || mode === 'instagram') && (
            <div className="space-y-2 rounded-xl border border-[#E2E8E4] bg-[#FAFBF9] p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-semibold text-[#1E292B]">
                  {mode === 'instagram'
                    ? 'Optional Photo Cover (handy if your Instagram account is Private)'
                    : 'Attach a Photo from Your Device / Camera Roll (optional)'}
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
          )}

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
                  : mode === 'instagram'
                  ? 'Add context for your golf network (e.g. distances in metres, wind, drill focus)...'
                  : mode === 'milestone'
                  ? 'Share the story behind this milestone...'
                  : 'Share a course review, drill reflection, or equipment thought...'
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
              {mode === 'round_checkin'
                ? 'Log Round & Post'
                : mode === 'instagram'
                ? 'Share IG Post to TeeBox'
                : 'Publish to Clubhouse'}
            </button>
          </div>
        </form>
      )}

      <MissingClubModal open={missingOpen} onClose={() => setMissingOpen(false)} />
    </div>
  );
};
