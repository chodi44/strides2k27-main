import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Film,
  Maximize2,
  Pause,
  Play,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useFestival } from '../context/FestivalContext';
import {
  isDepartmentVideoItem,
  isValidMediaItem,
  pauseOtherManagedVideos,
  registerManagedVideo,
  resolveGalleryMeta,
} from '../lib/gallery';
import { parseVideoUrl } from '../lib/validators';
import { getOptimizedVideoUrl, getVideoPosterUrl } from '../lib/cloudinary';
import type { MediaItem } from '../types/festival';

interface SpotlightCardPlayerProps {
  item: MediaItem;
  title: string;
  festivalName: string;
  departmentName: string;
  fallbackPosterUrl?: string;
  aspectHint: 'landscape' | 'portrait';
  onOpenFullscreen: () => void;
}

const SpotlightCardPlayer: React.FC<SpotlightCardPlayerProps> = ({
  item,
  title,
  festivalName,
  departmentName,
  fallbackPosterUrl,
  onOpenFullscreen,
}) => {
  const mediaContainerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const playerKey = `spotlight:${item.id}`;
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
    fallbackPosterUrl ||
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

  // Pause and release hardware video buffers automatically when scrolled out of view or tab backgrounded
  useEffect(() => {
    const container = mediaContainerRef.current;
    if (!container || !isActivated) return;

    const onVis = () => {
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
    document.addEventListener('visibilitychange', onVis);
    return () => {
      obs.disconnect();
      document.removeEventListener('visibilitychange', onVis);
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
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  };

  const toggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    const next = !muted;
    setMuted(next);
    if (videoRef.current) videoRef.current.muted = next;
  };

  return (
    <article className="spotlight-card">
      <div ref={mediaContainerRef} className="spotlight-card__media">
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
                aria-label={`${festivalName} — ${title}`}
                className="spotlight-card__video"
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
                className="spotlight-card__poster-wrap"
                onClick={togglePlay}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    togglePlay();
                  }
                }}
                aria-label={`Play ${title}`}
              >
                <img
                  src={previewSrc}
                  alt={`${festivalName} — ${title} preview`}
                  loading="eager"
                  decoding="async"
                  width={405}
                  height={720}
                  className="spotlight-card__poster-img"
                  onError={() => {
                    if (!posterFailed) setPosterFailed(true);
                  }}
                />
              </div>
            )}

            <button
              type="button"
              className={`spotlight-play-btn ${isPlaying ? 'is-playing' : ''}`}
              onClick={togglePlay}
              aria-label={isPlaying ? `Pause ${title}` : `Play ${title}`}
            >
              {isPlaying ? <Pause size={20} aria-hidden="true" /> : <Play size={20} aria-hidden="true" />}
            </button>

            <div className="spotlight-card__top-actions">
              <button
                type="button"
                className="spotlight-icon-btn"
                onClick={toggleMute}
                aria-label={muted ? `Unmute ${title}` : `Mute ${title}`}
                title={muted ? 'Unmute' : 'Mute'}
              >
                {muted ? <VolumeX size={14} aria-hidden="true" /> : <Volume2 size={14} aria-hidden="true" />}
              </button>
              <button
                type="button"
                className="spotlight-icon-btn"
                onClick={onOpenFullscreen}
                aria-label={`Open ${title} in fullscreen viewer`}
                title="Fullscreen"
              >
                <Maximize2 size={14} aria-hidden="true" />
              </button>
            </div>
          </>
        ) : (
          <iframe
            src={parsed.embedUrl}
            title={title}
            loading="lazy"
            allow="encrypted-media; picture-in-picture"
            allowFullScreen
            className="spotlight-card__video"
          />
        )}
      </div>

      <div className="spotlight-card__footer">
        <div className="spotlight-card__meta">
          <span className="spotlight-card__festival">{festivalName}</span>
          <span className="spotlight-card__dept">{departmentName}</span>
          {title.trim().toLowerCase() !== festivalName.trim().toLowerCase() ? (
            <h4 className="spotlight-card__title">{title}</h4>
          ) : (
            <span className="spotlight-card__promo-tag">Official Department Promo</span>
          )}
        </div>
        <button
          type="button"
          className="gallery-card__expand-chip"
          onClick={onOpenFullscreen}
          aria-label={`Open ${title} fullscreen`}
        >
          <Maximize2 size={12} aria-hidden="true" />
          <span>Theater</span>
        </button>
      </div>
    </article>
  );
};

