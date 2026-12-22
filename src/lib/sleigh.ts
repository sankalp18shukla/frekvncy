import { socialLink, whatsappNumber } from "./application";

export type PartyGuest = {
  name: string; profile: string; phone: string; email: string;
  gender: string; age: string; santa: string; stay: string;
};

export function partyGuest(raw: unknown): PartyGuest | null {
  if (!raw || typeof raw !== "object") return null;
  const field = (key: string) => {
    const v = (raw as Record<string,unknown>)[key];
    return typeof v === "string" ? v.trim() : "";
  };
  const name = field("name"), profile = field("profile"), phone = field("phone");
  const email = field("email").toLowerCase(), age = field("age"), gender = field("gender");
  const santa = field("santa"), stay = field("stay");
  if (name.length < 2 || name.length > 100 || phone.length > 24 || !whatsappNumber(phone) ||
      email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      !/^@?[a-zA-Z0-9_][a-zA-Z0-9_.]{0,29}$/.test(profile) || !socialLink(profile) ||
      !/^(?:[1-9]\d?|1[01]\d|120)$/.test(age) || !["Male","Female","Other"].includes(gender) ||
      ![santa,stay].every(v => v === "Yes" || v === "No")) return null;
  return {name,profile,phone,email,age,gender,santa,stay};
}

export function companions(row: {additional_guests?: string | null}): PartyGuest[] {
  return row.additional_guests ? JSON.parse(row.additional_guests) : [];
}

export type PartyOffer = {
  id: string; name: string; price: number; guests: number; description: string; saleEnds: string | null;
  coupons: {code: string; label: string}[];
};
