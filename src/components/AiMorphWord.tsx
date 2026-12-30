import React, { useEffect, useRef } from 'react';

interface Point {
  x: number;
  y: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  driftX: number;
  driftY: number;
  phase: number;
  size: number;
  tint: string;
}

function sampleShapePoints(
  width: number,
  height: number,
  drawFn: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  targetCount: number
): Point[] {
  const off = document.createElement('canvas');
  const scale = 2;
  off.width = Math.max(2, Math.round(width * scale));
  off.height = Math.max(2, Math.round(height * scale));
  const ctx = off.getContext('2d', { willReadFrequently: true });
  if (!ctx) return [];

  ctx.clearRect(0, 0, off.width, off.height);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#ffffff';
  drawFn(ctx, width, height);

  const img = ctx.getImageData(0, 0, off.width, off.height).data;
  const candidates: Point[] = [];
  const step = Math.max(2, Math.round(Math.min(off.width, off.height) / 28));

  for (let y = 0; y < off.height; y += step) {
    for (let x = 0; x < off.width; x += step) {
      const alpha = img[(y * off.width + x) * 4 + 3];
      if (alpha > 130) {
        candidates.push({ x: x / scale, y: y / scale });
      }
    }
  }

  if (candidates.length === 0) return [];

  const picked: Point[] = [];
  const count = Math.min(targetCount, candidates.length);
  if (candidates.length <= targetCount) {
    for (let i = 0; i < targetCount; i++) {
      const src = candidates[i % candidates.length];
      picked.push({
        x: src.x + (Math.random() - 0.5) * 1.1,
        y: src.y + (Math.random() - 0.5) * 1.1,
      });
    }
  } else {
    const stride = candidates.length / count;
    for (let i = 0; i < count; i++) {
      const idx = Math.min(candidates.length - 1, Math.floor(i * stride));
      picked.push(candidates[idx]);
    }
    while (picked.length < targetCount) {
      const src = candidates[Math.floor(Math.random() * candidates.length)];
      picked.push({ x: src.x, y: src.y });
    }
  }

  return picked;
}

