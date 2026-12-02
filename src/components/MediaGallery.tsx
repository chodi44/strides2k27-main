import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Film, Image as ImageIcon, Maximize2, X } from 'lucide-react';
import { useFestival } from '../context/FestivalContext';
import { isValidHttpUrl, parseVideoUrl } from '../lib/validators';
import type { MediaCategory, MediaItem } from '../types/festival';
import './MediaGallery.css';

const CATEGORY_LABELS: Record<MediaCategory, { label: string; isArchive?: boolean }> = {
  campus: { label: 'Campus Photo' },
  poster: { label: 'Official Poster' },
  teaser: { label: 'Teaser Video' },
  previous_year: { label: 'Previous Year Photo', isArchive: true },
  highlight: { label: 'Festival Highlight' },
};

function isValidMediaItem(item: MediaItem): boolean {
  if (item.media_type === 'image') {
    return isValidHttpUrl(item.url) || item.url.startsWith('data:image/');
  }
  return Boolean(parseVideoUrl(item.url));
}

export const MediaGallery: React.FC = () => {
  const { publishedMedia } = useFestival();
  const [selectedCategory, setSelectedCategory] = useState<'all' | MediaCategory>('all');
  const [lightboxId, setLightboxId] = useState<string | null>(null);

  const validMedia = useMemo(
    () => publishedMedia.filter(isValidMediaItem),
    [publishedMedia]
  );

  const availableCategories = useMemo(() => {
    const counts = new Map<MediaCategory, number>();
    for (const item of validMedia) {
      if (item.category) {
        counts.set(item.category, (counts.get(item.category) || 0) + 1);
      }
    }
    return Array.from(counts.entries());
  }, [validMedia]);

  const filteredMedia = useMemo(() => {
    if (selectedCategory === 'all') return validMedia;
    return validMedia.filter((m) => m.category === selectedCategory);
  }, [validMedia, selectedCategory]);

  const lightboxIndex = useMemo(
    () => (lightboxId ? filteredMedia.findIndex((m) => m.id === lightboxId) : -1),
    [filteredMedia, lightboxId]
  );
  const activeItem = lightboxIndex >= 0 ? filteredMedia[lightboxIndex] : null;

  useEffect(() => {
    if (!activeItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxId(null);
      } else if (e.key === 'ArrowRight' && filteredMedia.length > 1) {
        const nextIdx = (lightboxIndex + 1) % filteredMedia.length;
        setLightboxId(filteredMedia[nextIdx].id);
      } else if (e.key === 'ArrowLeft' && filteredMedia.length > 1) {
        const prevIdx = (lightboxIndex - 1 + filteredMedia.length) % filteredMedia.length;
        setLightboxId(filteredMedia[prevIdx].id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeItem, filteredMedia, lightboxIndex]);

  // Hide the public gallery completely if no valid media has been published
  if (validMedia.length === 0) {
    return null;
  }

  return (
    <section
      id="gallery"
      className="gallery-section section-pad"
      aria-labelledby="gallery-heading"
    >
      <div className="container">
        <div className="gallery-header">
          <div>
            <p className="section-eyebrow">Campus, Posters &amp; Highlights</p>
            <h2 id="gallery-heading" className="section-title" style={{ marginBottom: 0 }}>
              Festival Preview Gallery
            </h2>
          </div>

          {availableCategories.length > 1 && (
            <div className="gallery-filters" role="tablist" aria-label="Filter gallery by category">
              <button
                type="button"
                role="tab"
                aria-selected={selectedCategory === 'all'}
                className={`gallery-filter-pill ${selectedCategory === 'all' ? 'is-active' : ''}`}
                onClick={() => setSelectedCategory('all')}
              >
                <span>All</span>
                <span className="gallery-filter-count">({validMedia.length})</span>
              </button>
              {availableCategories.map(([cat, count]) => (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={selectedCategory === cat}
                  className={`gallery-filter-pill ${selectedCategory === cat ? 'is-active' : ''}`}
                  onClick={() => setSelectedCategory(cat)}
                >
                  <span>{CATEGORY_LABELS[cat].label}</span>
                  <span className="gallery-filter-count">({count})</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="gallery-bento-grid" data-count={filteredMedia.length}>
          {filteredMedia.map((item, idx) => {
            const catMeta = item.category ? CATEGORY_LABELS[item.category] : null;
            const parsedVideo = item.media_type === 'video' ? parseVideoUrl(item.url) : null;

            return (
              <figure
                key={item.id}
                className="gallery-card"
              >
                <div className="gallery-card__media">
                  {catMeta && (
                    <span className={`gallery-card__badge ${catMeta.isArchive ? 'is-archive' : ''}`}>
                      {item.media_type === 'video' ? (
                        <Film size={11} aria-hidden="true" />
                      ) : (
                        <ImageIcon size={11} aria-hidden="true" />
                      )}
                      <span>{catMeta.label}</span>
                    </span>
                  )}

                  {item.media_type === 'image' ? (
                    <button
                      type="button"
                      className="gallery-card__img-btn"
                      onClick={() => setLightboxId(item.id)}
                      aria-label={`Open full preview of ${item.title}`}
                    >
                      <img
                        src={item.url}
                        alt={item.title}
                        loading="lazy"
                        className={`gallery-card__img ${item.category === 'poster' ? 'is-poster' : ''}`}
                      />
                      <div className="gallery-card__scrim" aria-hidden="true" />
                    </button>
                  ) : parsedVideo ? (
                    parsedVideo.kind === 'direct' ? (
                      <video
                        src={parsedVideo.embedUrl}
                        controls
                        preload="metadata"
                        className="gallery-card__video"
                      />
                    ) : (
                      <iframe
                        src={parsedVideo.embedUrl}
                        title={item.title}
                        loading="lazy"
                        allow="encrypted-media; picture-in-picture"
                        allowFullScreen
                        className="gallery-card__video"
                      />
                    )
                  ) : null}

                  <button
                    type="button"
                    className="gallery-card__expand-chip"
                    onClick={() => setLightboxId(item.id)}
                    aria-label={`Open ${item.title} in theater view`}
                  >
                    <Maximize2 size={12} aria-hidden="true" />
                    <span>{item.media_type === 'video' ? 'Theater' : 'Preview'}</span>
                  </button>
                </div>

                <figcaption className="gallery-card__caption">
                  <div className="gallery-card__title-row">
                    <h3 className="gallery-card__title">{item.title}</h3>
                    <span className="gallery-card__num" aria-hidden="true">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                  </div>
                  {item.caption && <p className="gallery-card__desc">{item.caption}</p>}
                </figcaption>
              </figure>
            );
          })}
        </div>
      </div>

      {/* Lightbox / Theater Modal */}
      {activeItem && (
        <div
          className="gallery-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={activeItem.title}
          onClick={(e) => {
            if (e.target === e.currentTarget) setLightboxId(null);
          }}
        >
          <div className="gallery-lightbox__topbar">
            <span className="gallery-lightbox__counter">
              {lightboxIndex + 1} / {filteredMedia.length}
            </span>
            <button
              type="button"
              className="gallery-lightbox__icon-btn"
              onClick={() => setLightboxId(null)}
              aria-label="Close gallery preview"
              autoFocus
            >
              <X size={20} />
            </button>
          </div>

          <div className="gallery-lightbox__stage">
            {filteredMedia.length > 1 && (
              <button
                type="button"
                className="gallery-lightbox__icon-btn gallery-lightbox__nav-btn gallery-lightbox__nav-btn--prev"
                onClick={() => {
                  const prevIdx = (lightboxIndex - 1 + filteredMedia.length) % filteredMedia.length;
                  setLightboxId(filteredMedia[prevIdx].id);
                }}
                aria-label="Previous media item"
              >
                <ChevronLeft size={22} />
              </button>
            )}

            <div className="gallery-lightbox__media-wrap">
              {activeItem.media_type === 'image' ? (
                <img src={activeItem.url} alt={activeItem.title} />
              ) : (() => {
                const pv = parseVideoUrl(activeItem.url);
                if (!pv) return null;
                return pv.kind === 'direct' ? (
                  <video src={pv.embedUrl} controls autoPlay playsInline />
                ) : (
                  <iframe
                    src={pv.embedUrl}
                    title={activeItem.title}
                    allow="encrypted-media; picture-in-picture"
                    allowFullScreen
                  />
                );
              })()}
            </div>

            {filteredMedia.length > 1 && (
              <button
                type="button"
                className="gallery-lightbox__icon-btn gallery-lightbox__nav-btn gallery-lightbox__nav-btn--next"
                onClick={() => {
                  const nextIdx = (lightboxIndex + 1) % filteredMedia.length;
                  setLightboxId(filteredMedia[nextIdx].id);
                }}
                aria-label="Next media item"
              >
                <ChevronRight size={22} />
              </button>
            )}
          </div>

          <div className="gallery-lightbox__footer">
            {activeItem.category && (
              <span
                className={`gallery-card__badge ${
                  CATEGORY_LABELS[activeItem.category].isArchive ? 'is-archive' : ''
                }`}
                style={{ position: 'static' }}
              >
                {CATEGORY_LABELS[activeItem.category].label}
              </span>
            )}
            <h3>{activeItem.title}</h3>
            {activeItem.caption && <p>{activeItem.caption}</p>}
          </div>
        </div>
      )}
    </section>
  );
};
