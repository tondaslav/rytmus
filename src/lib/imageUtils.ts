export interface PreparedMealImage {
  analysisBase64: string;
  mimeType: 'image/jpeg';
  thumbDataUrl: string;
  width: number;
  height: number;
}

function fitDimensions(width: number, height: number, maxEdge: number): { w: number; h: number } {
  const longest = Math.max(width, height);
  if (longest <= maxEdge) {
    return { w: Math.max(1, Math.round(width)), h: Math.max(1, Math.round(height)) };
  }
  const scale = maxEdge / longest;
  return {
    w: Math.max(1, Math.round(width * scale)),
    h: Math.max(1, Math.round(height * scale)),
  };
}

function drawToJpegDataUrl(
  source: CanvasImageSource,
  srcW: number,
  srcH: number,
  maxEdge: number,
  quality: number
): string {
  const { w, h } = fitDimensions(srcW, srcH, maxEdge);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Nepodařilo se připravit plátno pro zmenšení fotky.');
  }
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(source, 0, 0, w, h);
  return canvas.toDataURL('image/jpeg', quality);
}

function loadImageElement(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Obrázek se nepodařilo načíst.'));
    img.src = url;
  });
}

function isLikelyImageFile(file: File): boolean {
  if (file.type && file.type.startsWith('image/')) return true;
  return /\.(jpe?g|png|webp|gif|heic|heif|bmp)$/i.test(file.name);
}

/**
 * Resizes a user-selected food photo entirely in the browser:
 * - analysis image: max 1024px edge JPEG (q=0.82) for Gemini vision
 * - thumbnail: max 280px edge JPEG (q=0.72) saved in IndexedDB
 */
export async function prepareMealImage(file: File): Promise<PreparedMealImage> {
  if (!isLikelyImageFile(file)) {
    throw new Error('Vyber prosím soubor s fotkou (JPG, PNG nebo WebP).');
  }

  let bitmap: ImageBitmap | null = null;
  let objectUrl: string | null = null;

  try {
    let source: CanvasImageSource;
    let srcW: number;
    let srcH: number;

    if (typeof createImageBitmap === 'function') {
      try {
        bitmap = await createImageBitmap(file);
        source = bitmap;
        srcW = bitmap.width;
        srcH = bitmap.height;
      } catch {
        objectUrl = URL.createObjectURL(file);
        const img = await loadImageElement(objectUrl);
        source = img;
        srcW = img.naturalWidth || img.width;
        srcH = img.naturalHeight || img.height;
      }
    } else {
      objectUrl = URL.createObjectURL(file);
      const img = await loadImageElement(objectUrl);
      source = img;
      srcW = img.naturalWidth || img.width;
      srcH = img.naturalHeight || img.height;
    }

    const analysisDataUrl = drawToJpegDataUrl(source, srcW, srcH, 1024, 0.82);
    const thumbDataUrl = drawToJpegDataUrl(source, srcW, srcH, 280, 0.72);
    const base64Prefix = 'data:image/jpeg;base64,';
    const analysisBase64 = analysisDataUrl.startsWith(base64Prefix)
      ? analysisDataUrl.slice(base64Prefix.length)
      : analysisDataUrl.split(',')[1] ?? '';

    if (!analysisBase64) {
      throw new Error('Nepodařilo se převést fotku pro analýzu.');
    }

    const dims = fitDimensions(srcW, srcH, 1024);
    return {
      analysisBase64,
      mimeType: 'image/jpeg',
      thumbDataUrl,
      width: dims.w,
      height: dims.h,
    };
  } finally {
    bitmap?.close();
    if (objectUrl) URL.revokeObjectURL(objectUrl);
  }
}
