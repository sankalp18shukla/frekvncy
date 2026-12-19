import { inr, site } from "./format";

import { advancePerGuest } from "./upi";

const digits = site.whatsapp.replace(/[ +()-]/g, "");
export const contact = /^(91)?[6-9][0-9]{9}$/.test(digits) ? digits : "";
export const chat = contact ? `https://wa.me/${contact.length === 10 ? "91" : ""}${contact}?text=${encodeURIComponent("Hi FREKVNCY! I have a question about One for the Road (30 Dec–1 Jan).")}` : "";
export const itinerary = [
  "We leave Lucknow on the night of 30 December in a Force Urbania. Mugdha plays a live set on the climb into the hills. We reach Bhimtal in the morning.",
  "Spend the day exploring Bhimtal. At night we gather for a bonfire under the pines at Chaaya Neer Villa, with music and a countdown to midnight.",
  "Take the morning slowly by the lake. We check out and leave Bhimtal around noon on 1 January, reaching Lucknow that night.",
];
export const transport = "We travel by Force Urbania. We leave Lucknow on 30 December at night and depart Bhimtal around noon on 1 January. We’ll share the exact pickup point on WhatsApp.";


export const enquiry = chat || site.instagram;
export const channel = chat ? "WhatsApp" : "Instagram";

export function bookingInfo(tiers: {sort: number; quantity: number; price: number}[], allowAdvance: boolean) {
  const early = tiers.find(t => t.sort === 0);
  const earlyPrice = early?.price ?? 6999;
  const standard = tiers.find(t => t.sort === 1)?.price ?? 7999;
  const prices = `The first ${early?.quantity ?? 5} passes are Early Bird at ${inr(earlyPrice)} each. Standard passes are ${inr(standard)} each. Both cover the same trip.`;
  const advance = allowAdvance
    ? `Pay ${inr(advancePerGuest)} per guest now or pay in full. If you choose the advance, pay the balance on 26–27 December. Before discounts, that’s ${inr(earlyPrice - advancePerGuest)} for Early Bird or ${inr(standard - advancePerGuest)} for Standard.`
    : "Full payment is due at checkout.";
  const answers = new Map([
    ["What's the difference between early bird and standard?", prices],
    ["Can I use a friend's code?", "Enter your code at checkout. Some codes have usage limits. The minimum price after discounts is ₹6,999 per guest."],
    ["Is transport included?", "Yes, your pass includes the round trip. " + transport],
    ["How is my place confirmed?", "Pay by UPI and submit your payer UPI ID and 12-digit UTR. The team checks your payment and profile. We’ll send your entry QR on WhatsApp once we’ve verified your full payment, profile and ID."],
    ["Who can join?", "You must be 21 or older. Enter your social media username at checkout. We’ll ask for a government photo ID after booking. Bring it with you for check-in."],
    ["What should I know about meals and rooms?", "Choose veg or non-veg for each guest at checkout. Chaaya Neer Villa provides warm bedding. For meal timings, dietary needs, room sharing or heater availability, contact us before booking."],
    ["What if I can't make it?", "Contact us as soon as possible. We review cancellation refunds case by case. You can transfer your pass with team approval after the new guest clears profile and ID checks."],
    ["What if my booking isn’t approved?", "If we decline your profile during initial review or seats fill before confirmation, we’ll refund your full payment to the original UPI ID within 24 hours."],
  ]);
  return { prices, advance, answers };
}
