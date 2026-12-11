const cloudName = (import.meta.env.VITE_CLOUDINARY_CLOUD_NAME as string | undefined)?.trim();
const uploadPreset = (import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET as string | undefined)?.trim();

export const isCloudinaryConfigured = Boolean(cloudName && uploadPreset);

function applyAutoOptimization(secureUrl: string, resourceType: string): string {
  if (resourceType !== 'image') return secureUrl;
  return secureUrl.replace('/upload/', '/upload/f_auto,q_auto/');
}

/**
 * Serves a sized Cloudinary image variant without altering non-Cloudinary URLs.
 */
export function getResponsiveImageUrl(url: string, width: number): string {
  const trimmed = url.trim();
  if (!trimmed.includes('res.cloudinary.com/') || !trimmed.includes('/image/upload/')) {
    return trimmed;
  }
  const [prefix, rest] = trimmed.split('/image/upload/');
  const cleaned = rest.replace(/^[^/]*f_auto[^/]*\//, '').replace(/^w_\d+[^/]*\//, '');
  return `${prefix}/image/upload/w_${width},c_limit,f_auto,q_auto/${cleaned}`;
}

/**
 * Generates a lightweight JPG preview frame for Cloudinary videos so initial page load fetches 0 MB of MP4 data.
 */
export function getVideoPosterUrl(url: string, width = 720): string | undefined {
  const trimmed = url.trim();
  if (!trimmed.includes('res.cloudinary.com/') || !trimmed.includes('/video/upload/')) {
    return undefined;
  }
  const [prefix, rest] = trimmed.split('/video/upload/');
  const cleaned = rest
    .replace(/^[^/]*(?:f_auto|vc_|so_|w_|q_)[^/]*\//, '')
    .replace(/\.(mp4|webm|mov|m4v)(\?.*)?$/i, '.jpg');
  // 2.5s offset avoids initial fade-from-black frames while staying quick to seek on Cloudinary
  return `${prefix}/video/upload/so_2.5,w_${width},c_limit,f_auto,q_auto/${cleaned}`;
}

/**
 * Forces H.264 MP4 web-friendly streaming compression for Cloudinary-hosted videos.
 */
export function getOptimizedVideoUrl(url: string, maxWidth = 720): string {
  const trimmed = url.trim();
  if (!trimmed.includes('res.cloudinary.com/') || !trimmed.includes('/video/upload/')) {
    return trimmed;
  }
  const [prefix, rest] = trimmed.split('/video/upload/');
  const cleaned = rest.replace(/^[^/]*(?:f_mp4|vc_|w_|q_)[^/]*\//, '');
  return `${prefix}/video/upload/f_mp4,vc_h264,q_auto:good,w_${maxWidth},c_limit/${cleaned}`;
}

/**
 * Upload an image or video directly to Cloudinary using an unsigned preset.
 */
export async function uploadToCloudinary(
  file: File,
  folder: string,
  onProgress?: (pct: number) => void
): Promise<{ url: string | null; error: string | null }> {
  if (!cloudName || !uploadPreset) {
    return { url: null, error: 'Cloudinary is not configured.' };
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', uploadPreset);
  formData.append('folder', `strides-2k27/${folder}`);

  onProgress?.(35);

  try {
    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/auto/upload`, {
      method: 'POST',
      body: formData,
    });
    const payload = (await res.json()) as {
      secure_url?: string;
      resource_type?: string;
      error?: { message?: string };
    };

    if (!res.ok || !payload.secure_url) {
      return {
        url: null,
        error: payload.error?.message || `Cloudinary upload failed (${res.status}).`,
      };
    }

    onProgress?.(100);
    return {
      url: applyAutoOptimization(payload.secure_url, payload.resource_type || 'image'),
      error: null,
    };
  } catch (err) {
    return {
      url: null,
      error: err instanceof Error ? err.message : 'Network error uploading to Cloudinary.',
    };
  }
}
