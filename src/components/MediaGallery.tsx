import React from 'react';
import { useFestival } from '../context/FestivalContext';
import { isValidHttpUrl, parseVideoUrl } from '../lib/validators';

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
        <p className="section-eyebrow">Official Highlights</p>
        <h2 id="gallery-heading" className="section-title">
          Published Media Gallery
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
