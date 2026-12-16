import React, { useEffect, useRef, useState } from 'react';
import { Atom, Code2, Cog, Cpu, Lightbulb, Mic, Microscope } from 'lucide-react';
import { useReducedMotion } from '../hooks/useReducedMotion';
import './WhatIsStridesSection.css';

interface StridesPillar {
  id: string;
  initial: string;
  meaning: string;
  kicker: string;
  description: string;
  Icon: React.ComponentType<{ size?: number; 'aria-hidden'?: boolean }>;
}

const STRIDES_PILLARS: StridesPillar[] = [
  {
    id: 'science',
    initial: 'S',
    meaning: 'Science',
    kicker: 'Foundational inquiry across mathematics, physics & computing',
    description:
      'Grounding technical achievement in scientific curiosity, analytical reasoning, and first-principles exploration across every engineering discipline.',
    Icon: Atom,
  },
  {
    id: 'technology',
    initial: 'T',
    meaning: 'Technology',
    kicker: 'Modern software, AI, silicon & connected systems',
    description:
      'Harnessing next-generation computing, artificial intelligence, embedded hardware, and cloud platforms to power practical breakthroughs.',
    Icon: Cpu,
  },
  {
    id: 'research',
    initial: 'R',
    meaning: 'Research',
    kicker: 'Deep experimentation & scholarly discovery',
    description:
      'Celebrating technical paper presentations, data-driven investigation, and forward-looking research spanning intelligent systems and sustainable energy.',
    Icon: Microscope,
  },
  {
    id: 'innovation',
    initial: 'I',
    meaning: 'Innovation',
    kicker: 'Creative problem-solving & rapid prototyping',
    description:
      'Challenging participants in hackathons, coding arenas, and project expos to craft bold solutions for campus, industry, and society.',
    Icon: Lightbulb,
  },
  {
    id: 'development',
    initial: 'D',
    meaning: 'Development',
    kicker: 'Full-stack software builds, architectures & real products',
    description:
      'Transforming concepts into working software, hardware prototypes, and scalable digital systems built cleanly for real-world deployment.',
    Icon: Code2,
  },
  {
    id: 'engineering',
    initial: 'E',
    meaning: 'Engineering',
    kicker: 'Precision design, robotics, infrastructure & power',
    description:
      'Honoring rigorous engineering craft across mechanical structures, electrical grids, VLSI circuits, automation, and intelligent networks.',
    Icon: Cog,
  },
  {
    id: 'symposium',
    initial: 'S',
    meaning: 'Symposium',
    kicker: 'Two-day flagship confluence of ideas & showcases',
    description:
      'A unifying celebration on 8–9 January 2027 bringing ten distinct department festivals together on one shared university stage.',
    Icon: Mic,
  },
];

const PARTICLES = [
  { left: '8%', top: '14%', size: 8, tone: 'cyan', dur: '10s', delay: '0s', dx: '12px', dy: '-18px' },
  { left: '22%', top: '76%', size: 10, tone: 'purple', dur: '13s', delay: '1.2s', dx: '-10px', dy: '-24px' },
  { left: '42%', top: '12%', size: 7, tone: 'cyan', dur: '11s', delay: '0.6s', dx: '14px', dy: '16px' },
  { left: '58%', top: '86%', size: 12, tone: 'purple', dur: '14s', delay: '2s', dx: '-14px', dy: '-20px' },
  { left: '78%', top: '18%', size: 9, tone: 'purple', dur: '12s', delay: '0.9s', dx: '-12px', dy: '18px' },
  { left: '91%', top: '62%', size: 11, tone: 'cyan', dur: '10.5s', delay: '1.7s', dx: '10px', dy: '-22px' },
  { left: '14%', top: '46%', size: 6, tone: 'purple', dur: '15s', delay: '0.4s', dx: '8px', dy: '-14px' },
  { left: '67%', top: '44%', size: 8, tone: 'cyan', dur: '11.5s', delay: '2.4s', dx: '-8px', dy: '14px' },
];

