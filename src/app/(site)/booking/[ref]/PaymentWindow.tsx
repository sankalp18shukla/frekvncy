"use client";

import { useEffect, useState } from "react";

export default function PaymentWindow({ until, children, proofOnly, expired }: { until: string; children: React.ReactNode; proofOnly:boolean; expired:boolean }) {
  const [ended,setEnded] = useState(expired);
  useEffect(() => {
    const end = Date.parse(until);
    const refresh = () => { if (Date.now() >= end) { if (proofOnly) setEnded(true); else window.location.reload(); } };
    const timer = setTimeout(refresh, Math.max(1000, end - Date.now() + 500));
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [until, proofOnly]);
  if (ended) return <p>Your hold ended. If you already paid, submit your receipt details below. Do not pay again. Otherwise, return to the event to check availability.</p>;
  return children;
}
