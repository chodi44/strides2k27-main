import React, { createContext, useContext, useEffect, useState, useCallback, useMemo, useRef } from 'react';
import type { Announcement, Coordinator, Department, FestivalInfo, MediaItem } from '../types/festival';
import {
  SEED_ANNOUNCEMENTS,
  SEED_COORDINATORS,
  SEED_DEPARTMENTS,
  SEED_FESTIVAL_INFO,
  SEED_MEDIA,
} from '../data/seed';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { isCloudinaryConfigured, uploadToCloudinary } from '../lib/cloudinary';

const DEMO_STORAGE_KEYS = {
  info: 'strides_2k27_demo_info',
  depts: 'strides_2k27_demo_departments',
  media: 'strides_2k27_demo_media',
  announcements: 'strides_2k27_demo_announcements',
  coordinators: 'strides_2k27_demo_coordinators',
  session: 'strides_2k27_demo_admin',
};

interface AdminUser {
  id: string;
  email: string;
}

interface FestivalContextValue {
  festivalInfo: FestivalInfo;
  departments: Department[];
  publishedDepartments: Department[];
  mediaItems: MediaItem[];
  publishedMedia: MediaItem[];
  announcements: Announcement[];
  publishedAnnouncements: Announcement[];
  coordinators: Coordinator[];
  publishedCoordinators: Coordinator[];
  loading: boolean;
  isDemoMode: boolean;
  adminUser: AdminUser | null;
  isAdminAuthorized: boolean;
  authLoading: boolean;
  signInAdmin: (email: string, password: string) => Promise<{ error: string | null }>;
  signOutAdmin: () => Promise<void>;
  saveDepartment: (dept: Department) => Promise<{ error: string | null }>;
  deleteDepartment: (id: string) => Promise<{ error: string | null }>;
  reorderDepartments: (orderedIds: string[]) => Promise<{ error: string | null }>;
  updateFestivalInfo: (info: FestivalInfo) => Promise<{ error: string | null }>;
  saveMediaItem: (item: MediaItem) => Promise<{ error: string | null }>;
  deleteMediaItem: (id: string) => Promise<{ error: string | null }>;
  saveAnnouncement: (item: Announcement) => Promise<{ error: string | null }>;
  deleteAnnouncement: (id: string) => Promise<{ error: string | null }>;
  saveCoordinator: (item: Coordinator) => Promise<{ error: string | null }>;
  deleteCoordinator: (id: string) => Promise<{ error: string | null }>;
  uploadMediaFile: (
    file: File,
    folder: string,
    onProgress?: (pct: number) => void
  ) => Promise<{ url: string | null; error: string | null }>;
  resetDemoData: () => void;
}

const FestivalContext = createContext<FestivalContextValue | null>(null);

function readLocalJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

const PUBLIC_CACHE_KEY = 'strides_2k27_public_cache_v1';
const PUBLIC_CACHE_TTL_MS = 90_000;

interface PublicCachePayload {
  ts: number;
  info: FestivalInfo;
  depts: Department[];
  media: MediaItem[];
  announcements: Announcement[];
  coordinators: Coordinator[];
}

