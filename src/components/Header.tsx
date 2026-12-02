import React, { useEffect, useRef, useState } from 'react';
import { Menu, X, ArrowDownRight, Volume2, VolumeX } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useFestival } from '../context/FestivalContext';

export const Header: React.FC = () => {
  const { festivalInfo } = useFestival();
  const [menuOpen, setMenuOpen] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const [scrollPct, setScrollPct] = useState(0);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const location = useLocation();
  const isHome = location.pathname === '/';

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    if (next && typeof window !== 'undefined') {
      try {
        const AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!audioCtxRef.current && AudioCtor) {
          audioCtxRef.current = new AudioCtor();
        }
        const ctx = audioCtxRef.current;
        if (ctx) {
          if (ctx.state === 'suspended') ctx.resume();
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(528, ctx.currentTime);
          gain.gain.setValueAtTime(0.04, ctx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.45);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start();
          osc.stop(ctx.currentTime + 0.46);
        }
      } catch {
        // Ignore Web Audio restrictions
      }
    }
  };

  useEffect(() => {
    const updateProgress = () => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      const pct = max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0;
      setScrollPct(pct);
    };
    updateProgress();
    window.addEventListener('scroll', updateProgress, { passive: true });
    window.addEventListener('resize', updateProgress, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateProgress);
      window.removeEventListener('resize', updateProgress);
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
    <header className="site-header-float" role="banner">
      <div className="nav-capsule">
        <Link
          to="/"
          className="brand-lockup"
          aria-label={`${festivalInfo.university_name} & PATHUB — ${festivalInfo.festival_name} Home`}
        >
          <span className="university-logo-plate university-logo-plate--cobranded">
            <img
              src="/assets/pragati-university-logo.png"
              alt={`${festivalInfo.university_name} official logo`}
            />
            <span className="brand-divider" aria-hidden="true" />
            <img
              src="/assets/pathub-logo.png"
              alt="PATHUB — Pragati Advanced Technology Hub logo"
            />
          </span>
        </Link>

        <nav className="nav-links" aria-label="Primary navigation">
          <a
            href="/#experience"
            className="nav-link"
            onClick={(e) => handleNavClick(e, '#experience')}
          >
            Experience
          </a>
          <a
            href="/#about"
            className="nav-link"
            onClick={(e) => handleNavClick(e, '#about')}
          >
            About
          </a>
        </nav>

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
            aria-label={soundOn ? 'Mute ambient sound' : 'Enable subtle sound'}
            aria-pressed={soundOn}
            onClick={toggleSound}
            title={soundOn ? 'Sound On' : 'Sound Off'}
          >
            {soundOn ? <Volume2 size={16} /> : <VolumeX size={16} />}
          </button>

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
          <div className="nav-dock-progress__bar" style={{ width: `${scrollPct.toFixed(1)}%` }} />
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
          <Link to="/leadership" onClick={() => setMenuOpen(false)}>
            Institutional Leadership
          </Link>
          <a href="/#contact" onClick={(e) => handleNavClick(e, '#contact')}>
            Help &amp; Contact
          </a>
        </nav>
      )}
    </header>
  );
};
