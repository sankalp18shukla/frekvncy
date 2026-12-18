"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/bookings", label: "Bookings" },
  { href: "/admin/events", label: "Events and passes", compact: "Events" },
  { href: "/admin/photos", label: "Website photos", compact: "Photos" },
  { href: "/admin/coupons", label: "Codes and referrals", compact: "Codes" },
  { href: "/admin/qr-verification", label: "QR verification", compact: "Scan QR" },
];

export default function SideLinks() {
  const p = usePathname();
  return (
    <nav aria-label="Admin">
      {LINKS.map((l) => {
        const on = l.href === "/admin" ? p === "/admin" : p.startsWith(l.href);
        return (
          <Link aria-current={on ? "page" : undefined} key={l.href} href={l.href} className={`nl${on ? " on" : ""}`}>
            <span className="full-label">{l.label}</span>
            <span className="compact">{l.compact ?? l.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
