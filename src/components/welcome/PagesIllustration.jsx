export default function PagesIllustration({ className }) {
  return (
    <svg
      viewBox="0 0 520 420"
      className={className}
      role="img"
      aria-label="Illustration of loose book pages drifting above an open book"
    >
      <defs>
        <linearGradient id="pi-violet" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#7C5CF0" />
          <stop offset="100%" stopColor="#3B8DF5" />
        </linearGradient>
        <linearGradient id="pi-pink" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#E57BE0" />
          <stop offset="100%" stopColor="#7C5CF0" />
        </linearGradient>
        <linearGradient id="pi-page" x1="0" y1="0" x2="0.2" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#F0EDFB" />
        </linearGradient>
        <linearGradient id="pi-page-soft" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#E9E4FA" stopOpacity="0.9" />
        </linearGradient>
        <filter id="pi-shadow" x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="0" dy="14" stdDeviation="16" floodColor="#5B3FD0" floodOpacity="0.16" />
        </filter>
      </defs>

      <circle cx="262" cy="196" r="148" fill="url(#pi-violet)" opacity="0.10" />
      <circle cx="392" cy="118" r="60" fill="url(#pi-pink)" opacity="0.14" />
      <circle cx="126" cy="286" r="46" fill="url(#pi-violet)" opacity="0.12" />

      <path
        d="M78 236c48-92 140-150 232-140 62 7 106 40 130 84"
        fill="none"
        stroke="#7C5CF0"
        strokeOpacity="0.28"
        strokeWidth="2"
        strokeDasharray="7 10"
        strokeLinecap="round"
      />

      <g filter="url(#pi-shadow)">
        <g transform="translate(96 118) rotate(-13)">
          <rect width="118" height="152" rx="12" fill="url(#pi-page)" stroke="#E9E7F2" />
          <rect x="16" y="24" width="58" height="9" rx="4.5" fill="url(#pi-violet)" opacity="0.92" />
          <rect x="16" y="46" width="86" height="6" rx="3" fill="#C9C4E4" />
          <rect x="16" y="62" width="72" height="6" rx="3" fill="#D6D2EA" />
          <rect x="16" y="78" width="82" height="6" rx="3" fill="#D6D2EA" />
          <rect x="16" y="94" width="64" height="6" rx="3" fill="#D6D2EA" />
          <rect x="16" y="116" width="40" height="6" rx="3" fill="url(#pi-pink)" opacity="0.7" />
        </g>

        <g transform="translate(212 74) rotate(6)">
          <rect width="126" height="162" rx="12" fill="url(#pi-page)" stroke="#E9E7F2" />
          <rect x="18" y="26" width="66" height="10" rx="5" fill="url(#pi-pink)" opacity="0.9" />
          <rect x="18" y="50" width="90" height="6" rx="3" fill="#C9C4E4" />
          <rect x="18" y="66" width="80" height="6" rx="3" fill="#D6D2EA" />
          <rect x="18" y="82" width="88" height="6" rx="3" fill="#D6D2EA" />
          <rect x="18" y="98" width="56" height="6" rx="3" fill="#D6D2EA" />
          <rect x="18" y="120" width="72" height="6" rx="3" fill="#D6D2EA" />
          <rect x="18" y="136" width="44" height="6" rx="3" fill="url(#pi-violet)" opacity="0.6" />
        </g>

        <g transform="translate(318 148) rotate(17)">
          <rect width="104" height="134" rx="12" fill="url(#pi-page-soft)" stroke="#E9E7F2" />
          <rect x="15" y="22" width="50" height="8" rx="4" fill="url(#pi-violet)" opacity="0.8" />
          <rect x="15" y="42" width="74" height="5" rx="2.5" fill="#CFC9E7" />
          <rect x="15" y="56" width="66" height="5" rx="2.5" fill="#D8D3EC" />
          <rect x="15" y="70" width="70" height="5" rx="2.5" fill="#D8D3EC" />
          <rect x="15" y="92" width="36" height="5" rx="2.5" fill="url(#pi-pink)" opacity="0.6" />
        </g>
      </g>

      <g filter="url(#pi-shadow)">
        <path d="M168 330c26-18 56-18 82 0 26-18 56-18 82 0v20c-26-16-56-16-82 2-26-18-56-18-82-2z" fill="#FFFFFF" stroke="#E9E7F2" />
        <path d="M168 330c26-18 56-18 82 0v22c-26-18-56-18-82 0z" fill="url(#pi-page)" />
        <path d="M250 330c26-18 56-18 82 0v22c-26-18-56-18-82 0z" fill="#F5F2FD" />
        <path d="M250 330v22" stroke="#7C5CF0" strokeOpacity="0.25" strokeWidth="1.5" />
      </g>

      <g fill="#7C5CF0" opacity="0.5">
        <circle cx="432" cy="264" r="4" />
        <circle cx="86" cy="120" r="3" />
        <circle cx="356" cy="330" r="3" />
      </g>
      <g fill="#E57BE0" opacity="0.6">
        <circle cx="140" cy="72" r="4" />
        <circle cx="452" cy="196" r="3" />
      </g>
    </svg>
  );
}