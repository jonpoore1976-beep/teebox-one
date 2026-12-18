import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  Flag,
  MapPin,
  PlusCircle,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useTeeBox } from '../store/TeeBoxContext';
import type { Club, Course } from '../types/teebox';

interface CanonicalClubPickerProps {
  selectedClubId?: string;
  selectedCourseId?: string;
  requireCourse?: boolean;
  label?: string;
  placeholder?: string;
  onChange: (clubId: string, courseId?: string) => void;
  onRequestMissing?: () => void;
  compact?: boolean;
}

export const CanonicalClubPicker: React.FC<CanonicalClubPickerProps> = ({
  selectedClubId,
  selectedCourseId,
  requireCourse = true,
  label = 'Victorian Club & Course',
  placeholder = 'Search 100+ Victorian clubs by name, suburb or region...',
  onChange,
  onRequestMissing,
  compact = false,
}) => {
  const { state } = useTeeBox();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const selectedClub = useMemo(
    () => state.clubs.find((c) => c.id === selectedClubId),
    [state.clubs, selectedClubId]
  );

  const selectedCourse = useMemo(
    () => selectedClub?.courses.find((c) => c.id === selectedCourseId),
    [selectedClub, selectedCourseId]
  );

  const filteredClubs = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? state.clubs.filter(
          (c) =>
            c.name.toLowerCase().includes(q) ||
            c.suburb.toLowerCase().includes(q) ||
            c.region.toLowerCase().includes(q) ||
            c.courses.some((cr) => cr.name.toLowerCase().includes(q))
        )
      : state.clubs;

    // Sort verified hubs first, then alphabetical
    return [...list].sort((a, b) => {
      if (a.verified !== b.verified) return a.verified ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
  }, [state.clubs, query]);

  const handleSelectClub = (club: Club) => {
    if (requireCourse && club.courses.length === 1) {
      onChange(club.id, club.courses[0].id);
      setOpen(false);
    } else if (!requireCourse) {
      onChange(club.id, undefined);
      setOpen(false);
    } else {
      // Multi-course club: immediately prompt user for the exact layout!
      onChange(club.id, '');
      setOpen(false);
    }
    setQuery('');
  };

  const handleSelectCourse = (course: Course) => {
    if (!selectedClub) return;
    onChange(selectedClub.id, course.id);
  };

  return (
    <div className="space-y-2">
      {label && (
        <div className="flex items-center justify-between">
          <label className="text-xs font-semibold tracking-wide text-[#1E292B]">
            {label}
          </label>
          {onRequestMissing && (
            <button
              type="button"
              onClick={onRequestMissing}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#164234] hover:text-[#B5833B] transition-colors"
            >
              <PlusCircle className="h-3 w-3" />
              Request Missing Club
            </button>
          )}
        </div>
      )}

      {/* Club Selector Trigger */}
      <div className="relative">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className={`flex w-full items-center justify-between rounded-xl border bg-white text-left transition-colors ${
            compact ? 'px-3 py-2 text-xs' : 'px-3.5 py-2.5 text-sm'
          } ${
            open
              ? 'border-[#164234] ring-2 ring-[#164234]/12'
              : 'border-[#E2E8E4] hover:border-[#164234]/50'
          }`}
        >
          <div className="flex min-w-0 items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-[#164234]" />
            {selectedClub ? (
              <div className="flex min-w-0 items-center gap-1.5 truncate">
                <span className="truncate font-semibold text-[#1E292B]">
                  {selectedClub.name}
                </span>
                {selectedClub.verified && (
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#D4A359]" />
                )}
                <span className="hidden truncate text-xs text-[#5A6B6E] sm:inline">
                  · {selectedClub.suburb}
                </span>
              </div>
            ) : (
              <span className="truncate text-[#5A6B6E]">{placeholder}</span>
            )}
          </div>
          <div className="flex items-center gap-1 pl-2">
            {selectedClub && (
              <span
                role="button"
                tabIndex={0}
                onClick={(e) => {
                  e.stopPropagation();
                  onChange('', '');
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.stopPropagation();
                    onChange('', '');
                  }
                }}
                className="rounded-full p-0.5 text-[#5A6B6E] hover:bg-[#F7F8F6] hover:text-[#1E292B]"
                title="Clear selection"
              >
                <X className="h-3.5 w-3.5" />
              </span>
            )}
            <ChevronDown
              className={`h-4 w-4 text-[#5A6B6E] transition-transform ${open ? 'rotate-180' : ''}`}
            />
          </div>
        </button>

        {/* Searchable Dropdown */}
        {open && (
          <div className="absolute z-40 mt-1.5 w-full overflow-hidden rounded-xl border border-[#E2E8E4] bg-white shadow-xl">
            <div className="flex items-center gap-2 border-b border-[#E2E8E4] bg-[#F7F8F6] px-3 py-2">
              <Search className="h-4 w-4 text-[#5A6B6E]" />
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Type club, suburb, or region (e.g. Sandhurst, Peninsula)..."
                className="w-full bg-transparent text-sm text-[#1E292B] placeholder:text-[#5A6B6E] focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="text-[#5A6B6E] hover:text-[#1E292B]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="max-h-60 overflow-y-auto divide-y divide-[#F0F3F1]">
              {filteredClubs.length === 0 ? (
                <div className="p-4 text-center text-xs text-[#5A6B6E]">
                  <p className="mb-2">No Victorian club matched “{query}”.</p>
                  {onRequestMissing && (
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        onRequestMissing();
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#164234] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1F5947]"
                    >
                      <PlusCircle className="h-3.5 w-3.5" />
                      Request Missing Club / Course
                    </button>
                  )}
                </div>
              ) : (
                filteredClubs.slice(0, 40).map((club) => {
                  const isSelected = club.id === selectedClubId;
                  return (
                    <button
                      key={club.id}
                      type="button"
                      onClick={() => handleSelectClub(club)}
                      className={`flex w-full items-center justify-between px-3.5 py-2.5 text-left transition-colors hover:bg-[#EDF4F1]/70 ${
                        isSelected ? 'bg-[#EDF4F1]' : ''
                      }`}
                    >
                      <div className="min-w-0 pr-2">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-sm font-semibold text-[#1E292B]">
                            {club.name}
                          </span>
                          {club.verified && (
                            <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-[#FBF6EC] px-1.5 py-0.5 text-[10px] font-bold text-[#9C6D27] ring-1 ring-[#D4A359]/40">
                              <ShieldCheck className="h-2.5 w-2.5 text-[#D4A359]" />
                              Hub
                            </span>
                          )}
                          {club.courses.length > 1 && (
                            <span className="shrink-0 rounded-full bg-[#F7F8F6] px-1.5 py-0.5 text-[10px] font-semibold text-[#5A6B6E] ring-1 ring-[#E2E8E4]">
                              {club.courses.length} layouts
                            </span>
                          )}
                        </div>
                        <p className="truncate text-xs text-[#5A6B6E]">
                          {club.suburb} {club.postcode} · {club.region} · {club.accessType}
                        </p>
                      </div>
                      {isSelected && <Check className="h-4 w-4 shrink-0 text-[#164234]" />}
                    </button>
                  );
                })
              )}
            </div>
            <div className="flex items-center justify-between border-t border-[#E2E8E4] bg-[#F7F8F6] px-3 py-1.5 text-[11px] text-[#5A6B6E]">
              <span>Showing official Victorian venues ({filteredClubs.length} matched)</span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="font-semibold text-[#164234]"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Multi-Course Layout Picker — Immediately Prompts User! */}
      {requireCourse && selectedClub && selectedClub.courses.length > 1 && (
        <div className="rounded-xl border border-[#D4A359]/50 bg-[#FBF6EC]/70 p-3">
          <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-[#164234]">
            <Flag className="h-3.5 w-3.5 text-[#D4A359]" />
            Select the exact {selectedClub.name} layout played:
          </div>
          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {selectedClub.courses.map((course) => {
              const active = course.id === selectedCourseId;
              return (
                <button
                  key={course.id}
                  type="button"
                  onClick={() => handleSelectCourse(course)}
                  className={`flex items-center justify-between rounded-lg border px-3 py-2 text-left text-xs transition-all ${
                    active
                      ? 'border-[#164234] bg-[#164234] text-white shadow-xs'
                      : 'border-[#E2E8E4] bg-white text-[#1E292B] hover:border-[#164234]/50'
                  }`}
                >
                  <div>
                    <div className="font-bold">{course.name}</div>
                    <div
                      className={`font-mono-num text-[11px] ${
                        active ? 'text-white/80' : 'text-[#5A6B6E]'
                      }`}
                    >
                      {course.holes}h · Par {course.par}
                      {course.lengthMetres ? ` · ${course.lengthMetres.toLocaleString()}m` : ''}
                    </div>
                  </div>
                  {active && <Check className="h-4 w-4 text-[#D4A359]" />}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Single-Course Confirmation Pill */}
      {requireCourse && selectedClub && selectedClub.courses.length === 1 && selectedCourse && (
        <div className="flex items-center justify-between rounded-lg bg-[#EDF4F1] px-3 py-1.5 text-xs text-[#164234]">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <Flag className="h-3.5 w-3.5 text-[#D4A359]" />
            {selectedCourse.name}
          </span>
          <span className="font-mono-num text-[11px] font-medium">
            {selectedCourse.holes}h · Par {selectedCourse.par}
            {selectedCourse.lengthMetres ? ` · ${selectedCourse.lengthMetres.toLocaleString()}m` : ''}
          </span>
        </div>
      )}
    </div>
  );
};
