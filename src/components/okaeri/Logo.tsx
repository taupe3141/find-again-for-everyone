/** Temporary OKAERI app mark: a home roof over an "O" ring with a heart = "things come home". */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <rect width="64" height="64" rx="16" fill="var(--primary)" />
      <path d="M12 30 32 13l20 17" fill="none" stroke="var(--accent)" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="32" cy="39" r="13" fill="none" stroke="#fff" strokeWidth="5.5" />
      <path d="M32 45c-4.5-3-7-5.4-7-8a3.6 3.6 0 0 1 7-1.3 3.6 3.6 0 0 1 7 1.3c0 2.6-2.5 5-7 8Z" fill="var(--accent)" />
    </svg>
  );
}
