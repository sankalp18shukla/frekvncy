import Link from "next/link";
import { site } from "@/lib/format";
import { roadPath } from "@/lib/launch";
import { chat } from "@/lib/trip";

export const metadata = { title: "Privacy & Refund Policy" };

export default function Policy() {
  return <article className="wrap road-policy">
    <Link href={roadPath + "#passes"} className="ul">← One for the Road</Link>
    <p className="smallcaps">FREKVNCY · Lucknow, India · Effective 19 December 2026</p>
    <h1>Privacy &amp; Refund Policy</h1>
    <p>FREKVNCY organises offline music and community events. This policy explains how we handle your information, payments and booking for One for the Road.</p>
    <h2>Information we collect</h2>
    <p>At checkout we collect your name, WhatsApp number, email, social username, optional city, meal preferences, pass quantity, payment option and any promo code. We collect the payer’s UPI ID and 12-digit transaction reference (UTR) to verify payments. We never ask for or store your UPI PIN or bank password.</p>
    <p>After booking, we ask for a government-issued photo ID only to check identity and meet the property’s check-in requirements.</p>
    <h2>How we use and share your details</h2>
    <p>We review profiles and IDs for group safety, check payments, issue boarding passes on WhatsApp and arrange refunds. We also use your details to coordinate Force Urbania pickup, rooms at Chaaya Neer Villa in Nishola, meals and trip updates.</p>
    <p>We never sell, rent, trade or publicly post your personal details. We share information only as needed with authorised organisers, the villa host for required guest registration, or when required by law.</p>
    <h2>Paying for your place</h2>
    <p>Choose full payment or, while available, an advance of ₹2,000 per guest. The balance is due on 26–27 December 2026. For a ₹6,999 Early Bird pass, that leaves ₹4,999. We issue the entry QR after full payment and verification.</p>
    <h2>Cancellations and refunds</h2>
    <p><strong>If we decline your profile during initial review or seats fill before we confirm your place, we’ll refund 100% of your payment to the original UPI ID within 24 hours.</strong> If FREKVNCY cancels the trip before departure, we’ll issue a full refund within 24 hours or on the timeline we notify you of for the cancellation.</p>
    <p>FREKVNCY may decline, cancel or revoke a booking before or during the event at the team’s discretion for profile or ID checks, group safety, misconduct, policy violations, missed balance payments, operational reasons or events beyond our control.</p>
    <p>If you cancel, refunds are at the team’s discretion based on timing and non-refundable commitments for transport, accommodation and logistics. You may transfer a pass to a friend before departure with our approval and their profile and ID checks. Refunds are not guaranteed for no-shows, missed balance deadlines or removal for misconduct or policy breaches.</p>
    <h2>Data retention</h2>
    <p>We delete government ID copies and raw UPI and UTR records within 14 days of the trip ending, by 15 January 2027, unless needed for an unresolved dispute or applicable tax, accounting or legal obligations.</p>
    <h2>Photos and videos</h2>
    <p>We may take photos and short videos for community recaps and social channels. Tell the host before or during the trip, or email us afterwards, if you prefer to stay out of promotional content.</p>
    <h2>Eligibility and security</h2>
    <p>Expeditions are for guests aged 21 or older. This site uses HTTPS and limits access to authorised organisers. External sites including Airbnb, Google Maps, Instagram and WhatsApp have their own privacy policies.</p>
    <h2>Contact and data requests</h2>
    <p>To request access, corrections or deletion, or ask about a refund, email <a className="ul" href={`mailto:${site.email}`}>{site.email}</a>{chat && <> or <a href={chat} className="ul" target="_blank" rel="noopener noreferrer">message us on WhatsApp at {site.whatsapp}</a></>}. We respond within 24 hours.</p>
  </article>;
}
