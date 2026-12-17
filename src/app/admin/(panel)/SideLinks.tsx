"use client";

import Icon from "./Icon";
import Link from "next/link";
import { usePathname } from "next/navigation";

const icons = ["overview", "guests", "date", "photos", "code"] as const;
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
    <nav aria-label="Admin">
      {LINKS.map((l,i) => {
        const on = l.href === "/admin" ? p === "/admin" : p.startsWith(l.href);
        return (
          <Link aria-current={on ? "page" : undefined} key={l.href} href={l.href} className={`nl${on ? " on" : ""}`}>
            <Icon name={icons[i]} /><span className="full-label">{l.label}</span>
            <span className="compact">{["Overview", "Bookings", "Events", "Photos", "Codes"][i]}</span>
          </Link>
        );
      })}
    </nav>
  );
}
