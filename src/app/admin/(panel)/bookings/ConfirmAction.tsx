"use client";

import { useId, useRef } from "react";
import { useFormStatus } from "react-dom";

export default function ConfirmAction({ label, description, danger }: {
  label: string; description: string; danger: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const { pending } = useFormStatus();
  return <>
    <button className={`b sm ${danger ? "danger" : "light"}`} type="button"
      disabled={pending} onClick={() => dialog.current?.showModal()}>{label}</button>
    <dialog ref={dialog} aria-labelledby={title} className="booking-confirm">
      <h2 id={title}>{label}?</h2>
      <p>{description}</p>
      <div className="row">
        <button type="button" className="b light" disabled={pending} onClick={() => dialog.current?.close()}>Go back</button>
        <button type="submit" className="b" disabled={pending}
          onClick={() => dialog.current?.close()}>{pending ? "Saving…" : label}</button>
      </div>
    </dialog>
  </>;
}
