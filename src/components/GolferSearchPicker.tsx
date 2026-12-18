import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  Copy,
  Hash,
  MessageSquare,
  Plus,
  Search,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { findClubById } from '../data/victorianClubs';
import { useTeeBox } from '../store/TeeBoxContext';
import type { UserProfile } from '../types/teebox';
import { Avatar, RoleBadge } from './Avatar';
import { formatHandicap } from './formatTime';

interface GolferMultiPickerProps {
  candidates: UserProfile[];
  selectedIds: string[];
  onToggle: (userId: string) => void;
  label?: string;
  placeholder?: string;
  emptyText?: string;
  actionLabel?: string; // if provided, acts as immediate invite action button instead of toggle check
}

/**
 * Scalable searchable picker for tagging playing partners or inviting connections to groups.
 * Handles 5 or 500+ golf connections cleanly without ever rendering a wall of pills.
 */
export const GolferMultiPicker: React.FC<GolferMultiPickerProps> = ({
  candidates,
  selectedIds,
  onToggle,
  label,
  placeholder = 'Search connections by name, club, or @handle...',
  emptyText = 'No matching golfers found.',
  actionLabel,
}) => {
  const { state } = useTeeBox();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);

  const selectedUsers = useMemo(
    () => candidates.filter((u) => selectedIds.includes(u.id)),
    [candidates, selectedIds]
  );

  const filteredCandidates = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? candidates.filter((u) => {
          const club = findClubById(state.clubs, u.homeClubId);
          return (
            u.name.toLowerCase().includes(q) ||
            u.handle.toLowerCase().includes(q) ||
            (club && club.name.toLowerCase().includes(q))
          );
        })
      : candidates;
    return list;
  }, [candidates, query, state.clubs]);

  return (
    <div className="space-y-2">
      {label && (
        <label className="flex items-center justify-between text-xs font-semibold text-[#1E292B]">
          <span className="inline-flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5 text-[#164234]" />
            {label}
          </span>
          <span className="font-mono-num text-[11px] font-medium text-[#5A6B6E]">
            {candidates.length} available
          </span>
        </label>
      )}

      {/* Selected Chips */}
      {selectedUsers.length > 0 && !actionLabel && (
        <div className="flex flex-wrap gap-1.5">
          {selectedUsers.map((u) => (
            <span
              key={u.id}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#164234] py-0.5 pr-2 pl-1 text-xs font-semibold text-white"
            >
              <Avatar user={u} size="xs" />
              <span>{u.name}</span>
              <button
                type="button"
                onClick={() => onToggle(u.id)}
                className="rounded-full p-0.5 text-white/80 hover:bg-white/15 hover:text-white"
                aria-label={`Remove ${u.name}`}
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Search Input + Dropdown */}
      <div className="relative">
        <div className="relative">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-[#5A6B6E]" />
          <input
            type="text"
            value={query}
            onFocus={() => setOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            placeholder={placeholder}
            className="w-full rounded-xl border border-[#E2E8E4] bg-white py-2 pr-8 pl-8.5 text-xs text-[#1E292B] placeholder:text-[#5A6B6E] focus:border-[#164234] focus:outline-none"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute top-2.5 right-2.5 text-[#5A6B6E] hover:text-[#1E292B]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              className="absolute top-2.5 right-2.5 text-[#5A6B6E] hover:text-[#1E292B]"
              aria-label="Toggle connections dropdown"
            >
              <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? 'rotate-180' : ''}`} />
            </button>
          )}
        </div>

        {open && (
          <div className="absolute z-30 mt-1.5 w-full overflow-hidden rounded-xl border border-[#E2E8E4] bg-white shadow-xl">
            <div className="max-h-52 divide-y divide-[#F0F3F1] overflow-y-auto">
              {filteredCandidates.length === 0 ? (
                <p className="p-3.5 text-center text-xs text-[#5A6B6E]">{emptyText}</p>
              ) : (
                filteredCandidates.slice(0, 30).map((u) => {
                  const selected = selectedIds.includes(u.id);
                  const club = findClubById(state.clubs, u.homeClubId);
                  return (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => {
                        onToggle(u.id);
                        if (actionLabel) setQuery('');
                      }}
                      className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left transition-colors hover:bg-[#EDF4F1]/60 ${
                        selected ? 'bg-[#EDF4F1]' : ''
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Avatar user={u} size="xs" showRoleBadge />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-xs font-bold text-[#1E292B]">
                              {u.name}
                            </span>
                            {u.handicap !== null && (
                              <span className="font-mono-num text-[10px] font-semibold text-[#164234]">
                                GA {formatHandicap(u.handicap)}
                              </span>
                            )}
                          </div>
                          <p className="truncate text-[11px] text-[#5A6B6E]">
                            {club?.name ?? 'Victoria'} · @{u.handle}
                          </p>
                        </div>
                      </div>

                      {actionLabel ? (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#164234] px-2.5 py-1 text-[11px] font-bold text-white">
                          <Plus className="h-3 w-3 text-[#D4A359]" />
                          {actionLabel}
                        </span>
                      ) : (
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                            selected
                              ? 'border-[#164234] bg-[#164234] text-[#D4A359]'
                              : 'border-[#CFD9D3] bg-white'
                          }`}
                        >
                          {selected && <Check className="h-3 w-3 stroke-[3]" />}
                        </span>
                      )}
                    </button>
                  );
                })
              )}
            </div>
            <div className="flex items-center justify-between border-t border-[#E2E8E4] bg-[#F7F8F6] px-3 py-1.5 text-[11px] text-[#5A6B6E]">
              <span>
                Showing {Math.min(filteredCandidates.length, 30)} of {filteredCandidates.length}
              </span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="font-bold text-[#164234]"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