const PillarIllustration: React.FC<{ id: string; prefix: string }> = ({ id, prefix }) => {
  const gradId = `${prefix}-grad-${id}`;
  switch (id) {
    case 'science':
      return (
        <svg key={id} className="wos-svg-scene" viewBox="0 0 280 220" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id={gradId} x1="30" y1="20" x2="250" y2="200" gradientUnits="userSpaceOnUse">
              <stop stopColor="#22d3ee" />
              <stop offset="1" stopColor="#a855f7" />
            </linearGradient>
          </defs>
          <ellipse cx="140" cy="110" rx="84" ry="34" transform="rotate(-28 140 110)" stroke={`url(#${gradId})`} strokeWidth="2.2" />
          <ellipse cx="140" cy="110" rx="84" ry="34" transform="rotate(28 140 110)" stroke={`url(#${gradId})`} strokeWidth="2.2" />
          <ellipse cx="140" cy="110" rx="84" ry="34" transform="rotate(90 140 110)" stroke="#e2e8f0" strokeOpacity="0.48" strokeWidth="1.8" />
          <circle cx="140" cy="110" r="14" fill={`url(#${gradId})`} fillOpacity="0.32" stroke="#67e8f9" strokeWidth="2.4" />
          <circle cx="206" cy="72" r="4.5" fill="#22d3ee" />
          <circle cx="74" cy="148" r="4.5" fill="#a855f7" />
        </svg>
      );
    case 'technology':
      return (
        <svg key={id} className="wos-svg-scene" viewBox="0 0 280 220" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id={gradId} x1="30" y1="20" x2="250" y2="200" gradientUnits="userSpaceOnUse">
              <stop stopColor="#22d3ee" />
              <stop offset="1" stopColor="#a855f7" />
            </linearGradient>
          </defs>
          <rect x="86" y="56" width="108" height="108" rx="18" fill={`url(#${gradId})`} fillOpacity="0.14" stroke={`url(#${gradId})`} strokeWidth="2.4" />
          <rect x="112" y="82" width="56" height="56" rx="10" stroke="#e2e8f0" strokeWidth="2" />
          <circle cx="140" cy="110" r="10" fill="#22d3ee" fillOpacity="0.3" stroke="#67e8f9" strokeWidth="2" />
          <path d="M112 36 V56 M140 36 V56 M168 36 V56 M112 164 V184 M140 164 V184 M168 164 V184" stroke="#22d3ee" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M62 84 H86 M62 110 H86 M62 136 H86 M194 84 H218 M194 110 H218 M194 136 H218" stroke="#a855f7" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'research':
      return (
        <svg key={id} className="wos-svg-scene" viewBox="0 0 280 220" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id={gradId} x1="30" y1="20" x2="240" y2="200" gradientUnits="userSpaceOnUse">
              <stop stopColor="#22d3ee" />
              <stop offset="1" stopColor="#a855f7" />
            </linearGradient>
          </defs>
          <circle cx="140" cy="110" r="88" stroke={`url(#${gradId})`} strokeOpacity="0.2" strokeWidth="1.5" />
          <path d="M114 44 H146 L142 96 H118 Z" fill={`url(#${gradId})`} fillOpacity="0.18" stroke={`url(#${gradId})`} strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M144 74 C186 78 202 126 174 162" stroke="#e2e8f0" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M84 128 H152" stroke="#22d3ee" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M76 172 H204" stroke={`url(#${gradId})`} strokeWidth="3" strokeLinecap="round" />
          <circle cx="130" cy="113" r="6" fill="#22d3ee" fillOpacity="0.35" stroke="#22d3ee" strokeWidth="1.8" />
          <path d="M52 108 Q72 86 92 108 T132 108" stroke="#a855f7" strokeOpacity="0.55" strokeWidth="1.6" fill="none" />
          <circle cx="194" cy="64" r="4.5" fill="#22d3ee" />
        </svg>
      );
    case 'innovation':
      return (
        <svg key={id} className="wos-svg-scene" viewBox="0 0 280 220" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id={gradId} x1="40" y1="20" x2="230" y2="200" gradientUnits="userSpaceOnUse">
              <stop stopColor="#22d3ee" />
              <stop offset="1" stopColor="#a855f7" />
            </linearGradient>
          </defs>
          <circle cx="140" cy="96" r="78" fill={`url(#${gradId})`} fillOpacity="0.08" />
          <path
            d="M140 46 C108 46 86 70 86 98 C86 118 99 131 110 144 C115 150 116 156 116 162 H164 C164 156 165 150 170 144 C181 131 194 118 194 98 C194 70 172 46 140 46 Z"
            fill={`url(#${gradId})`}
            fillOpacity="0.16"
            stroke={`url(#${gradId})`}
            strokeWidth="2.4"
          />
          <path d="M126 112 L136 96 L146 106 L156 88" stroke="#e2e8f0" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="120" y1="173" x2="160" y2="173" stroke="#22d3ee" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="126" y1="184" x2="154" y2="184" stroke="#a855f7" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M140 20 V34 M64 56 L76 66 M216 56 L204 66 M50 100 H66 M214 100 H230" stroke="#22d3ee" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'development':
      return (
        <svg key={id} className="wos-svg-scene" viewBox="0 0 280 220" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id={gradId} x1="30" y1="30" x2="245" y2="195" gradientUnits="userSpaceOnUse">
              <stop stopColor="#22d3ee" />
              <stop offset="1" stopColor="#a855f7" />
            </linearGradient>
          </defs>
          <rect x="52" y="46" width="176" height="128" rx="16" fill={`url(#${gradId})`} fillOpacity="0.12" stroke={`url(#${gradId})`} strokeWidth="2.4" />
          <line x1="52" y1="74" x2="228" y2="74" stroke="#e2e8f0" strokeOpacity="0.26" strokeWidth="1.6" />
          <circle cx="72" cy="60" r="3.5" fill="#22d3ee" />
          <circle cx="84" cy="60" r="3.5" fill="#a855f7" />
          <path d="M110 108 L90 124 L110 140" stroke="#22d3ee" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M170 108 L190 124 L170 140" stroke="#a855f7" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="148" y1="102" x2="132" y2="146" stroke="#e2e8f0" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'engineering':
      return (
        <svg key={id} className="wos-svg-scene" viewBox="0 0 280 220" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id={gradId} x1="40" y1="30" x2="235" y2="190" gradientUnits="userSpaceOnUse">
              <stop stopColor="#22d3ee" />
              <stop offset="1" stopColor="#a855f7" />
            </linearGradient>
          </defs>
          <circle cx="122" cy="112" r="46" fill={`url(#${gradId})`} fillOpacity="0.14" stroke={`url(#${gradId})`} strokeWidth="2.4" strokeDasharray="10 6" />
          <circle cx="122" cy="112" r="20" stroke="#67e8f9" strokeWidth="2.4" />
          <circle cx="188" cy="84" r="28" fill="#a855f7" fillOpacity="0.14" stroke="#e2e8f0" strokeWidth="2.2" strokeDasharray="7 5" />
          <circle cx="188" cy="84" r="10" stroke="#d8b4fe" strokeWidth="2" />
          <circle cx="122" cy="112" r="5" fill="#22d3ee" />
          <circle cx="188" cy="84" r="4" fill="#a855f7" />
        </svg>
      );
    case 'symposium':
    default:
      return (
        <svg key={id} className="wos-svg-scene" viewBox="0 0 280 220" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id={gradId} x1="30" y1="30" x2="250" y2="190" gradientUnits="userSpaceOnUse">
              <stop stopColor="#22d3ee" />
              <stop offset="1" stopColor="#a855f7" />
            </linearGradient>
          </defs>
          <circle cx="140" cy="94" r="66" stroke={`url(#${gradId})`} strokeOpacity="0.22" strokeWidth="1.5" />
          <circle cx="140" cy="94" r="88" stroke="#a855f7" strokeOpacity="0.14" strokeWidth="1.4" strokeDasharray="4 6" />
          <rect x="122" y="48" width="36" height="68" rx="18" fill={`url(#${gradId})`} fillOpacity="0.18" stroke={`url(#${gradId})`} strokeWidth="2.4" />
          <path d="M102 98 C102 122 119 138 140 138 C161 138 178 122 178 98" stroke="#e2e8f0" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="140" y1="138" x2="140" y2="174" stroke="#22d3ee" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="112" y1="174" x2="168" y2="174" stroke={`url(#${gradId})`} strokeWidth="2.6" strokeLinecap="round" />
          <path d="M58 84 Q72 94 58 104 M222 84 Q208 94 222 104" stroke="#22d3ee" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
  }
};

export const WhatIsStridesSection: React.FC = () => {
  const reducedMotion = useReducedMotion();
  const sectionRef = useRef<HTMLElement | null>(null);
  const [revealed, setRevealed] = useState(reducedMotion);
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    if (reducedMotion) {
      setRevealed(true);
      return;
    }
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setRevealed(true);
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setRevealed(true);
          obs.disconnect();
        }
      },
      { threshold: 0.14 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [reducedMotion]);

  const active = STRIDES_PILLARS[activeIdx];

  return (
    <section
      id="what-is-strides"
      ref={sectionRef}
      className={`wos-section section-pad ${revealed ? 'is-visible' : ''}`}
      aria-labelledby="wos-heading"
    >
      {/* Subtle floating cyan & purple particles */}
      <div className="wos-particles" aria-hidden="true">
        {PARTICLES.map((p, idx) => (
          <span
            key={idx}
            className={`wos-particle wos-particle--${p.tone}`}
            style={
              {
                left: p.left,
                top: p.top,
                width: `${p.size}px`,
                height: `${p.size}px`,
                '--dur': p.dur,
                '--delay': p.delay,
                '--dx': p.dx,
                '--dy': p.dy,
              } as React.CSSProperties
            }
          />
        ))}
      </div>

      <div className="container wos-container">
        <div className="wos-header">
          <div>
            <p className="wos-eyebrow">Seven Pillars of the Symposium</p>
            <h2 id="wos-heading" className="section-title" style={{ marginBottom: 0 }}>
              What is STRIDES?
            </h2>
          </div>
          <p className="wos-hint">Hover or tap any pillar to preview its domain.</p>
        </div>

        <div className="wos-layout">
          {/* Left Vertical STRIDES List (desktop: pairs with right stage; mobile: expands inline inside active row) */}
          <div className="wos-list" role="tablist" aria-label="STRIDES Pillars">
            {STRIDES_PILLARS.map((item, idx) => {
              const Icon = item.Icon;
              const isActive = activeIdx === idx;
              return (
                <div
                  key={item.id}
                  className={`wos-item ${isActive ? 'is-active' : ''}`}
                  style={{ '--reveal-delay': `${idx * 85}ms` } as React.CSSProperties}
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-controls="wos-stage-panel"
                    className={`wos-row ${isActive ? 'is-active' : ''}`}
                    onMouseEnter={() => setActiveIdx(idx)}
                    onFocus={() => setActiveIdx(idx)}
                    onClick={() => setActiveIdx(idx)}
                  >
                    <span className="wos-initial">{item.initial}</span>
                    <span className="wos-meaning-wrap">
                      <span className="wos-meaning">{item.meaning}</span>
                      <span className="wos-kicker">{item.kicker}</span>
                    </span>
                    <span className="wos-icon-chip" aria-hidden="true">
                      <Icon size={20} aria-hidden />
                    </span>
                  </button>

                  {isActive && (
                    <div className="wos-mobile-inline" aria-live="polite">
                      <div className="wos-mobile-inline__art">
                        <PillarIllustration id={item.id} prefix="mobile" />
                      </div>
                      <p className="wos-mobile-inline__desc">{item.description}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Right Dynamic Illustration Stage */}
          <div
            id="wos-stage-panel"
            role="tabpanel"
            className="wos-stage"
            aria-live="polite"
          >
            <div className="wos-stage__topbar">
              <span className="wos-stage__pill">
                <span>{active.initial}</span>
                <span>—</span>
                <span>{active.meaning}</span>
              </span>
              <span className="wos-stage__index">
                {String(activeIdx + 1).padStart(2, '0')} / {String(STRIDES_PILLARS.length).padStart(2, '0')}
              </span>
            </div>

            <div className="wos-illustration-box">
              <PillarIllustration id={active.id} prefix="stage" />
            </div>

            <div key={active.id} className="wos-stage__copy">
              <h3 className="wos-stage__title">{active.meaning}</h3>
              <p className="wos-stage__desc">{active.description}</p>
            </div>

            <div className="wos-stage__dots" aria-label="Pillar indicators">
              {STRIDES_PILLARS.map((dot, idx) => (
                <button
                  key={dot.id}
                  type="button"
                  aria-label={`Show ${dot.meaning}`}
                  className={`wos-dot-btn ${activeIdx === idx ? 'is-active' : ''}`}
                  onClick={() => setActiveIdx(idx)}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
