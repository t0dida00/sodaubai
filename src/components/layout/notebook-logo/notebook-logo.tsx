import { useId } from "react";

/**
 * Sổ Đầu Bài logo: the cover of a Vietnamese class logbook ("sổ ghi đầu bài") — pale paper, navy double frame, the
 * title in bold serif, the "Lớp" line, dotted fill-in lines and the school-year line — on a transparent background,
 * with a couple of pages showing behind. The same drawing is the favicon in app/icon.svg: change both together.
 */
export function NotebookLogo({ className = "size-10" }: { className?: string }) {
  // Gradient ids must be unique per instance: the logo can appear more than once on a page
  const id = useId();

  return (
    <svg
      aria-hidden
      viewBox="0 0 40 40"
      className={`shrink-0 drop-shadow-[0_1.5px_2px_rgba(15,23,42,0.18)] ${className}`}
    >
      <defs>
        <linearGradient id={`${id}paper`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f7f8fb" />
          <stop offset="1" stopColor="#e2e6ee" />
        </linearGradient>
      </defs>

      {/* Pages behind the cover */}
      <rect x="7.3" y="1.9" width="27.4" height="37.4" rx="1.2" fill="#c9cfda" />
      <rect x="6.6" y="1.3" width="27.4" height="37.4" rx="1.2" fill="#dde1e8" />
      {/* Cover */}
      <rect x="5.6" y="0.6" width="27.4" height="37.4" rx="1.2" fill={`url(#${id}paper)`} stroke="#c3c9d4" strokeWidth="0.3" />

      <g fill="none" stroke="#1f2a6b" strokeLinecap="round">
        {/* Double frame */}
        <rect x="7.8" y="2.8" width="23" height="33" strokeWidth="0.9" strokeLinecap="butt" />
        <rect x="8.75" y="3.75" width="21.1" height="31.1" strokeWidth="0.3" strokeLinecap="butt" />
        {/* "Sở Giáo dục và Đào tạo" */}
        <path d="M14.8 6.6h9" strokeWidth="0.55" strokeOpacity="0.75" />
        {/* "Lớp: ……" */}
        <path d="M15.4 19.2h2.4" strokeWidth="0.95" />
        <path d="M18.8 19.6h4.8" strokeWidth="0.4" strokeDasharray="0.3 0.55" />
        {/* School / district / province fill-in lines */}
        <path d="M11.3 23.8h3.4M11.3 26.2h4.6M11.3 28.6h3" strokeWidth="0.55" strokeOpacity="0.85" />
        <path d="M15.4 24.1h12.4M16.6 26.5h11.2M15 28.9h12.8" strokeWidth="0.35" strokeDasharray="0.3 0.55" strokeOpacity="0.8" />
        {/* "Năm học 20… – 20…" */}
        <path d="M15.6 32.6h7.4" strokeWidth="0.55" strokeOpacity="0.8" />
      </g>

      <text
        x="19.3"
        y="15.6"
        textAnchor="middle"
        fontFamily="var(--font-serif-vn), Georgia, 'Times New Roman', serif"
        fontWeight="700"
        fontSize="3.6"
        textLength="17.6"
        lengthAdjust="spacingAndGlyphs"
        fill="#1f2a6b"
      >
        SỔ ĐẦU BÀI
      </text>
    </svg>
  );
}