function drawAiShape(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const fontSize = Math.min(h * 0.9, w * 0.68);
  ctx.font = `900 ${fontSize}px "Google Sans", "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('AI', w / 2, h / 2 + fontSize * 0.04);
}

function drawMovieLogoShape(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const cx = w / 2;
  const cy = h / 2;
  const frameW = Math.min(w * 0.72, h * 1.08);
  const frameH = frameW * 0.72;
  const r = Math.min(frameW, frameH) * 0.22;
  const x = cx - frameW / 2;
  const y = cy - frameH / 2;

  ctx.lineWidth = Math.max(2.2, frameH * 0.13);
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + frameW - r, y);
  ctx.quadraticCurveTo(x + frameW, y, x + frameW, y + r);
  ctx.lineTo(x + frameW, y + frameH - r);
  ctx.quadraticCurveTo(x + frameW, y + frameH, x + frameW - r, y + frameH);
  ctx.lineTo(x + r, y + frameH);
  ctx.quadraticCurveTo(x, y + frameH, x, y + frameH - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
  ctx.stroke();

  const triSize = frameH * 0.44;
  const offset = triSize * 0.12;
  ctx.beginPath();
  ctx.moveTo(cx - triSize * 0.42 + offset, cy - triSize * 0.54);
  ctx.lineTo(cx + triSize * 0.62 + offset, cy);
  ctx.lineTo(cx - triSize * 0.42 + offset, cy + triSize * 0.54);
  ctx.closePath();
  ctx.fill();
}

function easeInOutCubic(x: number): number {
  const c = Math.max(0, Math.min(1, x));
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

const DOT_TINTS = ['#ffffff', '#e0f2fe', '#bae6fd', '#7dd3fc'];

export const AiMorphWord: React.FC = () => {
  const wrapperRef = useRef<HTMLSpanElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    const canvas = canvasRef.current;
    if (!wrapper || !canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let width = 100;
    let height = 60;
    let padX = 16;
    let padY = 12;
    let aiPoints: Point[] = [];
    let moviePoints: Point[] = [];
    let particles: Particle[] = [];
    const particleCount = 68;

    const buildScene = () => {
      const rect = wrapper.getBoundingClientRect();
      width = Math.max(36, rect.width);
      height = Math.max(24, rect.height);
      padX = Math.max(10, Math.round(width * 0.22));
      padY = Math.max(8, Math.round(height * 0.24));

      const fullW = width + padX * 2;
      const fullH = height + padY * 2;
      const dpr = Math.min(2, window.devicePixelRatio || 1);

      canvas.width = Math.round(fullW * dpr);
      canvas.height = Math.round(fullH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      aiPoints = sampleShapePoints(width, height, drawAiShape, particleCount).map((p) => ({
        x: p.x + padX,
        y: p.y + padY,
      }));
      moviePoints = sampleShapePoints(width, height, drawMovieLogoShape, particleCount).map((p) => ({
        x: p.x + padX,
        y: p.y + padY,
      }));

      for (let i = moviePoints.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = moviePoints[i];
        moviePoints[i] = moviePoints[j];
        moviePoints[j] = tmp;
      }

      const cx = fullW / 2;
      const cy = fullH / 2;
      const dotBase = Math.max(0.85, Math.min(1.5, height * 0.024));

      particles = Array.from({ length: particleCount }, (_, i) => {
        const angle = (i / particleCount) * Math.PI * 2 + Math.random() * 0.6;
        const radiusX = width * (0.22 + Math.random() * 0.28);
        const radiusY = height * (0.32 + Math.random() * 0.34);
        return {
          x: cx + Math.cos(angle) * radiusX,
          y: cy + Math.sin(angle) * radiusY,
          vx: 0,
          vy: 0,
          driftX: cx + Math.cos(angle) * radiusX,
          driftY: cy + Math.sin(angle) * radiusY,
          phase: Math.random() * Math.PI * 2,
          size: dotBase * (0.75 + Math.random() * 0.5),
          tint: DOT_TINTS[i % DOT_TINTS.length],
        };
      });
    };

    buildScene();

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        buildScene();
      });
    }

    const resizeObserver = new ResizeObserver(() => {
      buildScene();
    });
    resizeObserver.observe(wrapper);

    // Total 8.0s seamless loop:
    // 0.0–1.0s:   Dots form AI silhouette
    // 0.85–1.25s: Crossfade dots -> crisp solid glowing "AI"
    // 1.25–2.85s: Hold razor-sharp "AI" (no obstructing dots)
    // 2.85–3.25s: Crossfade crisp "AI" -> dots dissolve outward
    // 3.25–4.0s:  Floating neural network cloud
    // 4.0–5.0s:   Dots form Movie Play Logo silhouette
    // 4.85–5.25s: Crossfade dots -> crisp solid glowing Movie Logo
    // 5.25–6.85s: Hold razor-sharp Movie Logo (no obstructing dots)
    // 6.85–7.25s: Crossfade crisp Movie Logo -> dots dissolve outward
    // 7.25–8.0s:  Floating neural network cloud
    const CYCLE_MS = 8000;
    const startTime = performance.now();

    const drawCrispGradientShape = (
      shapeFn: (c: CanvasRenderingContext2D, w: number, h: number) => void,
      alpha: number
    ) => {
      if (alpha <= 0.01) return;
      ctx.save();
      ctx.translate(padX, padY);
      ctx.globalAlpha = alpha;

      const grad = ctx.createLinearGradient(0, height * 0.1, width, height * 0.9);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.55, '#e0f2fe');
      grad.addColorStop(1, '#7dd3fc');

      ctx.fillStyle = grad;
      ctx.strokeStyle = grad;
      ctx.shadowColor = 'rgba(125, 211, 252, 0.55)';
      ctx.shadowBlur = Math.max(8, height * 0.24);
      shapeFn(ctx, width, height);
      ctx.restore();
    };

    const renderFrame = (now: number) => {
      const fullW = width + padX * 2;
      const fullH = height + padY * 2;
      ctx.clearRect(0, 0, fullW, fullH);

      if (prefersReducedMotion) {
        drawCrispGradientShape(drawAiShape, 1);
        return;
      }

      const t = (now - startTime) % CYCLE_MS;
      const sec = now * 0.001;

      let targetMode: 'ai' | 'movie' | 'scatter' = 'scatter';
      let solidAiAlpha = 0;
      let solidMovieAlpha = 0;
      let dotsAlpha = 1;

      if (t < 1000) {
        targetMode = 'ai';
        const fade = easeInOutCubic((t - 780) / 220);
        solidAiAlpha = fade * 0.65;
        dotsAlpha = 1 - fade * 0.35;
      } else if (t < 1300) {
        targetMode = 'ai';
        const fade = easeInOutCubic((t - 1000) / 300);
        solidAiAlpha = 0.65 + fade * 0.35;
        dotsAlpha = (1 - fade) * 0.65;
      } else if (t < 2850) {
        targetMode = 'ai';
        solidAiAlpha = 1;
        dotsAlpha = 0;
      } else if (t < 3250) {
        targetMode = 'scatter';
        const fade = easeInOutCubic((t - 2850) / 400);
        solidAiAlpha = 1 - fade;
        dotsAlpha = fade;
      } else if (t < 4000) {
        targetMode = 'scatter';
        dotsAlpha = 1;
      } else if (t < 5000) {
        targetMode = 'movie';
        const fade = easeInOutCubic((t - 4780) / 220);
        solidMovieAlpha = fade * 0.65;
        dotsAlpha = 1 - fade * 0.35;
      } else if (t < 5300) {
        targetMode = 'movie';
        const fade = easeInOutCubic((t - 5000) / 300);
        solidMovieAlpha = 0.65 + fade * 0.35;
        dotsAlpha = (1 - fade) * 0.65;
      } else if (t < 6850) {
        targetMode = 'movie';
        solidMovieAlpha = 1;
        dotsAlpha = 0;
      } else if (t < 7250) {
        targetMode = 'scatter';
        const fade = easeInOutCubic((t - 6850) / 400);
        solidMovieAlpha = 1 - fade;
        dotsAlpha = fade;
      } else {
        targetMode = 'scatter';
        dotsAlpha = 1;
      }

      // Physics step always runs so dots smoothly burst right from the shape silhouette
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        let tx = p.driftX;
        let ty = p.driftY;
        let spring = 0.05;
        let damping = 0.8;

        if (targetMode === 'ai' && aiPoints[i]) {
          tx = aiPoints[i].x;
          ty = aiPoints[i].y;
          spring = 0.115;
          damping = 0.72;
        } else if (targetMode === 'movie' && moviePoints[i]) {
          tx = moviePoints[i].x;
          ty = moviePoints[i].y;
          spring = 0.115;
          damping = 0.72;
        } else {
          tx = p.driftX + Math.sin(sec * 1.45 + p.phase) * (width * 0.12);
          ty = p.driftY + Math.cos(sec * 1.25 + p.phase * 1.3) * (height * 0.12);
          spring = 0.048;
          damping = 0.82;
        }

        p.vx = (p.vx + (tx - p.x) * spring) * damping;
        p.vy = (p.vy + (ty - p.y) * spring) * damping;
        p.x += p.vx;
        p.y += p.vy;
      }

      // 1. Draw neural network dots & connecting lines only when dotsAlpha > 0
      if (dotsAlpha > 0.01) {
        ctx.save();
        ctx.globalAlpha = dotsAlpha;

        const maxConnDist =
          targetMode === 'scatter'
            ? Math.max(18, height * 0.56)
            : Math.max(11, height * 0.28);
        const maxConnSq = maxConnDist * maxConnDist;

        ctx.lineWidth = Math.max(0.55, Math.min(0.95, height * 0.015));
        for (let i = 0; i < particles.length; i++) {
          const a = particles[i];
          let connections = 0;
          for (let j = i + 1; j < particles.length; j++) {
            if (connections >= 4) break;
            const b = particles[j];
            const dx = a.x - b.x;
            const dy = a.y - b.y;
            const distSq = dx * dx + dy * dy;
            if (distSq < maxConnSq) {
              const dist = Math.sqrt(distSq);
              const strength = 1 - dist / maxConnDist;
              ctx.strokeStyle = `rgba(125, 211, 252, ${(strength * 0.55).toFixed(3)})`;
              ctx.beginPath();
              ctx.moveTo(a.x, a.y);
              ctx.lineTo(b.x, b.y);
              ctx.stroke();
              connections++;
            }
          }
        }

        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          if (i % 2 === 0) {
            ctx.fillStyle = 'rgba(125, 211, 252, 0.24)';
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size * 2.0, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = p.tint;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }

      // 2. Draw razor-sharp solid AI text & Cinema Play logo once dots lock in
      drawCrispGradientShape(drawAiShape, solidAiAlpha);
      drawCrispGradientShape(drawMovieLogoShape, solidMovieAlpha);

      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
    };
  }, []);

  return (
    <span
      ref={wrapperRef}
      className="relative inline-block w-[1.42em] h-[1.06em] align-[-0.18em] mx-[0.12em] select-none"
    >
      <span className="sr-only">AI</span>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="absolute -inset-x-[22%] -inset-y-[24%] w-[144%] h-[148%] pointer-events-none"
      />
    </span>
  );
};
