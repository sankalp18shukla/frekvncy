"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/bookings", label: "Bookings" },
  { href: "/admin/qr-verification", label: "QR verification" },
  { href: "/admin/events", label: "Events and passes" },
  { href: "/admin/photos", label: "Website photos" },
  { href: "/admin/coupons", label: "Codes and referrals" },
];

export default function SideLinks() {
  const p = usePathname();
  return (
    <nav aria-label="Admin">
      {LINKS.map((l,i) => {
        const on = l.href === "/admin" ? p === "/admin" : p.startsWith(l.href);
        return (
          <Link aria-current={on ? "page" : undefined} key={l.href} href={l.href} className={`nl${on ? " on" : ""}`}>
            <span className="full-label">{l.label}</span>
            <span className="compact">{["Overview", "Bookings", "Scan QR", "Events", "Photos", "Codes"][i]}</span>
          </Link>
        );
      })}
    </nav>
  );
}
