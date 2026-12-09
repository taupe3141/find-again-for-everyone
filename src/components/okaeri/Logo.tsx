/** Temporary OKAERI app mark: a home roof over an "O" ring with a heart = "things come home". */
/** Official OKAERI app mark: compass badge and circling arrow return. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 128 128" className={className} role="img" aria-label="OKAERI">
      <defs>
        <linearGradient id="okaeri-logo-ar" x1="16" y1="90" x2="84" y2="86" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#7DB35A" />
          <stop offset="1" stopColor="#F58A33" />
        </linearGradient>
      </defs>
      <circle cx="64" cy="64" r="46" fill="#8FADE3" />
      <circle cx="64" cy="64" r="37" fill="none" stroke="#B3CCE0" strokeWidth="3" />
      <polygon
        points="64.0,16.0 78.0,39.8 105.6,40.0 92.0,64.0 105.6,88.0 78.0,88.2 64.0,112.0 50.0,88.2 22.4,88.0 36.0,64.0 22.4,40.0 50.0,39.8"
        fill="#FDE08A"
        stroke="#FDE08A"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <g stroke="#F9B24A" strokeWidth="2.4" strokeLinecap="round" opacity=".9">
        <line x1="64" y1="64" x2="64.0" y2="30.0" />
        <line x1="64" y1="64" x2="93.4" y2="47.0" />
        <line x1="64" y1="64" x2="93.4" y2="81.0" />
        <line x1="64" y1="64" x2="64.0" y2="98.0" />
        <line x1="64" y1="64" x2="34.6" y2="81.0" />
        <line x1="64" y1="64" x2="34.6" y2="47.0" />
      </g>
      <g fill="#FCC95A">
        <circle cx="64.0" cy="16.0" r="5.2" />
        <circle cx="105.6" cy="40.0" r="5.2" />
        <circle cx="105.6" cy="88.0" r="5.2" />
        <circle cx="64.0" cy="112.0" r="5.2" />
        <circle cx="22.4" cy="88.0" r="5.2" />
        <circle cx="22.4" cy="40.0" r="5.2" />
      </g>
      <g fill="none" strokeLinecap="round" strokeWidth="5">
        <path d="M99 31C114 32 120 45 117 57C113 72 98 80 86 87" stroke="#7DB35A" />
        <path d="M16 72C8 98 28 104 50 98C64 94 74 90 82 86" stroke="url(#okaeri-logo-ar)" />
      </g>
      <path
        d="M85.5 85.5L75.5 81.5L81 95Z"
        fill="#F58A33"
        stroke="#F58A33"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
}