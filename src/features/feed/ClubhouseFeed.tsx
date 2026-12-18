import React, { useMemo, useState } from 'react';
import { Award, Building2, Compass, Users } from 'lucide-react';
import { useTeeBox } from '../../store/TeeBoxContext';
import { FeedPostCard } from './FeedPostCard';
import { PostComposer } from './PostComposer';

type FeedFilter = 'all' | 'groups' | 'clubs' | 'coaches';

const FILTERS: { id: FeedFilter; label: string; icon: React.ReactNode }[] = [
  { id: 'all', label: 'All Network', icon: <Compass className="h-3.5 w-3.5" /> },
  { id: 'groups', label: 'My Playing Groups', icon: <Users className="h-3.5 w-3.5" /> },
  { id: 'clubs', label: 'My Club(s)', icon: <Building2 className="h-3.5 w-3.5" /> },
  { id: 'coaches', label: 'Coaches I Follow', icon: <Award className="h-3.5 w-3.5" /> },
];

export const ClubhouseFeed: React.FC = () => {
  const { state, activeUser } = useTeeBox();
  const [filter, setFilter] = useState<FeedFilter>('all');

  const myGroupIds = useMemo(
    () => new Set(state.groups.filter((g) => g.memberIds.includes(activeUser.id)).map((g) => g.id)),
    [state.groups, activeUser.id]
  );

  const myGroupMemberIds = useMemo(() => {
    const ids = new Set<string>();
    state.groups
      .filter((g) => g.memberIds.includes(activeUser.id))
      .forEach((g) => g.memberIds.forEach((m) => ids.add(m)));
    return ids;
  }, [state.groups, activeUser.id]);

  const myClubIds = useMemo(() => {
    const ids = new Set<string>(activeUser.clubHistory.map((h) => h.clubId));
    if (activeUser.homeClubId) ids.add(activeUser.homeClubId);
    return ids;
  }, [activeUser]);

  const filteredPosts = useMemo(() => {
    return state.posts.filter((post) => {
      if (filter === 'all') return true;
      if (filter === 'groups') {
        return Boolean(
          (post.groupId && myGroupIds.has(post.groupId)) || myGroupMemberIds.has(post.authorId)
        );
      }
      if (filter === 'clubs') {
        return Boolean(post.clubId && myClubIds.has(post.clubId));
      }
      if (filter === 'coaches') {
        return (
          activeUser.followingCoaches.includes(post.authorId) ||
          state.users.find((u) => u.id === post.authorId)?.verifiedCoach
        );
      }
      return true;
    });
  }, [state.posts, state.users, filter, myGroupIds, myGroupMemberIds, myClubIds, activeUser]);

  return (
    <div className="space-y-4">
      <PostComposer />

      {/* Feed Filter Pills */}
      <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5">
        {FILTERS.map((f) => {
          const active = filter === f.id;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all ${
                active
                  ? 'border-[#164234] bg-[#164234] text-white shadow-xs'
                  : 'border-[#E2E8E4] bg-white text-[#5A6B6E] hover:border-[#164234]/40 hover:text-[#164234]'
              }`}
            >
              <span className={active ? 'text-[#D4A359]' : 'text-[#164234]'}>{f.icon}</span>
              {f.label}
            </button>
          );
        })}
      </div>

      {/* Feed Stream */}
      {filteredPosts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#CFD9D3] bg-white p-8 text-center">
          <p className="text-sm font-bold text-[#1E292B]">Your Clubhouse Feed is quiet here</p>
          <p className="mt-1 text-xs text-[#5A6B6E]">
            Log a Victorian round check-in, share an Instagram swing Reel above, or switch feed
            filters to see more activity.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredPosts.map((post) => (
            <FeedPostCard key={post.id} post={post} />
          ))}
        </div>
      )}
    </div>
  );
};
