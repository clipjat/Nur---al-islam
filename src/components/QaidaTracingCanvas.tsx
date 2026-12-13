import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Eraser,
  Eye,
  EyeOff,
  Loader2,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react';
import {QaidaLetter} from '../data/nooraniQaidaData';
import {QAIDA_STROKE_GUIDES} from '../data/qaidaStrokeGuides';
import {toBengaliDigits} from '../utils/bengali';

interface StrokePath {
  color: string;
  width: number;
  points: {x: number; y: number}[];
}

interface QaidaTracingCanvasProps {
  letters: QaidaLetter[];
  selectedLetter: QaidaLetter;
  onSelectLetter: (letter: QaidaLetter) => void;
  onPlayLetter: (letter: QaidaLetter) => void;
  isPlaying: boolean;
  isLoadingAudio: boolean;
}

const PEN_COLORS = [
  {id: 'emerald', labelBn: 'সবুজ', hex: '#047857'},
  {id: 'amber', labelBn: 'সোনালী', hex: '#D97706'},
  {id: 'sky', labelBn: 'নীল', hex: '#0284C7'},
];

const PEN_WIDTHS = [
  {id: 'thin', labelBn: 'চিকন', px: 6},
  {id: 'medium', labelBn: 'মাঝারি', px: 11},
  {id: 'thick', labelBn: 'মোটা', px: 16},
];

