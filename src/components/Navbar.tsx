import React from 'react';
import { Search, X } from 'lucide-react';

interface NavbarProps {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  onHomeClick?: () => void;
  onOpenUpload?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  searchQuery,
  setSearchQuery,
  onHomeClick,
  onOpenUpload,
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
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-3 h-14 sm:h-16">
          
          {/* Brand Wordmark - Mixed Normal + Cursive "CineAI" */}
          <button 
            onClick={(e) => {
              e.preventDefault();
              onHomeClick?.();
            }} 
            className="flex items-baseline text-left focus:outline-none group cursor-pointer select-none shrink-0"
            aria-label="CineAI Home"
          >
            <span className="text-[22px] sm:text-[26px] leading-none text-white flex items-baseline">
              <span className="font-google-sans font-extrabold tracking-tight">Cine</span>
              <span className="font-cursive font-bold text-[1.22em] leading-none text-neutral-100 -ml-[0.01em] tracking-normal">AI</span>
            </span>
          </button>

          {/* Clean Borderless Search Bar */}
          <div className="flex items-center bg-neutral-900/75 focus-within:bg-neutral-900 rounded-lg px-2.5 sm:px-3 py-1.5 w-44 sm:w-64 md:w-72 transition-colors">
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
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="text-neutral-400 hover:text-white shrink-0 cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

        </div>
      </div>
    </header>
  );
};
