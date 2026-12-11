import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Film,
  Image as ImageIcon,
  Maximize2,
  Pause,
  Play,
  Search,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useFestival } from '../context/FestivalContext';
import {
  CATEGORY_LABELS,
  isDepartmentVideoItem,
  isValidMediaItem,
  pauseOtherManagedVideos,
  registerManagedVideo,
  resolveGalleryMeta,
  type ResolvedMediaMeta,
} from '../lib/gallery';
import { parseVideoUrl } from '../lib/validators';
import { getOptimizedVideoUrl, getResponsiveImageUrl, getVideoPosterUrl } from '../lib/cloudinary';
import type { MediaCategory, MediaItem } from '../types/festival';
import './MediaGallery.css';

interface GeneralVideoCardProps {
  item: MediaItem;
  meta: ResolvedMediaMeta;
  onExpand: () => void;
}

const GeneralVideoCard: React.FC<GeneralVideoCardProps> = ({ item, meta, onExpand }) => {
  const frameRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const playerKey = `gallery:${item.id}`;
  const [isActivated, setIsActivated] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [posterFailed, setPosterFailed] = useState(false);
  const parsed = useMemo(() => parseVideoUrl(item.url), [item.url]);
  const cloudinaryPosterUrl = useMemo(
    () => (parsed?.kind === 'direct' ? getVideoPosterUrl(parsed.embedUrl, 720) : undefined),
    [parsed]
  );
  const previewSrc =
    (!posterFailed && cloudinaryPosterUrl) ||
    meta.department?.cover_image_url ||
    meta.department?.logo_url ||
    '/assets/strides-official-poster.webp';
  const optimizedVideoUrl = useMemo(
    () => (parsed?.kind === 'direct' ? getOptimizedVideoUrl(parsed.embedUrl, 720) : undefined),
    [parsed]
  );

  const releaseVideo = useCallback(() => {
    const video = videoRef.current;
    if (video) {
      if (!video.paused) video.pause();
      video.removeAttribute('src');
      video.load();
    }
    setIsPlaying(false);
    setIsActivated(false);
  }, []);

  useEffect(() => {
    if (!isActivated || !videoRef.current) {
      registerManagedVideo(playerKey, null);
      return;
    }
    registerManagedVideo(playerKey, videoRef.current, releaseVideo);
    return () => registerManagedVideo(playerKey, null);
  }, [isActivated, playerKey, releaseVideo]);

  // Pause and release hardware video buffers automatically when scrolled out of view or tab hidden
  useEffect(() => {
    const container = frameRef.current;
    if (!container || !isActivated) return;

    const handleVis = () => {
      if (document.hidden) {
        releaseVideo();
      }
    };

    const obs = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry?.isIntersecting) {
          releaseVideo();
        }
      },
      { threshold: 0.1 }
    );

    obs.observe(container);
    document.addEventListener('visibilitychange', handleVis);
    return () => {
      obs.disconnect();
      document.removeEventListener('visibilitychange', handleVis);
    };
  }, [isActivated, releaseVideo]);

  if (!parsed) return null;

  const togglePlay = () => {
    if (!isActivated) {
      pauseOtherManagedVideos(playerKey);
      setIsActivated(true);
      setIsPlaying(true);
      return;
    }
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      pauseOtherManagedVideos(playerKey);
      video.play().catch(() => { });
    } else {
      video.pause();
    }
  };

  const toggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    const nextMuted = !muted;
    setMuted(nextMuted);
    if (videoRef.current) videoRef.current.muted = nextMuted;
  };

  return (
    <figure className="gallery-card gallery-card--separated gallery-card--reel">
      <div ref={frameRef} className="gallery-card__frame gallery-card__frame--video">
        {parsed.kind === 'direct' ? (
          <>
            {isActivated ? (
              <video
                ref={videoRef}
                src={optimizedVideoUrl}
                poster={previewSrc}
                muted={muted}
                playsInline
                autoPlay
                preload="auto"
                aria-label={meta.title}
                className="gallery-card__video-el"
                onClick={togglePlay}
                onPlay={() => {
                  pauseOtherManagedVideos(playerKey);
                  setIsPlaying(true);
                }}
                onPause={() => setIsPlaying(false)}
                onEnded={() => setIsPlaying(false)}
              />
            ) : (
              <div
                className="gallery-card__poster-wrap"
                onClick={togglePlay}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    togglePlay();
                  }
                }}
                aria-label={`Play ${meta.title}`}
              >
                <img
                  src={previewSrc}
                  alt={`${meta.title} preview`}
                  loading="eager"
                  decoding="async"
                  width={405}
                  height={720}
                  className="gallery-card__poster-img"
                  onError={() => {
                    if (!posterFailed) setPosterFailed(true);
                  }}
                />
              </div>
            )}

            <button
              type="button"
              className={`gallery-video-play-overlay ${isPlaying ? 'is-playing' : ''}`}
              onClick={togglePlay}
              aria-label={isPlaying ? `Pause ${meta.title}` : `Play ${meta.title}`}
            >
              {isPlaying ? <Pause size={20} aria-hidden="true" /> : <Play size={20} aria-hidden="true" />}
            </button>

            <div className="gallery-card__top-controls">
              <button
                type="button"
                className="gallery-card__mute-btn"
                onClick={toggleMute}
                aria-label={muted ? `Unmute ${meta.title}` : `Mute ${meta.title}`}
                title={muted ? 'Unmute video' : 'Mute video'}
              >
                {muted ? <VolumeX size={14} aria-hidden="true" /> : <Volume2 size={14} aria-hidden="true" />}
              </button>
            </div>
          </>
        ) : (
          <iframe
            src={parsed.embedUrl}
            title={meta.title}
            loading="lazy"
            allow="encrypted-media; picture-in-picture"
            allowFullScreen
            className="gallery-card__video-el"
          />
        )}
      </div>

      {/* Title & caption placed cleanly OUTSIDE the video so important visual content is never covered */}
      <figcaption className="gallery-card__caption-footer">
        <div className="gallery-card__title-group">
          <span className="gallery-card__caption-badge">
            <Film size={11} aria-hidden="true" />
            <span>{meta.badge}</span>
          </span>
          <h4 className="gallery-card__title">{meta.title}</h4>
          {meta.description && <p className="gallery-card__desc">{meta.description}</p>}
        </div>
        <button
          type="button"
          className="gallery-card__expand-chip"
          onClick={onExpand}
          aria-label={`Open ${meta.title} in fullscreen viewer`}
        >
          <Maximize2 size={12} aria-hidden="true" />
          <span>Theater</span>
        </button>
      </figcaption>
    </figure>
  );
};

