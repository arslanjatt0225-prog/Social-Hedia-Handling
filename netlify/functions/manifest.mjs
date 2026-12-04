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

function resolveManifestIcon(rawUrl, sizeKey, version, staticPath) {
  const encodedVersion = encodeURIComponent(String(version));
  if (!rawUrl) {
    return {
      src: `${staticPath}?v=${encodedVersion}`,
      type: 'image/png',
    };
  }
  if (rawUrl.startsWith('data:')) {
    const type = rawUrl.startsWith('data:image/webp')
      ? 'image/webp'
      : rawUrl.startsWith('data:image/jpeg')
      ? 'image/jpeg'
      : 'image/png';
    return {
      src: `/logo-icon?size=${sizeKey}&v=${encodedVersion}`,
      type,
    };
  }
  return {
    src: appendVersionQuery(rawUrl, version),
    type: 'image/png',
  };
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

  const icon192 = resolveManifestIcon(logo192Url, '192', logoVersion, '/pwa-192x192.png');
  const icon512 = resolveManifestIcon(logo512Url, '512', logoVersion, '/pwa-512x512.png');
  const iconMaskable = resolveManifestIcon(
    logoMaskable512Url,
    'maskable512',
    logoVersion,
    '/pwa-maskable-512x512.png'
  );

  const manifest = {
    id: '/',
    name: `${academyName} — Social Media Content Planner`,
    short_name: shortName || 'Al Miftah',
    description: tagline,
    theme_color: themeColor,
    background_color: '#EEF2F7',
    display: 'standalone',
    display_override: ['standalone', 'minimal-ui'],
    prefer_related_applications: false,
    orientation: 'any',
    start_url: '/',
    scope: '/',
    icons: [
      {
        src: icon192.src,
        sizes: '192x192',
        type: icon192.type,
        purpose: 'any',
      },
      {
        src: icon512.src,
        sizes: '512x512',
        type: icon512.type,
        purpose: 'any',
      },
      {
        src: iconMaskable.src,
        sizes: '512x512',
        type: iconMaskable.type,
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