export const QaidaTracingCanvas: React.FC<QaidaTracingCanvasProps> = ({
  letters,
  selectedLetter,
  onSelectLetter,
  onPlayLetter,
  isPlaying,
  isLoadingAudio,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const strokesRef = useRef<StrokePath[]>([]);
  const activeStrokeRef = useRef<StrokePath | null>(null);
  const isDrawingRef = useRef(false);
  const hiddenPathRefs = useRef<(SVGPathElement | null)[]>([]);
  const animFrameRef = useRef<number | null>(null);

  const [penColor, setPenColor] = useState(PEN_COLORS[0].hex);
  const [penWidth, setPenWidth] = useState(PEN_WIDTHS[1].px);
  const [showGuide, setShowGuide] = useState(true);
  const [strokeCount, setStrokeCount] = useState(0);

  // Stroke-order animation state
  const [isAnimatingGuide, setIsAnimatingGuide] = useState(false);
  const [animStrokeIdx, setAnimStrokeIdx] = useState(0);
  const [animStrokeProgress, setAnimStrokeProgress] = useState(1);
  const [animPenPoint, setAnimPenPoint] = useState<{x: number; y: number} | null>(null);
  const [animShowDotsCount, setAnimShowDotsCount] = useState<number>(99);

  const strokeGuide = QAIDA_STROKE_GUIDES[selectedLetter.id] || {
    strokes: ['M 50 20 L 50 80'],
    hintBn: 'ডান থেকে বাঁ দিকে হাত ঘুরিয়ে হরফটি লিখুন।',
  };

  const currentIdx = Math.max(
    0,
    letters.findIndex((l) => l.id === selectedLetter.id)
  );

  const stopGuideAnimation = useCallback(() => {
    if (animFrameRef.current !== null) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    setIsAnimatingGuide(false);
    setAnimPenPoint(null);
    setAnimStrokeIdx(strokeGuide.strokes.length);
    setAnimStrokeProgress(1);
    setAnimShowDotsCount(strokeGuide.dots?.length ?? 0);
  }, [strokeGuide.dots?.length, strokeGuide.strokes.length]);

  const startGuideAnimation = useCallback(() => {
    if (animFrameRef.current !== null) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    const totalStrokes = strokeGuide.strokes.length;
    const totalDots = strokeGuide.dots?.length ?? 0;
    const strokeDurationMs = 1150;
    const dotStepMs = 360;
    const totalMs = totalStrokes * strokeDurationMs + totalDots * dotStepMs + 250;
    const startTs = performance.now();

    setIsAnimatingGuide(true);
    setAnimStrokeIdx(0);
    setAnimStrokeProgress(0);
    setAnimShowDotsCount(0);

    const tick = (now: number) => {
      const elapsed = now - startTs;
      const strokePhaseEnd = totalStrokes * strokeDurationMs;

      if (elapsed < strokePhaseEnd) {
        const idx = Math.min(totalStrokes - 1, Math.floor(elapsed / strokeDurationMs));
        const localT = Math.min(1, (elapsed - idx * strokeDurationMs) / strokeDurationMs);
        // Ease in-out
        const eased = localT < 0.5 ? 2 * localT * localT : 1 - Math.pow(-2 * localT + 2, 2) / 2;

        setAnimStrokeIdx(idx);
        setAnimStrokeProgress(eased);
        setAnimShowDotsCount(0);

        const pathEl = hiddenPathRefs.current[idx];
        if (pathEl && typeof pathEl.getTotalLength === 'function') {
          try {
            const len = pathEl.getTotalLength();
            const pt = pathEl.getPointAtLength(len * eased);
            setAnimPenPoint({x: pt.x, y: pt.y});
          } catch {
            setAnimPenPoint(null);
          }
        }
      } else if (elapsed < totalMs) {
        setAnimStrokeIdx(totalStrokes);
        setAnimStrokeProgress(1);
        setAnimPenPoint(null);
        if (totalDots > 0) {
          const dotElapsed = elapsed - strokePhaseEnd;
          const shown = Math.min(totalDots, Math.floor(dotElapsed / dotStepMs) + 1);
          setAnimShowDotsCount(shown);
        }
      } else {
        setIsAnimatingGuide(false);
        setAnimPenPoint(null);
        setAnimStrokeIdx(totalStrokes);
        setAnimStrokeProgress(1);
        setAnimShowDotsCount(totalDots);
        animFrameRef.current = null;
        return;
      }

      animFrameRef.current = requestAnimationFrame(tick);
    };

    animFrameRef.current = requestAnimationFrame(tick);
  }, [strokeGuide.dots?.length, strokeGuide.strokes.length]);

  const redrawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const dpr = Math.max(1, Math.min(window.devicePixelRatio || 1, 2.5));
    const targetW = Math.round(rect.width * dpr);
    const targetH = Math.round(rect.height * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, rect.width, rect.height);

    const drawStroke = (stroke: StrokePath) => {
      if (stroke.points.length === 0) return;
      ctx.strokeStyle = stroke.color;
      ctx.fillStyle = stroke.color;
      ctx.lineWidth = stroke.width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (stroke.points.length === 1) {
        ctx.beginPath();
        ctx.arc(stroke.points[0].x, stroke.points[0].y, stroke.width / 2, 0, Math.PI * 2);
        ctx.fill();
        return;
      }

      ctx.beginPath();
      ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
      for (let i = 1; i < stroke.points.length - 1; i += 1) {
        const midX = (stroke.points[i].x + stroke.points[i + 1].x) / 2;
        const midY = (stroke.points[i].y + stroke.points[i + 1].y) / 2;
        ctx.quadraticCurveTo(stroke.points[i].x, stroke.points[i].y, midX, midY);
      }
      const last = stroke.points[stroke.points.length - 1];
      ctx.lineTo(last.x, last.y);
      ctx.stroke();
    };

    strokesRef.current.forEach(drawStroke);
    if (activeStrokeRef.current) {
      drawStroke(activeStrokeRef.current);
    }

    ctx.restore();
  }, []);

  const clearCanvas = useCallback(() => {
    strokesRef.current = [];
    activeStrokeRef.current = null;
    isDrawingRef.current = false;
    setStrokeCount(0);
    redrawCanvas();
  }, [redrawCanvas]);

  const undoStroke = useCallback(() => {
    if (strokesRef.current.length === 0) return;
    strokesRef.current = strokesRef.current.slice(0, -1);
    setStrokeCount(strokesRef.current.length);
    redrawCanvas();
  }, [redrawCanvas]);

  useEffect(() => {
    clearCanvas();
    const timer = window.setTimeout(() => {
      startGuideAnimation();
    }, 80);
    return () => {
      window.clearTimeout(timer);
      if (animFrameRef.current !== null) {
        cancelAnimationFrame(animFrameRef.current);
        animFrameRef.current = null;
      }
    };
  }, [selectedLetter.id, clearCanvas, startGuideAnimation]);

  useEffect(() => {
    redrawCanvas();
    const handleResize = () => redrawCanvas();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [redrawCanvas]);

  const getLocalCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return {x: 0, y: 0};
    const rect = canvas.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(rect.width, e.clientX - rect.left)),
      y: Math.max(0, Math.min(rect.height, e.clientY - rect.top)),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const pt = getLocalCoords(e);
    isDrawingRef.current = true;
    activeStrokeRef.current = {
      color: penColor,
      width: penWidth,
      points: [pt],
    };
    redrawCanvas();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !activeStrokeRef.current) return;
    e.preventDefault();
    const pt = getLocalCoords(e);
    const pts = activeStrokeRef.current.points;
    const prev = pts[pts.length - 1];
    if (!prev || Math.hypot(pt.x - prev.x, pt.y - prev.y) >= 1.5) {
      pts.push(pt);
      redrawCanvas();
    }
  };

  const finishStroke = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !activeStrokeRef.current) return;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    strokesRef.current = [...strokesRef.current, activeStrokeRef.current];
    activeStrokeRef.current = null;
    isDrawingRef.current = false;
    setStrokeCount(strokesRef.current.length);
    redrawCanvas();
  };

  const goPrevLetter = () => {
    const prevIdx = (currentIdx - 1 + letters.length) % letters.length;
    onSelectLetter(letters[prevIdx]);
  };

  const goNextLetter = () => {
    const nextIdx = (currentIdx + 1) % letters.length;
    onSelectLetter(letters[nextIdx]);
  };

  return (
    <div className="space-y-4">
      {/* Compact Letter Strip */}
      <div>
        <p className="text-xs font-semibold text-stone-600 dark:text-stone-300 mb-2">
          লেখার জন্য একটি হরফ বেছে নিন:
        </p>
        <div dir="rtl" className="flex flex-wrap gap-1.5">
          {letters.map((l) => {
            const active = l.id === selectedLetter.id;
            return (
              <button
                key={l.id}
                type="button"
                onClick={() => onSelectLetter(l)}
                className={`min-h-[40px] min-w-[40px] px-2 rounded-xl border font-arabic text-xl transition-colors ${
                  active
                    ? 'bg-emerald-700 border-emerald-700 text-white'
                    : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-800 dark:text-stone-100 hover:border-emerald-600/50'
                }`}
              >
                {l.arabic}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Split Stage: Tracing Pad + Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 space-y-3">
          <div className="relative rounded-2xl border border-stone-200 dark:border-emerald-900/70 bg-[#FDFCF8] dark:bg-[#0C1411] overflow-hidden select-none">
            {/* Subtle Calligraphy Guides & Animated Stroke Demo */}
            <div className="pointer-events-none absolute inset-0">
              <div className="absolute inset-x-6 top-1/2 -translate-y-1/2 border-t border-dashed border-stone-300/75 dark:border-emerald-900/60" />
              <div className="absolute inset-y-6 left-1/2 -translate-x-1/2 border-l border-dashed border-stone-300/65 dark:border-emerald-900/50" />
              {showGuide && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <span
                    dir="rtl"
                    className="font-arabic text-[185px] sm:text-[220px] leading-none text-stone-300/60 dark:text-emerald-800/40 select-none"
                    style={{
                      WebkitTextStroke: '1.5px rgba(16, 185, 129, 0.24)',
                    }}
                  >
                    {selectedLetter.arabic}
                  </span>
                </div>
              )}

              {/* Animated SVG Stroke-Order Path Overlay */}
              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="xMidYMid meet"
                className="absolute inset-0 w-full h-full"
                aria-hidden="true"
              >
                {strokeGuide.strokes.map((d, idx) => {
                  const len = 300;
                  const isCompleted = idx < animStrokeIdx;
                  const isCurrent = isAnimatingGuide && idx === animStrokeIdx;
                  const showPath = showGuide || isAnimatingGuide;
                  if (!showPath) return null;

                  return (
                    <React.Fragment key={`${selectedLetter.id}-stroke-${idx}`}>
                      {/* Hidden reference path for getPointAtLength */}
                      <path
                        ref={(el) => {
                          hiddenPathRefs.current[idx] = el;
                        }}
                        d={d}
                        fill="none"
                        stroke="transparent"
                      />
                      {/* Animated stroke trail */}
                      {(isAnimatingGuide || showGuide) && (
                        <path
                          d={d}
                          fill="none"
                          pathLength={len}
                          stroke={isAnimatingGuide ? '#F59E0B' : 'rgba(16, 185, 129, 0.25)'}
                          strokeWidth={isAnimatingGuide ? '3.4' : '2.2'}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeDasharray={isAnimatingGuide ? `${len}` : '3 3'}
                          strokeDashoffset={
                            isAnimatingGuide
                              ? isCompleted
                                ? 0
                                : isCurrent
                                  ? len * (1 - animStrokeProgress)
                                  : len
                              : 0
                          }
                          opacity={isAnimatingGuide ? (isCompleted ? 0.55 : isCurrent ? 0.95 : 0.14) : 0.6}
                        />
                      )}
                    </React.Fragment>
                  );
                })}

                {/* Animated Nuqta Dots */}
                {strokeGuide.dots?.map((dot, idx) => {
                  const visible = !isAnimatingGuide || idx < animShowDotsCount;
                  if (!visible && !showGuide) return null;
                  return (
                    <circle
                      key={`${selectedLetter.id}-dot-${idx}`}
                      cx={dot.x}
                      cy={dot.y}
                      r={isAnimatingGuide && idx < animShowDotsCount ? 3.2 : 2.3}
                      className={
                        isAnimatingGuide && idx < animShowDotsCount
                          ? 'fill-amber-500 qaida-dot-pulse'
                          : 'fill-emerald-500/35'
                      }
                    />
                  );
                })}

                {/* Glowing Animated Pen Tip */}
                {isAnimatingGuide && animPenPoint && (
                  <g>
                    <circle
                      cx={animPenPoint.x}
                      cy={animPenPoint.y}
                      r="5.5"
                      className="fill-amber-400/35"
                    />
                    <circle
                      cx={animPenPoint.x}
                      cy={animPenPoint.y}
                      r="2.9"
                      className="fill-amber-500 stroke-white"
                      strokeWidth="1"
                    />
                  </g>
                )}
              </svg>
            </div>

            <canvas
              ref={canvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={finishStroke}
              onPointerCancel={finishStroke}
              className="relative z-10 w-full h-[290px] sm:h-[340px] cursor-crosshair block"
              style={{touchAction: 'none'}}
              aria-label={`${selectedLetter.nameBn} হরফ লেখার ক্যানভাস`}
            />

            <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-t border-stone-200/80 dark:border-emerald-950/70 bg-stone-50/90 dark:bg-[#111B17] text-[11px] text-stone-500 dark:text-stone-400">
              <span>ডান থেকে বামে সোনালী অ্যানিমেশন অনুসরণ করে হাত ঘোরান</span>
              <span className="tabular-nums">দাগ: {toBengaliDigits(strokeCount)}</span>
            </div>
          </div>
        </div>

        {/* Right Control Deck */}
        <div className="lg:col-span-5 rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-stone-50/70 dark:bg-[#0F1815] p-4 sm:p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3.5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  বর্তমান হরফ
                </p>
                <h3 className="text-xl font-bold text-stone-900 dark:text-stone-50">
                  {selectedLetter.nameBn}{' '}
                  <span className="font-arabic text-2xl text-emerald-700 dark:text-emerald-300 ml-1">
                    ({selectedLetter.arabic})
                  </span>
                </h3>
              </div>

              <button
                type="button"
                onClick={() => onPlayLetter(selectedLetter)}
                className={`min-h-[44px] px-3.5 rounded-xl inline-flex items-center gap-1.5 text-xs font-semibold transition-colors ${
                  isPlaying
                    ? 'qaida-active-card bg-amber-600 text-white'
                    : 'bg-emerald-700 hover:bg-emerald-800 text-white'
                }`}
              >
                {isLoadingAudio ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Volume2 className="w-4 h-4" />
                )}
                <span>উচ্চারণ শুনুন</span>
              </button>
            </div>

            {/* Animated Stroke Demo Trigger + Direction Guide */}
            <div className="rounded-xl border border-amber-200/80 dark:border-amber-900/60 bg-amber-50/65 dark:bg-amber-950/25 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-amber-900 dark:text-amber-200 inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                  লেখার কৌশল
                </span>
                <button
                  type="button"
                  onClick={() => (isAnimatingGuide ? stopGuideAnimation() : startGuideAnimation())}
                  className={`min-h-[34px] px-3 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 transition-colors ${
                    isAnimatingGuide
                      ? 'bg-rose-600 text-white'
                      : 'bg-amber-600 hover:bg-amber-700 text-white'
                  }`}
                >
                  {isAnimatingGuide ? (
                    <>
                      <Square className="w-3 h-3 fill-current" />
                      <span>থামান</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3 h-3 fill-current" />
                      <span>লেখার অ্যানিমেশন দেখুন</span>
                    </>
                  )}
                </button>
              </div>
              <p className="text-xs text-stone-700 dark:text-stone-200 leading-relaxed">
                {strokeGuide.hintBn}
              </p>
            </div>

            <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
              {selectedLetter.tipBn}
            </p>

            {/* Pen Color */}
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-stone-700 dark:text-stone-300">কলমের রঙ</p>
              <div className="flex flex-wrap gap-2">
                {PEN_COLORS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setPenColor(c.hex)}
                    className={`min-h-[38px] px-3 rounded-xl border text-xs font-medium inline-flex items-center gap-2 transition-colors ${
                      penColor === c.hex
                        ? 'border-emerald-700 bg-white dark:bg-[#121C19] text-stone-900 dark:text-stone-100 ring-2 ring-emerald-600/20'
                        : 'border-stone-200 dark:border-emerald-900/70 bg-white/60 dark:bg-[#121C19]/60 text-stone-600 dark:text-stone-300'
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{backgroundColor: c.hex}}
                      aria-hidden="true"
                    />
                    <span>{c.labelBn}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Pen Size */}
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-stone-700 dark:text-stone-300">কলমের পুরুত্ব</p>
              <div className="grid grid-cols-3 gap-2">
                {PEN_WIDTHS.map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => setPenWidth(w.px)}
                    className={`min-h-[38px] rounded-xl border text-xs font-medium transition-colors ${
                      penWidth === w.px
                        ? 'bg-emerald-700 border-emerald-700 text-white'
                        : 'bg-white dark:bg-[#121C19] border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-300'
                    }`}
                  >
                    {w.labelBn}
                  </button>
                ))}
              </div>
            </div>

            {/* Canvas Tools */}
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setShowGuide((g) => !g)}
                className="min-h-[42px] px-2.5 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] text-xs font-medium text-stone-700 dark:text-stone-200 inline-flex items-center justify-center gap-1.5"
              >
                {showGuide ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                <span>{showGuide ? 'গাইড লুকান' : 'গাইড দেখান'}</span>
              </button>

              <button
                type="button"
                onClick={undoStroke}
                disabled={strokeCount === 0}
                className="min-h-[42px] px-2.5 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] text-xs font-medium text-stone-700 dark:text-stone-200 inline-flex items-center justify-center gap-1.5 disabled:opacity-45"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>পেছনে</span>
              </button>

              <button
                type="button"
                onClick={clearCanvas}
                className="min-h-[42px] px-2.5 rounded-xl border border-rose-200 dark:border-rose-900/70 bg-rose-50/70 dark:bg-rose-950/30 text-xs font-medium text-rose-700 dark:text-rose-300 inline-flex items-center justify-center gap-1.5"
              >
                <Eraser className="w-3.5 h-3.5" />
                <span>মুছুন</span>
              </button>
            </div>
          </div>

          {/* Letter Navigation */}
          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-stone-200/80 dark:border-emerald-950/60">
            <button
              type="button"
              onClick={goPrevLetter}
              className="min-h-[44px] rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] text-xs font-semibold text-stone-700 dark:text-stone-200 inline-flex items-center justify-center gap-1.5 hover:border-emerald-600/50"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>আগের হরফ</span>
            </button>
            <button
              type="button"
              onClick={goNextLetter}
              className="min-h-[44px] rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
            >
              <span>পরবর্তী হরফ</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
