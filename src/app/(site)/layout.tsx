import { roadOnly, roadPath } from "@/lib/launch";
import Link from "next/link";
import Nav from "@/components/Nav";
import SiteBackground from "@/components/SiteBackground";
import SmoothScroll from "@/components/SmoothScroll";
import Wordmark from "@/components/Wordmark";
import { nextOnSale } from "@/lib/featured";
import { whatsapp } from "@/lib/trip";
import { site } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const next = await nextOnSale();
  return (
    <>
      <SiteBackground />
      <SmoothScroll />
      <Nav roadOnly={roadOnly} cta={next ? { href: `/events/${next.slug}#passes`, label: "Get passes" } : null} />
      <main>{children}</main>
      <footer className="footer">
        <div className="wrap">
          <div className="footer-grid">
            <p className="lede" style={{ maxWidth: "26ch" }}>
              Offline nights from Lucknow. Come for the music, stay for the people.
            </p>
            <nav aria-label="Footer">
              {roadOnly ? <Link href={roadPath}>One for the Road</Link> : <Link href="/events">All events</Link>}
              <Link href="/privacy-policy">Privacy &amp; Refund Policy</Link>
              <a href={site.instagram} target="_blank" rel="noopener noreferrer">
                Instagram
              </a>
              <a href={whatsapp} target="_blank" rel="noopener noreferrer">WhatsApp · {site.whatsapp}</a>
            </nav>
          </div>
          <div className="footer-mark">
            <Wordmark foil className="footer-word" />
            <p className="footer-tag smallcaps">
              <i aria-hidden="true" />
              Find your frequency
              <i aria-hidden="true" />
            </p>
          </div>
          <div className="footer-bottom">
            <span>© {new Date().getFullYear()} FREKVNCY, Lucknow</span>
            <span>Find your frequency</span>
          </div>
        </div>
      </footer>
    </>
  );
}
