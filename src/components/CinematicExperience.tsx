
import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronsDown, Compass, Expand, RotateCcw, X } from 'lucide-react';
import { useFestival } from '../context/FestivalContext';
import { getResponsiveImageUrl } from '../lib/cloudinary';
import { useCountdown, pad2 } from '../hooks/useCountdown';
import { useReducedMotion } from '../hooks/useReducedMotion';
import './CinematicExperience.css';

const StridesScene3D = lazy(() => import('./StridesScene3D'));

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / Math.max(0.0001, edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function computeSideCaption(
  p: number,
  enterStart: number,
  holdStart: number,
  holdEnd: number,
  exitEnd: number,
  fromSide: 'left' | 'right'
): { opacity: number; tx: number } {
  const dir = fromSide === 'left' ? -1 : 1;
  if (p < enterStart || p > exitEnd) {
    return { opacity: 0, tx: dir * 40 };
  }
  if (p < holdStart) {
    const t = smoothstep(enterStart, holdStart, p);
    return { opacity: t, tx: dir * 40 * (1 - t) };
  }
  if (p <= holdEnd) {
    return { opacity: 1, tx: 0 };
  }
  const t = smoothstep(holdEnd, exitEnd, p);
  return { opacity: 1 - t, tx: -dir * 30 * t };
}

function checkWebGLAndDevice(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    if (!window.WebGLRenderingContext) return false;
    const gl =
      canvas.getContext('webgl2') ||
      canvas.getContext('webgl') ||
      canvas.getContext('experimental-webgl');
    return Boolean(gl);
  } catch {
    return false;
  }
}

interface HeroCountdownProps {
  inaugurationAt: string;
  festivalName: string;
  containerRef: React.RefObject<HTMLDivElement | null>;
}

