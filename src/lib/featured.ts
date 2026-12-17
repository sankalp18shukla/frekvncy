import { roadOnly, roadSlug } from "./launch";
import { listEvents, isUpcoming } from "./events";

/** The next upcoming event that sells passes, used for the nav button. */
export async function nextOnSale() {
  const evs = (await listEvents()).filter((e) => (!roadOnly || e.slug === roadSlug) && e.ticketing && isUpcoming(e)).sort((a, b) => a.starts_on.localeCompare(b.starts_on));
  return evs[0] ?? null;
}
