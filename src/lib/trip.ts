import { site } from "./format";

const digits = site.whatsapp.replace(/[ +()-]/g, "");
export const contact = /^(91)?[6-9][0-9]{9}$/.test(digits) ? digits : "";
export const chat = contact ? `https://wa.me/${contact.length === 10 ? "91" : ""}${contact}?text=${encodeURIComponent("Hi FREKVNCY! I have a question about One for the Road (30 Dec–1 Jan).")}` : "";
export const itinerary = [
  "We leave Lucknow on the night of 30 December in a Force Urbania. Mugdha plays a live set on the climb into the hills. We reach Bhimtal in the morning.",
  "Spend the day exploring Bhimtal. At night we gather for a bonfire under the pines at Chaaya Neer Villa, with music and a countdown to midnight.",
  "Take the morning slowly by the lake. We check out and leave Bhimtal around noon on 1 January, reaching Lucknow that night.",
];
export const transport = "We travel by Force Urbania. We leave Lucknow on 30 December at night and depart Bhimtal around noon on 1 January. We’ll share the exact pickup point on WhatsApp.";
