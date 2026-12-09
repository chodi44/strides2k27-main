import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { ChevronsDown, Compass } from 'lucide-react';
import { useFestival } from '../context/FestivalContext';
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
  const [mount3D, setMount3D] = useState(false);
  const [mountCorridor, setMountCorridor] = useState(false);
  const [modelReady, setModelReady] = useState(false);
  const [isVisible, setIsVisible] = useState(true);
  const [isTabHidden, setIsTabHidden] = useState(false);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth <= 860 : false
  );

  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const lastWidthRef = useRef<number>(typeof window !== 'undefined' ? window.innerWidth : 1280);
  const scrollProgressRef = useRef<number>(0);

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
  const deptPreviewRef = useRef<HTMLDivElement | null>(null);
  const livingBgRef = useRef<HTMLDivElement | null>(null);
  const corridorBgRef = useRef<HTMLDivElement | null>(null);
  const fallbackLayerRef = useRef<HTMLDivElement | null>(null);
  const emberCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const applyScrollVisuals = useCallback((p: number) => {
    scrollProgressRef.current = p;

    if (livingBgRef.current) {
      livingBgRef.current.style.opacity = String(1 - smoothstep(0.04, 0.14, p));
    }
    if (corridorBgRef.current) {
      const corridorIn = smoothstep(0.08, 0.17, p);
      const corridorOut = 1 - smoothstep(0.92, 0.995, p);
      corridorBgRef.current.style.opacity = String(corridorIn * corridorOut);
    }

    // In 2D fallback mode (non-GPU/error), fade static hero logo smoothly on scroll; keep hidden once 3D first frame renders
    if (fallbackLayerRef.current) {
      if (webglOk && modelReady && !reducedMotion) {
        fallbackLayerRef.current.style.opacity = '0';
      } else {
        const fade = reducedMotion ? 1 : 1 - smoothstep(0.06, 0.18, p);
        fallbackLayerRef.current.style.opacity = String(fade);
      }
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

    const c1 = computeSideCaption(p, 0.16, 0.19, 0.27, 0.3, 'left');
    const c2 = computeSideCaption(p, 0.31, 0.34, 0.42, 0.45, 'right');
    const c3 = computeSideCaption(p, 0.46, 0.49, 0.57, 0.6, 'left');
    const c4 = computeSideCaption(p, 0.61, 0.64, 0.71, 0.74, 'right');
    const c5 = computeSideCaption(p, 0.75, 0.78, 0.85, 0.89, 'left');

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

    const bloomGrow =
      smoothstep(0.83, 0.92, p) * (1 - smoothstep(0.93, 0.99, p));
    const darkFade = smoothstep(0.89, 0.96, p);

    if (portalBloomRef.current) {
      portalBloomRef.current.style.opacity = String(bloomGrow * 0.72);
      portalBloomRef.current.style.transform = `scale(${(0.7 + bloomGrow * 0.9).toFixed(3)})`;
    }
    if (portalFadeOutRef.current) {
      portalFadeOutRef.current.style.opacity = String(darkFade);
    }
    if (deptPreviewRef.current) {
      const previewReveal = smoothstep(0.87, 0.94, p);
      deptPreviewRef.current.style.opacity = String(previewReveal);
      deptPreviewRef.current.style.transform = `scale(${(0.95 + previewReveal * 0.05).toFixed(3)})`;
    }
  }, [webglOk, modelReady, reducedMotion]);

  // Lock initial mobile viewport height in px so mobile URL-bar collapse/expand never shifts sticky container height mid-scroll
  const [mobileLockedVh, setMobileLockedVh] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerHeight : 800
  );

  // Mount 3D Hero logo after LCP/interaction, and stage corridor/runner GLB on scroll/tap or after idle
  useEffect(() => {
    if (!webglOk || reducedMotion) return;
    let mounted = false;
    let corridorMounted = false;
    let idleId: number | null = null;
    let timerId: number | null = null;
    let corridorTimer: number | null = null;

    const cleanupHero = () => {
      window.removeEventListener('scroll', activateImmediate);
      window.removeEventListener('pointerdown', activateImmediate);
      window.removeEventListener('touchstart', activateImmediate);
      if (idleId !== null && typeof window.cancelIdleCallback === 'function') {
        window.cancelIdleCallback(idleId);
      }
      if (timerId !== null) globalThis.clearTimeout(timerId);
    };

    const cleanupCorridor = () => {
      window.removeEventListener('scroll', activateCorridor);
      window.removeEventListener('pointerdown', activateCorridor);
      window.removeEventListener('touchstart', activateCorridor);
      if (corridorTimer !== null) globalThis.clearTimeout(corridorTimer);
    };

    const activateCorridor = () => {
      if (corridorMounted) return;
      corridorMounted = true;
      setMountCorridor(true);
      cleanupCorridor();
    };

    const activateHero = () => {
      if (mounted) return;
      mounted = true;
      setMount3D(true);
      cleanupHero();
      if (!corridorMounted) {
        corridorTimer = globalThis.setTimeout(activateCorridor, isMobile ? 3800 : 2600);
      }
    };

    const activateImmediate = () => {
      activateHero();
      activateCorridor();
    };

    window.addEventListener('scroll', activateImmediate, { passive: true, once: true });
    window.addEventListener('pointerdown', activateImmediate, { passive: true, once: true });
    window.addEventListener('touchstart', activateImmediate, { passive: true, once: true });
    window.addEventListener('scroll', activateCorridor, { passive: true, once: true });
    window.addEventListener('pointerdown', activateCorridor, { passive: true, once: true });
    window.addEventListener('touchstart', activateCorridor, { passive: true, once: true });

    if (typeof window.requestIdleCallback === 'function') {
      idleId = window.requestIdleCallback(activateHero, { timeout: isMobile ? 2600 : 380 });
    } else {
      timerId = globalThis.setTimeout(activateHero, isMobile ? 2400 : 280);
    }

    return () => {
      cleanupHero();
      cleanupCorridor();
    };
  }, [webglOk, reducedMotion, isMobile]);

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
    const start = performance.now();

    const draw = (now: number) => {
      if (isVisible && !isTabHidden && scrollProgressRef.current < 0.22) {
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
      }
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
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

    const syncFromScrollY = () => {
      if (!wrapper) return;
      const stickyEl = wrapper.querySelector<HTMLElement>('.exp-sticky');
      const viewH = stickyEl?.offsetHeight || window.innerHeight;
      const rect = wrapper.getBoundingClientRect();
      const maxScroll = Math.max(1, wrapper.offsetHeight - viewH);
      applyScrollVisuals(clamp01(-rect.top / maxScroll));
    };

    let rafPending = false;
    const onNativeScroll = () => {
      if (rafPending) return;
      rafPending = true;
      requestAnimationFrame(() => {
        rafPending = false;
        syncFromScrollY();
      });
    };

    syncFromScrollY();
    window.addEventListener('scroll', onNativeScroll, { passive: true });
    window.addEventListener('resize', onNativeScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onNativeScroll);
      window.removeEventListener('resize', onNativeScroll);
    };
  }, [isMobile, reducedMotion, applyScrollVisuals]);

  const scrollToDepartments = () => {
    const target = document.getElementById('departments-heading') || document.getElementById('departments');
    if (!target) return;
    const capsule = document.querySelector('.nav-capsule');
    const offset = capsule ? Math.ceil(capsule.getBoundingClientRect().bottom + 20) : 96;
    const top = Math.max(0, Math.round(target.getBoundingClientRect().top + (window.scrollY || 0) - offset));
    window.scrollTo({ top, behavior: reducedMotion ? 'auto' : 'smooth' });
  };

  const handleScrollDown = () => {
    const currentY = window.scrollY || window.pageYOffset;
    const step = isMobile ? mobileLockedVh * 0.65 : window.innerHeight * 0.85;
    window.scrollTo({
      top: currentY + step,
      behavior: reducedMotion ? 'auto' : 'smooth',
    });
  };

  const show3DFirstFrame = mount3D && webglOk && !reducedMotion && modelReady;

  return (
    <section
      id="experience"
      ref={wrapperRef}
      className={`exp-section ${reducedMotion ? 'is-reduced' : ''}`}
      style={
        isMobile && !reducedMotion
          ? { height: `${Math.round(mobileLockedVh * 3.1)}px` }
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
                  scrollProgressRef={scrollProgressRef}
                  isVisible={isVisible}
                  isTabHidden={isTabHidden}
                  isMobile={isMobile}
                  mountCorridor={mountCorridor}
                  departments={publishedDepartments}
                  onModelReady={() => setModelReady(true)}
                  onModelError={() => {
                    setModelReady(false);
                    setWebglOk(false);
                  }}
                />
              </Suspense>
            </div>
          )}

          <div
            ref={fallbackLayerRef}
            className={`exp-fallback-layer ${show3DFirstFrame ? 'is-hidden' : ''}`}
            aria-hidden="true"
          >
            <img
              src="/assets/strides-hero-fallback.webp"
              srcSet="/assets/strides-hero-fallback-sm.webp 640w, /assets/strides-hero-fallback.webp 1100w"
              sizes="(max-width: 760px) 88vw, 62vw"
              alt=""
              width={1100}
              height={412}
              decoding="sync"
              fetchPriority="high"
              className="exp-fallback-img"
            />
          </div>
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
                <button type="button" className="btn-gold" onClick={scrollToDepartments}>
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

        {/* Soft White-Gold Portal Bloom + Last-10% Dark Graphite Fade */}
        {!reducedMotion && (
          <>
            <div ref={portalBloomRef} className="exp-portal-bloom" aria-hidden="true" />
            <div ref={portalFadeOutRef} className="exp-portal-fadeout" aria-hidden="true" />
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
    </section>
  );
};
