import type { ReactNode } from "react";

/**
 * Rolling label for every pill button (`.btn`).
 * Three copies of the label: an invisible sizer that sets the button's size, the visible label,
 * and a ghost waiting below. On hover the visible label rolls up and out while the ghost rolls in.
 * Only the visible label is read by screen readers.
 */
export default function Roll({ children, arrow = true }: { children: ReactNode; arrow?: boolean }) {
  return (
    <>
      <span className="cta-label">
        <span className="cta-sizer" aria-hidden="true">
          {children}
        </span>
        <span className="cta-visible">{children}</span>
        <span className="cta-ghost" aria-hidden="true">
          {children}
        </span>
      </span>
      {arrow && (
        <svg className="cta-arrow" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
          <path d="M2 8h11M9 3.5 13.5 8 9 12.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </>
  );
}
