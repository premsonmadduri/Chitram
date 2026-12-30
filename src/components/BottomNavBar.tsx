import React from 'react';
import { Home, Bookmark, User } from 'lucide-react';

export type BottomNavTab = 'home' | 'bookmarks' | 'profile';

interface BottomNavBarProps {
  activeTab: BottomNavTab;
  bookmarksCount: number;
  onHomeClick: () => void;
  onBookmarksClick: () => void;
  onProfileClick: () => void;
}

export const BottomNavBar: React.FC<BottomNavBarProps> = ({
  activeTab,
  bookmarksCount,
  onHomeClick,
  onBookmarksClick,
  onProfileClick,
}) => {
  const tabClass = (isActive: boolean) =>
    `relative flex flex-col items-center justify-center gap-1 min-w-[74px] sm:min-w-[82px] py-2 px-3 rounded-full transition-colors duration-200 cursor-pointer active:scale-95 ${
      isActive
        ? 'text-white'
        : 'text-neutral-500 hover:text-neutral-200'
    }`;

  return (
    <div className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] inset-x-0 z-40 flex justify-center px-4 pointer-events-none">
      <nav
        aria-label="Bottom Navigation"
        className="pointer-events-auto inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-neutral-950/85 backdrop-blur-xl border border-white/[0.12] shadow-[0_12px_36px_rgba(0,0,0,0.85)]"
      >
        {/* Home Tab */}
        <button
          type="button"
          onClick={onHomeClick}
          aria-label="Home"
          aria-current={activeTab === 'home' ? 'page' : undefined}
          className={tabClass(activeTab === 'home')}
        >
          <Home
            className={`w-5 h-5 shrink-0 ${
              activeTab === 'home' ? 'fill-current stroke-[2]' : 'stroke-[1.9]'
            }`}
          />
          <span
            className={`text-[10px] leading-none tracking-tight whitespace-nowrap ${
              activeTab === 'home' ? 'font-bold text-white' : 'font-medium'
            }`}
          >
            Home
          </span>
        </button>

        {/* Bookmarks Tab */}
        <button
          type="button"
          onClick={onBookmarksClick}
          aria-label="Bookmarks"
          aria-current={activeTab === 'bookmarks' ? 'page' : undefined}
          className={tabClass(activeTab === 'bookmarks')}
        >
          <div className="relative flex items-center justify-center">
            <Bookmark
              className={`w-5 h-5 shrink-0 ${
                activeTab === 'bookmarks'
                  ? 'fill-current stroke-[2]'
                  : 'stroke-[1.9]'
              }`}
            />
            {bookmarksCount > 0 && activeTab !== 'bookmarks' && (
              <span className="absolute -top-1.5 -right-2.5 min-w-[15px] h-[15px] px-1 rounded-full bg-white text-black text-[9px] font-black flex items-center justify-center leading-none">
                {bookmarksCount}
              </span>
            )}
          </div>
          <span
            className={`text-[10px] leading-none tracking-tight whitespace-nowrap ${
              activeTab === 'bookmarks' ? 'font-bold text-white' : 'font-medium'
            }`}
          >
            Bookmarks
          </span>
        </button>

        {/* Account Tab */}
        <button
          type="button"
          onClick={onProfileClick}
          aria-label="Account"
          aria-current={activeTab === 'profile' ? 'page' : undefined}
          className={tabClass(activeTab === 'profile')}
        >
          <User
            className={`w-5 h-5 shrink-0 ${
              activeTab === 'profile' ? 'fill-current stroke-[2]' : 'stroke-[1.9]'
            }`}
          />
          <span
            className={`text-[10px] leading-none tracking-tight whitespace-nowrap ${
              activeTab === 'profile' ? 'font-bold text-white' : 'font-medium'
            }`}
          >
            Account
          </span>
        </button>
      </nav>
    </div>
  );
};