export const MediaGallery: React.FC = () => {
  const { publishedMedia, publishedDepartments } = useFestival();
  const [selectedCategory, setSelectedCategory] = useState<'all' | MediaCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [lightboxId, setLightboxId] = useState<string | null>(null);

  const lastTriggerRef = useRef<HTMLElement | null>(null);

  // Preserve general festival media & photos/posters here (Department videos live in Department Spotlight)
  const validGalleryMedia = useMemo(
    () =>
      publishedMedia
        .filter(isValidMediaItem)
        .filter((item) => !isDepartmentVideoItem(item)),
    [publishedMedia]
  );

  const departmentVideoCount = useMemo(
    () => publishedMedia.filter(isValidMediaItem).filter(isDepartmentVideoItem).length,
    [publishedMedia]
  );

  const metaMap = useMemo(() => {
    const map = new Map<string, ResolvedMediaMeta>();
    for (const item of validGalleryMedia) {
      map.set(item.id, resolveGalleryMeta(item, publishedDepartments));
    }
    return map;
  }, [validGalleryMedia, publishedDepartments]);

  const availableCategories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of validGalleryMedia) {
      if (item.category) {
        counts.set(item.category, (counts.get(item.category) || 0) + 1);
      }
    }
    return Array.from(counts.entries());
  }, [validGalleryMedia]);

  const filteredMedia = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return validGalleryMedia.filter((m) => {
      if (selectedCategory !== 'all' && m.category !== selectedCategory) return false;
      if (!q) return true;
      const meta = metaMap.get(m.id);
      const catLabel =
        m.category && CATEGORY_LABELS[m.category] ? CATEGORY_LABELS[m.category].label.toLowerCase() : '';
      return (
        (meta?.title || m.title).toLowerCase().includes(q) ||
        (meta?.description && meta.description.toLowerCase().includes(q)) ||
        catLabel.includes(q)
      );
    });
  }, [validGalleryMedia, selectedCategory, searchQuery, metaMap]);

  const generalVideos = useMemo(
    () => filteredMedia.filter((m) => m.media_type === 'video'),
    [filteredMedia]
  );

  const photosAndPosters = useMemo(
    () => filteredMedia.filter((m) => m.media_type === 'image'),
    [filteredMedia]
  );

  const openLightbox = useCallback((id: string) => {
    if (document.activeElement instanceof HTMLElement) {
      lastTriggerRef.current = document.activeElement;
    }
    pauseOtherManagedVideos(`gallery-lightbox:${id}`);
    setLightboxId(id);
  }, []);

  const closeLightbox = useCallback(() => {
    setLightboxId(null);
    requestAnimationFrame(() => {
      lastTriggerRef.current?.focus?.({ preventScroll: true });
      lastTriggerRef.current = null;
    });
  }, []);

  const lightboxIndex = useMemo(
    () => (lightboxId ? filteredMedia.findIndex((m) => m.id === lightboxId) : -1),
    [filteredMedia, lightboxId]
  );
  const activeItem = lightboxIndex >= 0 ? filteredMedia[lightboxIndex] : null;
  const activeMeta = activeItem ? metaMap.get(activeItem.id) || null : null;

  useEffect(() => {
    if (!activeItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeLightbox();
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
  }, [activeItem, filteredMedia, lightboxIndex, closeLightbox]);

  if (validGalleryMedia.length === 0) {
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

          <div className="gallery-toolbar">
            {departmentVideoCount > 0 && (
              <a
                href="#dept-spotlight-heading"
                className="gallery-spotlight-link"
                onClick={(e) => {
                  const target = document.getElementById('dept-spotlight-heading');
                  if (target) {
                    e.preventDefault();
                    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }
                }}
              >
                <Film size={14} aria-hidden="true" />
                <span>Department Videos ({departmentVideoCount})</span>
              </a>
            )}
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
              <span className="gallery-filter-count">({validGalleryMedia.length})</span>
            </button>
            {availableCategories.map(([cat, count]) => (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={selectedCategory === cat}
                className={`gallery-filter-pill ${selectedCategory === cat ? 'is-active' : ''}`}
                onClick={() => setSelectedCategory(cat as MediaCategory)}
              >
                <span>{CATEGORY_LABELS[cat]?.label || cat}</span>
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
          <div className="gallery-areas">
            {generalVideos.length > 0 && (
              <div className="gallery-area" aria-labelledby="gallery-general-videos-heading">
                <div className="gallery-area__header">
                  <h3 id="gallery-general-videos-heading" className="gallery-area__title">
                    General Festival Videos &amp; Highlights
                  </h3>
                  <span className="gallery-area__count">
                    {generalVideos.length} {generalVideos.length === 1 ? 'Video' : 'Videos'}
                  </span>
                </div>

                <div className="gallery-video-mosaic">
                  {generalVideos.map((vid) => (
                    <GeneralVideoCard
                      key={vid.id}
                      item={vid}
                      meta={metaMap.get(vid.id)!}
                      onExpand={() => openLightbox(vid.id)}
                    />
                  ))}
                </div>
              </div>
            )}

            {photosAndPosters.length > 0 && (
              <div className="gallery-area" aria-labelledby="gallery-photos-posters-heading">
                <div className="gallery-area__header">
                  <h3 id="gallery-photos-posters-heading" className="gallery-area__title">
                    Photos &amp; Posters
                  </h3>
                  <span className="gallery-area__count">
                    {photosAndPosters.length} {photosAndPosters.length === 1 ? 'Item' : 'Items'}
                  </span>
                </div>

                <div
                  className="gallery-balanced-grid"
                  data-cols={photosAndPosters.length === 1 ? '1' : photosAndPosters.length === 2 || photosAndPosters.length === 4 ? '2' : '3'}
                >
                  {photosAndPosters.map((item) => {
                    const meta = metaMap.get(item.id)!;
                    const isPoster = item.category === 'poster';
                    return (
                      <figure key={item.id} className="gallery-card gallery-card--separated">
                        <button
                          type="button"
                          className={`gallery-card__frame gallery-card__frame--photo ${isPoster ? 'is-poster' : ''}`}
                          onClick={() => openLightbox(item.id)}
                          aria-label={`Open full preview of ${meta.title}`}
                        >
                          <img
                            src={getResponsiveImageUrl(item.url, 960)}
                            alt={meta.title}
                            width={640}
                            height={400}
                            loading="lazy"
                            decoding="async"
                            className={`gallery-card__img ${isPoster ? 'is-poster' : ''}`}
                          />
                        </button>

                        <figcaption className="gallery-card__caption-footer">
                          <div className="gallery-card__title-group">
                            <span className={`gallery-card__caption-badge ${meta.isArchive ? 'is-archive' : ''}`}>
                              <ImageIcon size={11} aria-hidden="true" />
                              <span>{meta.badge}</span>
                            </span>
                            <h4 className="gallery-card__title">{meta.title}</h4>
                            {meta.description && <p className="gallery-card__desc">{meta.description}</p>}
                          </div>
                          <button
                            type="button"
                            className="gallery-card__expand-chip"
                            onClick={() => openLightbox(item.id)}
                            aria-label={`Open full preview of ${meta.title}`}
                          >
                            <Maximize2 size={12} aria-hidden="true" />
                            <span>Expand</span>
                          </button>
                        </figcaption>
                      </figure>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {activeItem && (
        <div
          className="gallery-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={activeMeta?.title || activeItem.title}
          onClick={(e) => {
            if (e.target === e.currentTarget) closeLightbox();
          }}
        >
          <div className="gallery-lightbox__topbar">
            <span className="gallery-lightbox__counter">
              {lightboxIndex + 1} / {filteredMedia.length}
            </span>
            <button
              type="button"
              className="gallery-lightbox__icon-btn"
              onClick={closeLightbox}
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
                <img src={getResponsiveImageUrl(activeItem.url, 1600)} alt={activeMeta?.title || activeItem.title} />
              ) : (() => {
                const pv = parseVideoUrl(activeItem.url);
                if (!pv) return null;
                return pv.kind === 'direct' ? (
                  <video
                    key={activeItem.id}
                    ref={(el) => registerManagedVideo(`gallery-lightbox:${activeItem.id}`, el)}
                    src={pv.embedUrl}
                    controls
                    autoPlay
                    playsInline
                    onPlay={() => pauseOtherManagedVideos(`gallery-lightbox:${activeItem.id}`)}
                  />
                ) : (
                  <iframe
                    src={pv.embedUrl}
                    title={activeMeta?.title || activeItem.title}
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
            {activeMeta && (
              <span
                className={`gallery-card__badge ${activeMeta.isArchive ? 'is-archive' : ''}`}
                style={{ position: 'static' }}
              >
                {activeMeta.badge}
              </span>
            )}
            <h3>{activeMeta?.title || activeItem.title}</h3>
            {(activeMeta?.description || activeItem.caption) && (
              <p>{activeMeta?.description || activeItem.caption}</p>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