const HeroCountdown: React.FC<HeroCountdownProps> = React.memo(
  ({ inaugurationAt, festivalName, containerRef }) => {
    const countdown = useCountdown(inaugurationAt);
    return (
      <div
        ref={containerRef}
        className="exp-hero-countdown"
        aria-live="polite"
        aria-label="Countdown to Inauguration (IST)"
      >
        {countdown.expired ? (
          <div className="exp-hero-countdown__expired">
            <span className="exp-hero-countdown__dot" aria-hidden="true" />
            <span>{festivalName} Inauguration Live</span>
          </div>
        ) : (
          <>
            <p className="exp-hero-countdown__eyebrow">
              <span className="exp-hero-countdown__dot" aria-hidden="true" />
              <span>Countdown to Inauguration (IST)</span>
            </p>
            <div className="exp-hero-countdown__grid">
              {[
                { label: 'Days', value: String(countdown.days) },
                { label: 'Hrs', value: pad2(countdown.hours) },
                { label: 'Min', value: pad2(countdown.minutes) },
                { label: 'Sec', value: pad2(countdown.seconds) },
              ].map((unit) => (
                <div key={unit.label} className="exp-hero-countdown__tile">
                  <span className="exp-hero-countdown__digit">{unit.value}</span>
                  <span className="exp-hero-countdown__unit">{unit.label}</span>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    );
  }
);

export const CinematicExperience: React.FC = () => {
  const { festivalInfo, publishedDepartments } = useFestival();
  const reducedMotion = useReducedMotion();

  const [webglOk, setWebglOk] = useState<boolean>(() => checkWebGLAndDevice());
  const [sceneAttemptKey, setSceneAttemptKey] = useState(0);
  const [mount3D, setMount3D] = useState<boolean>(() => !reducedMotion && checkWebGLAndDevice());
  const [mountCorridor, setMountCorridor] = useState<boolean>(
    () => !reducedMotion && checkWebGLAndDevice()
  );
  const [modelReady, setModelReady] = useState(false);
  const [loadPct, setLoadPct] = useState(8);
  const [posterZoomOpen, setPosterZoomOpen] = useState(false);
  const [loaderStatus, setLoaderStatus] = useState<'loading' | 'fading' | 'ready' | 'error'>(() => {
    if (reducedMotion) return 'ready';
    if (!checkWebGLAndDevice()) return 'error';
    if (typeof window !== 'undefined' && window.scrollY > window.innerHeight * 1.4) {
      return 'ready';
    }
    return 'loading';
  });
  const [isVisible, setIsVisible] = useState(true);
  const [isTabHidden, setIsTabHidden] = useState(false);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth <= 860 : false
  );

  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const sceneInvalidateRef = useRef<(() => void) | null>(null);
  const lastWidthRef = useRef<number>(typeof window !== 'undefined' ? window.innerWidth : 1280);
  const scrollProgressRef = useRef<number>(0);
  const cachedMaxScrollRef = useRef<number>(1);
  const cachedStartTopRef = useRef<number>(0);
  const isNearViewportRef = useRef<boolean>(true);
  const departmentsRef = useRef(publishedDepartments);
  departmentsRef.current = publishedDepartments;

  const heroEyebrowRef = useRef<HTMLParagraphElement | null>(null);
  const heroTaglineRef = useRef<HTMLParagraphElement | null>(null);
  const heroMetaRef = useRef<HTMLDivElement | null>(null);
  const heroCountdownRef = useRef<HTMLDivElement | null>(null);
  const scrollDownRef = useRef<HTMLButtonElement | null>(null);

  const capCircuitsRef = useRef<HTMLDivElement | null>(null);
  const capStructuresRef = useRef<HTMLDivElement | null>(null);
  const capIntelRef = useRef<HTMLDivElement | null>(null);
  const capDeptsRef = useRef<HTMLDivElement | null>(null);
  const capFindYoursRef = useRef<HTMLDivElement | null>(null);
  const portalBloomRef = useRef<HTMLDivElement | null>(null);
  const portalFadeOutRef = useRef<HTMLDivElement | null>(null);
  const posterStageRef = useRef<HTMLDivElement | null>(null);
  const deptPreviewRef = useRef<HTMLDivElement | null>(null);
  const livingBgRef = useRef<HTMLDivElement | null>(null);
  const corridorBgRef = useRef<HTMLDivElement | null>(null);
  const emberCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const emberWakeRef = useRef<(() => void) | null>(null);

  const mobileDeptHudRef = useRef<HTMLDivElement | null>(null);
  const mobileDeptLogoRef = useRef<HTMLImageElement | null>(null);
  const mobileDeptCodeRef = useRef<HTMLSpanElement | null>(null);
  const mobileDeptBadgeRef = useRef<HTMLSpanElement | null>(null);
  const mobileDeptFestRef = useRef<HTMLParagraphElement | null>(null);
  const mobileDeptNameRef = useRef<HTMLParagraphElement | null>(null);
  const lastMobileHudIdxRef = useRef<number>(-1);
  const lastSyncedPRef = useRef<number>(0);

  const applyScrollVisuals = useCallback((p: number) => {
    lastSyncedPRef.current = p;
    scrollProgressRef.current = p;
    sceneInvalidateRef.current?.();
    if (p < 0.22) {
      emberWakeRef.current?.();
    }

    if (livingBgRef.current) {
      livingBgRef.current.style.opacity = String(1 - smoothstep(0.04, 0.14, p));
    }
    if (corridorBgRef.current) {
      const corridorIn = smoothstep(0.075, 0.15, p);
      const corridorOut = 1 - smoothstep(0.73, 0.81, p);
      corridorBgRef.current.style.opacity = String(corridorIn * corridorOut);
    }

    const eExit = smoothstep(0.01, 0.07, p);
    const tExit = smoothstep(0.03, 0.09, p);
    const mExit = smoothstep(0.05, 0.11, p);
    const sExit = smoothstep(0.015, 0.08, p);

    if (heroEyebrowRef.current) {
      heroEyebrowRef.current.style.opacity = String(1 - eExit);
      heroEyebrowRef.current.style.transform = `translate3d(${-eExit * 40}px, 0, 0)`;
    }
    if (heroTaglineRef.current) {
      heroTaglineRef.current.style.opacity = String(1 - tExit);
      heroTaglineRef.current.style.transform = `translate3d(${-tExit * 50}px, 0, 0)`;
    }
    if (heroMetaRef.current) {
      heroMetaRef.current.style.opacity = String(1 - mExit);
      heroMetaRef.current.style.transform = `translate3d(${-mExit * 60}px, 0, 0)`;
    }
    if (heroCountdownRef.current) {
      const cExit = smoothstep(0.02, 0.085, p);
      heroCountdownRef.current.style.opacity = String(1 - cExit);
      heroCountdownRef.current.style.setProperty('--c-ty', `${(cExit * 22).toFixed(1)}px`);
      heroCountdownRef.current.style.pointerEvents = cExit > 0.4 ? 'none' : 'auto';
    }
    if (scrollDownRef.current) {
      scrollDownRef.current.style.opacity = String(1 - sExit);
      scrollDownRef.current.style.transform = `translate3d(-50%, ${sExit * 24}px, 0)`;
      scrollDownRef.current.style.pointerEvents = sExit > 0.4 ? 'none' : 'auto';
    }

    const c1 = computeSideCaption(p, 0.13, 0.16, 0.22, 0.25, 'left');
    const c2 = computeSideCaption(p, 0.26, 0.29, 0.35, 0.38, 'right');
    const c3 = computeSideCaption(p, 0.39, 0.42, 0.48, 0.51, 'left');
    const c4 = computeSideCaption(p, 0.52, 0.55, 0.60, 0.63, 'right');
    const c5 = computeSideCaption(p, 0.63, 0.655, 0.695, 0.725, 'left');

    const applyCap = (el: HTMLDivElement | null, s: { opacity: number; tx: number }) => {
      if (!el) return;
      el.style.opacity = String(s.opacity);
      el.style.transform = `translate3d(${s.tx}px, 0, 0)`;
    };
    applyCap(capCircuitsRef.current, c1);
    applyCap(capStructuresRef.current, c2);
    applyCap(capIntelRef.current, c3);
    applyCap(capDeptsRef.current, c4);
    applyCap(capFindYoursRef.current, c5);

    // Subtle transition bloom ONLY right after full poster stage (so glare never washes over the wall-mounted poster)
    const bloomGrow =
      smoothstep(0.84, 0.90, p) * (1 - smoothstep(0.92, 0.985, p));
    const darkFade = isMobile ? smoothstep(0.85, 0.905, p) : smoothstep(0.855, 0.915, p);

    const viewPosterIn = smoothstep(0.73, 0.77, p);
    const viewPosterOut = 1 - smoothstep(0.845, 0.88, p);
    const viewPosterVis = viewPosterIn * viewPosterOut;

    if (portalBloomRef.current) {
      portalBloomRef.current.style.opacity = String(bloomGrow * 0.46);
      portalBloomRef.current.style.transform = `scale(${(0.75 + bloomGrow * 0.65).toFixed(3)})`;
    }
    if (portalFadeOutRef.current) {
      portalFadeOutRef.current.style.opacity = String(darkFade);
    }
    if (posterStageRef.current) {
      posterStageRef.current.style.opacity = String(viewPosterVis);
      posterStageRef.current.style.transform = `translate3d(-50%, ${((1 - viewPosterVis) * 14).toFixed(1)}px, 0)`;
      posterStageRef.current.style.pointerEvents = viewPosterVis > 0.35 ? 'auto' : 'none';
      posterStageRef.current.style.visibility = viewPosterVis > 0.005 ? 'visible' : 'hidden';
    }
    if (deptPreviewRef.current) {
      const previewReveal = isMobile ? smoothstep(0.865, 0.925, p) : smoothstep(0.885, 0.945, p);
      deptPreviewRef.current.style.opacity = String(previewReveal);
      deptPreviewRef.current.style.transform = `scale(${(0.95 + previewReveal * 0.05).toFixed(3)})`;
    }

    if (mobileDeptHudRef.current) {
      const hudDepts = departmentsRef.current;
      if (hudDepts.length > 0 && p >= 0.11 && p <= 0.71) {
        const hudFade = smoothstep(0.115, 0.15, p) * (1 - smoothstep(0.665, 0.71, p));
        mobileDeptHudRef.current.style.opacity = String(hudFade);
        mobileDeptHudRef.current.style.transform = `translate3d(0, ${((1 - hudFade) * 14).toFixed(1)}px, 0)`;

        const idx = Math.min(
          hudDepts.length - 1,
          Math.max(0, Math.floor(((p - 0.115) / 0.57) * hudDepts.length))
        );
        if (lastMobileHudIdxRef.current !== idx) {
          lastMobileHudIdxRef.current = idx;
          const activeDept = hudDepts[idx];
          if (mobileDeptBadgeRef.current) {
            mobileDeptBadgeRef.current.textContent = `Featured Department · ${String(idx + 1).padStart(2, '0')}/${String(hudDepts.length).padStart(2, '0')}`;
          }
          if (mobileDeptFestRef.current) {
            mobileDeptFestRef.current.textContent = activeDept.festival_name;
          }
          if (mobileDeptNameRef.current) {
            mobileDeptNameRef.current.textContent = activeDept.department_name;
          }
          const rawThumb = activeDept.logo_url || activeDept.cover_image_url;
          if (mobileDeptLogoRef.current && mobileDeptCodeRef.current) {
            mobileDeptCodeRef.current.textContent = activeDept.festival_name.slice(0, 2).toUpperCase();
            if (rawThumb) {
              const targetSrc = getResponsiveImageUrl(rawThumb, 128);
              if (mobileDeptLogoRef.current.src !== targetSrc) {
                mobileDeptLogoRef.current.style.display = 'none';
                mobileDeptCodeRef.current.style.display = 'inline-flex';
                mobileDeptLogoRef.current.src = targetSrc;
                mobileDeptLogoRef.current.alt = `${activeDept.festival_name} logo`;
              }
            } else {
              mobileDeptLogoRef.current.style.display = 'none';
              mobileDeptCodeRef.current.style.display = 'inline-flex';
            }
          }
          mobileDeptHudRef.current.style.setProperty(
            '--hud-accent',
            activeDept.accent_color || '#f2d06b'
          );
        }
      } else {
        mobileDeptHudRef.current.style.opacity = '0';
      }
    }
  }, [isMobile]);

  // Lock initial mobile viewport height in px so mobile URL-bar collapse/expand never shifts sticky container height mid-scroll
  const [mobileLockedVh, setMobileLockedVh] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerHeight : 800
  );

  // Prepare 3D stage immediately on load when WebGL & motion are allowed
  useEffect(() => {
    if (!webglOk || reducedMotion) {
      setMount3D(false);
      setMountCorridor(false);
      return;
    }
    setMount3D(true);
    setMountCorridor(true);
  }, [webglOk, reducedMotion, sceneAttemptKey]);

  // Loader lifecycle: prevent premature scroll jumps while preparing 3D scene; fade out cleanly once ready without moving scrollY
  useEffect(() => {
    if (reducedMotion) {
      setLoaderStatus('ready');
      return;
    }
    if (loaderStatus === 'fading') {
      const fadeTimer = globalThis.setTimeout(() => setLoaderStatus('ready'), 320);
      return () => globalThis.clearTimeout(fadeTimer);
    }
    if (loaderStatus !== 'loading') return;

    const prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';

    const timeoutId = globalThis.setTimeout(() => {
      setLoaderStatus((prev) => (prev === 'loading' ? 'error' : prev));
    }, 16000);

    return () => {
      document.documentElement.style.overflow = prevOverflow;
      globalThis.clearTimeout(timeoutId);
    };
  }, [loaderStatus, reducedMotion]);

  useEffect(() => {
    const onOrientation = () => setMobileLockedVh(window.innerHeight);
    const onResize = () => {
      const w = window.innerWidth;
      if (Math.abs(w - lastWidthRef.current) > 1) {
        lastWidthRef.current = w;
        setIsMobile(w <= 860);
        setMobileLockedVh(window.innerHeight);
      }
    };
    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('orientationchange', onOrientation, { passive: true });
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onOrientation);
    };
  }, []);

  useEffect(() => {
    const onVis = () => {
      setIsTabHidden(document.hidden);
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      (entries) => setIsVisible(entries[0]?.isIntersecting ?? true),
      { threshold: 0.01, rootMargin: '60px 0px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  // Re-sync scroll progress immediately when returning to viewport or tab
  useEffect(() => {
    if (!wrapperRef.current || reducedMotion) {
      applyScrollVisuals(0);
      return;
    }
    const stickyEl = wrapperRef.current.querySelector<HTMLElement>('.exp-sticky');
    const viewH = stickyEl?.offsetHeight || window.innerHeight;
    const rect = wrapperRef.current.getBoundingClientRect();
    const maxScroll = Math.max(1, wrapperRef.current.offsetHeight - viewH);
    applyScrollVisuals(clamp01(-rect.top / maxScroll));
  }, [isVisible, isTabHidden, reducedMotion, applyScrollVisuals]);

  // Lightweight desktop-only gold ember particles behind hero logo (disabled on mobile & reduced-motion)
  useEffect(() => {
    if (reducedMotion || isMobile) return;
    const canvas = emberCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const count = 34;
    const embers = Array.from({ length: count }, (_, i) => ({
      x: ((i * 73) % 100) / 100,
      y: ((i * 41) % 100) / 100,
      vy: 0.00045 + (i % 5) * 0.00018,
      vx: ((i % 3) - 1) * 0.00012,
      r: 1.2 + (i % 4) * 0.65,
      phase: i * 0.7,
      speed: 2.2 + (i % 4) * 0.8,
    }));

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(canvas.clientWidth * dpr);
      canvas.height = Math.floor(canvas.clientHeight * dpr);
    };
    resize();
    window.addEventListener('resize', resize);

    // Pre-render one glowing ember sprite offscreen to avoid expensive per-frame shadowBlur CPU passes
    const sprite = document.createElement('canvas');
    sprite.width = 32;
    sprite.height = 32;
    const sCtx = sprite.getContext('2d');
    if (sCtx) {
      const grad = sCtx.createRadialGradient(16, 16, 1, 16, 16, 15);
      grad.addColorStop(0, '#fff4cc');
      grad.addColorStop(0.28, '#f2d06b');
      grad.addColorStop(1, 'rgba(242, 208, 107, 0)');
      sCtx.fillStyle = grad;
      sCtx.fillRect(0, 0, 32, 32);
    }

    let rafId = 0;
    let cancelled = false;
    const start = performance.now();

    const draw = (now: number) => {
      rafId = 0;
      if (cancelled || !isVisible || isTabHidden || scrollProgressRef.current >= 0.22) {
        return;
      }

      const t = (now - start) * 0.001;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (let i = 0; i < embers.length; i++) {
        const e = embers[i];
        e.y -= e.vy;
        e.x += e.vx + Math.sin(t * 0.8 + e.phase) * 0.00012;
        if (e.y < -0.02) e.y = 1.02;
        if (e.x < 0) e.x = 1;
        if (e.x > 1) e.x = 0;

        const flicker = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * e.speed + e.phase));
        const px = e.x * canvas.width;
        const py = e.y * canvas.height;
        const size = e.r * 6.5;

        ctx.globalAlpha = flicker * 0.82;
        ctx.drawImage(sprite, px - size * 0.5, py - size * 0.5, size, size);
      }
      ctx.globalAlpha = 1;

      if (!cancelled && isVisible && !isTabHidden && scrollProgressRef.current < 0.22) {
        rafId = requestAnimationFrame(draw);
      }
    };

    const wake = () => {
      if (
        cancelled ||
        rafId !== 0 ||
        !isVisible ||
        isTabHidden ||
        scrollProgressRef.current >= 0.22
      ) {
        return;
      }
      rafId = requestAnimationFrame(draw);
    };

    emberWakeRef.current = wake;
    wake();
    return () => {
      cancelled = true;
      emberWakeRef.current = null;
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [reducedMotion, isMobile, isVisible, isTabHidden]);

  // Pure native scrolling on both desktop and mobile synced 1:1 via passive scroll + rAF
  // (zero wheel hijacking, zero momentum acceleration after "Explore Department Festivals", zero ScrollTrigger reflows)
  useEffect(() => {
    if (reducedMotion) {
      scrollProgressRef.current = 0;
      applyScrollVisuals(0);
      return;
    }

    const wrapper = wrapperRef.current;
    if (!wrapper) return;

    const recalcBounds = () => {
      const stickyEl = wrapper.querySelector<HTMLElement>('.exp-sticky');
      const viewH = stickyEl?.offsetHeight || window.innerHeight;
      cachedMaxScrollRef.current = Math.max(1, wrapper.offsetHeight - viewH);
      cachedStartTopRef.current = Math.max(
        0,
        Math.round(wrapper.getBoundingClientRect().top + (window.scrollY || window.pageYOffset))
      );
    };

    const syncFromScrollY = () => {
      const y = window.scrollY || window.pageYOffset;
      const maxScroll = cachedMaxScrollRef.current;
      applyScrollVisuals(clamp01((y - cachedStartTopRef.current) / maxScroll));
    };

    const obs =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
          (entries) => {
            const near = entries[0]?.isIntersecting ?? true;
            isNearViewportRef.current = near;
            if (near) syncFromScrollY();
          },
          { threshold: 0, rootMargin: '250px 0px' }
        )
        : null;
    obs?.observe(wrapper);

    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
          recalcBounds();
          syncFromScrollY();
        })
        : null;
    ro?.observe(wrapper);
    const stickyNode = wrapper.querySelector('.exp-sticky');
    if (stickyNode) ro?.observe(stickyNode);

    let rafPending = false;
    let settleTimeout: ReturnType<typeof setTimeout> | null = null;
    let settleDebounceTimer: ReturnType<typeof setTimeout> | null = null;
    let isTouchHeld = false;
    let pendingGestureSettle = false;
    let isSettlingNow = false;

    const MOBILE_STAGES = [0.0, 0.20, 0.43, 0.60, 0.81, 0.96];

    const cancelMobileSettle = () => {
      if (settleDebounceTimer) {
        clearTimeout(settleDebounceTimer);
        settleDebounceTimer = null;
      }
      if (settleTimeout) {
        clearTimeout(settleTimeout);
        settleTimeout = null;
      }
      isSettlingNow = false;
    };

    const runMobileStageSettle = () => {
      if (!isMobile || isTouchHeld || !pendingGestureSettle || isSettlingNow) return;
      pendingGestureSettle = false;
      if (document.documentElement.style.overflow === 'hidden') return;

      const maxScroll = cachedMaxScrollRef.current;
      const startTop = cachedStartTopRef.current;
      const startY = window.scrollY || window.pageYOffset;
      const p = clamp01((startY - startTop) / maxScroll);

      // Never pull back from top resting state or once past #experience into Dates/Departments
      if (p <= 0.015 || p >= 0.985) return;

      let nearestP = MOBILE_STAGES[0];
      let minDist = Math.abs(p - nearestP);
      for (let i = 1; i < MOBILE_STAGES.length; i++) {
        const d = Math.abs(p - MOBILE_STAGES[i]);
        if (d < minDist) {
          minDist = d;
          nearestP = MOBILE_STAGES[i];
        }
      }

      const targetY = Math.round(startTop + nearestP * maxScroll);
      if (Math.abs(targetY - startY) < 14) return;

      isSettlingNow = true;
      window.scrollTo({ top: targetY, behavior: 'smooth' });
      settleTimeout = setTimeout(() => {
        settleTimeout = null;
        isSettlingNow = false;
      }, 450);
    };

    const scheduleSettleFallback = () => {
      if (!isMobile || !pendingGestureSettle || isTouchHeld || isSettlingNow) return;
      if (settleDebounceTimer) clearTimeout(settleDebounceTimer);
      settleDebounceTimer = setTimeout(() => {
        settleDebounceTimer = null;
        runMobileStageSettle();
      }, 150);
    };

    const onNativeScroll = () => {
      if (isMobile && pendingGestureSettle && !isTouchHeld && !isSettlingNow) {
        scheduleSettleFallback();
      }
      const y = window.scrollY || window.pageYOffset;
      const pastEnd = y > cachedStartTopRef.current + cachedMaxScrollRef.current + 300;
      // Ensure boundary clamp to p=1 or p=0 completes even on fast swipes past IntersectionObserver
      if (!isNearViewportRef.current && pastEnd && lastSyncedPRef.current >= 0.999) {
        return;
      }
      if (rafPending) return;
      rafPending = true;
      requestAnimationFrame(() => {
        rafPending = false;
        syncFromScrollY();
      });
    };

    const onTouchStart = () => {
      if (!isMobile) return;
      isTouchHeld = true;
      pendingGestureSettle = true;
      cancelMobileSettle();
    };

    const onTouchEnd = () => {
      if (!isMobile) return;
      isTouchHeld = false;
      scheduleSettleFallback();
    };

    const onScrollEnd = () => {
      if (!isMobile || isTouchHeld) return;
      if (isSettlingNow) {
        cancelMobileSettle();
        return;
      }
      if (settleDebounceTimer) {
        clearTimeout(settleDebounceTimer);
        settleDebounceTimer = null;
      }
      runMobileStageSettle();
    };

    recalcBounds();
    syncFromScrollY();
    window.addEventListener('scroll', onNativeScroll, { passive: true });
    window.addEventListener('resize', recalcBounds, { passive: true });
    if (isMobile) {
      window.addEventListener('touchstart', onTouchStart, { passive: true });
      window.addEventListener('touchend', onTouchEnd, { passive: true });
      window.addEventListener('touchcancel', onTouchEnd, { passive: true });
      window.addEventListener('scrollend', onScrollEnd, { passive: true });
    }
    return () => {
      cancelMobileSettle();
      obs?.disconnect();
      ro?.disconnect();
      window.removeEventListener('scroll', onNativeScroll);
      window.removeEventListener('resize', recalcBounds);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('touchcancel', onTouchEnd);
      window.removeEventListener('scrollend', onScrollEnd);
    };
  }, [isMobile, reducedMotion, applyScrollVisuals]);

  const scrollToDepartments = (instant = false) => {
    const target = document.getElementById('departments-heading') || document.getElementById('departments');
    if (!target) return;
    const capsule = document.querySelector('.nav-capsule');
    const offset = capsule ? Math.ceil(capsule.getBoundingClientRect().bottom + 20) : 96;
    const top = Math.max(0, Math.round(target.getBoundingClientRect().top + (window.scrollY || 0) - offset));
    window.scrollTo({ top, behavior: instant || reducedMotion ? 'auto' : 'smooth' });
  };

  const handleScrollDown = () => {
    const currentY = window.scrollY || window.pageYOffset;
    const step = isMobile ? mobileLockedVh * 0.65 : window.innerHeight * 0.85;
    window.scrollTo({
      top: currentY + step,
      behavior: reducedMotion ? 'auto' : 'smooth',
    });
  };

  const handleLoadProgress = useCallback((pct: number) => {
    setLoadPct((prev) => Math.max(prev, pct));
  }, []);

  const handleSceneReady = useCallback(() => {
    setModelReady(true);
    setLoadPct(100);
    setLoaderStatus((prev) => (prev === 'ready' ? 'ready' : 'fading'));
  }, []);

  const handleSceneError = useCallback(() => {
    setModelReady(false);
    setWebglOk(false);
    setLoaderStatus('error');
  }, []);

  const handleRetry3D = () => {
    const ok = checkWebGLAndDevice();
    setWebglOk(ok);
    setModelReady(false);
    setLoadPct(10);
    setSceneAttemptKey((k) => k + 1);
    setLoaderStatus(ok ? 'loading' : 'error');
  };

  const handleContinueWithout3D = () => {
    document.documentElement.style.overflow = '';
    setLoaderStatus('ready');
    requestAnimationFrame(() => scrollToDepartments(true));
  };

  const loadPhaseText =
    loadPct < 35
      ? 'Initializing 3D stage...'
      : loadPct < 88
        ? 'Loading STRIDES emblem & runner...'
        : 'Preparing corridor & initial frame...';

  // Pre-decode official poster bitmap once initial hero scene is ready so zero blank frame occurs when doors open
  useEffect(() => {
    if (reducedMotion || loaderStatus !== 'ready') return;
    const img = new Image();
    img.src = '/assets/strides-official-poster.webp';
    img.decode?.().catch(() => { });
  }, [loaderStatus, reducedMotion]);

  // Preserve scroll position while viewing enlarged poster modal and close cleanly on Escape
  useEffect(() => {
    if (!posterZoomOpen) return;
    const prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPosterZoomOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.documentElement.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [posterZoomOpen]);

  return (
    <section
      id="experience"
      ref={wrapperRef}
      className={`exp-section ${reducedMotion ? 'is-reduced' : ''}`}
      style={
        isMobile && !reducedMotion
          ? { height: `${Math.round(mobileLockedVh * 5.6)}px` }
          : undefined
      }
      aria-label="STRIDES 2K27 Interactive Experience"
    >
      <h1 className="sr-only">
        {festivalInfo.festival_name} — {festivalInfo.university_name}
      </h1>

      <div
        className={reducedMotion ? 'exp-sticky-static' : 'exp-sticky'}
        style={isMobile && !reducedMotion ? { height: `${mobileLockedVh}px` } : undefined}
      >
        {/* Living Hero Background (behind logo only, fades out as journey begins) */}
        <div ref={livingBgRef} className="exp-living-bg" aria-hidden="true">
          <div className="exp-blueprint-grid" />
          <div className="exp-amber-rays" />
          {!reducedMotion && !isMobile && <canvas ref={emberCanvasRef} className="exp-ember-canvas" />}
        </div>

        {/* Distinct Atmospheric Cyber-Horizon Backdrop during Corridor Running Scroll */}
        {!reducedMotion && (
          <div ref={corridorBgRef} className="exp-corridor-bg" aria-hidden="true">
            <div className="exp-corridor-grid" />
            <div className="exp-corridor-horizon" />
          </div>
        )}

        {/* Full 100svh 3D Stage */}
        <div className="exp-stage-visual">
          {mount3D && webglOk && !reducedMotion && (
            <div className="exp-canvas-layer" aria-hidden="true">
              <Suspense fallback={null}>
                <StridesScene3D
                  key={sceneAttemptKey}
                  scrollProgressRef={scrollProgressRef}
                  invalidateRef={sceneInvalidateRef}
                  isVisible={isVisible}
                  isTabHidden={isTabHidden}
                  isMobile={isMobile}
                  mountCorridor={mountCorridor}
                  departments={publishedDepartments}
                  onLoadProgress={handleLoadProgress}
                  onModelReady={handleSceneReady}
                  onModelError={handleSceneError}
                />
              </Suspense>
            </div>
          )}

          {(reducedMotion || (!modelReady && loaderStatus === 'ready')) && (
            <div className="exp-title-fallback-layer" aria-hidden="true">
              <p className="exp-hero-title-fallback">{festivalInfo.festival_name}</p>
            </div>
          )}
        </div>

        {/* Dedicated Hero Copy Band + Countdown Dock */}
        <div className="container exp-hero-overlay">
          <div className="exp-hero-content">
            <p ref={heroEyebrowRef} className="exp-presents">
              {festivalInfo.university_name} presents
            </p>
            <p ref={heroTaglineRef} className="exp-tagline">
              {festivalInfo.tagline}
            </p>
            <div ref={heroMetaRef} className="exp-hero-meta-group">
              <p className="exp-dates">{festivalInfo.dates_label}</p>
              <div className="exp-hero-actions">
                <button type="button" className="btn-gold" onClick={() => scrollToDepartments()}>
                  <Compass size={17} aria-hidden="true" />
                  <span>Explore Departments</span>
                </button>
              </div>
            </div>
          </div>

          {/* Isolated 1s Countdown component so timer ticks never re-render 3D stage or parent */}
          <HeroCountdown
            inaugurationAt={festivalInfo.inauguration_at}
            festivalName={festivalInfo.festival_name}
            containerRef={heroCountdownRef}
          />
        </div>

        {/* Floating Centered Portal-Dive Scroll Button */}
        {!reducedMotion && (
          <button
            ref={scrollDownRef}
            type="button"
            className="exp-scroll-down-btn"
            onClick={handleScrollDown}
            aria-label="Scroll down to begin the journey"
          >
            <span className="exp-scroll-orb" aria-hidden="true">
              <ChevronsDown size={16} className="exp-scroll-chevrons" />
            </span>
            <span className="exp-scroll-label">Scroll Down</span>
          </button>
        )}

        {/* Side-Entering Captions */}
        {!reducedMotion && (
          <div className="container exp-captions-layer" aria-hidden="true">
            <div ref={capCircuitsRef} className="exp-side-caption exp-side-caption--left">
              <span className="section-eyebrow">01 · Circuits</span>
              <h2>Where ideas become circuits.</h2>
            </div>

            <div ref={capStructuresRef} className="exp-side-caption exp-side-caption--right">
              <span className="section-eyebrow">02 · Structures</span>
              <h2>Design. Build. Transform.</h2>
            </div>

            <div ref={capIntelRef} className="exp-side-caption exp-side-caption--left">
              <span className="section-eyebrow">03 · Intelligence</span>
              <h2>Data, Security &amp; AI</h2>
            </div>

            <div ref={capDeptsRef} className="exp-side-caption exp-side-caption--right">
              <span className="section-eyebrow">04 · Departments</span>
              <h2>
                {publishedDepartments.length} Department{' '}
                {publishedDepartments.length === 1 ? 'Festival' : 'Festivals'}
              </h2>
            </div>

            <div ref={capFindYoursRef} className="exp-side-caption exp-side-caption--center">
              <span className="section-eyebrow">05 · Portal</span>
              <h2>Find your festival.</h2>
            </div>
          </div>
        )}

        {/* Mobile Stable Bottom Featured Department Overlay during Corridor Scroll */}
        {!reducedMotion && (
          <div ref={mobileDeptHudRef} className="exp-mobile-dept-hud" aria-hidden="true">
            <div className="exp-mobile-dept-hud__thumb">
              <img
                ref={mobileDeptLogoRef}
                alt=""
                width={42}
                height={42}
                className="exp-mobile-dept-hud__logo"
                onLoad={(e) => {
                  e.currentTarget.style.display = 'block';
                  if (mobileDeptCodeRef.current) {
                    mobileDeptCodeRef.current.style.display = 'none';
                  }
                }}
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                  if (mobileDeptCodeRef.current) {
                    mobileDeptCodeRef.current.style.display = 'inline-flex';
                  }
                }}
              />
              <span ref={mobileDeptCodeRef} className="exp-mobile-dept-hud__fallback" />
            </div>
            <div className="exp-mobile-dept-hud__copy">
              <span ref={mobileDeptBadgeRef} className="exp-mobile-dept-hud__badge">
                Featured Department
              </span>
              <p ref={mobileDeptFestRef} className="exp-mobile-dept-hud__fest" />
              <p ref={mobileDeptNameRef} className="exp-mobile-dept-hud__name" />
            </div>
          </div>
        )}

        {/* Soft White-Gold Portal Bloom + Dark Fade into Explore Department Festivals */}
        {!reducedMotion && (
          <>
            <div ref={portalBloomRef} className="exp-portal-bloom" aria-hidden="true" />
            <div ref={portalFadeOutRef} className="exp-portal-fadeout" aria-hidden="true" />

            {/* Accessible control to open full-screen Official Poster while revealed inside doorway */}
            <div ref={posterStageRef} className="exp-view-poster-dock">
              <button
                type="button"
                className="exp-poster-zoom-btn"
                onClick={() => setPosterZoomOpen(true)}
                aria-label="View Official STRIDES 2K27 Poster full screen"
              >
                <Expand size={16} aria-hidden="true" />
                <span>View Official Poster</span>
              </button>
            </div>

            <div
              ref={deptPreviewRef}
              className="exp-dept-preview"
              aria-hidden="true"
              inert={true}
            >
              <div className="container">
                <p className="section-eyebrow">Participating Departments</p>
                <p className="exp-dept-preview__title">Explore Department Festivals</p>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Fullscreen Tap-to-Enlarge Poster Viewer (preserves exact scroll position) */}
      {posterZoomOpen && (
        <div
          className="exp-poster-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label="Official STRIDES 2K27 Poster Full View"
          onClick={() => setPosterZoomOpen(false)}
        >
          <button
            type="button"
            className="exp-poster-lightbox__close"
            onClick={() => setPosterZoomOpen(false)}
            aria-label="Close enlarged poster"
          >
            <X size={20} aria-hidden="true" />
            <span>Close</span>
          </button>
          <div
            className="exp-poster-lightbox__content"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src="/assets/strides-official-poster.webp"
              alt="Official STRIDES 2K27 Poster full resolution"
              width={1024}
              height={580}
              className="exp-poster-lightbox__img"
            />
          </div>
        </div>
      )}

      {/* Lightweight Initial 3D Loading Overlay (does not auto-scroll or wait for gallery media) */}
      {loaderStatus !== 'ready' && (
        <div
          className={`exp-loader ${loaderStatus === 'fading' ? 'is-fading' : ''}`}
          role="status"
          aria-live="polite"
          aria-label="Preparing STRIDES 2K27 3D experience"
        >
          <div className="exp-loader__backdrop" aria-hidden="true">
            <div className="exp-loader__grid" />
            <div className="exp-loader__glow" />
          </div>

          <div className="exp-loader__panel">
            <div className="exp-loader__crest" aria-hidden="true">
              <svg className="exp-loader__ring" viewBox="0 0 64 64" fill="none">
                <circle
                  cx="32"
                  cy="32"
                  r="28"
                  stroke="rgba(242, 208, 107, 0.16)"
                  strokeWidth="1.5"
                />
                <circle
                  cx="32"
                  cy="32"
                  r="28"
                  stroke="url(#loaderGoldArc)"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeDasharray="64 116"
                />
                <polygon
                  points="32,16 42,32 32,48 22,32"
                  stroke="#f2d06b"
                  strokeWidth="1.4"
                  fill="rgba(242, 208, 107, 0.08)"
                />
                <circle cx="32" cy="32" r="3.5" fill="#fff2bf" />
                <defs>
                  <linearGradient id="loaderGoldArc" x1="4" y1="4" x2="60" y2="60" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#fff4cc" />
                    <stop offset="0.55" stopColor="#f2d06b" />
                    <stop offset="1" stopColor="#5898ff" stopOpacity="0.4" />
                  </linearGradient>
                </defs>
              </svg>
            </div>

            <div className="exp-loader__kicker">
              <span className="exp-loader__kicker-line" aria-hidden="true" />
              <span>{festivalInfo.university_name} · PATHUB</span>
              <span className="exp-loader__kicker-line" aria-hidden="true" />
            </div>

            <p className="exp-loader__title">{festivalInfo.festival_name}</p>
            <p className="exp-loader__subtitle">{festivalInfo.tagline}</p>

            {loaderStatus !== 'error' ? (
              <>
                <div className="exp-loader__steps" aria-hidden="true">
                  <span className={`exp-loader__step ${loadPct >= 10 ? 'is-active' : ''} ${loadPct >= 35 ? 'is-done' : ''}`}>
                    Stage
                  </span>
                  <span className="exp-loader__step-sep" />
                  <span className={`exp-loader__step ${loadPct >= 35 ? 'is-active' : ''} ${loadPct >= 88 ? 'is-done' : ''}`}>
                    3D Scene
                  </span>
                  <span className="exp-loader__step-sep" />
                  <span className={`exp-loader__step ${loadPct >= 88 ? 'is-active' : ''} ${loadPct >= 100 ? 'is-done' : ''}`}>
                    Corridor
                  </span>
                </div>

                <div className="exp-loader__progress-wrap">
                  <div className="exp-loader__track" aria-hidden="true">
                    <div
                      className="exp-loader__fill"
                      style={{ transform: `scaleX(${(loadPct / 100).toFixed(3)})` }}
                    />
                  </div>
                  <div className="exp-loader__meta">
                    <span className="exp-loader__status-text">{loadPhaseText}</span>
                    <span className="exp-loader__pct">{loadPct}%</span>
                  </div>
                </div>

                <p className="exp-loader__footnote">{festivalInfo.dates_label}</p>
              </>
            ) : (
              <div className="exp-loader__error">
                <p className="exp-loader__error-text">
                  Interactive 3D graphics could not be initialized on this browser or GPU session.
                </p>
                <div className="exp-loader__actions">
                  <button type="button" className="btn-gold exp-loader__btn" onClick={handleRetry3D}>
                    <RotateCcw size={16} aria-hidden="true" />
                    <span>Retry</span>
                  </button>
                  <button
                    type="button"
                    className="exp-loader__btn exp-loader__btn--ghost"
                    onClick={handleContinueWithout3D}
                  >
                    <span>Continue to Departments</span>
                    <ArrowRight size={16} aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
