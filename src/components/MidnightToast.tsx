"use client";

import ToastFireworks from "./ToastFireworks";
import { useRef, useState } from "react";
import { useScrollProgress } from "./useScrollProgress";

function ease(x: number) {
  const t = Math.max(0, Math.min(1, x));
  return t * t * (3 - 2 * t);
}

export default function MidnightToast({image}:{image:string}) {
  const ref = useRef<HTMLElement>(null);
  const [active, setActive] = useState(false);
  useScrollProgress(ref, "pin", p => {
    const style = ref.current!.style;
    // Keep the toast travel fixed as the celebration hold grows.
    const toast = Math.min(1, p * ref.current!.offsetHeight / (1.8 * window.innerHeight));
    const approach = .52 + .48 * ease(toast / .42);
    const retreat = ease((toast - .46) / .37);
    style.setProperty("--reach", String(approach - retreat));
    if (toast >= .59) setActive(true);
    else if (toast < .53) setActive(false);
    style.setProperty("--clink", String(ease((toast - .39) / .04) - ease((toast - .44) / .09)));
  });
  return (
    <section className="midnight-toast" ref={ref}>
      <div className="toast-stage">
        <div style={{backgroundImage:`url("${image}")`}} className="toast-glass left" aria-hidden="true" />
        <div style={{backgroundImage:`url("${image}")`}} className="toast-glass right" aria-hidden="true" />
        <div className="toast-flash" aria-hidden="true" />
        <ToastFireworks active={active} />
        <div className="toast-wish" data-active={active}>
          <h2><em>Happy</em>{" "}<em>New</em>{" "}<em>Year</em></h2>
          <strong>2027</strong>
          <span>Midnight in Bhimtal</span>
        </div>
      </div>
    </section>
  );
}
