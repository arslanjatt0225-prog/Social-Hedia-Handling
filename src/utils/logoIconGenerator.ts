import { LogoShape } from '../types/planner';

export interface GeneratedPwaLogoIcons {
  png192: Blob;
  png512: Blob;
  maskable512: Blob;
}

export function appendVersionParam(url: string, version?: number): string {
  if (!url) return '';
  if (!version) return url;
  const separator = url.includes('?') ? '&' : '?';
  return `${url}${separator}v=${encodeURIComponent(String(version))}`;
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Unable to process logo image for PWA icons.'));
    img.src = src;
  });
}

function renderSquareIconBlob(
  img: HTMLImageElement,
  size: number,
  options: { maskable: boolean; shape: LogoShape }
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      reject(new Error('Canvas context unavailable'));
      return;
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    if (options.maskable) {
      // Maskable icons require a full-bleed opaque background with 12% safe-zone margin
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, size, size);
      const safeSpan = size * 0.76;
      const offset = (size - safeSpan) / 2;

      const iw = img.naturalWidth || size;
      const ih = img.naturalHeight || size;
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

      const iw = img.naturalWidth || size;
      const ih = img.naturalHeight || size;
      const scale = Math.max(size / iw, size / ih);
      const drawW = iw * scale;
      const drawH = ih * scale;
      const drawX = (size - drawW) / 2;
      const drawY = (size - drawH) / 2;
      ctx.drawImage(img, drawX, drawY, drawW, drawH);
    }

    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('Failed to encode PNG icon.'));
        }
      },
      'image/png',
      0.95
    );
  });
}

export async function generatePwaIconsFromFile(
  file: File,
  shape: LogoShape = 'circle'
): Promise<GeneratedPwaLogoIcons> {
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
