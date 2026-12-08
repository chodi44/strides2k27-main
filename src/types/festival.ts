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
  maps_url?: string | null;
  entrance_parking_notes?: string | null;
}

export type MediaType = 'image' | 'video';
export type MediaCategory =
  | 'campus'
  | 'poster'
  | 'teaser'
  | 'previous_year'
  | 'highlight'
  | 'department_video'
  | `dept:${string}`;

export interface MediaItem {
  id: string;
  title: string;
  media_type: MediaType;
  category?: MediaCategory | null;
  url: string;
  caption: string | null;
  display_order: number;
  published: boolean;
}

export type AnnouncementCategory = 'Registration' | 'Schedule' | 'Update';

export interface Announcement {
  id: string;
  title: string;
  category: AnnouncementCategory;
  body: string;
  link_url: string | null;
  link_label: string | null;
  display_order: number;
  published: boolean;
}

export interface Coordinator {
  id: string;
  name: string;
  role: string;
  department: string | null;
  email: string | null;
  phone: string | null;
  display_order: number;
  published: boolean;
}
