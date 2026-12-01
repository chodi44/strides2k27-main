import React from 'react';
import { useFestival } from '../context/FestivalContext';
import { isValidHttpUrl, parseVideoUrl } from '../lib/validators';
import type { MediaCategory } from '../types/festival';

const CATEGORY_LABELS: Record<MediaCategory, { label: string; isArchive?: boolean }> = {
  campus: { label: 'Campus Photo' },
  poster: { label: 'Official Poster' },
  teaser: { label: 'Teaser Video' },
  previous_year: { label: 'Previous Year Photo', isArchive: true },
  highlight: { label: 'Festival Highlight' },
};

export const MediaGallery: React.FC = () => {
  const { publishedMedia } = useFestival();

  // Hide the public gallery if no media has been published
  if (publishedMedia.length === 0) {
    return null;
  }

  return (
    <section
      id="gallery"
      className="section-pad"
      aria-labelledby="gallery-heading"
      style={{
        background: 'var(--bg-obsidian)',
        borderTop: '1px solid rgba(212, 175, 55, 0.14)',
      }}
    >
      <div className="container">
        <p className="section-eyebrow">Campus, Posters &amp; Highlights</p>
        <h2 id="gallery-heading" className="section-title">
          Festival Preview Gallery
        </h2>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
            gap: '1.5rem',
            marginTop: '2rem',
          }}
        >
          {publishedMedia.map((item) => {
            const catMeta = item.category ? CATEGORY_LABELS[item.category] : null;
            const badge = catMeta && (
              <span
                style={{
                  display: 'inline-block',
                  padding: '0.22rem 0.65rem',
                  borderRadius: '999px',
                  fontSize: '0.7rem',
                  fontFamily: 'var(--font-heading)',
                  fontWeight: 600,
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  marginBottom: '0.55rem',
                  background: catMeta.isArchive
                    ? 'rgba(224, 145, 42, 0.18)'
                    : 'rgba(212, 175, 55, 0.12)',
                  border: catMeta.isArchive
                    ? '1px solid rgba(224, 145, 42, 0.45)'
                    : '1px solid rgba(212, 175, 55, 0.3)',
                  color: catMeta.isArchive ? '#f6b85d' : 'var(--gold-bright)',
                }}
              >
                {catMeta.label}
              </span>
            );

            if (item.media_type === 'image') {
              if (!isValidHttpUrl(item.url) && !item.url.startsWith('data:image/')) return null;
              return (
                <figure
                  key={item.id}
                  style={{
                    margin: 0,
                    background: 'var(--bg-elevated)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: '14px',
                    overflow: 'hidden',
                  }}
                >
                  <img
                    src={item.url}
                    alt={item.title}
                    loading="lazy"
                    style={{
                      width: '100%',
                      aspectRatio: '16 / 10',
                      objectFit: 'cover',
                    }}
                  />
                  <figcaption style={{ padding: '1rem 1.25rem' }}>
                    {badge}
                    <div style={{ fontWeight: 600, color: 'var(--ivory)' }}>{item.title}</div>
                    {item.caption && (
                      <div style={{ fontSize: '0.9rem', color: 'var(--ivory-muted)', marginTop: '0.25rem' }}>
                        {item.caption}
                      </div>
                    )}
                  </figcaption>
                </figure>
              );
            }

            const parsedVideo = parseVideoUrl(item.url);
            if (!parsedVideo) return null;

            return (
              <figure
                key={item.id}
                style={{
                  margin: 0,
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: '14px',
                  overflow: 'hidden',
                }}
              >
                {parsedVideo.kind === 'direct' ? (
                  <video
                    src={parsedVideo.embedUrl}
                    controls
                    preload="metadata"
                    style={{ width: '100%', aspectRatio: '16 / 9', display: 'block', background: '#000' }}
                  />
                ) : (
                  <iframe
                    src={parsedVideo.embedUrl}
                    title={item.title}
                    loading="lazy"
                    allow="encrypted-media; picture-in-picture"
                    allowFullScreen
                    style={{ width: '100%', aspectRatio: '16 / 9', border: 0, display: 'block' }}
                  />
                )}
                <figcaption style={{ padding: '1rem 1.25rem' }}>
                  {badge}
                  <div style={{ fontWeight: 600, color: 'var(--ivory)' }}>{item.title}</div>
                  {item.caption && (
                    <div style={{ fontSize: '0.9rem', color: 'var(--ivory-muted)', marginTop: '0.25rem' }}>
                      {item.caption}
                    </div>
                  )}
                </figcaption>
              </figure>
            );
          })}
        </div>
      </div>
    </section>
  );
};
