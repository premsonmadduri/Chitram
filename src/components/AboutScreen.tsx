import React from 'react';
import { ArrowLeft, Tv, Download, Bookmark, Smartphone, Bug, Film } from 'lucide-react';
import { AiMorphWord } from './AiMorphWord';

interface AboutScreenProps {
  totalMovies: number;
  onBackHome: () => void;
  onOpenBugReport: () => void;
}

export const AboutScreen: React.FC<AboutScreenProps> = ({
  totalMovies,
  onBackHome,
  onOpenBugReport
}) => {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 animate-in fade-in duration-200">
      {/* Back to Home */}
      <div className="mb-6">
        <button
          type="button"
          onClick={onBackHome}
          aria-label="Back to Home"
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-neutral-900/75 hover:bg-neutral-800 text-neutral-300 hover:text-white text-xs font-medium transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Home</span>
        </button>
      </div>

      {/* Brand Header */}
      <section className="text-center pb-8 sm:pb-10 border-b border-neutral-900">
        <div className="inline-flex items-baseline justify-center select-none mb-3">
          <span className="text-4xl sm:text-5xl leading-none text-white flex items-baseline">
            <span className="font-google-sans font-extrabold tracking-tight">Cine</span>
            <span className="font-cursive font-bold text-[1.22em] leading-none text-neutral-100 -ml-[0.01em] tracking-normal">AI</span>
          </span>
        </div>
        <h1 className="text-lg sm:text-2xl font-bold tracking-tight">
          <span className="bg-gradient-to-b from-white via-neutral-200 to-neutral-400 bg-clip-text text-transparent">
            Welcome to the
          </span>
          <AiMorphWord />
          <span className="bg-gradient-to-b from-white via-neutral-200 to-neutral-400 bg-clip-text text-transparent">
            Universe
          </span>
        </h1>
        <p className="text-xs sm:text-sm text-neutral-400 mt-3 leading-relaxed max-w-2xl mx-auto">
          CineAI is built for smooth, distraction-free movie streaming and direct downloads across every screen.
          Browse trending releases, save favorites to your watchlist, and enjoy clean playback without clutter.
        </p>
      </section>

      {/* Core Highlights */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-8 border-b border-neutral-900">
        <div className="rounded-xl bg-neutral-950/90 border border-neutral-900 p-5 space-y-2">
          <div className="w-9 h-9 rounded-lg bg-neutral-900 flex items-center justify-center text-white">
            <Tv className="w-4 h-4" />
          </div>
          <h2 className="text-sm font-bold text-white">HD &amp; 4K Streaming</h2>
          <p className="text-xs text-neutral-400 leading-relaxed">
            Built-in streaming support tuned for fast playback on mobile browsers, tablets, and desktops.
          </p>
        </div>

        <div className="rounded-xl bg-neutral-950/90 border border-neutral-900 p-5 space-y-2">
          <div className="w-9 h-9 rounded-lg bg-neutral-900 flex items-center justify-center text-white">
            <Download className="w-4 h-4" />
          </div>
          <h2 className="text-sm font-bold text-white">Direct Downloads</h2>
          <p className="text-xs text-neutral-400 leading-relaxed">
            One-tap native downloads right from the movie page for offline viewing anytime you want.
          </p>
        </div>

        <div className="rounded-xl bg-neutral-950/90 border border-neutral-900 p-5 space-y-2">
          <div className="w-9 h-9 rounded-lg bg-neutral-900 flex items-center justify-center text-white">
            <Bookmark className="w-4 h-4" />
          </div>
          <h2 className="text-sm font-bold text-white">Personal Watchlist</h2>
          <p className="text-xs text-neutral-400 leading-relaxed">
            Bookmark movies directly on your device for instant access later—no account or sign-in required.
          </p>
        </div>
      </section>

      {/* Platform Summary */}
      <section className="py-8 border-b border-neutral-900">
        <h2 className="text-sm sm:text-base font-bold text-white mb-4">At a Glance</h2>
        <div className="grid grid-cols-3 gap-3 sm:gap-4">
          <div className="rounded-xl bg-neutral-950/80 border border-neutral-900 p-4 text-center">
            <p className="text-lg sm:text-2xl font-extrabold text-white">{totalMovies}</p>
            <p className="text-[11px] sm:text-xs text-neutral-400 mt-1">Catalog Titles</p>
          </div>
          <div className="rounded-xl bg-neutral-950/80 border border-neutral-900 p-4 text-center">
            <div className="flex items-center justify-center text-white h-7 sm:h-8">
              <Smartphone className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <p className="text-[11px] sm:text-xs text-neutral-400 mt-1">All Devices</p>
          </div>
          <div className="rounded-xl bg-neutral-950/80 border border-neutral-900 p-4 text-center">
            <p className="text-lg sm:text-2xl font-extrabold text-white">v1.0</p>
            <p className="text-[11px] sm:text-xs text-neutral-400 mt-1">Current Build</p>
          </div>
        </div>
      </section>

      {/* Footer Actions */}
      <section className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
        <p className="text-xs text-neutral-500 text-center sm:text-left">
          Spotted a broken stream link or display glitch? Let us know from the Bug Report page.
        </p>
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenBugReport}
            className="px-3.5 py-2 rounded-lg bg-neutral-900/90 hover:bg-neutral-800 text-neutral-200 hover:text-white text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Bug className="w-3.5 h-3.5" />
            <span>Report a Bug</span>
          </button>
          <button
            type="button"
            onClick={onBackHome}
            className="px-3.5 py-2 rounded-lg bg-white text-black hover:bg-neutral-200 text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Film className="w-3.5 h-3.5" />
            <span>Browse Movies</span>
          </button>
        </div>
      </section>
    </div>
  );
};
