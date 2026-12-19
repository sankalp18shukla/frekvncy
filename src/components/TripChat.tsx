"use client";

import { useEffect, useState } from "react";
import { chat } from "@/lib/trip";

export default function TripChat() {
  const [covered, setCovered] = useState(true);

  useEffect(() => {
    // Keep the bottom corner clear while booking controls pass behind it.
    const nearby = new Set<Element>();
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) nearby.add(entry.target);
        else nearby.delete(entry.target);
      }
      setCovered(nearby.size > 0);
    }, { rootMargin: "0px 0px 24px 0px" });
    document.querySelectorAll(".trip-fare, .checkout").forEach(el => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <a className="trip-chat" data-covered={covered} href={chat} target="_blank"
       rel="noopener noreferrer" aria-label="Chat with FREKVNCY on WhatsApp">
      <svg aria-hidden="true" viewBox="0 0 32 32" width="30" height="30">
        <path d="M5.2 22.5a12.6 12.6 0 1 1 4.5 4.4L3.4 28.6Z"
          fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" />
        <path fill="currentColor" d="M10.3 9.6c.5-.6 1-.7 1.7-.7.6 0 .9.2 1.1.8l1.3 3.1c.2.5.1.8-.2 1.2l-1 1.2c-.2.2-.2.5 0 .8a11.6 11.6 0 0 0 5 4c.4.2.6.1.9-.2l1.4-1.7c.3-.4.6-.4 1.1-.2l3 1.4c.5.3.6.5.5 1.1-.2 2-2 3.2-3.9 3.2-2 0-5.8-1.6-8.6-4.5C9.4 15.7 8 12.2 10.3 9.6Z" />
      </svg>
    </a>
  );
}
