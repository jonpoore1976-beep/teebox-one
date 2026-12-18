import React, { useState } from 'react';
import {
  Award,
  Bookmark,
  CheckCircle2,
  ExternalLink,
  Flag,
  Heart,
  Megaphone,
  MessageCircle,
  Send,
  ShieldCheck,
  ThumbsUp,
  Users,
} from 'lucide-react';
import { Avatar, RoleBadge } from '../../components/Avatar';
import { formatHandicap, formatRelativeTime } from '../../components/formatTime';
import { CourseVisualCard, InstagramEmbedCard } from '../../components/VisualBanner';
import { findClubById, formatCourseFullName } from '../../data/victorianClubs';
import { useTeeBox } from '../../store/TeeBoxContext';
import type { FeedPost } from '../../types/teebox';

export const FeedPostCard: React.FC<{ post: FeedPost; compact?: boolean }> = ({
  post,
  compact = false,
}) => {
  const {
    state,
    activeUser,
    getUserById,
    openProfile,
    openClubHub,
    toggleApplause,
    toggleEndorsePost,
    addComment,
    togglePinPost,
  } = useTeeBox();

  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState('');

  const author = getUserById(post.authorId);
  const club = findClubById(state.clubs, post.clubId);
  const courseLabel = post.courseId
    ? formatCourseFullName(state.clubs, post.courseId)
    : club?.name;

  const hasApplauded = post.applauseUserIds.includes(activeUser.id);
  const hasEndorsed = post.endorseUserIds.includes(activeUser.id);
  const isPinned = activeUser.pinnedPostIds.includes(post.id);

  const taggedPartners = (post.taggedPartnerIds ?? [])
    .map((id) => getUserById(id))
    .filter(Boolean);

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    addComment(post.id, commentText);
    setCommentText('');
    setShowComments(true);
  };

  return (
    <article className="rounded-2xl border border-[#E2E8E4] bg-white p-4 shadow-xs transition-shadow hover:shadow-sm">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-start gap-3">
          <button
            type="button"
            onClick={() => author && openProfile(author.id)}
            className="shrink-0 focus:outline-none"
          >
            <Avatar user={author} size="md" showRoleBadge />
          </button>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => author && openProfile(author.id)}
                className="truncate text-sm font-bold text-[#1E292B] hover:text-[#164234] hover:underline"
              >
                {author?.name ?? 'TeeBox Golfer'}
              </button>
              {author && <RoleBadge user={author} compact />}
              {author && author.handicap !== null && (
                <span className="font-mono-num rounded-md bg-[#F7F8F6] px-1.5 py-0.5 text-[11px] font-semibold text-[#164234] ring-1 ring-[#E2E8E4]">
                  GA {formatHandicap(author.handicap)}
                </span>
              )}
            </div>
            <p className="truncate text-xs text-[#5A6B6E]">{author?.headline}</p>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#5A6B6E]">
              <span className="font-mono-num">{formatRelativeTime(post.createdAt)}</span>
              {club && (
                <>
                  <span>·</span>
                  <button
                    type="button"
                    onClick={() => openClubHub(club.id)}
                    className="inline-flex items-center gap-1 font-semibold text-[#164234] hover:underline"
                  >
                    <Flag className="h-3 w-3 text-[#D4A359]" />
                    <span>{courseLabel}</span>
                    {club.verified && <ShieldCheck className="h-3 w-3 text-[#D4A359]" />}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Pin to Resume Action */}
        <button
          type="button"
          onClick={() => togglePinPost(post.id)}
          title={isPinned ? 'Pinned to your Living Golf Resume' : 'Pin to My Resume'}
          className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition-colors ${
            isPinned
              ? 'bg-[#FBF6EC] text-[#9C6D27] ring-1 ring-[#D4A359]/50'
              : 'text-[#5A6B6E] hover:bg-[#F7F8F6] hover:text-[#164234]'
          }`}
        >
          <Bookmark className={`h-3.5 w-3.5 ${isPinned ? 'fill-[#D4A359] text-[#D4A359]' : ''}`} />
          <span className="hidden sm:inline">{isPinned ? 'Pinned' : 'Pin'}</span>
        </button>
      </div>

      {/* Club Notice Pill */}
      {post.type === 'club_notice' && (
        <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#164234] px-3 py-1 text-[11px] font-bold text-white">
          <Megaphone className="h-3 w-3 text-[#D4A359]" />
          Official Verified Club Hub Notice
        </div>
      )}

      {/* Body Copy */}
      <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-[#1E292B]">
        {post.body}
      </p>

      {/* Played Together Verification Strip */}
      {taggedPartners.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {post.playedTogetherVerified && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#EDF4F1] px-2.5 py-0.5 text-[11px] font-bold text-[#164234] ring-1 ring-[#164234]/20">
              <CheckCircle2 className="h-3 w-3 text-[#164234]" />
              Played Together
            </span>
          )}
          <span className="inline-flex items-center gap-1 text-xs text-[#5A6B6E]">
            <Users className="h-3 w-3" />
            with
          </span>
          {taggedPartners.map((partner) => (
            <button
              key={partner!.id}
              type="button"
              onClick={() => openProfile(partner!.id)}
              className="rounded-full bg-[#F7F8F6] px-2.5 py-0.5 text-xs font-semibold text-[#164234] ring-1 ring-[#E2E8E4] hover:bg-[#EDF4F1]"
            >
              {partner!.name}
            </button>
          ))}
        </div>
      )}

      {/* Rich Media Cards by Type */}
      {post.type === 'instagram' && post.instagram && (
        <div className="mt-3">
          <InstagramEmbedCard
            url={post.instagram.url}
            handle={post.instagram.handle}
            category={post.instagram.category}
            isReel={post.instagram.isReel}
            thumbnailTheme={post.instagram.thumbnailTheme}
            duration={post.instagram.duration}
            likesHint={post.instagram.likesHint}
            courseLabel={courseLabel}
            customPhotoUrl={post.photoUrl}
          />
        </div>
      )}

      {post.type !== 'instagram' && post.photoUrl && (
        <div className="relative mt-3 overflow-hidden rounded-xl border border-[#E2E8E4] bg-[#F7F8F6]">
          <img
            src={post.photoUrl}
            alt={post.photoCaption || courseLabel || 'Golf photo'}
            className="max-h-[440px] w-full object-cover"
            loading="lazy"
          />
          {(courseLabel || post.roundScore) && (
            <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 bg-gradient-to-t from-black/75 via-black/30 to-transparent p-3.5 text-white">
              <div className="min-w-0">
                {courseLabel && (
                  <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#F2D399]">
                    <Flag className="h-3 w-3" />
                    <span className="truncate">{courseLabel}</span>
                  </div>
                )}
              </div>
              {post.roundScore && (
                <span className="font-mono-num shrink-0 rounded-lg bg-white/15 px-2.5 py-1 text-xs font-bold text-white backdrop-blur-xs ring-1 ring-white/25">
                  {post.roundScore}
                </span>
              )}
            </div>
          )}
        </div>
      )}

      {(post.type === 'round_checkin' || post.type === 'club_notice') &&
        !post.photoUrl &&
        post.photoTheme && (
          <div className="mt-3">
            <CourseVisualCard
              theme={post.photoTheme}
              caption={post.photoCaption}
              courseLabel={courseLabel}
              scoreBadge={post.roundScore}
            />
          </div>
        )}

      {post.type === 'article' && post.article && (
        <a
          href={post.article.url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 block overflow-hidden rounded-xl border border-[#E2E8E4] bg-[#F7F8F6] p-3.5 transition-colors hover:border-[#164234]/40 hover:bg-[#EDF4F1]/40"
        >
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-[#5A6B6E]">
            <span>{post.article.domain}</span>
            <span className="inline-flex items-center gap-1 text-[#164234]">
              {post.article.readTime || 'Article'}
              <ExternalLink className="h-3 w-3" />
            </span>
          </div>
          <h4 className="mt-1 text-sm font-bold text-[#1E292B]">{post.article.title}</h4>
          <p className="mt-1 text-xs leading-relaxed text-[#5A6B6E]">{post.article.excerpt}</p>
        </a>
      )}

      {post.type === 'milestone' && post.milestone && (
        <div className="mt-3 rounded-xl border border-[#D4A359]/50 bg-gradient-to-br from-[#FBF6EC] via-white to-[#EDF4F1]/60 p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#164234] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#D4A359]">
                <Award className="h-3 w-3" />
                {post.milestone.badge}
              </span>
              <h4 className="mt-2 text-base font-extrabold text-[#164234]">
                {post.milestone.title}
              </h4>
              {post.milestone.subtitle && (
                <p className="mt-1 text-xs font-medium text-[#5A6B6E]">
                  {post.milestone.subtitle}
                </p>
              )}
            </div>
            {post.milestone.metric && (
              <div className="font-mono-num shrink-0 rounded-xl bg-[#164234] px-3 py-2 text-sm font-bold text-white shadow-xs">
                {post.milestone.metric}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Action Bar */}
      {!compact && (
        <>
          <div className="mt-3.5 flex items-center justify-between border-t border-[#F0F3F1] pt-2.5 text-xs">
            <div className="flex items-center gap-1 sm:gap-2">
              <button
                type="button"
                onClick={() => toggleApplause(post.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 font-semibold transition-colors ${
                  hasApplauded
                    ? 'bg-[#EDF4F1] text-[#164234]'
                    : 'text-[#5A6B6E] hover:bg-[#F7F8F6] hover:text-[#164234]'
                }`}
              >
                <Heart
                  className={`h-4 w-4 ${hasApplauded ? 'fill-[#164234] text-[#164234]' : ''}`}
                />
                <span>Fist-Bump</span>
                {post.applauseUserIds.length > 0 && (
                  <span className="font-mono-num text-[11px]">{post.applauseUserIds.length}</span>
                )}
              </button>

              <button
                type="button"
                onClick={() => toggleEndorsePost(post.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 font-semibold transition-colors ${
                  hasEndorsed
                    ? 'bg-[#FBF6EC] text-[#9C6D27]'
                    : 'text-[#5A6B6E] hover:bg-[#F7F8F6] hover:text-[#9C6D27]'
                }`}
              >
                <ThumbsUp
                  className={`h-4 w-4 ${hasEndorsed ? 'fill-[#D4A359] text-[#D4A359]' : ''}`}
                />
                <span>Endorse</span>
                {post.endorseUserIds.length > 0 && (
                  <span className="font-mono-num text-[11px]">{post.endorseUserIds.length}</span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setShowComments((s) => !s)}
                className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 font-semibold text-[#5A6B6E] transition-colors hover:bg-[#F7F8F6] hover:text-[#164234]"
              >
                <MessageCircle className="h-4 w-4" />
                <span>Comment</span>
                {post.comments.length > 0 && (
                  <span className="font-mono-num text-[11px]">{post.comments.length}</span>
                )}
              </button>
            </div>
          </div>

          {/* Comments Drawer */}
          {(showComments || post.comments.length > 0) && (
            <div className="mt-3 space-y-2.5 border-t border-[#F0F3F1] pt-3">
              {post.comments.map((c) => {
                const cAuthor = getUserById(c.authorId);
                return (
                  <div key={c.id} className="flex items-start gap-2.5">
                    <button
                      type="button"
                      onClick={() => cAuthor && openProfile(cAuthor.id)}
                      className="shrink-0"
                    >
                      <Avatar user={cAuthor} size="xs" />
                    </button>
                    <div className="flex-1 rounded-xl bg-[#F7F8F6] px-3 py-2">
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => cAuthor && openProfile(cAuthor.id)}
                          className="text-xs font-bold text-[#1E292B] hover:text-[#164234] hover:underline"
                        >
                          {cAuthor?.name ?? 'Golfer'}
                        </button>
                        <span className="font-mono-num text-[10px] text-[#5A6B6E]">
                          {formatRelativeTime(c.createdAt)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs leading-relaxed text-[#1E292B]">{c.text}</p>
                    </div>
                  </div>
                );
              })}

              {showComments && (
                <form onSubmit={handleCommentSubmit} className="flex items-center gap-2 pt-1">
                  <Avatar user={activeUser} size="xs" />
                  <input
                    type="text"
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder="Add a clubhouse comment..."
                    className="flex-1 rounded-full border border-[#E2E8E4] bg-[#F7F8F6] px-3.5 py-1.5 text-xs focus:border-[#164234] focus:bg-white focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!commentText.trim()}
                    className="flex h-7 w-7 items-center justify-center rounded-full bg-[#164234] text-white hover:bg-[#1F5947] disabled:opacity-40"
                    aria-label="Send comment"
                  >
                    <Send className="h-3.5 w-3.5" />
                  </button>
                </form>
              )}
            </div>
          )}
        </>
      )}
    </article>
  );
};
