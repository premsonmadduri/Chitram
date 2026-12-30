import React, { useState, useEffect } from 'react';
import {
  User,
  Bookmark,
  Download,
  Film,
  ChevronRight,
  Trash2,
  Pencil,
  Check,
  X,
} from 'lucide-react';

interface ProfileScreenProps {
  bookmarksCount: number;
  downloadsCount: number;
  totalMoviesCount: number;
  onOpenBookmarks: () => void;
  onOpenDownloads: () => void;
  onBrowseHome: () => void;
  onClearBookmarks: () => void;
  onClearDownloads: () => void;
}

const PROFILE_NAME_KEY = 'cineai_profile_name';

export const ProfileScreen: React.FC<ProfileScreenProps> = ({
  bookmarksCount,
  downloadsCount,
  totalMoviesCount,
  onOpenBookmarks,
  onOpenDownloads,
  onBrowseHome,
  onClearBookmarks,
  onClearDownloads,
}) => {
  const [displayName, setDisplayName] = useState<string>(() => {
    try {
      return localStorage.getItem(PROFILE_NAME_KEY)?.trim() || 'Guest Viewer';
    } catch {
      return 'Guest Viewer';
    }
  });
  const [isEditing, setIsEditing] = useState(false);
  const [draftName, setDraftName] = useState(displayName);

  useEffect(() => {
    try {
      localStorage.setItem(PROFILE_NAME_KEY, displayName);
    } catch (err) {
      console.warn('Failed to save profile name:', err instanceof Error ? err.message : String(err));
    }
  }, [displayName]);

  const handleSaveName = () => {
    const trimmed = draftName.trim();
    if (trimmed) {
      setDisplayName(trimmed.slice(0, 32));
    }
    setIsEditing(false);
  };

  const handleCancelEdit = () => {
    setDraftName(displayName);
    setIsEditing(false);
  };

  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || 'G';

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-6 sm:py-8 animate-in fade-in duration-200">
      {/* Page Title */}
      <div className="mb-6 flex items-center gap-2.5 border-b border-neutral-900 pb-4">
        <User className="w-5 h-5 text-white stroke-[2.2]" />
        <h1 className="text-lg sm:text-xl font-bold text-white tracking-tight">
          Account
        </h1>
      </div>

      {/* Profile Identity Card */}
      <div className="rounded-2xl bg-neutral-950 border border-neutral-900 p-5 flex items-center gap-4 mb-5">
        <div className="w-16 h-16 rounded-full bg-white text-black flex items-center justify-center text-xl font-black tracking-tight shrink-0 select-none">
          {initials}
        </div>

        <div className="flex-1 min-w-0">
          {isEditing ? (
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSaveName();
                  if (e.key === 'Escape') handleCancelEdit();
                }}
                maxLength={32}
                autoFocus
                placeholder="Enter display name"
                className="flex-1 min-w-0 bg-black border border-neutral-700 focus:border-white rounded-lg px-3 py-1.5 text-sm text-white outline-none"
              />
              <button
                type="button"
                onClick={handleSaveName}
                aria-label="Save name"
                className="p-1.5 rounded-lg bg-white text-black hover:bg-neutral-200 transition-colors cursor-pointer shrink-0"
              >
                <Check className="w-4 h-4 stroke-[2.5]" />
              </button>
              <button
                type="button"
                onClick={handleCancelEdit}
                aria-label="Cancel"
                className="p-1.5 rounded-lg bg-neutral-900 text-neutral-400 hover:text-white transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-bold text-white truncate">
                {displayName}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setDraftName(displayName);
                  setIsEditing(true);
                }}
                aria-label="Edit display name"
                className="p-1.5 rounded-lg text-neutral-500 hover:text-white hover:bg-neutral-900 transition-colors cursor-pointer shrink-0"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
          <p className="text-xs text-neutral-500 mt-0.5">
            CineAI Member
          </p>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-3 mb-6">
        <button
          type="button"
          onClick={onOpenBookmarks}
          className="rounded-xl bg-neutral-950 border border-neutral-900 hover:border-neutral-700 p-3.5 text-center transition-colors cursor-pointer"
        >
          <p className="text-lg sm:text-xl font-black text-white leading-none">
            {bookmarksCount}
          </p>
          <p className="text-[11px] text-neutral-400 mt-1.5 font-medium">
            Bookmarks
          </p>
        </button>

        <button
          type="button"
          onClick={onOpenDownloads}
          className="rounded-xl bg-neutral-950 border border-neutral-900 hover:border-neutral-700 p-3.5 text-center transition-colors cursor-pointer"
        >
          <p className="text-lg sm:text-xl font-black text-white leading-none">
            {downloadsCount}
          </p>
          <p className="text-[11px] text-neutral-400 mt-1.5 font-medium">
            Downloads
          </p>
        </button>

        <button
          type="button"
          onClick={onBrowseHome}
          className="rounded-xl bg-neutral-950 border border-neutral-900 hover:border-neutral-700 p-3.5 text-center transition-colors cursor-pointer"
        >
          <p className="text-lg sm:text-xl font-black text-white leading-none">
            {totalMoviesCount}
          </p>
          <p className="text-[11px] text-neutral-400 mt-1.5 font-medium">
            Movies
          </p>
        </button>
      </div>

      {/* Quick Actions */}
      <div className="rounded-2xl bg-neutral-950 border border-neutral-900 overflow-hidden divide-y divide-neutral-900">
        <button
          type="button"
          onClick={onOpenBookmarks}
          className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-white/[0.04] transition-colors cursor-pointer text-left"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-neutral-900 flex items-center justify-center text-white">
              <Bookmark className="w-4 h-4" />
            </div>
            <div>
              <p className="text-sm font-semibold text-white">Saved Bookmarks</p>
              <p className="text-xs text-neutral-500">
                {bookmarksCount === 0
                  ? 'No saved movies yet'
                  : `${bookmarksCount} saved ${bookmarksCount === 1 ? 'movie' : 'movies'}`}
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-neutral-500" />
        </button>

        <button
          type="button"
          onClick={onOpenDownloads}
          className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-white/[0.04] transition-colors cursor-pointer text-left"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-neutral-900 flex items-center justify-center text-white">
              <Download className="w-4 h-4" />
            </div>
            <div>
              <p className="text-sm font-semibold text-white">Downloads History</p>
              <p className="text-xs text-neutral-500">
                {downloadsCount === 0
                  ? 'No downloads yet'
                  : `${downloadsCount} ${downloadsCount === 1 ? 'item' : 'items'} in history`}
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-neutral-500" />
        </button>

        <button
          type="button"
          onClick={onBrowseHome}
          className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-white/[0.04] transition-colors cursor-pointer text-left"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-neutral-900 flex items-center justify-center text-white">
              <Film className="w-4 h-4" />
            </div>
            <div>
              <p className="text-sm font-semibold text-white">Browse Catalog</p>
              <p className="text-xs text-neutral-500">Explore trending movies</p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-neutral-500" />
        </button>
      </div>

      {/* Data Cleanup Actions */}
      {(bookmarksCount > 0 || downloadsCount > 0) && (
        <div className="mt-5 flex flex-wrap gap-2.5">
          {bookmarksCount > 0 && (
            <button
              type="button"
              onClick={onClearBookmarks}
              className="px-3.5 py-2 rounded-xl bg-neutral-950 border border-neutral-900 hover:border-red-900 text-neutral-400 hover:text-red-400 text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear Bookmarks</span>
            </button>
          )}
          {downloadsCount > 0 && (
            <button
              type="button"
              onClick={onClearDownloads}
              className="px-3.5 py-2 rounded-xl bg-neutral-950 border border-neutral-900 hover:border-red-900 text-neutral-400 hover:text-red-400 text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear Downloads</span>
            </button>
          )}
        </div>
      )}

      {/* Minimal Brand Wordmark */}
      <div className="mt-10 text-center text-neutral-600">
        <span className="text-sm font-google-sans font-bold tracking-tight">Cine</span>
        <span className="text-base font-cursive font-bold ml-0.5">AI</span>
      </div>
    </div>
  );
};
