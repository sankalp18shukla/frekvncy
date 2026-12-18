"use client";

import { useEffect } from "react";

export default function PaymentWindow({ until, children }: { until: string; children: React.ReactNode }) {
  useEffect(() => {
    const end = Date.parse(until);
    const refresh = () => { if (Date.now() >= end) window.location.reload(); };
    const timer = setTimeout(refresh, Math.max(1000, end - Date.now() + 500));
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [until]);
  return children;
}