interface ConnectionsBrowserProps {
  users: UserProfile[];
  title?: string;
  subtitle?: string;
  pageSize?: number;
  homeClubIdForFilter?: string;
  showConnectAction?: boolean;
  showMessageAction?: boolean;
  emptyMessage?: string;
  onSelectUser?: (userId: string) => void;
}

type ConnectionFilter = 'all' | 'same_club' | 'looking' | 'coaches';

/**
 * Reusable searchable, filterable, paginated golfer list designed to scale smoothly
 * to hundreds of golf connections or club members.
 */
export const ConnectionsBrowser: React.FC<ConnectionsBrowserProps> = ({
  users,
  title,
  subtitle,
  pageSize = 6,
  homeClubIdForFilter,
  showConnectAction = false,
  showMessageAction = true,
  emptyMessage = 'No golfers match your current search.',
  onSelectUser,
}) => {
  const {
    state,
    activeUser,
    canViewGolfLink,
    copyGolfLinkId,
    openProfile,
    openDirectChatWith,
    connectWithUser,
    cancelConnectionRequest,
    getConnectionStatus,
  } = useTeeBox();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<ConnectionFilter>('all');
  const [visibleCount, setVisibleCount] = useState(pageSize);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((u) => {
      if (filter === 'same_club' && homeClubIdForFilter && u.homeClubId !== homeClubIdForFilter) {
        return false;
      }
      if (filter === 'looking' && u.privacyLevel !== 'Looking for a Game') {
        return false;
      }
      if (filter === 'coaches' && !u.verifiedCoach) {
        return false;
      }
      if (!q) return true;
      const club = findClubById(state.clubs, u.homeClubId);
      return (
        u.name.toLowerCase().includes(q) ||
        u.handle.toLowerCase().includes(q) ||
        u.headline.toLowerCase().includes(q) ||
        (club && (club.name.toLowerCase().includes(q) || club.region.toLowerCase().includes(q)))
      );
    });
  }, [users, query, filter, homeClubIdForFilter, state.clubs]);

  const visible = filtered.slice(0, visibleCount);
  const remaining = filtered.length - visible.length;

  return (
    <div className="space-y-3">
      {(title || subtitle) && (
        <div>
          {title && (
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-[#1E292B]">{title}</h3>
              <span className="font-mono-num rounded-full bg-[#EDF4F1] px-2.5 py-0.5 text-[11px] font-bold text-[#164234]">
                {filtered.length}
                {filtered.length !== users.length ? ` / ${users.length}` : ''}
              </span>
            </div>
          )}
          {subtitle && <p className="mt-0.5 text-xs text-[#5A6B6E]">{subtitle}</p>}
        </div>
      )}

      {/* Search + Quick Filter Pills */}
      <div className="space-y-2">
        <div className="relative">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-[#5A6B6E]" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setVisibleCount(pageSize);
            }}
            placeholder="Search by name, club, region, or @handle..."
            className="w-full rounded-xl border border-[#E2E8E4] bg-[#F7F8F6] py-2 pr-8 pl-8.5 text-xs text-[#1E292B] placeholder:text-[#5A6B6E] focus:border-[#164234] focus:bg-white focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute top-2.5 right-2.5 text-[#5A6B6E] hover:text-[#1E292B]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {(
            [
              { id: 'all', label: `All (${users.length})` },
              ...(homeClubIdForFilter ? [{ id: 'same_club', label: 'Same Home Club' }] : []),
              { id: 'looking', label: 'Looking for a Game' },
              { id: 'coaches', label: 'Coach Pro' },
            ] as { id: ConnectionFilter; label: string }[]
          ).map((pill) => {
            const active = filter === pill.id;
            return (
              <button
                key={pill.id}
                type="button"
                onClick={() => {
                  setFilter(pill.id);
                  setVisibleCount(pageSize);
                }}
                className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  active
                    ? 'border-[#164234] bg-[#164234] text-white'
                    : 'border-[#E2E8E4] bg-white text-[#5A6B6E] hover:border-[#164234]/40 hover:text-[#164234]'
                }`}
              >
                {pill.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Paginated Golfer Cards */}
      {visible.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#CFD9D3] bg-[#FAFBF9] p-5 text-center text-xs text-[#5A6B6E]">
          {emptyMessage}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {visible.map((u) => {
            const club = findClubById(state.clubs, u.homeClubId);
            const isSelf = u.id === activeUser.id;
            const isConn = activeUser.connections.includes(u.id);
            return (
              <div
                key={u.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-[#E2E8E4] bg-[#FAFBF9] p-2.5 transition-colors hover:border-[#164234]/35 hover:bg-white"
              >
                <button
                  type="button"
                  onClick={() => (onSelectUser ? onSelectUser(u.id) : openProfile(u.id))}
                  className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                >
                  <Avatar user={u} size="sm" showRoleBadge />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-xs font-bold text-[#1E292B] hover:text-[#164234] hover:underline">
                        {u.name}
                      </span>
                      {u.verifiedCoach && <RoleBadge user={u} compact />}
                    </div>
                    <div className="truncate text-[11px] text-[#5A6B6E]">
                      <span className="font-mono-num font-semibold text-[#164234]">
                        GA {formatHandicap(u.handicap)}
                      </span>
                      {' · '}
                      {club?.name ?? 'Victoria'}
                    </div>
                    {canViewGolfLink(u) && u.golfLinkNumber && (
                      <span
                        role="button"
                        tabIndex={0}
                        onClick={(e) => {
                          e.stopPropagation();
                          copyGolfLinkId(u);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.stopPropagation();
                            copyGolfLinkId(u);
                          }
                        }}
                        title="Tap to copy GolfLink ID"
                        className="font-mono-num mt-1 inline-flex items-center gap-1 rounded bg-[#FBF6EC] px-1.5 py-0.5 text-[10px] font-bold text-[#8A6021] ring-1 ring-[#D4A359]/40 hover:bg-[#F3E5C5]"
                      >
                        <Hash className="h-2.5 w-2.5 text-[#D4A359]" />
                        {u.golfLinkNumber}
                        <Copy className="h-2.5 w-2.5 text-[#164234]" />
                      </span>
                    )}
                  </div>
                </button>

                {!isSelf && (
                  <div className="flex shrink-0 items-center gap-1">
                    {showMessageAction && isConn && (
                      <button
                        type="button"
                        onClick={() => openDirectChatWith(u.id)}
                        className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#EDF4F1] text-[#164234] hover:bg-[#164234] hover:text-white"
                        title={`Message ${u.name}`}
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                      </button>
                    )}
                    {showConnectAction && !isConn && (
                      getConnectionStatus(u.id) === 'outgoing_pending' ? (
                        <button
                          type="button"
                          onClick={() => cancelConnectionRequest(u.id)}
                          className="rounded-lg border border-[#D4A359]/60 bg-[#FBF6EC] px-2 py-1 text-[10px] font-bold text-[#8A6021]"
                          title="Request sent — click to withdraw"
                        >
                          Sent
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => connectWithUser(u.id)}
                          className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#164234] text-white hover:bg-[#1F5947]"
                          title={`Request connection with ${u.name}`}
                        >
                          <UserPlus className="h-3.5 w-3.5" />
                        </button>
                      )
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Load More Pagination */}
      {remaining > 0 && (
        <button
          type="button"
          onClick={() => setVisibleCount((c) => c + pageSize)}
          className="w-full rounded-xl border border-[#E2E8E4] bg-[#F7F8F6] py-2 text-xs font-bold text-[#164234] transition-colors hover:bg-[#EDF4F1]"
        >
          Show {Math.min(remaining, pageSize)} more ({remaining} remaining)
        </button>
      )}
    </div>
  );
};
