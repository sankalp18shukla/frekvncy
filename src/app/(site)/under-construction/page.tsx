import Link from "next/link";
import { roadPath } from "@/lib/launch";

export const metadata = { title: "Under construction", robots: { index: false } };

export default function UnderConstruction() {
  return (
    <section className="launch-hold">
      <div className="wrap">
        <p className="smallcaps">FREKVNCY · Lucknow</p>
        <h1>Under construction</h1>
        <p>We’re working on this part of the site. In the meantime, join us for On New Roads.</p>
        <Link className="btn" href={roadPath}>Back to On New Roads ↗</Link>
      </div>
    </section>
  );
}
