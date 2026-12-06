import type { FurnitureDoc, PhotoAssetDoc } from '../types/inventory';

/**
 * Adapter layer separating furniture visual representation from raw user uploads.
 * Future AI photo-to-illustration conversion can implement `convertPhotoToIllustration`
 * without altering the core furniture or inventory schemas.
 */
export interface FurnitureVisualDescriptor {
  mode: 'svg-plus-photo' | 'svg-only' | 'ai-illustration';
  photoDataUrl?: string;
  style: FurnitureDoc['illustrationStyle'];
  category: FurnitureDoc['category'];
}

export function resolveFurnitureVisual(
  furniture: FurnitureDoc,
  photosById: Record<string, PhotoAssetDoc>,
): FurnitureVisualDescriptor {
  const photo = furniture.photoId ? photosById[furniture.photoId] : undefined;
  if (photo?.dataUrl) {
    return {
      mode: 'svg-plus-photo',
      photoDataUrl: photo.dataUrl,
      style: furniture.illustrationStyle,
      category: furniture.category,
    };
  }
  return {
    mode: 'svg-only',
    style: furniture.illustrationStyle,
    category: furniture.category,
  };
}

export interface CompressedPhotoResult {
  dataUrl: string;
  mimeType: 'image/jpeg' | 'image/webp';
  width: number;
  height: number;
}

/**
 * Compresses a browser image File into a compact Data URL (<= 140KB) suitable for Firestore subcollection storage.
 */
export async function compressImageFile(file: File): Promise<CompressedPhotoResult> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (JPG, PNG, or WebP).');
  }

  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not read the selected photo.'));
      el.src = bitmapUrl;
    });

    const maxEdge = 640;
    const scale = Math.min(1, maxEdge / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Image processing is not supported in this browser.');
    }

    ctx.drawImage(img, 0, 0, width, height);

    const qualities = [0.78, 0.65, 0.52, 0.4];
    for (const quality of qualities) {
      const dataUrl = canvas.toDataURL('image/jpeg', quality);
      if (dataUrl.length <= 145000) {
        return { dataUrl, mimeType: 'image/jpeg', width, height };
      }
    }

    // Final smaller resize pass if image is extraordinarily detailed
    const fallbackCanvas = document.createElement('canvas');
    fallbackCanvas.width = Math.max(1, Math.round(width * 0.7));
    fallbackCanvas.height = Math.max(1, Math.round(height * 0.7));
    const fbCtx = fallbackCanvas.getContext('2d');
    if (!fbCtx) throw new Error('Could not process photo.');
    fbCtx.drawImage(canvas, 0, 0, fallbackCanvas.width, fallbackCanvas.height);
    const finalUrl = fallbackCanvas.toDataURL('image/jpeg', 0.55);
    if (finalUrl.length > 155000) {
      throw new Error('Photo is still too large after compression. Please pick a smaller image.');
    }
    return {
      dataUrl: finalUrl,
      mimeType: 'image/jpeg',
      width: fallbackCanvas.width,
      height: fallbackCanvas.height,
    };
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}
