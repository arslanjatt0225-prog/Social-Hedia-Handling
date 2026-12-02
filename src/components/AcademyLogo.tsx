import { useEffect, useState } from 'react';
import { LogoShape } from '../types/planner';
import { appendVersionParam } from '../utils/logoIconGenerator';

interface AcademyLogoProps {
  logoUrl?: string;
  logoVersion?: number;
  logoShape?: LogoShape;
  academyName?: string;
  className?: string;
}

export function AcademyLogo({
  logoUrl,
  logoVersion,
  logoShape = 'circle',
  academyName = 'Al Miftah Academy',
  className = 'w-9 h-9',
}: AcademyLogoProps) {
  const [imageError, setImageError] = useState(false);
  const versionedUrl = appendVersionParam(logoUrl || '', logoVersion);

  useEffect(() => {
    setImageError(false);
  }, [versionedUrl]);

  const shapeClass = logoShape === 'circle' ? 'rounded-full' : 'rounded-xl';

  if (versionedUrl && !imageError) {
    return (
      <div
        className={`${className} ${shapeClass} overflow-hidden border border-slate-200 bg-white shadow-xs shrink-0`}
      >
        <img
          src={versionedUrl}
          alt={`${academyName} logo`}
          referrerPolicy="no-referrer"
          onError={() => setImageError(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${className} ${shapeClass} shrink-0 shadow-xs`}
      aria-label={`${academyName} default logo`}
    >
      <defs>
        <linearGradient id="almiftah-crest-bg" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#047857" />
          <stop offset="100%" stopColor="#0F766E" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx={logoShape === 'circle' ? '20' : '10'} fill="url(#almiftah-crest-bg)" />
      <path
        d="M20 7.5C14.2 7.5 9.5 12.2 9.5 18V31H13.8V18.4C13.8 14.95 16.58 12.2 20 12.2C23.42 12.2 26.2 14.95 26.2 18.4V31H30.5V18C30.5 12.2 25.8 7.5 20 7.5Z"
        fill="#ECFDF5"
      />
      <circle cx="20" cy="18.5" r="3" fill="#F59E0B" />
      <path d="M18.75 21H21.25V31H18.75V21Z" fill="#F59E0B" />
    </svg>
  );
}
