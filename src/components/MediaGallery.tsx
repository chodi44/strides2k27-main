import React, { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ChevronLeft,
  ChevronRight,
  Film,
  Image as ImageIcon,
  Maximize2,
  Search,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useFestival } from '../context/FestivalContext';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { isValidHttpUrl, parseVideoUrl } from '../lib/validators';
import type { MediaCategory, MediaItem } from '../types/festival';
import './MediaGallery.css';

gsap.registerPlugin(ScrollTrigger);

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

interface GalleryVideoTileProps {
  src: string;
  title: string;
  reducedMotion: boolean;
  onExpand: () => void;
}

const GalleryVideoTile: React.FC<GalleryVideoTileProps> = ({
  src,
  title,
  reducedMotion,
  onExpand,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [muted, setMuted] = useState(true);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || reducedMotion) return;

    const handleVis = () => {
      if (document.hidden && !video.paused) {
        video.pause();
      }
    };

    const obs = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (entry.isIntersecting && !document.hidden) {
          video.play().catch(() => {
            // Browser autoplay policy blocked; remains ready for user click
          });
        } else if (!video.paused) {
          video.pause();
        }
      },
      { threshold: 0.18 }
    );

    obs.observe(video);
    document.addEventListener('visibilitychange', handleVis);
    return () => {
      obs.disconnect();
      document.removeEventListener('visibilitychange', handleVis);
    };
  }, [reducedMotion]);

  const toggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    const nextMuted = !muted;
    setMuted(nextMuted);
    if (videoRef.current) {
      videoRef.current.muted = nextMuted;
      if (videoRef.current.paused) {
        videoRef.current.play().catch(() => {});
      }
    }
  };

  return (
    <div className="gallery-video-stage" onClick={onExpand} role="presentation">
      <video
        ref={videoRef}
        src={src}
        muted={muted}
        loop
        playsInline
        preload="metadata"
        aria-label={title}
        className="gallery-card__video"
        onLoadedMetadata={(e) => {
          const el = e.currentTarget;
          // Skip solid frame-0 fade-in if duration allows so first visible frame has motion
          if (el.currentTime < 0.1 && el.duration > 1.5) {
            try {
              el.currentTime = 0.65;
            } catch {
              // Ignore seek restriction
            }
          }
        }}
      />
      <button
        type="button"
        className="gallery-card__mute-btn"
        onClick={toggleMute}
        aria-label={muted ? `Unmute ${title}` : `Mute ${title}`}
        title={muted ? 'Unmute video' : 'Mute video'}
      >
        {muted ? <VolumeX size={13} aria-hidden="true" /> : <Volume2 size={13} aria-hidden="true" />}
      </button>
    </div>
  );
};

export const MediaGallery: React.FC = () => {
  const { publishedMedia } = useFestival();
  const reducedMotion = useReducedMotion();
  const [selectedCategory, setSelectedCategory] = useState<'all' | MediaCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [lightboxId, setLightboxId] = useState<string | null>(null);

  const sectionRef = useRef<HTMLElement | null>(null);
  const gridRef = useRef<HTMLDivElement | null>(null);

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
    const q = searchQuery.trim().toLowerCase();
    return validMedia.filter((m) => {
      if (selectedCategory !== 'all' && m.category !== selectedCategory) return false;
      if (!q) return true;
      const catLabel = m.category ? CATEGORY_LABELS[m.category].label.toLowerCase() : '';
      return (
        m.title.toLowerCase().includes(q) ||
        (m.caption && m.caption.toLowerCase().includes(q)) ||
        catLabel.includes(q)
      );
    });
  }, [validMedia, selectedCategory, searchQuery]);

  // Clean scroll-up reveal & gentle scale-in on each gallery tile without colliding stacked cards
  useEffect(() => {
    const grid = gridRef.current;
    if (!grid || reducedMotion) return;

    const cards = Array.from(grid.querySelectorAll<HTMLElement>('.gallery-card'));
    if (cards.length === 0) return;

    const ctx = gsap.context(() => {
      cards.forEach((card) => {
        gsap.fromTo(
          card,
          { y: 36, opacity: 0.65, scale: 0.97 },
          {
            y: 0,
            opacity: 1,
            scale: 1,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: card,
              start: 'top 94%',
              end: 'top 62%',
              scrub: true,
              invalidateOnRefresh: true,
            },
          }
        );
      });
    }, grid);

    return () => ctx.revert();
  }, [filteredMedia.length, selectedCategory, searchQuery, reducedMotion]);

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

  if (validMedia.length === 0) {
    return null;
  }

  return (
    <section
      id="gallery"
      ref={sectionRef}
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

          <div className="gallery-toolbar">
            <div className="gallery-search-wrap">
              <Search size={15} className="gallery-search-icon" aria-hidden="true" />
              <label htmlFor="gallery-search-input" className="sr-only">
                Search photos and videos
              </label>
              <input
                id="gallery-search-input"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search photos & videos..."
                className="gallery-search-input"
              />
              {searchQuery && (
                <button
                  type="button"
                  className="gallery-search-clear"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear gallery search"
                >
                  <X size={13} />
                </button>
              )}
            </div>
          </div>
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
              <span>All Media</span>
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

        {filteredMedia.length === 0 ? (
          <div className="gallery-empty">
            <p>No media matches “{searchQuery}”.</p>
            <button type="button" className="btn-ghost" onClick={() => setSearchQuery('')}>
              Reset search
            </button>
          </div>
        ) : (
          <div
            ref={gridRef}
            className="gallery-masonry"
            data-cols={filteredMedia.length === 1 ? '1' : filteredMedia.length <= 4 ? '2' : '3'}
          >
            {filteredMedia.map((item) => {
              const catMeta = item.category ? CATEGORY_LABELS[item.category] : null;
              const parsedVideo = item.media_type === 'video' ? parseVideoUrl(item.url) : null;
              const iframeStyle =
                parsedVideo && parsedVideo.kind !== 'direct' ? { aspectRatio: '16 / 9' } : undefined;

              return (
                <figure key={item.id} className="gallery-card">
                  <div className="gallery-card__media" style={iframeStyle}>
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
                        <GalleryVideoTile
                          src={parsedVideo.embedUrl}
                          title={item.title}
                          reducedMotion={reducedMotion}
                          onExpand={() => setLightboxId(item.id)}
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

                    <div className="gallery-card__overlay-footer">
                      <div className="gallery-card__title-group">
                        <h3 className="gallery-card__title">{item.title}</h3>
                        {item.caption && <p className="gallery-card__desc">{item.caption}</p>}
                      </div>
                      <button
                        type="button"
                        className="gallery-card__expand-chip"
                        onClick={() => setLightboxId(item.id)}
                        aria-label={`Open ${item.title} in theater view`}
                      >
                        <Maximize2 size={12} aria-hidden="true" />
                        <span>{item.media_type === 'video' ? 'Theater' : 'Expand'}</span>
                      </button>
                    </div>
                  </div>
                </figure>
              );
            })}
          </div>
        )}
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
