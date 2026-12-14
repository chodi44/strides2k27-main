import React, { useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useFestival } from '../context/FestivalContext';

export const Footer: React.FC = () => {
  const { festivalInfo } = useFestival();
  const navigate = useNavigate();
  const tapCountRef = useRef(0);
  const tapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (tapTimerRef.current) clearTimeout(tapTimerRef.current);
    };
  }, []);

  const handleLogoSecretTap = () => {
    tapCountRef.current += 1;
    if (tapTimerRef.current) clearTimeout(tapTimerRef.current);

    if (tapCountRef.current >= 3) {
      tapCountRef.current = 0;
      navigate('/admin');
      return;
    }

    tapTimerRef.current = setTimeout(() => {
      tapCountRef.current = 0;
    }, 1200);
  };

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
            <span
              className="university-logo-plate university-logo-plate--cobranded"
              onClick={handleLogoSecretTap}
              style={{ userSelect: 'none', cursor: 'default' }}
            >
              <img
                src="/assets/pragati-university-logo.webp"
                alt={`${festivalInfo.university_name} official logo`}
                width={126}
                height={30}
                loading="lazy"
                decoding="async"
                draggable={false}
              />
              <span className="brand-divider" aria-hidden="true" />
              <img
                src="/assets/pathub-logo.webp"
                alt="PATHUB — Pragati Advanced Technology Hub logo"
                width={117}
                height={30}
                loading="lazy"
                decoding="async"
                draggable={false}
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
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '1.25rem' }}>
            <span>
              Website designed by{' '}
              <Link
                to="/designer"
                style={{
                  color: 'var(--gold-bright)',
                  fontWeight: 600,
                  textDecoration: 'underline',
                  textUnderlineOffset: '3px',
                }}
              >
                Chodi Praveen
              </Link>
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
};
