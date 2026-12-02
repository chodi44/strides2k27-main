const cloudName = (import.meta.env.VITE_CLOUDINARY_CLOUD_NAME as string | undefined)?.trim();
const uploadPreset = (import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET as string | undefined)?.trim();

export const isCloudinaryConfigured = Boolean(cloudName && uploadPreset);

function applyAutoOptimization(secureUrl: string, resourceType: string): string {
  if (resourceType !== 'image') return secureUrl;
  return secureUrl.replace('/upload/', '/upload/f_auto,q_auto/');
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
