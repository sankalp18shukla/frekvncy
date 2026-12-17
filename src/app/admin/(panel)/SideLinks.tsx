"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/bookings", label: "Bookings" },
  { href: "/admin/events", label: "Events and passes" },
  { href: "/admin/photos", label: "Website photos" },
  { href: "/admin/coupons", label: "Codes and referrals" },
];

export default function SideLinks() {
  const p = usePathname();
  return (
    <nav style={{ display: "contents" }}>
      {LINKS.map((l) => {
        const on = l.href === "/admin" ? p === "/admin" : p.startsWith(l.href);
        return (
          <Link key={l.href} href={l.href} className={`nl${on ? " on" : ""}`}>
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
