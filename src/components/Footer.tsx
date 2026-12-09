import React from 'react';
import { Link } from 'react-router-dom';
import { useFestival } from '../context/FestivalContext';

export const Footer: React.FC = () => {
  const { festivalInfo } = useFestival();

  return (
    <footer
      style={{
        background: '#14161b',
        borderTop: '1px solid rgba(255, 255, 255, 0.1)',
        paddingBlock: '3rem 2.5rem',
      }}
    >
      <div className="container">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1.5rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            <span className="university-logo-plate university-logo-plate--cobranded">
              <img
                src="/assets/pragati-university-logo.webp"
                alt={`${festivalInfo.university_name} official logo`}
                width={126}
                height={30}
                loading="lazy"
                decoding="async"
              />
              <span className="brand-divider" aria-hidden="true" />
              <img
                src="/assets/pathub-logo.webp"
                alt="PATHUB — Pragati Advanced Technology Hub logo"
                width={117}
                height={30}
                loading="lazy"
                decoding="async"
              />
            </span>
            <div>
              <div
                style={{
                  fontFamily: 'var(--font-display)',
                  fontWeight: 700,
                  letterSpacing: '0.12em',
                  color: 'var(--gold-bright)',
                }}
              >
                {festivalInfo.festival_name}
              </div>
              <div style={{ fontSize: '0.9rem', color: 'var(--ivory-muted)' }}>
                {festivalInfo.tagline}
              </div>
            </div>
          </div>

          <div style={{ fontSize: '0.9rem', color: 'var(--ivory-muted)', maxWidth: '46ch' }}>
            <div>
              {festivalInfo.dates_label} · Planned inauguration: 8 January 2027, 9:00 AM IST
            </div>
            <div style={{ color: 'var(--ivory-dim)', marginTop: '0.2rem' }}>
              {festivalInfo.university_name}, {festivalInfo.location}
            </div>
          </div>
        </div>

        <div
          style={{
            marginTop: '2rem',
            paddingTop: '1.25rem',
            borderTop: '1px solid rgba(255, 255, 255, 0.06)',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '1rem',
            fontSize: '0.82rem',
            color: 'var(--ivory-dim)',
          }}
        >
          <span>
            Central festival directory for {festivalInfo.university_name}. Registration and event details are hosted on each department’s official website.
          </span>
          <Link to="/admin" style={{ color: 'var(--ivory-muted)', textDecoration: 'underline' }}>
            Organiser Portal
          </Link>
        </div>
      </div>
    </footer>
  );
};
