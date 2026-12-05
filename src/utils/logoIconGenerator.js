export function appendVersionParam(url, version) {
  if (!url) return '';
  if (url.startsWith('data:') || url.startsWith('blob:')) return url;
  if (!version) return url;
  const separator = url.includes('?') ? '&' : '?';
  return `${url}${separator}v=${encodeURIComponent(String(version))}`;
}

export function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to encode image data URL.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read image blob.'));
    reader.readAsDataURL(blob);
  });
}

function loadImageElement(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Unable to process logo image for PWA icons.'));
    img.src = src;
  });
}

function canvasToBlob(canvas, mimeType, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error(`Failed to encode ${mimeType} image.`));
        }
      },
      mimeType,
      quality
    );
  });
}

function renderSquareIconCanvas(img, size, options) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas context unavailable');
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const iw = img.naturalWidth || img.width || size;
  const ih = img.naturalHeight || img.height || size;

  if (options.maskable) {
    // Maskable icons require a full-bleed opaque background with 12% safe-zone margin
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, size, size);
    const safeSpan = size * 0.76;
    const offset = (size - safeSpan) / 2;

    const scale = Math.min(safeSpan / iw, safeSpan / ih);
    const drawW = iw * scale;
    const drawH = ih * scale;
    const drawX = offset + (safeSpan - drawW) / 2;
    const drawY = offset + (safeSpan - drawH) / 2;
    ctx.drawImage(img, drawX, drawY, drawW, drawH);
  } else {
    ctx.fillStyle = '#FFFFFF';
    const radius = options.shape === 'circle' ? size / 2 : size * 0.18;
    ctx.beginPath();
    ctx.roundRect(0, 0, size, size, radius);
    ctx.clip();
    ctx.fillRect(0, 0, size, size);

    const scale = Math.max(size / iw, size / ih);
    const drawW = iw * scale;
    const drawH = ih * scale;
    const drawX = (size - drawW) / 2;
    const drawY = (size - drawH) / 2;
    ctx.drawImage(img, drawX, drawY, drawW, drawH);
  }

  return canvas;
}

function renderSquareIconBlob(img, size, options) {
  const canvas = renderSquareIconCanvas(img, size, options);
  return canvasToBlob(canvas, 'image/png', 0.95);
}

async function encodeIconWithinBudget(img, candidateSizes, options, maxDataUrlChars) {
  for (const size of candidateSizes) {
    const pngBlob = await renderSquareIconBlob(img, size, options);
    const pngDataUrl = await blobToDataUrl(pngBlob);
    if (pngDataUrl.length <= maxDataUrlChars) {
      return pngDataUrl;
    }
  }

  // Fallback to WebP if a photographic image remains larger than PNG budget
  const largest = candidateSizes[0] ?? 256;
  const canvas = renderSquareIconCanvas(img, largest, options);
  for (const quality of [0.86, 0.72, 0.58]) {
    const webpBlob = await canvasToBlob(canvas, 'image/webp', quality);
    const webpDataUrl = await blobToDataUrl(webpBlob);
    if (webpDataUrl.length <= maxDataUrlChars) {
      return webpDataUrl;
    }
  }

  const smallestCanvas = renderSquareIconCanvas(
    img,
    candidateSizes[candidateSizes.length - 1] ?? 192,
    options
  );
  const jpegBlob = await canvasToBlob(smallestCanvas, 'image/jpeg', 0.72);
  const jpegDataUrl = await blobToDataUrl(jpegBlob);
  if (jpegDataUrl.length <= maxDataUrlChars) {
    return jpegDataUrl;
  }

  throw new Error('Logo image is too complex to store inline. Please try a simpler or smaller PNG/JPG.');
}

export async function generatePwaIconsFromFile(file, shape = 'circle') {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageElement(objectUrl);
    const [png192, png512, maskable512] = await Promise.all([
      renderSquareIconBlob(img, 192, { maskable: false, shape }),
      renderSquareIconBlob(img, 512, { maskable: false, shape }),
      renderSquareIconBlob(img, 512, { maskable: true, shape }),
    ]);
    return { png192, png512, maskable512 };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

const INLINE_RASTER_REGEX = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;

export async function generateInlineLogoDataUrls(file, shape = 'circle') {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageElement(objectUrl);

    let directLogoUrl = '';
    if (
      file.size <= 200 * 1024 &&
      (file.type === 'image/png' || file.type === 'image/jpeg' || file.type === 'image/webp')
    ) {
      const candidate = await blobToDataUrl(file);
      if (candidate.length <= 275_000 && INLINE_RASTER_REGEX.test(candidate)) {
        directLogoUrl = candidate;
      }
    }

    // Keep total size across all 4 fields comfortably below Firestore's 1 MiB document limit
    const [logoUrl, logo192Url, logo512Url, logoMaskable512Url] = await Promise.all([
      directLogoUrl
        ? Promise.resolve(directLogoUrl)
        : encodeIconWithinBudget(img, [256, 192], { maskable: false, shape }, 240_000),
      encodeIconWithinBudget(img, [192, 144], { maskable: false, shape }, 100_000),
      encodeIconWithinBudget(img, [512, 384, 256, 192], { maskable: false, shape }, 200_000),
      encodeIconWithinBudget(img, [512, 384, 256, 192], { maskable: true, shape }, 200_000),
    ]);

    return {
      logoUrl,
      logo192Url,
      logo512Url,
      logoMaskable512Url,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function compressImageToDataUrl(file, maxDataUrlChars = 330_000) {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageElement(objectUrl);
    const iw = img.naturalWidth || img.width || 1080;
    const ih = img.naturalHeight || img.height || 1080;

    const maxDims = [1280, 960, 720, 540];
    const mimeOrder = [
      { mime: 'image/webp', qualities: [0.85, 0.72, 0.58] },
      { mime: 'image/jpeg', qualities: [0.82, 0.68, 0.55] },
    ];

    for (const maxDim of maxDims) {
      const scale = Math.min(1, maxDim / Math.max(iw, ih));
      const targetW = Math.max(1, Math.round(iw * scale));
      const targetH = Math.max(1, Math.round(ih * scale));

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas context unavailable');

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, targetW, targetH);
      ctx.drawImage(img, 0, 0, targetW, targetH);

      for (const { mime, qualities } of mimeOrder) {
        for (const quality of qualities) {
          const blob = await canvasToBlob(canvas, mime, quality);
          const dataUrl = await blobToDataUrl(blob);
          if (dataUrl.length <= maxDataUrlChars) {
            return dataUrl;
          }
        }
      }
    }

    throw new Error('Image is too large to store inline. Please upload a smaller image file.');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
