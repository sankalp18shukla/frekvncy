"use client";

import { useEffect, useState } from "react";
import Icon from "../Icon";

export default function GuestContact({ phone, number, profile }: {
  phone: string;
  number: string;
  profile: string;
}) {
  const [feedback, setFeedback] = useState("");
  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(""), 2500);
    return () => clearTimeout(timer);
  }, [feedback]);

  async function copyPhone() {
    try {
      await navigator.clipboard.writeText(phone);
      setFeedback("Copied");
    } catch {
      setFeedback("Copy manually");
    }
  }

  if (!phone && !profile) return null;
  return (
    <div className="guest-contact">
      {number && <a className="b sm chat" href={`https://wa.me/${number}`} target="_blank" rel="noopener noreferrer">
        <Icon name="chat" /> WhatsApp
      </a>}
      {phone && <button className="b light sm" type="button" onClick={copyPhone} aria-live="polite">
        <Icon name="copy" /> {feedback || "Copy number"}
      </button>}
      {profile && <a className="b light sm" href={profile} target="_blank" rel="noopener noreferrer">
        <Icon name="arrow" /> Social profile
      </a>}
      {feedback === "Copy manually" && <input readOnly aria-label="Phone number" value={phone} autoFocus onFocus={e => e.target.select()} />}
    </div>
  );
}
