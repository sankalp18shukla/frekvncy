"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function RefreshHold() {
  const router = useRouter();
  useEffect(() => {
    const refresh = () => {
      if (!document.hidden) router.refresh();
    };
    const timer = setInterval(refresh, 30000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [router]);
  return <button type="button" className="ul" onClick={() => router.refresh()}>Check payment status</button>;
}
