import React from 'react';
import { Search, X, Bookmark, Home, Info, Bug } from 'lucide-react';

export type NavActivePage = 'home' | 'about' | 'bug' | 'bookmarks';

interface NavbarProps {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  activePage?: NavActivePage;
  onHomeClick?: () => void;
  onOpenAbout?: () => void;
  onOpenBug?: () => void;
  onOpenUpload?: () => void;
  bookmarksCount?: number;
  onOpenBookmarks?: () => void;
  isBookmarksActive?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  searchQuery,
  setSearchQuery,
  activePage = 'home',
  onHomeClick,
  onOpenAbout,
  onOpenBug,
  onOpenUpload,
  bookmarksCount = 0,
  onOpenBookmarks,
  isBookmarksActive = false
}) => {
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      if (searchQuery.trim() === 'Prems@3738') {
        e.preventDefault();
        onOpenUpload?.();
        setSearchQuery('');
      }
    }
  };

  const handleSearchChange = (val: string) => {
    if (val.trim() === 'Prems@3738') {
      onOpenUpload?.();
      setSearchQuery('');
      return;
    }
    setSearchQuery(val);
  };

  return (
    <header className="sticky top-0 z-40 bg-black/90 bg-gradient-to-b from-white/[0.12] via-white/[0.06] via-50% to-transparent backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-2 h-14 sm:h-16">
          
          {/* Brand Wordmark - Mixed Normal + Cursive "CineAI" */}
          <button 
            onClick={(e) => {
              e.preventDefault();
              onHomeClick?.();
            }} 
            className="flex items-baseline text-left focus:outline-none group cursor-pointer select-none shrink-0"
            aria-label="CineAI Home"
          >
            <span className="text-[19px] sm:text-[26px] leading-none text-white flex items-baseline">
              <span className="font-google-sans font-extrabold tracking-tight">Cine</span>
              <span className="font-cursive font-bold text-[1.22em] leading-none text-neutral-100 -ml-[0.01em] tracking-normal">AI</span>
            </span>
          </button>

          {/* Home / About / Bug Icons + Search Bar + Bookmark Button on Right */}
          <div className="flex items-center gap-1 sm:gap-2 min-w-0">
            {/* Navigation Icons directly to the left of the Search Bar */}
            <nav className="flex items-center gap-0.5 sm:gap-1 shrink-0" aria-label="Primary Navigation">
              <button
                type="button"
                onClick={onHomeClick}
                title="Home"
                aria-label="Home"
                aria-current={activePage === 'home' ? 'page' : undefined}
                className={`p-1.5 sm:p-2 rounded-lg transition-all flex items-center justify-center cursor-pointer active:scale-95 ${
                  activePage === 'home'
                    ? 'bg-white text-black'
                    : 'text-neutral-400 hover:text-white hover:bg-neutral-900/75'
                }`}
              >
                <Home className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>

              <button
                type="button"
                onClick={onOpenAbout}
                title="About"
                aria-label="About"
                aria-current={activePage === 'about' ? 'page' : undefined}
                className={`p-1.5 sm:p-2 rounded-lg transition-all flex items-center justify-center cursor-pointer active:scale-95 ${
                  activePage === 'about'
                    ? 'bg-white text-black'
                    : 'text-neutral-400 hover:text-white hover:bg-neutral-900/75'
                }`}
              >
                <Info className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>

              <button
                type="button"
                onClick={onOpenBug}
                title="Report a Bug"
                aria-label="Report a Bug"
                aria-current={activePage === 'bug' ? 'page' : undefined}
                className={`p-1.5 sm:p-2 rounded-lg transition-all flex items-center justify-center cursor-pointer active:scale-95 ${
                  activePage === 'bug'
                    ? 'bg-white text-black'
                    : 'text-neutral-400 hover:text-white hover:bg-neutral-900/75'
                }`}
              >
                <Bug className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>
            </nav>

            {/* Search Input */}
            <div className="flex items-center bg-neutral-900/75 focus-within:bg-neutral-900 rounded-lg px-2 sm:px-2.5 py-1.5 w-24 min-[390px]:w-28 sm:w-52 md:w-60 transition-colors">
              <Search className="w-3.5 h-3.5 text-neutral-400 mr-1.5 shrink-0" />
              <input
                type="text"
                placeholder="Search..."
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                onKeyDown={handleKeyDown}
                className="bg-transparent text-xs text-white placeholder-neutral-500 focus:outline-none w-full min-w-0"
              />
              {searchQuery && (
                <button type="button" onClick={() => setSearchQuery('')} className="text-neutral-400 hover:text-white shrink-0">
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            {/* Bookmark Button right next to Search bar */}
            <button
              type="button"
              onClick={onOpenBookmarks}
              title="Bookmarks"
              aria-label="Bookmarks"
              className={`p-1.5 sm:p-2 rounded-lg transition-all flex items-center justify-center relative cursor-pointer active:scale-95 shrink-0 ${
                isBookmarksActive
                  ? 'bg-white text-black'
                  : 'bg-neutral-900/75 text-neutral-300 hover:text-white hover:bg-neutral-800/90'
              }`}
            >
              <Bookmark className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${bookmarksCount > 0 || isBookmarksActive ? 'fill-current' : ''}`} />
              {bookmarksCount > 0 && !isBookmarksActive && (
                <span className="absolute -top-1 -right-1 min-w-[15px] h-[15px] px-1 rounded-full bg-white text-black text-[9px] font-black flex items-center justify-center">
                  {bookmarksCount}
                </span>
              )}
            </button>
          </div>

        </div>
      </div>
    </header>
  );
};