export const DepartmentSpotlight: React.FC = () => {
  const { publishedMedia, publishedDepartments } = useFestival();
  const trackRef = useRef<HTMLDivElement | null>(null);
  const lastTriggerRef = useRef<HTMLElement | null>(null);

  const [slideIndex, setSlideIndex] = useState(0);
  const [totalStops, setTotalStops] = useState(1);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);
  const [fullscreenItemId, setFullscreenItemId] = useState<string | null>(null);

  const departmentVideos = useMemo(
    () => publishedMedia.filter(isValidMediaItem).filter(isDepartmentVideoItem),
    [publishedMedia]
  );

  const metaMap = useMemo(() => {
    const map = new Map<string, ReturnType<typeof resolveGalleryMeta>>();
    for (const item of departmentVideos) {
      map.set(item.id, resolveGalleryMeta(item, publishedDepartments));
    }
    return map;
  }, [departmentVideos, publishedDepartments]);

  const getStops = useCallback((track: HTMLDivElement): number[] => {
    const maxScroll = Math.max(0, Math.round(track.scrollWidth - track.clientWidth));
    if (maxScroll <= 4) return [0];
    const cards = Array.from(track.querySelectorAll<HTMLElement>('.spotlight-card'));
    const stops: number[] = [];
    for (const c of cards) {
      const left = Math.min(maxScroll, Math.round(c.offsetLeft));
      if (stops.length === 0 || left - stops[stops.length - 1] > 8) {
        stops.push(left);
      }
      if (left >= maxScroll - 4) break;
    }
    if (maxScroll - stops[stops.length - 1] > 8) {
      stops.push(maxScroll);
    }
    return stops;
  }, []);

  const syncSlider = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
    const left = track.scrollLeft;
    setCanPrev(left > 6);
    setCanNext(maxScroll - left > 6);

    const stops = getStops(track);
    setTotalStops(stops.length);
    let nearest = 0;
    let best = Infinity;
    for (let i = 0; i < stops.length; i++) {
      const d = Math.abs(stops[i] - left);
      if (d < best) {
        best = d;
        nearest = i;
      }
    }
    setSlideIndex(nearest);
  }, [getStops]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const ro = new ResizeObserver(syncSlider);
    ro.observe(track);
    track.addEventListener('scroll', syncSlider, { passive: true });
    syncSlider();
    return () => {
      ro.disconnect();
      track.removeEventListener('scroll', syncSlider);
    };
  }, [departmentVideos.length, syncSlider]);

  const scrollToSlide = (targetIdx: number) => {
    const track = trackRef.current;
    if (!track) return;
    const stops = getStops(track);
    const clamped = Math.max(0, Math.min(stops.length - 1, targetIdx));
    track.scrollTo({ left: stops[clamped], behavior: 'smooth' });
  };

  const openFullscreen = (id: string) => {
    if (document.activeElement instanceof HTMLElement) {
      lastTriggerRef.current = document.activeElement;
    }
    pauseOtherManagedVideos(`spotlight-full:${id}`);
    setFullscreenItemId(id);
  };

  const closeFullscreen = useCallback(() => {
    setFullscreenItemId(null);
    requestAnimationFrame(() => {
      lastTriggerRef.current?.focus?.({ preventScroll: true });
      lastTriggerRef.current = null;
    });
  }, []);

  const fullscreenIdx = useMemo(
    () => (fullscreenItemId ? departmentVideos.findIndex((m) => m.id === fullscreenItemId) : -1),
    [departmentVideos, fullscreenItemId]
  );
  const activeFullItem = fullscreenIdx >= 0 ? departmentVideos[fullscreenIdx] : null;
  const activeFullMeta = activeFullItem ? metaMap.get(activeFullItem.id) || null : null;

  useEffect(() => {
    if (!activeFullItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeFullscreen();
      } else if (e.key === 'ArrowRight' && departmentVideos.length > 1) {
        setFullscreenItemId(departmentVideos[(fullscreenIdx + 1) % departmentVideos.length].id);
      } else if (e.key === 'ArrowLeft' && departmentVideos.length > 1) {
        setFullscreenItemId(
          departmentVideos[(fullscreenIdx - 1 + departmentVideos.length) % departmentVideos.length].id
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeFullItem, departmentVideos, fullscreenIdx, closeFullscreen]);

  return (
    <div className="container dept-spotlight" aria-labelledby="dept-spotlight-heading">
      <div className="dept-spotlight__header">
        <div>
          <p className="section-eyebrow" style={{ marginBottom: '0.35rem' }}>
            Participating Teams
          </p>
          <h3 id="dept-spotlight-heading" className="dept-spotlight__title">
            Department Spotlight
          </h3>
        </div>

        {departmentVideos.length > 0 && (
          <div className="dept-spotlight__controls">
            {totalStops > 1 && (
              <>
                <span className="dept-panorama-counter" aria-live="polite">
                  {String(slideIndex + 1).padStart(2, '0')} / {String(totalStops).padStart(2, '0')}
                </span>
                <button
                  type="button"
                  className="spotlight-arrow-btn"
                  onClick={() => scrollToSlide(slideIndex - 1)}
                  disabled={!canPrev}
                  aria-label="Previous department promotion video"
                >
                  <ChevronLeft size={18} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="spotlight-arrow-btn"
                  onClick={() => scrollToSlide(slideIndex + 1)}
                  disabled={!canNext}
                  aria-label="Next department promotion video"
                >
                  <ChevronRight size={18} aria-hidden="true" />
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {departmentVideos.length > 0 ? (
        <div
          className="dept-spotlight__carousel"
          role="region"
          aria-roledescription="carousel"
          aria-label="Department promotion videos"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') {
              e.preventDefault();
              scrollToSlide(slideIndex + 1);
            } else if (e.key === 'ArrowLeft') {
              e.preventDefault();
              scrollToSlide(slideIndex - 1);
            }
          }}
        >
          <div
            ref={trackRef}
            className="dept-spotlight__track"
            data-count={departmentVideos.length === 1 ? '1' : departmentVideos.length === 2 ? '2' : 'many'}
          >
            {departmentVideos.map((vid) => {
              const meta = metaMap.get(vid.id)!;
              return (
                <SpotlightCardPlayer
                  key={vid.id}
                  item={vid}
                  title={meta.title}
                  festivalName={meta.department?.festival_name || 'Department Fest'}
                  departmentName={meta.department?.department_name || 'Participating Department'}
                  fallbackPosterUrl={meta.department?.cover_image_url || meta.department?.logo_url || undefined}
                  aspectHint={meta.aspectHint}
                  onOpenFullscreen={() => openFullscreen(vid.id)}
                />
              );
            })}
          </div>

          {totalStops > 1 && (
            <div className="dept-spotlight__dots" role="tablist" aria-label="Spotlight slide indicators">
              {Array.from({ length: totalStops }).map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  role="tab"
                  aria-selected={idx === slideIndex}
                  aria-label={`Slide ${idx + 1} of ${totalStops}`}
                  className={`spotlight-dot ${idx === slideIndex ? 'is-active' : ''}`}
                  onClick={() => scrollToSlide(idx)}
                />
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="dept-spotlight__empty">
          <Film size={18} color="#e0912a" aria-hidden="true" />
          <p>
            Department promotion videos will appear here as participating teams publish their reels.
          </p>
        </div>
      )}

      {activeFullItem && activeFullMeta && (
        <div
          className="gallery-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={activeFullMeta.title}
          onClick={(e) => {
            if (e.target === e.currentTarget) closeFullscreen();
          }}
        >
          <div className="gallery-lightbox__topbar">
            <span className="gallery-lightbox__counter">
              {fullscreenIdx + 1} / {departmentVideos.length}
            </span>
            <button
              type="button"
              className="gallery-lightbox__icon-btn"
              onClick={closeFullscreen}
              aria-label="Close department video viewer"
              autoFocus
            >
              <X size={20} />
            </button>
          </div>

          <div className="gallery-lightbox__stage">
            {departmentVideos.length > 1 && (
              <button
                type="button"
                className="gallery-lightbox__icon-btn gallery-lightbox__nav-btn gallery-lightbox__nav-btn--prev"
                onClick={() =>
                  setFullscreenItemId(
                    departmentVideos[(fullscreenIdx - 1 + departmentVideos.length) % departmentVideos.length].id
                  )
                }
                aria-label="Previous department video"
              >
                <ChevronLeft size={22} />
              </button>
            )}

            <div className="gallery-lightbox__media-wrap">
              {(() => {
                const pv = parseVideoUrl(activeFullItem.url);
                if (!pv) return null;
                return pv.kind === 'direct' ? (
                  <video
                    key={activeFullItem.id}
                    ref={(el) => registerManagedVideo(`spotlight-full:${activeFullItem.id}`, el)}
                    src={pv.embedUrl}
                    controls
                    autoPlay
                    playsInline
                    onPlay={() => pauseOtherManagedVideos(`spotlight-full:${activeFullItem.id}`)}
                  />
                ) : (
                  <iframe
                    src={pv.embedUrl}
                    title={activeFullMeta.title}
                    allow="encrypted-media; picture-in-picture"
                    allowFullScreen
                  />
                );
              })()}
            </div>

            {departmentVideos.length > 1 && (
              <button
                type="button"
                className="gallery-lightbox__icon-btn gallery-lightbox__nav-btn gallery-lightbox__nav-btn--next"
                onClick={() =>
                  setFullscreenItemId(
                    departmentVideos[(fullscreenIdx + 1) % departmentVideos.length].id
                  )
                }
                aria-label="Next department video"
              >
                <ChevronRight size={22} />
              </button>
            )}
          </div>

          <div className="gallery-lightbox__footer">
            {activeFullMeta.department && (
              <span className="gallery-card__badge" style={{ position: 'static' }}>
                {activeFullMeta.department.festival_name} · {activeFullMeta.department.department_name}
              </span>
            )}
            <h3>{activeFullMeta.title}</h3>
            {activeFullMeta.description && <p>{activeFullMeta.description}</p>}
          </div>
        </div>
      )}
    </div>
  );
};
