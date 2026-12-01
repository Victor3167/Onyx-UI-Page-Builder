import type { MediaAsset } from './types';

const MAX_UPLOAD_WIDTH = 1600;
const OPTIMIZE_SIZE_THRESHOLD_BYTES = 400_000;
const COMPRESSION_QUALITY = 0.84;

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Invalid file read result'));
    };
    reader.onerror = () =>
      reject(reader.error ?? new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to decode image'));
    img.src = src;
  });
}

function estimateDataUrlBytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) return dataUrl.length;
  const base64 = dataUrl.slice(commaIdx + 1);
  return Math.round((base64.length * 3) / 4);
}

/**
 * Reads an uploaded image file and resizes/compresses large raster images via <canvas>
 * (max width 1600px, WebP/JPEG) to keep IndexedDB and in-memory state lightweight.
 */
export async function processUploadedImageFile(
  file: File
): Promise<Omit<MediaAsset, 'id' | 'createdAt'>> {
  const rawDataUrl = await readFileAsDataUrl(file);
  const cleanName = file.name.replace(/\.[^.]+$/, '') || 'imagem';

  // Preserve vector SVG and animated GIF untouched
  if (file.type === 'image/svg+xml' || file.type === 'image/gif') {
    return {
      name: cleanName,
      url: rawDataUrl,
      alt: cleanName,
      mimeType: file.type,
      sizeBytes: file.size,
    };
  }

  const img = await loadImageElement(rawDataUrl);
  const naturalWidth = img.naturalWidth || img.width;
  const naturalHeight = img.naturalHeight || img.height;

  const needsResize = naturalWidth > MAX_UPLOAD_WIDTH;
  const needsCompress = file.size > OPTIMIZE_SIZE_THRESHOLD_BYTES;

  if (!needsResize && !needsCompress) {
    return {
      name: cleanName,
      url: rawDataUrl,
      alt: cleanName,
      mimeType: file.type || 'image/jpeg',
      sizeBytes: file.size,
      width: naturalWidth,
      height: naturalHeight,
    };
  }

  const targetWidth = needsResize ? MAX_UPLOAD_WIDTH : naturalWidth;
  const targetHeight = Math.max(
    1,
    Math.round((naturalHeight * targetWidth) / Math.max(1, naturalWidth))
  );

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return {
      name: cleanName,
      url: rawDataUrl,
      alt: cleanName,
      mimeType: file.type || 'image/jpeg',
      sizeBytes: file.size,
      width: naturalWidth,
      height: naturalHeight,
    };
  }

  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  let optimizedUrl = canvas.toDataURL('image/webp', COMPRESSION_QUALITY);
  let outputMime = 'image/webp';
  if (!optimizedUrl.startsWith('data:image/webp')) {
    optimizedUrl = canvas.toDataURL('image/jpeg', COMPRESSION_QUALITY);
    outputMime = 'image/jpeg';
  }

  return {
    name: cleanName,
    url: optimizedUrl,
    alt: cleanName,
    mimeType: outputMime,
    sizeBytes: estimateDataUrlBytes(optimizedUrl),
    width: targetWidth,
    height: targetHeight,
  };
}
