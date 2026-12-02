import { readFileSync } from 'node:fs';

const firebaseConfig = JSON.parse(
  readFileSync(new URL('../../firebase-applet-config.json', import.meta.url), 'utf-8')
);

const PALETTE_THEME_COLORS = {
  emerald: '#065F46',
  sapphire: '#1D4ED8',
  violet: '#6D28D9',
  amber: '#B45309',
  rose: '#BE123C',
};

function readStringField(fields, key, fallback = '') {
  const val = fields?.[key]?.stringValue;
  return typeof val === 'string' && val.trim() ? val.trim() : fallback;
}

function readIntField(fields, key, fallback = 1) {
  const raw = fields?.[key]?.integerValue;
  const num = raw !== undefined ? Number(raw) : NaN;
  return Number.isFinite(num) && num > 0 ? num : fallback;
}

function appendVersionQuery(url, version) {
  if (!url) return '';
  const sep = url.includes('?') ? '&' : '?';
  return `${url}${sep}v=${encodeURIComponent(String(version))}`;
}

export default async function handler() {
  let academyName = 'Al Miftah Academy';
  let tagline =
    'Monthly social media content & story schedule, 2-hour reminders, and workflow tracker for Al Miftah Academy.';
  let themePalette = 'emerald';
  let logo192Url = '';
  let logo512Url = '';
  let logoMaskable512Url = '';
  let logoVersion = 1;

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
        academyName = readStringField(fields, 'academyName', academyName);
        tagline = readStringField(fields, 'tagline', tagline);
        themePalette = readStringField(fields, 'themePalette', themePalette);
        logo192Url = readStringField(fields, 'logo192Url', '');
        logo512Url = readStringField(fields, 'logo512Url', '');
        logoMaskable512Url = readStringField(fields, 'logoMaskable512Url', '');
        logoVersion = readIntField(fields, 'logoVersion', 1);
      }
    }
  } catch {
    // Fallback cleanly to static PWA defaults if network/Firestore REST times out
  }

  const shortName =
    academyName.length <= 12 ? academyName : academyName.split(/\s+/).slice(0, 2).join(' ').slice(0, 12);
  const themeColor = PALETTE_THEME_COLORS[themePalette] || '#0B132B';

  const icon192 = logo192Url
    ? appendVersionQuery(logo192Url, logoVersion)
    : `/pwa-192x192.png?v=${logoVersion}`;
  const icon512 = logo512Url
    ? appendVersionQuery(logo512Url, logoVersion)
    : `/pwa-512x512.png?v=${logoVersion}`;
  const iconMaskable = logoMaskable512Url
    ? appendVersionQuery(logoMaskable512Url, logoVersion)
    : `/pwa-maskable-512x512.png?v=${logoVersion}`;

  const manifest = {
    id: '/',
    name: `${academyName} — Social Media Content Planner`,
    short_name: shortName || 'Al Miftah',
    description: tagline,
    theme_color: themeColor,
    background_color: '#EEF2F7',
    display: 'standalone',
    orientation: 'any',
    start_url: '/',
    scope: '/',
    icons: [
      {
        src: icon192,
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: icon512,
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: iconMaskable,
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };

  return new Response(JSON.stringify(manifest, null, 2), {
    status: 200,
    headers: {
      'Content-Type': 'application/manifest+json; charset=utf-8',
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      'Access-Control-Allow-Origin': '*',
    },
  });
}
