import React from 'react';
import { useFestival } from '../context/FestivalContext';

export const AboutSection: React.FC = () => {
  const { festivalInfo } = useFestival();

  return (
    <section
      id="about"
      className="section-pad"
      aria-labelledby="about-heading"
      style={{
        background: 'linear-gradient(180deg, #191b20 0%, #20232b 50%, #191b20 100%)',
        borderTop: '1px solid rgba(255, 255, 255, 0.08)',
      }}
    >
      <div className="container">
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: 'clamp(2rem, 5vw, 4.5rem)',
            alignItems: 'start',
          }}
        >
          <div>
            <p className="section-eyebrow">About the Festival</p>
            <h2 id="about-heading" className="section-title">
              {festivalInfo.festival_name} at {festivalInfo.university_name}
            </h2>
            <p
              style={{
                fontFamily: 'var(--font-heading)',
                fontSize: '1.05rem',
                color: 'var(--gold-bright)',
                letterSpacing: '0.04em',
                margin: 0,
              }}
            >
              “{festivalInfo.tagline}”
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {festivalInfo.about_paragraphs.map((para, idx) => (
              <p
                key={idx}
                style={{
                  margin: 0,
                  fontSize: '1.05rem',
                  lineHeight: 1.75,
                  color: 'var(--ivory-muted)',
                }}
              >
                {para}
              </p>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
