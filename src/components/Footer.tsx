import React from 'react';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-black bg-gradient-to-t from-white/[0.12] via-white/[0.04] to-transparent text-neutral-400 py-8 px-4 sm:px-6 lg:px-8 mt-12">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
        <div className="flex items-baseline gap-2 select-none">
          <span className="text-[19px] sm:text-[21px] leading-none text-white flex items-baseline">
            <span className="font-google-sans font-extrabold tracking-tight">Chi</span>
            <span className="font-cursive font-bold text-[1.24em] leading-none text-neutral-100 -ml-[0.02em] tracking-normal">tram</span>
          </span>
          <span className="text-neutral-500">• Movie Streaming & Downloads</span>
        </div>
        <p>© {new Date().getFullYear()} Chitram. All rights reserved.</p>
      </div>
    </footer>
  );
};
