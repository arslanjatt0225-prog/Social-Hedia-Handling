import { readFileSync } from 'node:fs';

const firebaseConfig = JSON.parse(
  readFileSync(new URL('../../firebase-applet-config.json', import.meta.url), 'utf-8')
);

function readStringField(fields, key, fallback = '') {
  const val = fields?.[key]?.stringValue;
  return typeof val === 'string' && val.trim() ? val.trim() : fallback;
}

export default async function handler(req) {
  const url = new URL(req.url);
  const size = url.searchParams.get('size') || '512';
  const versionParam = url.searchParams.get('v');

  const staticFallback =
    size === '192'
      ? '/pwa-192x192.png'
      : size === 'maskable512'
      ? '/pwa-maskable-512x512.png'
      : '/pwa-512x512.png';

  let candidateUrl = '';

  try {
    const endpoint = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      firebaseConfig.projectId
    )}/databases/${encodeURIComponent(
      firebaseConfig.firestoreDatabaseId
    )}/documents/publicBranding/almiftah`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    const res = await fetch(endpoint, { signal: controller.signal });
    clearTimeout(timer);

    if (res.ok) {
      const json = await res.json();
      const fields = json?.fields;
      if (fields) {
        const logoUrl = readStringField(fields, 'logoUrl', '');
        const logo192 = readStringField(fields, 'logo192Url', '');
        const logo512 = readStringField(fields, 'logo512Url', '');
        const logoMaskable = readStringField(fields, 'logoMaskable512Url', '');

        if (size === '192') {
          candidateUrl = logo192 || logoUrl;
        } else if (size === 'maskable512') {
          candidateUrl = logoMaskable || logo512 || logoUrl;
        } else {
          candidateUrl = logo512 || logoUrl;
        }
      }
    }
  } catch {
    // Fallback cleanly to static icon on timeout/network failure
  }

  const dataMatch = candidateUrl.match(/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (dataMatch) {
    const mimeType = dataMatch[1];
    const buffer = Buffer.from(dataMatch[2], 'base64');
    return new Response(buffer, {
      status: 200,
      headers: {
        'Content-Type': mimeType,
        'Cache-Control': versionParam
          ? 'public, max-age=31536000, immutable'
          : 'no-cache, no-store, must-revalidate',
        'Access-Control-Allow-Origin': '*',
      },
    });
  }

  if (candidateUrl.startsWith('https://')) {
    return Response.redirect(candidateUrl, 302);
  }

  const fallbackAbsolute = new URL(staticFallback, url.origin);
  return Response.redirect(fallbackAbsolute.toString(), 302);
}
