/** Longest side of uploaded photos: sharp on large screens, small enough to load fast on mobile. */
const MAX_DIMENSION = 2000;
const WEBP_QUALITY = 0.82;

/**
 * Shrinks a photo in the browser before upload: at most 2000 px on the longest side,
 * re-encoded as WebP (transparency kept, e.g. for logos). A 4–5 MB phone photo usually
 * becomes 200–500 KB, which makes pages load much faster (a Google ranking factor).
 * Returns the original file when the browser cannot encode WebP or the result is not smaller.
 */
export async function optimizeImage(file: File, maxDimension = MAX_DIMENSION): Promise<File> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type) || typeof createImageBitmap !== 'function') return file;
  try {
    const bitmap = await createImageBitmap(file); // applies the photo's EXIF rotation
    const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const context = canvas.getContext('2d');
    if (!context) return file;
    context.imageSmoothingQuality = 'high';
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', WEBP_QUALITY));
    if (!blob || blob.type !== 'image/webp' || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.webp', { type: 'image/webp', lastModified: Date.now() });
  } catch {
    return file; // unreadable image: let the API validate the original
  }
}
