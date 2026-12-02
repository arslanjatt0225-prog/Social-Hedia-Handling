export function AcademyLogo({ className = 'w-9 h-9' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="40" height="40" rx="10" fill="#064E3B" />
      <path
        d="M20 7C13.9249 7 9 11.9249 9 18V31H13.5V18.5C13.5 14.9101 16.4101 12 20 12C23.5899 12 26.5 14.9101 26.5 18.5V31H31V18C31 11.9249 26.0751 7 20 7Z"
        fill="#ECFDF5"
      />
      <circle cx="20" cy="18.5" r="3" fill="#D97706" />
      <path d="M18.75 21H21.25V31H18.75V21Z" fill="#D97706" />
    </svg>
  );
}
