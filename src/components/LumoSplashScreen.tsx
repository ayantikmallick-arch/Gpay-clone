import React, { useEffect, useRef, useState } from 'react';
import { ThemeMode } from '../types';

interface LumoSplashScreenProps {
  theme?: ThemeMode;
  onComplete?: () => void;
}

const PETAL_COLORS = ['#3B6FF5', '#EF5350', '#FFB300', '#2EAD6B'];
const START_ANGLES = [Math.PI, 1.5 * Math.PI, 0, 0.5 * Math.PI];
const DIR_X = [-1, 1, 1, -1];
const DIR_Y = [-1, -1, 1, 1];

// Cubic bezier evaluator matching Compose Motion.Decelerate / Standard / InOut
function cubicBezier(p1x: number, p1y: number, p2x: number, p2y: number, t: number): number {
  const u = 1 - t;
  const tt = t * t;
  const uu = u * u;
  const ttt = tt * t;
  // Approximate y from t directly (smooth for monotonic curves)
  const _x = 3 * uu * t * p1x + 3 * u * tt * p2x + ttt;
  void _x;
  return 3 * uu * t * p1y + 3 * u * tt * p2y + ttt;
}

const easeDecelerate = (t: number) => cubicBezier(0.05, 0.7, 0.1, 1, Math.min(1, Math.max(0, t)));
const easeStandard = (t: number) => cubicBezier(0.2, 0, 0, 1, Math.min(1, Math.max(0, t)));
const easeInOut = (t: number) => cubicBezier(0.4, 0, 0.2, 1, Math.min(1, Math.max(0, t)));

export const LumoSplashScreen: React.FC<LumoSplashScreenProps> = ({
  theme = 'light',
  onComplete,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [wordState, setWordState] = useState({ alpha: 0, widthPct: 0 });
  const [showBar, setShowBar] = useState(false);
  const isDark = theme === 'dark';

  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    let completed = false;

    const render = (now: number) => {
      const elapsed = now - start;

      // Timeline matching SplashScreen.kt:
      // 0..760ms: petals (staggered 70ms, 520ms each) + settle (760ms)
      // 760..1120ms: word "Pay" fades/slides in (360ms)
      // 1120..1520ms: dwell (400ms)
      // 1520..2080ms: collapse wordmark (560ms)
      // 2080ms+: show loading bar, finish at 2450ms

      const settleT = easeDecelerate(elapsed / 760);
      const wordInT = elapsed < 760 ? 0 : easeStandard((elapsed - 760) / 360);
      const collapseT = elapsed < 1520 ? 0 : easeInOut((elapsed - 1520) / 560);

      setWordState({
        alpha: wordInT * (1 - collapseT),
        widthPct: wordInT > 0 ? 1 - collapseT : 0,
      });

      if (elapsed >= 2000) {
        setShowBar(true);
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const dpr = window.devicePixelRatio || 1;
        const size = 72;
        if (canvas.width !== size * dpr) {
          canvas.width = size * dpr;
          canvas.height = size * dpr;
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.save();
          ctx.scale(dpr, dpr);
          ctx.clearRect(0, 0, size, size);

          const cx = size / 2;
          const cy = size / 2;
          const gap = size * 0.045;
          const outerR = size / 2 - gap;
          const stroke = outerR * 0.24;
          const r = outerR - stroke / 2;

          ctx.translate(cx, cy);
          ctx.rotate(((1 - settleT) * -45 * Math.PI) / 180);
          const sScale = 0.9 + 0.1 * settleT;
          ctx.scale(sScale, sScale);
          ctx.translate(-cx, -cy);

          for (let i = 0; i < 4; i++) {
            const delay = i * 70;
            const p = elapsed < delay ? 0 : easeDecelerate((elapsed - delay) / 520);
            if (p <= 0) continue;

            const pcx = cx + DIR_X[i] * gap;
            const pcy = cy + DIR_Y[i] * gap;
            const pScale = 0.55 + 0.45 * p;

            ctx.save();
            ctx.globalAlpha = p;
            ctx.translate(cx, cy);
            ctx.scale(pScale, pScale);
            ctx.translate(-cx, -cy);

            ctx.beginPath();
            ctx.moveTo(pcx, pcy);
            ctx.arc(pcx, pcy, r, START_ANGLES[i], START_ANGLES[i] + Math.PI / 2);
            ctx.closePath();

            ctx.fillStyle = PETAL_COLORS[i];
            ctx.fill();

            ctx.lineWidth = stroke;
            ctx.lineJoin = 'round';
            ctx.strokeStyle = PETAL_COLORS[i];
            ctx.stroke();
            ctx.restore();
          }

          ctx.restore();
        }
      }

      if (elapsed >= 2450 && !completed) {
        completed = true;
        onComplete?.();
        return;
      }

      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [onComplete]);

  return (
    <div
      className={`relative flex flex-col items-center justify-center w-full h-full select-none ${
        isDark ? 'bg-[#131314]' : 'bg-white'
      }`}
    >
      {/* Center LumoMark + Collapsing "Pay" Wordmark */}
      <div className="flex items-center justify-center">
        <canvas ref={canvasRef} style={{ width: 72, height: 72 }} />
        <div
          style={{
            opacity: wordState.alpha,
            maxWidth: `${Math.round(wordState.widthPct * 80)}px`,
            overflow: 'hidden',
          }}
          className="transition-none"
        >
          <span
            className={`pl-3.5 text-[30px] font-medium tracking-[-0.6px] whitespace-nowrap ${
              isDark ? 'text-[#E3E3E3]' : 'text-[#3C4043]'
            }`}
          >
            Pay
          </span>
        </div>
      </div>

      {/* Anchored 44x3px Multi-Color Loading Bar */}
      <div
        className={`absolute top-1/2 mt-[72px] transition-opacity duration-200 ${
          showBar ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div className="w-[44px] h-[3px] rounded-full bg-[#E8EAED] overflow-hidden relative">
          <div className="lumo-loading-segment absolute inset-y-0 rounded-full" />
        </div>
      </div>
    </div>
  );
};
