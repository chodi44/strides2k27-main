import React from 'react';
import { Bell, ExternalLink } from 'lucide-react';
import { useFestival } from '../context/FestivalContext';
import { isValidHttpUrl } from '../lib/validators';

export const AnnouncementsSection: React.FC = () => {
  const { publishedAnnouncements } = useFestival();

  // Hide completely when there are no published announcements
  if (publishedAnnouncements.length === 0) {
    return null;
  }

  return (
    <section
      id="announcements"
      className="section-pad"
      aria-labelledby="announcements-heading"
      style={{
        background: 'linear-gradient(180deg, #1a1c22 0%, #191b20 100%)',
        borderTop: '1px solid rgba(212, 175, 55, 0.16)',
        paddingBlock: 'clamp(2.5rem, 5vw, 4rem)',
      }}
    >
      <div className="container">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '0.4rem' }}>
          <Bell size={16} color="#e0912a" aria-hidden="true" />
          <p className="section-eyebrow" style={{ margin: 0 }}>
            Official Updates
          </p>
        </div>
        <h2 id="announcements-heading" className="section-title" style={{ marginBottom: '1.5rem' }}>
          Announcements
        </h2>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: '1.1rem',
          }}
        >
          {publishedAnnouncements.map((item) => (
            <article
              key={item.id}
              style={{
                background: 'var(--bg-elevated)',
                border: '1px solid rgba(212, 175, 55, 0.24)',
                borderRadius: '14px',
                padding: '1.35rem 1.5rem',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '0.85rem',
              }}
            >
              <div>
                <span
                  style={{
                    display: 'inline-block',
                    padding: '0.2rem 0.65rem',
                    borderRadius: '999px',
                    fontSize: '0.7rem',
                    fontFamily: 'var(--font-heading)',
                    fontWeight: 600,
                    letterSpacing: '0.1em',
                    textTransform: 'uppercase',
                    background: 'rgba(212, 175, 55, 0.14)',
                    border: '1px solid rgba(212, 175, 55, 0.35)',
                    color: 'var(--gold-bright)',
                    marginBottom: '0.65rem',
                  }}
                >
                  {item.category}
                </span>
                <h3
                  style={{
                    margin: '0 0 0.45rem',
                    fontSize: '1.08rem',
                    fontWeight: 600,
                    color: 'var(--ivory)',
                  }}
                >
                  {item.title}
                </h3>
                <p
                  style={{
                    margin: 0,
                    fontSize: '0.94rem',
                    lineHeight: 1.55,
                    color: 'var(--ivory-muted)',
                  }}
                >
                  {item.body}
                </p>
              </div>

              {isValidHttpUrl(item.link_url) && (
                <div>
                  <a
                    href={item.link_url!}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Opens in a new window"
                    className="btn-ghost"
                    style={{ padding: '0.45rem 0.95rem', fontSize: '0.8rem', display: 'inline-flex' }}
                  >
                    <span>{item.link_label?.trim() || 'View details'}</span>
                    <span className="sr-only"> (opens in a new window)</span>
                    <ExternalLink size={13} aria-hidden="true" />
                  </a>
                </div>
              )}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};
