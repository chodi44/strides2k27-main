import React, { useEffect, useRef, useState } from 'react';
import { Menu, X, ArrowDownRight } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useFestival } from '../context/FestivalContext';

export const Header: React.FC = () => {
  const { festivalInfo } = useFestival();
  const [menuOpen, setMenuOpen] = useState(false);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const location = useLocation();
  const isHome = location.pathname === '/';

  useEffect(() => {
    let rafId = 0;
    let cachedMaxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);

    const measureMax = () => {
      cachedMaxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    };

    const updateProgress = () => {
      rafId = 0;
      const ratio =
        cachedMaxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / cachedMaxScroll)) : 0;
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${ratio.toFixed(4)})`;
      }
    };
    const scheduleProgress = () => {
      if (rafId) return;
      rafId = requestAnimationFrame(updateProgress);
    };

    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            measureMax();
            scheduleProgress();
          })
        : null;
    ro?.observe(document.documentElement);

    updateProgress();
    window.addEventListener('scroll', scheduleProgress, { passive: true });
    window.addEventListener('resize', scheduleProgress, { passive: true });
    return () => {
      ro?.disconnect();
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', scheduleProgress);
      window.removeEventListener('resize', scheduleProgress);
    };
  }, [location.pathname]);

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, hash: string) => {
    setMenuOpen(false);
    if (isHome) {
      e.preventDefault();
      const target = document.getElementById(hash.replace('#', ''));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  };

  return (
    <header className="site-header-float">
      <div className="nav-capsule">
        <Link
          to="/"
          className="brand-lockup"
          aria-label={`${festivalInfo.university_name} & PATHUB — ${festivalInfo.festival_name} Home`}
        >
          <span className="university-logo-plate university-logo-plate--cobranded">
            <img
              src="/assets/pragati-university-logo.webp"
              alt={`${festivalInfo.university_name} official logo`}
              width={126}
              height={30}
              decoding="async"
            />
            <span className="brand-divider" aria-hidden="true" />
            <img
              src="/assets/pathub-logo.webp"
              alt="PATHUB — Pragati Advanced Technology Hub logo"
              width={117}
              height={30}
              decoding="async"
            />
          </span>
        </Link>

        <div className="header-actions">
          <a
            href="/#departments"
            className="nav-cta-departments desktop-only-cta"
            onClick={(e) => handleNavClick(e, '#departments')}
            title="Skip straight to participating departments"
          >
            <span>Departments</span>
            <ArrowDownRight size={15} aria-hidden="true" />
          </a>

          <button
            type="button"
            className="dock-menu-btn"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            {menuOpen ? <X size={18} /> : <Menu size={18} />}
            <span className="dock-menu-label">Menu</span>
          </button>
        </div>

        {/* Thin scroll-progress line along the lower edge of the dock */}
        <div className="nav-dock-progress" aria-hidden="true">
          <div ref={progressBarRef} className="nav-dock-progress__bar" style={{ transform: 'scaleX(0)' }} />
        </div>
      </div>

      {menuOpen && (
        <nav className="mobile-drawer-float" aria-label="Site navigation menu">
          <a href="/#experience" onClick={(e) => handleNavClick(e, '#experience')}>
            Experience
          </a>
          <a href="/#dates" onClick={(e) => handleNavClick(e, '#dates')}>
            Dates &amp; Countdown
          </a>
          <a href="/#about" onClick={(e) => handleNavClick(e, '#about')}>
            About STRIDES
          </a>
          <a href="/#departments" onClick={(e) => handleNavClick(e, '#departments')}>
            Departments
          </a>
          <a href="/#gallery" onClick={(e) => handleNavClick(e, '#gallery')}>
            Gallery
          </a>
          <Link to="/leadership" onClick={() => setMenuOpen(false)}>
            Institutional Leadership
          </Link>
          <Link to="/designer" onClick={() => setMenuOpen(false)}>
            Website Designer
          </Link>
          <a href="/#contact" onClick={(e) => handleNavClick(e, '#contact')}>
            Help &amp; Contact
          </a>
        </nav>
      )}
    </header>
  );
};
