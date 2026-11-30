/**
 * Validate that a string is a safe HTTP or HTTPS URL.
 */
export function isValidHttpUrl(raw: string | null | undefined): boolean {
  if (!raw) return false;
  const trimmed = raw.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export interface ParsedVideo {
  kind: 'youtube' | 'vimeo' | 'direct';
  embedUrl: string;
}

/**
 * Validate supported video providers (YouTube, Vimeo) or direct MP4/WebM URLs.
 * Never returns arbitrary HTML.
 */
export function parseVideoUrl(raw: string | null | undefined): ParsedVideo | null {
  if (!isValidHttpUrl(raw)) return null;
  const url = new URL(raw!.trim());
  const host = url.hostname.toLowerCase();

  // YouTube
  if (host === 'youtu.be') {
    const id = url.pathname.replace(/^\//, '').split('/')[0];
    if (id && /^[a-zA-Z0-9_-]{6,15}$/.test(id)) {
      return { kind: 'youtube', embedUrl: `https://www.youtube-nocookie.com/embed/${id}?rel=0&autoplay=0` };
    }
    return null;
  }

  if (host === 'youtube.com' || host === 'www.youtube.com' || host === 'm.youtube.com') {
    if (url.pathname === '/watch') {
      const id = url.searchParams.get('v');
      if (id && /^[a-zA-Z0-9_-]{6,15}$/.test(id)) {
        return { kind: 'youtube', embedUrl: `https://www.youtube-nocookie.com/embed/${id}?rel=0&autoplay=0` };
      }
    }
    const embedMatch = url.pathname.match(/^\/embed\/([a-zA-Z0-9_-]{6,15})/);
    if (embedMatch) {
      return { kind: 'youtube', embedUrl: `https://www.youtube-nocookie.com/embed/${embedMatch[1]}?rel=0&autoplay=0` };
    }
    return null;
  }

  // Vimeo
  if (host === 'vimeo.com' || host === 'www.vimeo.com' || host === 'player.vimeo.com') {
    const match = url.pathname.match(/\/(\d{4,12})/);
    if (match) {
      return { kind: 'vimeo', embedUrl: `https://player.vimeo.com/video/${match[1]}?autoplay=0` };
    }
    return null;
  }

  // Direct video formats
  if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(url.pathname)) {
    return { kind: 'direct', embedUrl: url.toString() };
  }

  return null;
}

export function isValidHexColor(color: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test(color.trim());
}
