import React, { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ChevronLeft, ChevronRight, Grid, Layers, Search, X } from 'lucide-react';
import { useFestival } from '../context/FestivalContext';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { DepartmentCard } from './DepartmentCard';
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
  const [activeIndex, setActiveIndex] = useState(0);
  const activeIdxRef = useRef(0);
  const [scrollDistance, setScrollDistance] = useState(0);

  const scrollWrapperRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const progressFillRef = useRef<HTMLDivElement | null>(null);
  const mobileRowRef = useRef<HTMLDivElement | null>(null);
  const stRef = useRef<ScrollTrigger | null>(null);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth <= 860);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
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

  const useDesktopStickyPanorama =
    !isMobile && !reducedMotion && viewMode === 'panorama' && filtered.length > 1;

  // Measure horizontal overflow and drive track X via sticky container (no GSAP pin DOM reparenting -> zero React removeChild errors)
  useEffect(() => {
    if (stRef.current) {
      stRef.current.kill();
      stRef.current = null;
    }

    const wrapperEl = scrollWrapperRef.current;
    const trackEl = trackRef.current;

    if (!useDesktopStickyPanorama || !wrapperEl || !trackEl) {
      if (trackEl) gsap.set(trackEl, { clearProps: 'transform' });
      setScrollDistance(0);
      return;
    }

    const measureOverflow = () => {
      const parentWidth = trackEl.parentElement?.clientWidth || window.innerWidth;
      return Math.max(0, trackEl.scrollWidth - parentWidth);
    };

    const dist = measureOverflow();
    setScrollDistance(dist);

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
            const idx = Math.round(self.progress * Math.max(0, filtered.length - 1));
            if (idx !== activeIdxRef.current) {
              activeIdxRef.current = idx;
              setActiveIndex(idx);
            }
          },
        },
      });
      stRef.current = tween.scrollTrigger ?? null;
    }, wrapperEl);

    const rafId = requestAnimationFrame(() => ScrollTrigger.refresh());

    return () => {
      cancelAnimationFrame(rafId);
      ctx.revert();
      stRef.current = null;
    };
  }, [useDesktopStickyPanorama, filtered.length]);

  const scrollToPanel = (targetIdx: number) => {
    const clamped = Math.max(0, Math.min(filtered.length - 1, targetIdx));
    setActiveIndex(clamped);

    if (useDesktopStickyPanorama && stRef.current) {
      const st = stRef.current;
      const ratio = filtered.length > 1 ? clamped / (filtered.length - 1) : 0;
      const targetY = st.start + (st.end - st.start) * ratio;
      window.scrollTo({ top: targetY, behavior: 'smooth' });
      return;
    }

    if (mobileRowRef.current) {
      const cards = mobileRowRef.current.querySelectorAll('.dept-card');
      const card = cards[clamped] as HTMLElement | undefined;
      card?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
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

            {!isMobile && filtered.length > 1 && (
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
      {filtered.length > 1 && viewMode === 'grid' && !isMobile && (
        <div className="container">
          <div className="dept-grid">
            {filtered.map((dept, idx) => (
              <DepartmentCard key={dept.id} department={dept} index={idx} variant="grid" />
            ))}
          </div>
        </div>
      )}

      {/* Multiple results: Desktop Sticky Panorama */}
      {useDesktopStickyPanorama && (
        <div
          ref={scrollWrapperRef}
          className="dept-panorama-scroll-wrapper"
          style={{
            height: `calc(100vh - var(--nav-height) + ${Math.max(400, scrollDistance)}px)`,
          }}
        >
          <div className="dept-panorama-sticky">
            <div className="dept-panorama-viewport">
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

      {/* Mobile / Reduced-Motion swipeable snap row */}
      {filtered.length > 1 && (isMobile || reducedMotion) && (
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
    </section>
  );
};
