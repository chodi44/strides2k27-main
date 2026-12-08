import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ChevronLeft, ChevronRight, Grid, Layers, Search, X } from 'lucide-react';
import { useFestival } from '../context/FestivalContext';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { DepartmentCard } from './DepartmentCard';
import { DepartmentSpotlight } from './DepartmentSpotlight';
import './DepartmentExplorer.css';

gsap.registerPlugin(ScrollTrigger);

export const DepartmentExplorer: React.FC = () => {
  const { publishedDepartments } = useFestival();
  const reducedMotion = useReducedMotion();

  const [query, setQuery] = useState('');
  const [viewMode, setViewMode] = useState<'panorama' | 'grid'>('panorama');
  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth <= 860 : false
  );
  const [mobileLockedVh, setMobileLockedVh] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerHeight : 800
  );
  const lastWidthRef = useRef<number>(typeof window !== 'undefined' ? window.innerWidth : 1280);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const activeIdxRef = useRef(0);
  const [scrollDistance, setScrollDistance] = useState(0);

  const scrollWrapperRef = useRef<HTMLDivElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const progressFillRef = useRef<HTMLDivElement | null>(null);
  const mobileRowRef = useRef<HTMLDivElement | null>(null);
  const stRef = useRef<ScrollTrigger | null>(null);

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

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return publishedDepartments;
    return publishedDepartments.filter(
      (d) =>
        d.festival_name.toLowerCase().includes(q) ||
        d.department_name.toLowerCase().includes(q)
    );
  }, [publishedDepartments, query]);

  useEffect(() => {
    setActiveIndex((prev) => Math.min(prev, Math.max(0, filtered.length - 1)));
  }, [filtered.length]);

  const useStickyPanorama =
    !reducedMotion && viewMode === 'panorama' && filtered.length > 1;
  const useDesktopStickyPanorama = useStickyPanorama && !isMobile;
  const useMobileStickyPanorama = useStickyPanorama && isMobile;

  const mobileStickyHeight = Math.max(460, mobileLockedVh - 74);
  const mobileScrollTravel = Math.max(360, Math.round(scrollDistance * 0.68));

  const measureOverflow = useCallback(() => {
    const viewportEl = viewportRef.current;
    const trackEl = trackRef.current;
    if (!viewportEl || !trackEl) return 0;

    const cs = window.getComputedStyle(viewportEl);
    const padLeft = parseFloat(cs.paddingLeft) || 0;
    const padRight = parseFloat(cs.paddingRight) || 0;
    const vw = viewportEl.clientWidth;

    // Measure actual rightmost content edge of the final card relative to track start
    const lastCard = trackEl.lastElementChild as HTMLElement | null;
    const trackContentWidth = lastCard
      ? lastCard.offsetLeft + lastCard.offsetWidth
      : trackEl.scrollWidth;

    // On mobile center the final card neatly in viewport; on desktop keep generous unmasked right margin
    const safeRightMargin =
      vw <= 860
        ? Math.max(padRight, Math.round((vw - (lastCard?.offsetWidth || 300)) / 2), 24)
        : Math.max(padRight, vw * 0.06, 48);
    const targetRightX = vw - safeRightMargin;
    return Math.max(0, Math.ceil(padLeft + trackContentWidth - targetRightX));
  }, []);

  // Desktop sticky panorama driven by GSAP ScrollTrigger (width > 860px)
  useEffect(() => {
    if (stRef.current) {
      stRef.current.kill();
      stRef.current = null;
    }

    const wrapperEl = scrollWrapperRef.current;
    const viewportEl = viewportRef.current;
    const trackEl = trackRef.current;

    if (!useStickyPanorama || !wrapperEl || !viewportEl || !trackEl) {
      if (trackEl) gsap.set(trackEl, { clearProps: 'transform' });
      setScrollDistance(0);
      return;
    }

    const initialDist = measureOverflow();
    setScrollDistance(initialDist);

    if (useDesktopStickyPanorama) {
      const ctx = gsap.context(() => {
        const tween = gsap.to(trackEl, {
          x: () => -measureOverflow(),
          ease: 'none',
          scrollTrigger: {
            trigger: wrapperEl,
            start: 'top top+=76',
            end: 'bottom bottom',
            scrub: true,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              if (progressFillRef.current) {
                progressFillRef.current.style.width = `${Math.max(8, self.progress * 100).toFixed(1)}%`;
              }
              const lastIdx = Math.max(0, filtered.length - 1);
              const idx =
                self.progress >= 0.992
                  ? lastIdx
                  : Math.min(Math.max(0, lastIdx - 1), Math.round(self.progress * lastIdx));
              if (idx !== activeIdxRef.current) {
                activeIdxRef.current = idx;
                setActiveIndex(idx);
              }
            },
          },
        });
        stRef.current = tween.scrollTrigger ?? null;
      }, wrapperEl);

      let refreshRaf = 0;
      const scheduleRecalc = () => {
        cancelAnimationFrame(refreshRaf);
        refreshRaf = requestAnimationFrame(() => {
          const nextDist = measureOverflow();
          setScrollDistance((prev) => (Math.abs(prev - nextDist) > 1 ? nextDist : prev));
          ScrollTrigger.refresh();
        });
      };

      const ro = new ResizeObserver(scheduleRecalc);
      ro.observe(viewportEl);
      ro.observe(trackEl);
      window.addEventListener('resize', scheduleRecalc, { passive: true });
      trackEl.addEventListener('load', scheduleRecalc, true);
      document.fonts?.ready.then(scheduleRecalc).catch(() => {});

      scheduleRecalc();

      return () => {
        cancelAnimationFrame(refreshRaf);
        ro.disconnect();
        window.removeEventListener('resize', scheduleRecalc);
        trackEl.removeEventListener('load', scheduleRecalc, true);
        ctx.revert();
        stRef.current = null;
      };
    }

    // Mobile sticky panorama driven natively via rAF passive scroll (zero ScrollTrigger height oscillation!)
    let rafPending = false;
    const syncMobilePanorama = () => {
      const stickyEl = wrapperEl.querySelector<HTMLElement>('.dept-panorama-sticky');
      const stickyTop = 74;
      const stickyH = stickyEl?.offsetHeight || mobileStickyHeight;
      const maxTravel = Math.max(1, wrapperEl.offsetHeight - stickyH);
      const rect = wrapperEl.getBoundingClientRect();
      const prog = Math.min(1, Math.max(0, (stickyTop - rect.top) / maxTravel));
      const dist = measureOverflow();

      trackEl.style.transform = `translate3d(${(-prog * dist).toFixed(1)}px, 0, 0)`;
      if (progressFillRef.current) {
        progressFillRef.current.style.width = `${Math.max(8, prog * 100).toFixed(1)}%`;
      }
      const lastIdx = Math.max(0, filtered.length - 1);
      const idx =
        prog >= 0.99
          ? lastIdx
          : Math.min(Math.max(0, lastIdx - 1), Math.round(prog * lastIdx));
      if (idx !== activeIdxRef.current) {
        activeIdxRef.current = idx;
        setActiveIndex(idx);
      }
    };

    const onNativeScroll = () => {
      if (rafPending) return;
      rafPending = true;
      requestAnimationFrame(() => {
        rafPending = false;
        syncMobilePanorama();
      });
    };

    let recalcRaf = 0;
    const scheduleMobileRecalc = () => {
      cancelAnimationFrame(recalcRaf);
      recalcRaf = requestAnimationFrame(() => {
        const nextDist = measureOverflow();
        setScrollDistance((prev) => (Math.abs(prev - nextDist) > 1 ? nextDist : prev));
        syncMobilePanorama();
      });
    };

    const ro = new ResizeObserver(scheduleMobileRecalc);
    ro.observe(viewportEl);
    ro.observe(trackEl);
    window.addEventListener('scroll', onNativeScroll, { passive: true });
    trackEl.addEventListener('load', scheduleMobileRecalc, true);
    document.fonts?.ready.then(scheduleMobileRecalc).catch(() => {});

    scheduleMobileRecalc();

    return () => {
      cancelAnimationFrame(recalcRaf);
      ro.disconnect();
      window.removeEventListener('scroll', onNativeScroll);
      trackEl.removeEventListener('load', scheduleMobileRecalc, true);
    };
  }, [
    useStickyPanorama,
    useDesktopStickyPanorama,
    filtered.length,
    measureOverflow,
    mobileStickyHeight,
  ]);

  useEffect(() => {
    if (useDesktopStickyPanorama) {
      const id = requestAnimationFrame(() => ScrollTrigger.refresh());
      return () => cancelAnimationFrame(id);
    }
    if (useMobileStickyPanorama) {
      const id = requestAnimationFrame(() => {
        const wrapperEl = scrollWrapperRef.current;
        const trackEl = trackRef.current;
        if (!wrapperEl || !trackEl) return;
        const stickyEl = wrapperEl.querySelector<HTMLElement>('.dept-panorama-sticky');
        const stickyH = stickyEl?.offsetHeight || mobileStickyHeight;
        const maxTravel = Math.max(1, wrapperEl.offsetHeight - stickyH);
        const prog = Math.min(1, Math.max(0, (74 - wrapperEl.getBoundingClientRect().top) / maxTravel));
        trackEl.style.transform = `translate3d(${(-prog * measureOverflow()).toFixed(1)}px, 0, 0)`;
      });
      return () => cancelAnimationFrame(id);
    }
  }, [useDesktopStickyPanorama, useMobileStickyPanorama, scrollDistance, mobileStickyHeight, measureOverflow]);

  // Keep reduced-motion mobile snap row counter & Prev/Next buttons synchronized with manual finger swipes
  useEffect(() => {
    const row = mobileRowRef.current;
    if (!row || !(isMobile && reducedMotion)) return;

    const syncMobileIndex = () => {
      const maxScroll = Math.max(0, row.scrollWidth - row.clientWidth);
      const lastIdx = Math.max(0, filtered.length - 1);
      if (maxScroll <= 1) {
        if (activeIdxRef.current !== 0) {
          activeIdxRef.current = 0;
          setActiveIndex(0);
        }
        return;
      }
      if (maxScroll - row.scrollLeft <= 6) {
        if (activeIdxRef.current !== lastIdx) {
          activeIdxRef.current = lastIdx;
          setActiveIndex(lastIdx);
        }
        return;
      }
      const cards = Array.from(row.querySelectorAll<HTMLElement>('.dept-card'));
      const viewCenter = row.scrollLeft + row.clientWidth * 0.5;
      let nearest = 0;
      let minDist = Infinity;
      for (let i = 0; i < cards.length; i++) {
        const cardCenter = cards[i].offsetLeft + cards[i].offsetWidth * 0.5;
        const d = Math.abs(cardCenter - viewCenter);
        if (d < minDist) {
          minDist = d;
          nearest = i;
        }
      }
      const clamped = Math.min(Math.max(0, lastIdx - 1), nearest);
      if (clamped !== activeIdxRef.current) {
        activeIdxRef.current = clamped;
        setActiveIndex(clamped);
      }
    };

    row.addEventListener('scroll', syncMobileIndex, { passive: true });
    const ro = new ResizeObserver(syncMobileIndex);
    ro.observe(row);
    syncMobileIndex();
    return () => {
      row.removeEventListener('scroll', syncMobileIndex);
      ro.disconnect();
    };
  }, [isMobile, reducedMotion, filtered.length]);

  const scrollToPanel = (targetIdx: number) => {
    const clamped = Math.max(0, Math.min(filtered.length - 1, targetIdx));
    activeIdxRef.current = clamped;
    setActiveIndex(clamped);

    if (useDesktopStickyPanorama && stRef.current) {
      const st = stRef.current;
      const ratio = filtered.length > 1 ? clamped / (filtered.length - 1) : 0;
      const targetY = st.start + (st.end - st.start) * ratio;
      window.scrollTo({ top: targetY, behavior: 'smooth' });
      return;
    }

    if (useMobileStickyPanorama && scrollWrapperRef.current) {
      const wrapperEl = scrollWrapperRef.current;
      const stickyEl = wrapperEl.querySelector<HTMLElement>('.dept-panorama-sticky');
      const stickyH = stickyEl?.offsetHeight || mobileStickyHeight;
      const maxTravel = Math.max(1, wrapperEl.offsetHeight - stickyH);
      const wrapperStartY =
        wrapperEl.getBoundingClientRect().top + (window.scrollY || window.pageYOffset) - 74;
      const ratio = filtered.length > 1 ? clamped / (filtered.length - 1) : 0;
      const targetY = wrapperStartY + ratio * maxTravel;
      window.scrollTo({ top: Math.max(0, Math.round(targetY)), behavior: 'smooth' });
      return;
    }

    if (mobileRowRef.current) {
      const row = mobileRowRef.current;
      if (clamped === 0) {
        row.scrollTo({ left: 0, behavior: 'smooth' });
        return;
      }
      if (clamped === filtered.length - 1) {
        row.scrollTo({ left: row.scrollWidth - row.clientWidth, behavior: 'smooth' });
        return;
      }
      const cards = row.querySelectorAll('.dept-card');
      const card = cards[clamped] as HTMLElement | undefined;
      if (card) {
        // Horizontal-only centering so Prev/Next clicks never jolt vertical page scroll
        const targetLeft = Math.max(0, card.offsetLeft - (row.clientWidth - card.offsetWidth) / 2);
        row.scrollTo({ left: targetLeft, behavior: 'smooth' });
      }
    }
  };

  return (
    <section
      id="departments"
      className="dept-section section-pad"
      aria-labelledby="departments-heading"
    >
      <div className="container">
        <div className="dept-header">
          <div>
            <p className="section-eyebrow">Participating Departments</p>
            <h2 id="departments-heading" className="section-title">
              Explore Department Festivals
            </h2>
            <p className="section-lead">
              Each department hosts its own official festival website with confirmed events, eligibility, schedules, and registration.
            </p>
          </div>

          <div className="dept-controls" role="region" aria-label="Department search and view controls">
            <div className="dept-search-wrap">
              <Search size={17} className="dept-search-icon" aria-hidden="true" />
              <label htmlFor="dept-search-input" className="sr-only">
                Search festival or department name
              </label>
              <input
                id="dept-search-input"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search festival or department..."
                className="dept-search-input"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="dept-search-clear"
                  aria-label="Clear search"
                >
                  <X size={15} />
                </button>
              )}
            </div>

            {filtered.length > 1 && !reducedMotion && (
              <div className="dept-view-toggle" role="group" aria-label="Layout mode">
                <button
                  type="button"
                  className={`dept-view-btn ${viewMode === 'panorama' ? 'is-active' : ''}`}
                  onClick={() => setViewMode('panorama')}
                  aria-pressed={viewMode === 'panorama'}
                >
                  <Layers size={15} aria-hidden="true" />
                  <span>Panorama</span>
                </button>
                <button
                  type="button"
                  className={`dept-view-btn ${viewMode === 'grid' ? 'is-active' : ''}`}
                  onClick={() => setViewMode('grid')}
                  aria-pressed={viewMode === 'grid'}
                >
                  <Grid size={15} aria-hidden="true" />
                  <span>Grid</span>
                </button>
              </div>
            )}
          </div>

          <div className="dept-status-bar" aria-live="polite">
            <span>
              Showing <strong>{filtered.length}</strong> of{' '}
              <strong>{publishedDepartments.length}</strong> participating departments.
            </span>
          </div>

          {filtered.length > 1 && (
            <div className="dept-quick-skip" role="navigation" aria-label="Jump to department">
              {filtered.map((d, idx) => (
                <button
                  key={d.id}
                  type="button"
                  className={`dept-skip-pill ${idx === activeIndex ? 'is-active' : ''}`}
                  onClick={() => scrollToPanel(idx)}
                >
                  {d.festival_name}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Zero results */}
      {filtered.length === 0 && (
        <div className="container">
          <div className="dept-empty">
            <p className="dept-empty__title">
              {publishedDepartments.length === 0
                ? 'No departments have been published yet.'
                : `No departments match “${query}”.`}
            </p>
            {query && (
              <button type="button" className="btn-ghost" onClick={() => setQuery('')}>
                Clear search
              </button>
            )}
          </div>
        </div>
      )}

      {/* Single result: normal centered layout without pinned scrolling */}
      {filtered.length === 1 && (
        <div className="container">
          <div className="dept-single-wrap">
            <DepartmentCard department={filtered[0]} index={0} isCentered variant="grid" />
          </div>
        </div>
      )}

      {/* Multiple results: Grid view */}
      {filtered.length > 1 && (viewMode === 'grid' || (reducedMotion && !isMobile)) && (
        <div className="container">
          <div className="dept-grid">
            {filtered.map((dept, idx) => (
              <DepartmentCard key={dept.id} department={dept} index={idx} variant="grid" />
            ))}
          </div>
        </div>
      )}

      {/* Multiple results: Desktop & Mobile Sticky Scroll Panorama */}
      {useStickyPanorama && (
        <div
          ref={scrollWrapperRef}
          className="dept-panorama-scroll-wrapper"
          style={{
            height: useMobileStickyPanorama
              ? `${mobileStickyHeight + mobileScrollTravel}px`
              : `calc(100vh - var(--nav-height) + ${Math.max(400, scrollDistance)}px)`,
          }}
        >
          <div
            className="dept-panorama-sticky"
            style={
              useMobileStickyPanorama
                ? { top: '74px', height: `${mobileStickyHeight}px` }
                : undefined
            }
          >
            <div
              ref={viewportRef}
              className="dept-panorama-viewport"
              onTouchStart={(e) => {
                if (!isMobile || !e.touches[0]) return;
                touchStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
              }}
              onTouchEnd={(e) => {
                if (!isMobile || !touchStartRef.current || !e.changedTouches[0]) return;
                const dx = e.changedTouches[0].clientX - touchStartRef.current.x;
                const dy = e.changedTouches[0].clientY - touchStartRef.current.y;
                touchStartRef.current = null;
                if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.35) {
                  scrollToPanel(activeIndex + (dx < 0 ? 1 : -1));
                }
              }}
            >
              <div ref={trackRef} className="dept-panorama-track">
                {filtered.map((dept, idx) => {
                  const isCentered = idx === activeIndex;
                  const dist = idx - activeIndex;
                  const tilt = Math.max(-4, Math.min(4, dist * 1.5));
                  const scale = isCentered ? 1 : 0.96;
                  return (
                    <DepartmentCard
                      key={dept.id}
                      department={dept}
                      index={idx}
                      isCentered={isCentered}
                      tiltDeg={tilt}
                      scale={scale}
                      variant="panorama"
                    />
                  );
                })}
              </div>
            </div>

            <div className="container dept-panorama-controls-wrap">
              <div className="dept-progress-track" aria-hidden="true">
                <div
                  ref={progressFillRef}
                  className="dept-progress-fill"
                  style={{ width: `${Math.max(8, Math.round(((activeIndex + 1) / filtered.length) * 100))}%` }}
                />
              </div>
              <div className="dept-panorama-nav">
                <button
                  type="button"
                  className="btn-ghost dept-nav-btn"
                  onClick={() => scrollToPanel(activeIndex - 1)}
                  disabled={activeIndex === 0}
                  aria-label="Previous department"
                >
                  <ChevronLeft size={18} aria-hidden="true" />
                  <span>Previous</span>
                </button>
                <span className="dept-panorama-counter" aria-live="polite">
                  {String(activeIndex + 1).padStart(2, '0')} / {String(filtered.length).padStart(2, '0')}
                </span>
                <button
                  type="button"
                  className="btn-ghost dept-nav-btn"
                  onClick={() => scrollToPanel(activeIndex + 1)}
                  disabled={activeIndex >= filtered.length - 1}
                  aria-label="Next department"
                >
                  <span>Next</span>
                  <ChevronRight size={18} aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Reduced-Motion fallback swipeable snap row on mobile */}
      {filtered.length > 1 && isMobile && reducedMotion && (
        <div className="dept-mobile-wrap">
          <div
            ref={mobileRowRef}
            className="dept-mobile-row"
            role="region"
            aria-label="Departments horizontal list"
          >
            {filtered.map((dept, idx) => (
              <DepartmentCard key={dept.id} department={dept} index={idx} variant="panorama" />
            ))}
          </div>
          <div className="container dept-panorama-nav" style={{ marginTop: '1rem' }}>
            <button
              type="button"
              className="btn-ghost dept-nav-btn"
              onClick={() => scrollToPanel(activeIndex - 1)}
              disabled={activeIndex === 0}
              aria-label="Previous department"
            >
              <ChevronLeft size={18} aria-hidden="true" />
              <span>Prev</span>
            </button>
            <span className="dept-panorama-counter">
              {activeIndex + 1} / {filtered.length}
            </span>
            <button
              type="button"
              className="btn-ghost dept-nav-btn"
              onClick={() => scrollToPanel(activeIndex + 1)}
              disabled={activeIndex >= filtered.length - 1}
              aria-label="Next department"
            >
              <span>Next</span>
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Dedicated Department Promotion Video Slider immediately after department cards */}
      <DepartmentSpotlight />
    </section>
  );
};
