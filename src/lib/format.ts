export const inr = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "30 Dec 2026" */
export function longDate(d: string): string {
  const [y, m, day] = d.split("-").map(Number);
  return `${day} ${MONTHS[m - 1]} ${y}`;
}

/** "30 Dec – 1 Jan 2027" or "21 Nov 2026" */
export function dateRange(start: string, end?: string | null): string {
  if (!end || end === start) return longDate(start);
  const [y1, m1, d1] = start.split("-").map(Number);
  const [y2, m2, d2] = end.split("-").map(Number);
  if (y1 === y2 && m1 === m2) return `${d1}–${d2} ${MONTHS[m1 - 1]} ${y1}`;
  if (y1 === y2) return `${d1} ${MONTHS[m1 - 1]} – ${d2} ${MONTHS[m2 - 1]} ${y1}`;
  return `${d1} ${MONTHS[m1 - 1]} ${y1} – ${d2} ${MONTHS[m2 - 1]} ${y2}`;
}

/** Dial frequency for an event: its day and month, like a station. "30.12" */
export function frequency(d: string): string {
  const [, m, day] = d.split("-");
  return `${day}.${m}`;
}

export function dateTime(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  return d.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
}

export const site = {
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL || "frekvncy@gmail.com",
  instagram: process.env.NEXT_PUBLIC_INSTAGRAM_URL || "https://www.instagram.com/frekvncy/",
  whatsapp: process.env.NEXT_PUBLIC_WHATSAPP || "+91 63970 56448",
};