function readPublicCache(): PublicCachePayload | null {
  try {
    const raw = sessionStorage.getItem(PUBLIC_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PublicCachePayload;
    if (!parsed || typeof parsed.ts !== 'number') return null;
    if (Date.now() - parsed.ts > PUBLIC_CACHE_TTL_MS) return null;
    return parsed;
  } catch {
    return null;
  }
}

export const FestivalProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const isDemoMode = !isSupabaseConfigured;
  const cachedPublic = useMemo(() => (isDemoMode ? null : readPublicCache()), [isDemoMode]);
  const inFlightFetchRef = useRef<Promise<void> | null>(null);

  const [festivalInfo, setFestivalInfo] = useState<FestivalInfo>(() =>
    isDemoMode ? readLocalJson(DEMO_STORAGE_KEYS.info, SEED_FESTIVAL_INFO) : cachedPublic?.info || SEED_FESTIVAL_INFO
  );
  const [departments, setDepartments] = useState<Department[]>(() =>
    isDemoMode ? readLocalJson(DEMO_STORAGE_KEYS.depts, SEED_DEPARTMENTS) : cachedPublic?.depts || SEED_DEPARTMENTS
  );
  const [mediaItems, setMediaItems] = useState<MediaItem[]>(() =>
    isDemoMode ? readLocalJson(DEMO_STORAGE_KEYS.media, SEED_MEDIA) : cachedPublic?.media || SEED_MEDIA
  );
  const [announcements, setAnnouncements] = useState<Announcement[]>(() =>
    isDemoMode ? readLocalJson(DEMO_STORAGE_KEYS.announcements, SEED_ANNOUNCEMENTS) : cachedPublic?.announcements || SEED_ANNOUNCEMENTS
  );
  const [coordinators, setCoordinators] = useState<Coordinator[]>(() =>
    isDemoMode ? readLocalJson(DEMO_STORAGE_KEYS.coordinators, SEED_COORDINATORS) : cachedPublic?.coordinators || SEED_COORDINATORS
  );
  const [loading, setLoading] = useState<boolean>(!isDemoMode && !cachedPublic);

  const [adminUser, setAdminUser] = useState<AdminUser | null>(() => {
    if (isDemoMode) {
      return readLocalJson<AdminUser | null>(DEMO_STORAGE_KEYS.session, null);
    }
    return null;
  });
  const [isAdminAuthorized, setIsAdminAuthorized] = useState<boolean>(() => {
    if (isDemoMode) {
      return Boolean(readLocalJson<AdminUser | null>(DEMO_STORAGE_KEYS.session, null));
    }
    return false;
  });
  const [authLoading, setAuthLoading] = useState<boolean>(!isDemoMode);

  const verifySupabaseAdmin = useCallback(async (userId: string, email: string) => {
    if (!supabase) return false;
    const { data, error } = await supabase
      .from('admin_users')
      .select('user_id')
      .eq('user_id', userId)
      .maybeSingle();

    if (error || !data) {
      setAdminUser({ id: userId, email });
      setIsAdminAuthorized(false);
      return false;
    }
    setAdminUser({ id: userId, email });
    setIsAdminAuthorized(true);
    return true;
  }, []);

  const fetchSupabaseData = useCallback(async (force = false) => {
    if (!supabase) return;
    if (!force && readPublicCache()) {
      setLoading(false);
      return;
    }
    if (inFlightFetchRef.current) {
      return inFlightFetchRef.current;
    }

    const run = (async () => {
      setLoading(true);
      try {
        const [infoRes, deptRes, mediaRes, annRes, coordRes] = await Promise.all([
          supabase.from('festival_info').select('*').eq('id', 'strides-2k27').maybeSingle(),
          supabase.from('departments').select('*').order('display_order', { ascending: true }),
          supabase.from('media_items').select('*').order('display_order', { ascending: true }),
          supabase.from('announcements').select('*').order('display_order', { ascending: true }),
          supabase.from('coordinators').select('*').order('display_order', { ascending: true }),
        ]);

        const nextInfo = (infoRes.data as FestivalInfo) || SEED_FESTIVAL_INFO;
        const nextDepts =
          deptRes.data && deptRes.data.length > 0 ? (deptRes.data as Department[]) : SEED_DEPARTMENTS;
        const nextMedia = (mediaRes.data as MediaItem[]) || [];
        const nextAnns = (annRes.data as Announcement[]) || [];
        const nextCoords = (coordRes.data as Coordinator[]) || [];

        if (infoRes.data) setFestivalInfo(nextInfo);
        if (deptRes.data && deptRes.data.length > 0) setDepartments(nextDepts);
        if (mediaRes.data) setMediaItems(nextMedia);
        if (annRes.data) setAnnouncements(nextAnns);
        if (coordRes.data) setCoordinators(nextCoords);

        try {
          const payload: PublicCachePayload = {
            ts: Date.now(),
            info: nextInfo,
            depts: nextDepts,
            media: nextMedia,
            announcements: nextAnns,
            coordinators: nextCoords,
          };
          sessionStorage.setItem(PUBLIC_CACHE_KEY, JSON.stringify(payload));
        } catch {
          // Ignore storage quota restrictions
        }
      } finally {
        setLoading(false);
        inFlightFetchRef.current = null;
      }
    })();

    inFlightFetchRef.current = run;
    return run;
  }, []);

  useEffect(() => {
    if (isDemoMode || !supabase) return;

    fetchSupabaseData(false);

    // Clear public cache when Admin edits content so public visitors get fresh data
    const { data: authSub } = supabase.auth.onAuthStateChange(async (event, session) => {
      const user = session?.user;
      if (user && user.email) {
        await verifySupabaseAdmin(user.id, user.email);
        if (event === 'SIGNED_IN') {
          try {
            sessionStorage.removeItem(PUBLIC_CACHE_KEY);
          } catch {}
          fetchSupabaseData(true);
        }
      } else {
        setAdminUser(null);
        setIsAdminAuthorized(false);
      }
      setAuthLoading(false);
    });

    return () => {
      authSub.subscription.unsubscribe();
    };
  }, [isDemoMode, fetchSupabaseData, verifySupabaseAdmin]);

  useEffect(() => {
    if (isAdminAuthorized) {
      try {
        sessionStorage.removeItem(PUBLIC_CACHE_KEY);
      } catch {}
    }
  }, [isAdminAuthorized, departments, mediaItems, announcements, coordinators, festivalInfo]);

  const signInAdmin = useCallback(
    async (email: string, password: string): Promise<{ error: string | null }> => {
      const cleanEmail = email.trim();
      if (!cleanEmail || !password) {
        return { error: 'Email and password are required.' };
      }

      if (isDemoMode || !supabase) {
        if (cleanEmail.toLowerCase() !== 'pragati@pec.com' || password !== 'password@pec2027') {
          return { error: 'Invalid admin email or password.' };
        }
        const demoUser: AdminUser = { id: 'demo-organiser', email: cleanEmail };
        localStorage.setItem(DEMO_STORAGE_KEYS.session, JSON.stringify(demoUser));
        setAdminUser(demoUser);
        setIsAdminAuthorized(true);
        return { error: null };
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

      if (error || !data.user) {
        return { error: error?.message || 'Sign in failed.' };
      }

      const ok = await verifySupabaseAdmin(data.user.id, data.user.email || cleanEmail);
      if (!ok) {
        return {
          error:
            'Signed in, but this account is not listed in public.admin_users. Ask a project owner to authorise your user_id.',
        };
      }
      await fetchSupabaseData();
      return { error: null };
    },
    [isDemoMode, verifySupabaseAdmin, fetchSupabaseData]
  );

  const signOutAdmin = useCallback(async () => {
    if (isDemoMode || !supabase) {
      localStorage.removeItem(DEMO_STORAGE_KEYS.session);
      setAdminUser(null);
      setIsAdminAuthorized(false);
      return;
    }
    await supabase.auth.signOut();
    setAdminUser(null);
    setIsAdminAuthorized(false);
  }, [isDemoMode]);

  const saveDepartment = useCallback(
    async (dept: Department): Promise<{ error: string | null }> => {
      if (isDemoMode || !supabase) {
        setDepartments((prev) => {
          const exists = prev.some((d) => d.id === dept.id);
          const next = exists ? prev.map((d) => (d.id === dept.id ? dept : d)) : [...prev, dept];
          const sorted = [...next].sort((a, b) => a.display_order - b.display_order);
          localStorage.setItem(DEMO_STORAGE_KEYS.depts, JSON.stringify(sorted));
          return sorted;
        });
        return { error: null };
      }

      const { error } = await supabase.from('departments').upsert(dept, { onConflict: 'id' });
      if (error) return { error: error.message };
      await fetchSupabaseData();
      return { error: null };
    },
    [isDemoMode, fetchSupabaseData]
  );

  const deleteDepartment = useCallback(
    async (id: string): Promise<{ error: string | null }> => {
      if (isDemoMode || !supabase) {
        setDepartments((prev) => {
          const next = prev.filter((d) => d.id !== id);
          localStorage.setItem(DEMO_STORAGE_KEYS.depts, JSON.stringify(next));
          return next;
        });
        return { error: null };
      }

      const { error } = await supabase.from('departments').delete().eq('id', id);
      if (error) return { error: error.message };
      await fetchSupabaseData();
      return { error: null };
    },
    [isDemoMode, fetchSupabaseData]
  );

  const reorderDepartments = useCallback(
    async (orderedIds: string[]): Promise<{ error: string | null }> => {
      const updated = orderedIds
        .map((id, idx) => {
          const found = departments.find((d) => d.id === id);
          return found ? { ...found, display_order: idx + 1 } : null;
        })
        .filter((d): d is Department => d !== null);

      if (isDemoMode || !supabase) {
        setDepartments(updated);
        localStorage.setItem(DEMO_STORAGE_KEYS.depts, JSON.stringify(updated));
        return { error: null };
      }

      const { error } = await supabase.from('departments').upsert(updated, { onConflict: 'id' });
      if (error) return { error: error.message };
      await fetchSupabaseData();
      return { error: null };
    },
    [departments, isDemoMode, fetchSupabaseData]
  );

  const updateFestivalInfo = useCallback(
    async (info: FestivalInfo): Promise<{ error: string | null }> => {
      if (isDemoMode || !supabase) {
        setFestivalInfo(info);
        localStorage.setItem(DEMO_STORAGE_KEYS.info, JSON.stringify(info));
        return { error: null };
      }

      const { error } = await supabase.from('festival_info').upsert(info, { onConflict: 'id' });
      if (error) return { error: error.message };
      await fetchSupabaseData();
      return { error: null };
    },
    [isDemoMode, fetchSupabaseData]
  );

  const saveMediaItem = useCallback(
    async (item: MediaItem): Promise<{ error: string | null }> => {
      if (isDemoMode || !supabase) {
        setMediaItems((prev) => {
          const exists = prev.some((m) => m.id === item.id);
          const next = exists ? prev.map((m) => (m.id === item.id ? item : m)) : [...prev, item];
          const sorted = [...next].sort((a, b) => a.display_order - b.display_order);
          localStorage.setItem(DEMO_STORAGE_KEYS.media, JSON.stringify(sorted));
          return sorted;
        });
        return { error: null };
      }

      const { error } = await supabase.from('media_items').upsert(item, { onConflict: 'id' });
      if (error) return { error: error.message };
      await fetchSupabaseData();
      return { error: null };
    },
    [isDemoMode, fetchSupabaseData]
  );

  const deleteMediaItem = useCallback(
    async (id: string): Promise<{ error: string | null }> => {
      if (isDemoMode || !supabase) {
        setMediaItems((prev) => {
          const next = prev.filter((m) => m.id !== id);
          localStorage.setItem(DEMO_STORAGE_KEYS.media, JSON.stringify(next));
          return next;
        });
        return { error: null };
      }

      const { error } = await supabase.from('media_items').delete().eq('id', id);
      if (error) return { error: error.message };
      await fetchSupabaseData();
      return { error: null };
    },
    [isDemoMode, fetchSupabaseData]
  );

  const saveAnnouncement = useCallback(
    async (item: Announcement): Promise<{ error: string | null }> => {
      if (isDemoMode || !supabase) {
        setAnnouncements((prev) => {
          const exists = prev.some((a) => a.id === item.id);
          const next = exists ? prev.map((a) => (a.id === item.id ? item : a)) : [...prev, item];
          const sorted = [...next].sort((a, b) => a.display_order - b.display_order);
          localStorage.setItem(DEMO_STORAGE_KEYS.announcements, JSON.stringify(sorted));
          return sorted;
        });
        return { error: null };
      }

      const { error } = await supabase.from('announcements').upsert(item, { onConflict: 'id' });
      if (error) return { error: error.message };
      await fetchSupabaseData();
      return { error: null };
    },
    [isDemoMode, fetchSupabaseData]
  );

  const deleteAnnouncement = useCallback(
    async (id: string): Promise<{ error: string | null }> => {
      if (isDemoMode || !supabase) {
        setAnnouncements((prev) => {
          const next = prev.filter((a) => a.id !== id);
          localStorage.setItem(DEMO_STORAGE_KEYS.announcements, JSON.stringify(next));
          return next;
        });
        return { error: null };
      }

      const { error } = await supabase.from('announcements').delete().eq('id', id);
      if (error) return { error: error.message };
      await fetchSupabaseData();
      return { error: null };
    },
    [isDemoMode, fetchSupabaseData]
  );

  const saveCoordinator = useCallback(
    async (item: Coordinator): Promise<{ error: string | null }> => {
      if (isDemoMode || !supabase) {
        setCoordinators((prev) => {
          const exists = prev.some((c) => c.id === item.id);
          const next = exists ? prev.map((c) => (c.id === item.id ? item : c)) : [...prev, item];
          const sorted = [...next].sort((a, b) => a.display_order - b.display_order);
          localStorage.setItem(DEMO_STORAGE_KEYS.coordinators, JSON.stringify(sorted));
          return sorted;
        });
        return { error: null };
      }

      const { error } = await supabase.from('coordinators').upsert(item, { onConflict: 'id' });
      if (error) return { error: error.message };
      await fetchSupabaseData();
      return { error: null };
    },
    [isDemoMode, fetchSupabaseData]
  );

  const deleteCoordinator = useCallback(
    async (id: string): Promise<{ error: string | null }> => {
      if (isDemoMode || !supabase) {
        setCoordinators((prev) => {
          const next = prev.filter((c) => c.id !== id);
          localStorage.setItem(DEMO_STORAGE_KEYS.coordinators, JSON.stringify(next));
          return next;
        });
        return { error: null };
      }

      const { error } = await supabase.from('coordinators').delete().eq('id', id);
      if (error) return { error: error.message };
      await fetchSupabaseData();
      return { error: null };
    },
    [isDemoMode, fetchSupabaseData]
  );

  const uploadMediaFile = useCallback(
    async (
      file: File,
      folder: string,
      onProgress?: (pct: number) => void
    ): Promise<{ url: string | null; error: string | null }> => {
      const isImage = file.type.startsWith('image/');
      const isVideo = file.type.startsWith('video/');

      if (isCloudinaryConfigured) {
        if (!isImage && !isVideo) {
          return { url: null, error: 'Only image or video files are supported for Cloudinary upload.' };
        }
        const maxBytes = isVideo ? 50 * 1024 * 1024 : 10 * 1024 * 1024;
        if (file.size > maxBytes) {
          return {
            url: null,
            error: isVideo ? 'Video must be 50 MB or smaller.' : 'Image must be 10 MB or smaller.',
          };
        }
        onProgress?.(15);
        return uploadToCloudinary(file, folder, onProgress);
      }

      if (!isImage) {
        return {
          url: null,
          error: 'Only image files (PNG, JPG, WebP, SVG) are supported without Cloudinary configured.',
        };
      }
      if (file.size > 5 * 1024 * 1024) {
        return { url: null, error: 'Image must be 5 MB or smaller.' };
      }

      onProgress?.(20);

      if (isDemoMode || !supabase) {
        return new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = () => {
            onProgress?.(100);
            resolve({ url: typeof reader.result === 'string' ? reader.result : null, error: null });
          };
          reader.onerror = () => resolve({ url: null, error: 'Failed to read local file.' });
          reader.readAsDataURL(file);
        });
      }

      const safeExt = file.name.split('.').pop()?.replace(/[^a-zA-Z0-9]/g, '') || 'png';
      const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${safeExt}`;
      onProgress?.(55);

      const { error: uploadError } = await supabase.storage
        .from('festival-media')
        .upload(path, file, { upsert: false, contentType: file.type });

      if (uploadError) {
        return { url: null, error: uploadError.message };
      }

      onProgress?.(90);
      const { data } = supabase.storage.from('festival-media').getPublicUrl(path);
      onProgress?.(100);
      return { url: data.publicUrl, error: null };
    },
    [isDemoMode]
  );

  const resetDemoData = useCallback(() => {
    if (!isDemoMode) return;
    localStorage.removeItem(DEMO_STORAGE_KEYS.info);
    localStorage.removeItem(DEMO_STORAGE_KEYS.depts);
    localStorage.removeItem(DEMO_STORAGE_KEYS.media);
    localStorage.removeItem(DEMO_STORAGE_KEYS.announcements);
    localStorage.removeItem(DEMO_STORAGE_KEYS.coordinators);
    setFestivalInfo(SEED_FESTIVAL_INFO);
    setDepartments(SEED_DEPARTMENTS);
    setMediaItems(SEED_MEDIA);
    setAnnouncements(SEED_ANNOUNCEMENTS);
    setCoordinators(SEED_COORDINATORS);
  }, [isDemoMode]);

  const sortedDepartments = useMemo(
    () => [...departments].sort((a, b) => a.display_order - b.display_order),
    [departments]
  );

  const publishedDepartments = useMemo(
    () => sortedDepartments.filter((d) => d.published),
    [sortedDepartments]
  );

  const sortedMedia = useMemo(
    () => [...mediaItems].sort((a, b) => a.display_order - b.display_order),
    [mediaItems]
  );

  const publishedMedia = useMemo(
    () => sortedMedia.filter((m) => m.published),
    [sortedMedia]
  );

  const sortedAnnouncements = useMemo(
    () => [...announcements].sort((a, b) => a.display_order - b.display_order),
    [announcements]
  );

  const publishedAnnouncements = useMemo(
    () => sortedAnnouncements.filter((a) => a.published),
    [sortedAnnouncements]
  );

  const sortedCoordinators = useMemo(
    () => [...coordinators].sort((a, b) => a.display_order - b.display_order),
    [coordinators]
  );

  const publishedCoordinators = useMemo(
    () => sortedCoordinators.filter((c) => c.published),
    [sortedCoordinators]
  );

  const value: FestivalContextValue = useMemo(
    () => ({
      festivalInfo,
      departments: sortedDepartments,
      publishedDepartments,
      mediaItems: sortedMedia,
      publishedMedia,
      announcements: sortedAnnouncements,
      publishedAnnouncements,
      coordinators: sortedCoordinators,
      publishedCoordinators,
      loading,
      isDemoMode,
      adminUser,
      isAdminAuthorized,
      authLoading,
      signInAdmin,
      signOutAdmin,
      saveDepartment,
      deleteDepartment,
      reorderDepartments,
      updateFestivalInfo,
      saveMediaItem,
      deleteMediaItem,
      saveAnnouncement,
      deleteAnnouncement,
      saveCoordinator,
      deleteCoordinator,
      uploadMediaFile,
      resetDemoData,
    }),
    [
      festivalInfo,
      sortedDepartments,
      publishedDepartments,
      sortedMedia,
      publishedMedia,
      sortedAnnouncements,
      publishedAnnouncements,
      sortedCoordinators,
      publishedCoordinators,
      loading,
      isDemoMode,
      adminUser,
      isAdminAuthorized,
      authLoading,
      signInAdmin,
      signOutAdmin,
      saveDepartment,
      deleteDepartment,
      reorderDepartments,
      updateFestivalInfo,
      saveMediaItem,
      deleteMediaItem,
      saveAnnouncement,
      deleteAnnouncement,
      saveCoordinator,
      deleteCoordinator,
      uploadMediaFile,
      resetDemoData,
    ]
  );

  return <FestivalContext.Provider value={value}>{children}</FestivalContext.Provider>;
};

export function useFestival() {
  const ctx = useContext(FestivalContext);
  if (!ctx) throw new Error('useFestival must be used within FestivalProvider');
  return ctx;
}
