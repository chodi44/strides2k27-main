export interface Department {
  id: string;
  festival_name: string;
  department_name: string;
  logo_url: string | null;
  cover_image_url: string | null;
  website_url: string | null;
  accent_color: string;
  display_order: number;
  published: boolean;
}

export interface FestivalInfo {
  id: string;
  festival_name: string;
  university_name: string;
  dates_label: string;
  location: string;
  tagline: string;
  inauguration_at: string; // ISO 8601 with explicit +05:30 offset
  about_paragraphs: string[];
}

export type MediaType = 'image' | 'video';

export interface MediaItem {
  id: string;
  title: string;
  media_type: MediaType;
  url: string;
  caption: string | null;
  display_order: number;
  published: boolean;
}
