import { useId } from "react";
import { cn } from "@/lib/utils";

// One logo mark per workspace app: a brand gradient tile with the app's own
// glyph, so every surface that lists the apps shows the same live logo.
const MARKS = {
  documents: {
    from: "hsl(222 90% 62%)",
    to: "hsl(228 80% 48%)",
    glyph: (
      <>
        <rect x="9.5" y="6.5" width="13" height="19" rx="2.6" fill="#fff" />
        <rect x="12.5" y="10.5" width="7" height="1.7" rx="0.85" fill="hsl(228 62% 58%)" />
        <rect x="12.5" y="14" width="7" height="1.7" rx="0.85" fill="hsl(228 62% 70%)" />
        <rect x="12.5" y="17.5" width="4.5" height="1.7" rx="0.85" fill="hsl(228 62% 80%)" />
      </>
    ),
  },
  sheets: {
    from: "hsl(150 60% 44%)",
    to: "hsl(160 74% 30%)",
    glyph: (
      <>
        <rect x="7.5" y="8" width="17" height="16" rx="2.6" fill="#fff" />
        <path
          d="M7.5 13h17M7.5 18h17M13 8v16M19 8v16"
          stroke="hsl(158 52% 62%)"
          strokeWidth="1.3"
        />
      </>
    ),
  },
  slides: {
    from: "hsl(24 92% 60%)",
    to: "hsl(12 82% 47%)",
    glyph: (
      <>
        <rect x="6.5" y="8" width="19" height="13" rx="2.4" fill="#fff" />
        <path d="M13 21.5h6M16 21v1.5" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
        <rect x="10" y="11.5" width="7" height="1.6" rx="0.8" fill="hsl(18 84% 68%)" />
        <rect x="10" y="15" width="11" height="1.6" rx="0.8" fill="hsl(18 84% 82%)" />
      </>
    ),
  },
  forms: {
    from: "hsl(268 76% 64%)",
    to: "hsl(255 66% 48%)",
    glyph: (
      <>
        <rect x="8" y="6.5" width="16" height="19" rx="2.6" fill="#fff" />
        <path
          d="M11 12.5l1.4 1.4L15 11.3M11 18.5l1.4 1.4L15 17.3"
          stroke="hsl(258 62% 56%)"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        <path d="M17 12.6h4M17 18.6h4" stroke="hsl(258 62% 74%)" strokeWidth="1.6" strokeLinecap="round" />
      </>
    ),
  },
  design: {
    from: "hsl(330 78% 64%)",
    to: "hsl(292 64% 46%)",
    glyph: (
      <>
        <path
          d="M16 7.5c4.7 0 8.5 3.3 8.5 7.4 0 2.6-2 4.1-4.3 4.1h-1.6c-1 0-1.7.8-1.7 1.8 0 1.6-1.2 2.7-2.7 2.7-4.2 0-7.7-3.6-7.7-8S11.3 7.5 16 7.5z"
          fill="#fff"
        />
        <circle cx="12.6" cy="13" r="1.5" fill="hsl(310 70% 62%)" />
        <circle cx="17.2" cy="11.6" r="1.5" fill="hsl(330 78% 70%)" />
        <circle cx="20.4" cy="14.6" r="1.5" fill="hsl(292 60% 62%)" />
      </>
    ),
  },
  storage: {
    from: "hsl(214 62% 54%)",
    to: "hsl(224 56% 34%)",
    glyph: (
      <path
        d="M7 11.2c0-1 .8-1.8 1.8-1.8h4.1l2 2.2h8.3c1 0 1.8.8 1.8 1.8v8.4c0 1-.8 1.8-1.8 1.8H8.8c-1 0-1.8-.8-1.8-1.8z"
        fill="#fff"
      />
    ),
  },
  convert: {
    from: "hsl(188 78% 46%)",
    to: "hsl(198 84% 32%)",
    glyph: (
      <path
        d="M10 12.5h9.5l-2.4-2.4M22 19.5H12.5l2.4 2.4"
        stroke="#fff"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    ),
  },
  meet: {
    from: "hsl(258 82% 64%)",
    to: "hsl(224 85% 50%)",
    glyph: (
      <>
        <rect x="6.5" y="9.5" width="14.5" height="13" rx="3.4" fill="#fff" />
        <path d="M22 14.6l4.2-2.4v7.6L22 17.4z" fill="#fff" />
        <circle cx="13.8" cy="16" r="2.2" fill="hsl(240 70% 58%)" />
      </>
    ),
  },
  email: {
    from: "hsl(210 88% 56%)",
    to: "hsl(232 76% 44%)",
    glyph: (
      <>
        <rect x="6.5" y="9.5" width="19" height="13" rx="2.6" fill="#fff" />
        <path
          d="M8.2 11.6l7.8 5.5 7.8-5.5"
          stroke="hsl(220 78% 56%)"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </>
    ),
  },
  calendar: {
    from: "hsl(174 66% 44%)",
    to: "hsl(188 82% 30%)",
    glyph: (
      <>
        <rect x="7.5" y="8.5" width="17" height="16" rx="2.6" fill="#fff" />
        <path d="M7.5 13h17" stroke="hsl(180 60% 58%)" strokeWidth="1.6" />
        <path d="M12 6.6v3M20 6.6v3" stroke="#fff" strokeWidth="1.9" strokeLinecap="round" />
        <circle cx="12.6" cy="17.2" r="1.2" fill="hsl(180 60% 52%)" />
        <circle cx="16.6" cy="17.2" r="1.2" fill="hsl(180 60% 68%)" />
        <circle cx="20.6" cy="17.2" r="1.2" fill="hsl(180 60% 80%)" />
      </>
    ),
  },
  sign: {
    from: "hsl(352 74% 58%)",
    to: "hsl(342 66% 44%)",
    glyph: (
      <>
        <path
          d="M9.5 21.5c1.8-1.2 2.7-2.6 3.4-5 .6-2 1.2-4.3 2.3-6.2.7-1.2 1.8-2 2.7-1.4.9.6.4 2-.2 3.2-.9 1.8-2.2 3.6-3 5.4-.5 1.1-.6 2 .2 2.3 1 .4 2-.8 3.1-.6.9.2.8 1.3 1.9 1.5"
          stroke="#fff"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        <path d="M9 24h14" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" opacity="0.7" />
      </>
    ),
  },
};

export const APP_LOGO_KEYS = Object.keys(MARKS);

export default function AppLogo({ app, size = 40, className }) {
  const mark = MARKS[app] || MARKS.documents;
  // A list holds several of the same mark, so each instance gets its own id
  // rather than repeating one gradient id across the page.
  const gradientId = `app-logo-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      className={cn("shrink-0", className)}
      role="presentation"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={mark.from} />
          <stop offset="100%" stopColor={mark.to} />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill={`url(#${gradientId})`} />
      {mark.glyph}
    </svg>
  );
}
