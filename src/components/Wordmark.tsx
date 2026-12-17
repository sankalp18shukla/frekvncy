/**
 * FREKVNCY wordmark, redrawn as clean vector geometry (cap height 100, stroke 15).
 * Fill follows `currentColor` unless `foil` is set, which paints it in polished silver.
 */
export default function Wordmark({ className = "", foil = false, title = "FREKVNCY" }: { className?: string; foil?: boolean; title?: string }) {
  const paint = foil ? "url(#wm-foil)" : "currentColor";
  return (
    <svg className={`wordmark${foil ? " foil" : ""} ${className}`} viewBox="-2 -2 1108 104" role="img" aria-label={title} xmlns="http://www.w3.org/2000/svg">
      {foil && (
        <defs>
          <linearGradient id="wm-foil" x1="0" y1="0" x2="0" y2="100" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#8b919a" />
            <stop offset="0.16" stopColor="#f5f7fa" />
            <stop offset="0.38" stopColor="#c7cbd0" />
            <stop offset="0.52" stopColor="#777d87" />
            <stop offset="0.58" stopColor="#a4aab3" />
            <stop offset="0.78" stopColor="#e7eaed" />
            <stop offset="1" stopColor="#999fa7" />
          </linearGradient>
          <linearGradient id="wm-shine" x1="0" y1="0" x2="1" y2="0.32">
            <stop offset="0" stopColor="#fff" stopOpacity="0" />
            <stop offset="0.5" stopColor="#fff" stopOpacity="0.95" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <mask id="wm-mask">
            <g fill="#fff"><path transform="translate(0 0)" d="M0 0 L15 0 L15 100 L0 100 Z" /><path transform="translate(0 0)" d="M0 0 L104 0 L95 15 L0 15 Z" /><path transform="translate(0 0)" d="M15 42.5 L88 42.5 L79 57.5 L15 57.5 Z" /><path transform="translate(134 0)" d="M52 57.5 L73 57.5 L108 100 L87 100 Z" /><path transform="translate(272 0)" d="M8 0 L104 0 L104 15 L0 15 Z" /><path transform="translate(272 0)" d="M8 42.5 L92 42.5 L92 57.5 L0 57.5 Z" /><path transform="translate(272 0)" d="M8 85 L104 85 L104 100 L0 100 Z" /><path transform="translate(406 0)" d="M0 0 L15 0 L15 100 L0 100 Z" /><path transform="translate(406 0)" d="M15 42 L80 0 L104 0 L15 58 Z" /><path transform="translate(406 0)" d="M38 42 L104 100 L80 100 L24 50 Z" /><path transform="translate(540 0)" d="M0 0 L19 0 L66 80 L113 0 L132 0 L74 100 L58 100 Z" /><path transform="translate(702 0)" d="M0 0 L15 0 L15 100 L0 100 Z" /><path transform="translate(702 0)" d="M97 0 L112 0 L112 100 L97 100 Z" /><path transform="translate(702 0)" d="M0 0 L20 0 L112 84 L112 100 L92 100 L0 16 Z" /><path transform="translate(976 0)" d="M0 0 L21 0 L64 40 L107 0 L128 0 L71.5 52 L56.5 52 Z" /><path transform="translate(976 0)" d="M56.5 46 L71.5 46 L71.5 100 L56.5 100 Z" /></g>
            <g fill="none" stroke="#fff" strokeWidth={15} strokeLinejoin="round"><path transform="translate(134 0)" d="M7.5 100 V24 Q7.5 7.5 24 7.5 H80 Q100.5 7.5 100.5 28 Q100.5 50 80 50 H15" /><path transform="translate(844 0)" d="M102 7.5 H28 Q7.5 7.5 7.5 28 V72 Q7.5 92.5 28 92.5 H102" /></g>
          </mask>
        </defs>
      )}
      <g fill={paint}><path transform="translate(0 0)" d="M0 0 L15 0 L15 100 L0 100 Z" /><path transform="translate(0 0)" d="M0 0 L104 0 L95 15 L0 15 Z" /><path transform="translate(0 0)" d="M15 42.5 L88 42.5 L79 57.5 L15 57.5 Z" /><path transform="translate(134 0)" d="M52 57.5 L73 57.5 L108 100 L87 100 Z" /><path transform="translate(272 0)" d="M8 0 L104 0 L104 15 L0 15 Z" /><path transform="translate(272 0)" d="M8 42.5 L92 42.5 L92 57.5 L0 57.5 Z" /><path transform="translate(272 0)" d="M8 85 L104 85 L104 100 L0 100 Z" /><path transform="translate(406 0)" d="M0 0 L15 0 L15 100 L0 100 Z" /><path transform="translate(406 0)" d="M15 42 L80 0 L104 0 L15 58 Z" /><path transform="translate(406 0)" d="M38 42 L104 100 L80 100 L24 50 Z" /><path transform="translate(540 0)" d="M0 0 L19 0 L66 80 L113 0 L132 0 L74 100 L58 100 Z" /><path transform="translate(702 0)" d="M0 0 L15 0 L15 100 L0 100 Z" /><path transform="translate(702 0)" d="M97 0 L112 0 L112 100 L97 100 Z" /><path transform="translate(702 0)" d="M0 0 L20 0 L112 84 L112 100 L92 100 L0 16 Z" /><path transform="translate(976 0)" d="M0 0 L21 0 L64 40 L107 0 L128 0 L71.5 52 L56.5 52 Z" /><path transform="translate(976 0)" d="M56.5 46 L71.5 46 L71.5 100 L56.5 100 Z" /></g>
      <g fill="none" stroke={paint} strokeWidth={15} strokeLinejoin="round"><path transform="translate(134 0)" d="M7.5 100 V24 Q7.5 7.5 24 7.5 H80 Q100.5 7.5 100.5 28 Q100.5 50 80 50 H15" /><path transform="translate(844 0)" d="M102 7.5 H28 Q7.5 7.5 7.5 28 V72 Q7.5 92.5 28 92.5 H102" /></g>
      {foil && (
        <g mask="url(#wm-mask)">
          <rect className="wm-shine" x="-400" y="-2" width="300" height="104" fill="url(#wm-shine)" />
        </g>
      )}
    </svg>
  );
}
