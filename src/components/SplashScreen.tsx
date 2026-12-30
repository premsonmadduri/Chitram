import React, { useEffect, useState, useRef } from 'react';

interface SplashScreenProps {
  onFinish: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onFinish }) => {
  const [phase, setPhase] = useState<'writing' | 'glowing' | 'closing'>('writing');
  const [ready, setReady] = useState(false);
  const [viewBox, setViewBox] = useState('0 0 360 120');
  const groupRef = useRef<SVGGElement | null>(null);
  const timersRef = useRef<number[]>([]);

  // Wait briefly for web fonts so the real cursive AI + Google Sans Cine curves render cleanly
  useEffect(() => {
    let active = true;

    const start = () => {
      if (!active) return;
      try {
        if (groupRef.current) {
          const bbox = groupRef.current.getBBox();
          if (bbox.width > 0 && bbox.height > 0) {
            const padX = 24;
            const padY = 20;
            setViewBox(
              `${bbox.x - padX} ${bbox.y - padY} ${bbox.width + padX * 2} ${bbox.height + padY * 2}`
            );
          }
        }
      } catch {
        // Fallback default viewBox stays intact
      }
      setReady(true);

      const tGlow = window.setTimeout(() => {
        setPhase('glowing');
      }, 1950);

      const tClose = window.setTimeout(() => {
        setPhase('closing');
      }, 2750);

      const tDone = window.setTimeout(() => {
        onFinish();
      }, 3250);

      timersRef.current = [tGlow, tClose, tDone];
    };

    if (typeof document !== 'undefined' && document.fonts && document.fonts.ready) {
      let started = false;
      const fallbackTimer = window.setTimeout(() => {
        if (!started) {
          started = true;
          start();
        }
      }, 350);

      document.fonts.ready.then(() => {
        if (!started) {
          started = true;
          window.clearTimeout(fallbackTimer);
          start();
        }
      });

      return () => {
        active = false;
        window.clearTimeout(fallbackTimer);
        timersRef.current.forEach((id) => window.clearTimeout(id));
      };
    } else {
      start();
      return () => {
        active = false;
        timersRef.current.forEach((id) => window.clearTimeout(id));
      };
    }
  }, [onFinish]);

  const handleSkip = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    setPhase('closing');
    const tDone = window.setTimeout(() => {
      onFinish();
    }, 300);
    timersRef.current = [tDone];
  };

  return (
    <div
      onClick={handleSkip}
      role="status"
      aria-label="Loading CineAI"
      className={`fixed inset-0 z-[100] bg-black flex items-center justify-center transition-opacity duration-500 ease-out select-none px-6 ${
        phase === 'closing' ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div
        className={`relative flex items-center justify-center w-full max-w-[165px] sm:max-w-[200px] transition-transform duration-500 ease-out ${
          phase === 'closing' ? 'scale-105' : 'scale-100'
        }`}
      >
        {/* Subtle final ambient glow behind the wordmark */}
        <div
          aria-hidden="true"
          className={`absolute -inset-x-6 -inset-y-4 rounded-full bg-white/15 blur-2xl pointer-events-none ${
            phase === 'glowing' || phase === 'closing'
              ? 'animate-cineai-halo'
              : 'opacity-0'
          }`}
        />

        {/* Real SVG stroke-draw handwriting animation */}
        <svg
          viewBox={viewBox}
          className={`relative w-full h-auto overflow-visible ${
            phase === 'glowing' || phase === 'closing'
              ? 'animate-cineai-svg-glow'
              : ''
          }`}
          aria-hidden="true"
        >
          <g ref={groupRef}>
            <text
              x="212"
              y="82"
              textAnchor="end"
              fill="#ffffff"
              stroke="#ffffff"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              fontSize="66"
              fontWeight="800"
              className={`font-google-sans ${ready ? 'cineai-stroke-cine' : 'opacity-0'}`}
            >
              Cine
            </text>
            <text
              x="214"
              y="82"
              textAnchor="start"
              fill="#f5f5f5"
              stroke="#f5f5f5"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              fontSize="80"
              fontWeight="700"
              className={`font-cursive ${ready ? 'cineai-stroke-ai' : 'opacity-0'}`}
            >
              AI
            </text>
          </g>
        </svg>
      </div>
    </div>
  );
};
