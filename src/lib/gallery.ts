import type { Department, MediaCategory, MediaItem } from '../types/festival';
import { isValidHttpUrl, parseVideoUrl } from './validators';

export const CATEGORY_LABELS: Record<string, { label: string; isArchive?: boolean }> = {
  campus: { label: 'Campus Photo' },
  poster: { label: 'Official Poster' },
  teaser: { label: 'Teaser Video' },
  previous_year: { label: 'Previous Year Photo', isArchive: true },
  highlight: { label: 'Festival Highlight' },
  department_video: { label: 'Department Video' },
};

const GENERIC_TITLES = new Set([
  '',
  'strides',
  'strides 2k27',
  'strides2k27',
  'strides 2027',
  'video',
  'image',
  'photo',
  'poster',
  'teaser',
  'highlight',
  'untitled',
]);

// Descriptive metadata for known preserved festival media when DB title was saved generically as "strides"
const KNOWN_ASSET_META: Array<{
  pattern: RegExp;
  title: string;
  description: string;
  badge: string;
}> = [
  {
    pattern: /veir5ezhcxbxz64w8zge/i,
    title: 'STRIDES 2K27 Official Launch Poster',
    description:
      'Official Pragati University & PATHUB festival poster (8–9 January 2027) showcasing all 10 participating departments.',
    badge: 'Official Poster',
  },
  {
    pattern: /bw07ewhwjxbsqnqw3ous/i,
    title: 'STRIDES 2K27 Poster Launch Group Photograph',
    description:
      'Pragati University leadership, faculty, and students holding the launched STRIDES 2K27 posters on campus.',
    badge: 'Festival Highlight',
  },
  {
    pattern: /hcwdueufwgj8kkweeqrr/i,
    title: 'STRIDES 2K27 Official Banner Curtain Unveiling',
    description:
      'Stage curtain unveiling of the official STRIDES 2K27 banner with Pragati University and PATHUB branding.',
    badge: 'Teaser Video',
  },
  {
    pattern: /rebxgxdrhhbysfmqay6v/i,
    title: 'Poster Inauguration & Leadership Highlights',
    description:
      'Inauguration highlights featuring Pragati University leadership arriving and unveiling the festival poster.',
    badge: 'Teaser Video',
  },
  {
    pattern: /w3idqz2azqbfp82mji55/i,
    title: 'Campus Launch & Student Poster Showcase',
    description:
      'Highlights of campus leadership and students presenting the official STRIDES 2K27 posters.',
    badge: 'Teaser Video',
  },
];

// Global single-video coordinator across Department Spotlight, General Gallery Videos, and Lightbox
const managedVideos = new Map<string, { el: HTMLVideoElement; release?: () => void }>();

export function registerManagedVideo(
  key: string,
  el: HTMLVideoElement | null,
  release?: () => void
): void {
  if (el) {
    managedVideos.set(key, { el, release });
  } else {
    managedVideos.delete(key);
  }
}

export function pauseOtherManagedVideos(activeKey: string | null): void {
  for (const [k, entry] of managedVideos.entries()) {
    if (k !== activeKey) {
      if (!entry.el.paused) {
        entry.el.pause();
      }
      entry.release?.();
    }
  }
}

export function isValidMediaItem(item: MediaItem): boolean {
  if (item.media_type === 'image') {
    return isValidHttpUrl(item.url) || item.url.startsWith('data:image/');
  }
  return Boolean(parseVideoUrl(item.url));
}

export function isGenericTitle(raw: string | null | undefined): boolean {
  const normalized = (raw || '').trim().toLowerCase().replace(/\s+/g, ' ');
  return GENERIC_TITLES.has(normalized);
}

/**
 * Resolves a Department ONLY when the media item explicitly belongs to a department
 * (never assigns general STRIDES festival footage to a department).
 */
export function resolveMediaDepartment(
  item: MediaItem,
  departments: Department[]
): Department | null {
  if (item.media_type !== 'video') return null;

  const cat = (item.category || '').trim();
  if (cat.startsWith('dept:')) {
    const id = cat.slice(5).trim().toLowerCase();
    return (
      departments.find((d) => d.id.toLowerCase() === id) || {
        id,
        festival_name: id.toUpperCase(),
        department_name: 'Participating Department',
        logo_url: null,
        cover_image_url: null,
        website_url: null,
        accent_color: '#d4af37',
        display_order: 99,
        published: true,
      }
    );
  }

  if (cat === 'department_video') {
    const haystack = `${item.title || ''} ${item.caption || ''}`.toLowerCase();
    const matched = departments.find(
      (d) =>
        haystack.includes(d.festival_name.toLowerCase()) ||
        haystack.includes(d.department_name.toLowerCase()) ||
        haystack.includes(d.id.toLowerCase())
    );
    return matched || null;
  }

  return null;
}

export function isDepartmentVideoItem(item: MediaItem): boolean {
  if (item.media_type !== 'video') return false;
  const cat = (item.category || '').trim();
  return cat === 'department_video' || cat.startsWith('dept:');
}

export interface ResolvedMediaMeta {
  title: string;
  description: string | null;
  badge: string;
  isArchive: boolean;
  department: Department | null;
  aspectHint: 'landscape' | 'portrait';
}

export function resolveGalleryMeta(
  item: MediaItem,
  departments: Department[]
): ResolvedMediaMeta {
  const department = resolveMediaDepartment(item, departments);
  const known = KNOWN_ASSET_META.find((entry) => entry.pattern.test(item.url));
  const generic = isGenericTitle(item.title);
  const catKey = (item.category || '') as MediaCategory;
  const catMeta = CATEGORY_LABELS[catKey];

  let title = (item.title || '').trim();
  if (generic) {
    if (known) {
      title = known.title;
    } else if (department) {
      title = `${department.festival_name} — ${department.department_name} Promo`;
    } else if (item.media_type === 'video') {
      title =
        catKey === 'highlight'
          ? 'STRIDES 2K27 Festival Highlight Video'
          : 'STRIDES 2K27 Festival Launch Video';
    } else if (catKey === 'poster') {
      title = 'STRIDES 2K27 Official Festival Poster';
    } else if (catKey === 'previous_year') {
      title = 'STRIDES Archive Campus Photograph';
    } else {
      title = 'STRIDES 2K27 Campus Showcase Photograph';
    }
  }

  const description = item.caption?.trim() || known?.description || null;
  const badge = department
    ? department.festival_name
    : known?.badge || catMeta?.label || (item.media_type === 'video' ? 'Festival Video' : 'Photo');

  const isPortraitKnown = /rebxgxdrhhbysfmqay6v|w3idqz2azqbfp82mji55|s3kml5zomjmswy6jrimu/i.test(item.url);

  return {
    title,
    description,
    badge,
    isArchive: Boolean(catMeta?.isArchive),
    department,
    aspectHint: isPortraitKnown ? 'portrait' : 'landscape',
  };
}
