import Link from "next/link";
import { scannerAccess } from "@/lib/scanner-auth";
import { lock } from "./actions";
import Pin from "./Pin";
import "./scanner.css";
import { guestList } from "@/lib/door";
import { dateRange } from "@/lib/format";
import { isUpcoming, listEvents } from "@/lib/events";
import Scanner from "./Scanner";

export const metadata = { title: "QR verification" };

export default async function QRVerification() {
  const allowed = await scannerAccess();
  return <main className="door">
    <header>
      <img src="/brand/logo-word.png" alt="FREKVNCY" />
      {allowed && <form action={lock}><button>Lock</button></form>}
    </header>
    <Link className="door-back" href="/admin">
      <span aria-hidden="true">←</span> Back to admin
    </Link>
    {allowed ? <Roster /> : <Pin />}
  </main>;
}

async function Roster() {
  const events = (await listEvents()).filter(e => e.ticketing);
  const first = events.filter(isUpcoming).reverse()[0] ?? events[0];
  if (!first) return <p>No ticketed events available.</p>;
  const options = events.map(e => ({ id: e.id, title: e.title, dates: dateRange(e.starts_on, e.ends_on) }));
  return <Scanner events={options} initialEvent={first.id} initialGuests={await guestList(first.id)} />;
}
