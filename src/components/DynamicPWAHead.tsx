import { useEffect, useRef } from 'react';
import { usePlanner } from '../context/PlannerContext';
import { ThemePalette } from '../types/planner';
import { appendVersionParam } from '../utils/logoIconGenerator';

const PALETTE_THEME_HEX: Record<ThemePalette, string> = {
  emerald: '#047857',
  sapphire: '#1D4ED8',
  violet: '#6D28D9',
  amber: '#D97706',
  rose: '#BE123C',
};

function upsertLinkTag(rel: string, href: string, sizes?: string, type?: string) {
  const selector = sizes ? `link[rel="${rel}"][sizes="${sizes}"]` : `link[rel="${rel}"]`;
  let link = document.head.querySelector<HTMLLinkElement>(selector);
  if (!link) {
    link = document.createElement('link');
    link.rel = rel;
    if (sizes) link.sizes.value = sizes;
    document.head.appendChild(link);
  }
  if (type) {
    link.type = type;
  } else {
    link.removeAttribute('type');
  }
  if (link.getAttribute('href') !== href) {
    link.href = href;
  }
}

function upsertMetaTag(name: string, content: string) {
  let meta = document.head.querySelector<HTMLMetaElement>(`meta[name="${name}"]`);
  if (!meta) {
    meta = document.createElement('meta');
    meta.name = name;
    document.head.appendChild(meta);
  }
  if (meta.content !== content) {
    meta.content = content;
  }
}

export function DynamicPWAHead() {
  const { user, account, isAdmin, settings, publicBranding } = usePlanner();
  const initialVersionRef = useRef<number | null>(null);

  const isAuthorizedMember = Boolean(
    user && user.emailVerified && account && (isAdmin || account.approvalStatus === 'approved')
  );

  const activeName = (isAuthorizedMember ? settings.academyName : publicBranding.academyName) || 'Al Miftah Academy';
  const activePalette = isAuthorizedMember ? settings.themePalette : publicBranding.themePalette;
  const activeLogo192 = isAuthorizedMember
    ? settings.logo192Url || settings.logoUrl
    : publicBranding.logo192Url || publicBranding.logoUrl;
  const activeLogoVersion = isAuthorizedMember
    ? settings.logoVersion
    : publicBranding.logoVersion;

  useEffect(() => {
    const themeColor = isAuthorizedMember
      ? PALETTE_THEME_HEX[activePalette] ?? '#047857'
      : '#0B132B';
    const version = activeLogoVersion || 1;

    document.title = `${activeName} - Social Media Content Planner`;
    upsertMetaTag('theme-color', themeColor);
    upsertMetaTag('apple-mobile-web-app-title', activeName);

    const iconHref = activeLogo192
      ? appendVersionParam(activeLogo192, version)
      : `/pwa-192x192.png?v=${version}`;
    const appleTouchHref = activeLogo192
      ? appendVersionParam(activeLogo192, version)
      : `/apple-touch-icon.png?v=${version}`;
    const iconType = iconHref.startsWith('data:image/webp')
      ? 'image/webp'
      : iconHref.startsWith('data:image/jpeg')
      ? 'image/jpeg'
      : 'image/png';

    upsertLinkTag('icon', iconHref, '192x192', iconType);
    upsertLinkTag('shortcut icon', iconHref);
    upsertLinkTag('apple-touch-icon', appleTouchHref, '180x180');

    if (initialVersionRef.current === null) {
      initialVersionRef.current = version;
    } else if (initialVersionRef.current !== version) {
      upsertLinkTag('manifest', `/manifest.webmanifest?v=${encodeURIComponent(String(version))}`);
    }
  }, [activeName, activePalette, activeLogo192, activeLogoVersion]);

  return null;
}
