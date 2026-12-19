import type { RideStop } from "@/components/RouteStory";

const t = (h: number, m = 0) => h * 60 + m;

/** Lucknow to Bhimtal by road: NH30 to Bareilly, north through Kichha and Haldwani, then up from Kathgodam.
 *  Distances are approximate road kilometres; times are the rough plan, not a timetable. */
export const RIDE: RideStop[] = [
  { name: "Lucknow", lat: 26.8467, lng: 80.9462, km: 0, out: t(7), back: t(20, 30), outNote: "Bags in, aux plugged in, wheels up.", backNote: "Back where it started, with a few more numbers in your phone." },
  { name: "Sitapur", lat: 27.568, lng: 80.679, km: 90, out: t(8, 45), back: t(19), outNote: "First stretch up NH30. Mugdha starts her set.", backNote: "Last hour. Someone's asleep on someone's shoulder." },
  { name: "Shahjahanpur", lat: 27.8826, lng: 79.912, km: 170, out: t(11), back: t(17), outNote: "Chai stop at the halfway mark.", backNote: "One more chai stop. Non-negotiable." },
  { name: "Bareilly", lat: 28.367, lng: 79.4304, km: 250, out: t(13, 15), back: t(14, 45), outNote: "A late stop before we turn north toward the hills.", backNote: "Lunch on the way down." },
  { name: "Baheri", lat: 28.774, lng: 79.499, km: 295, out: t(14, 15), back: t(13, 40), outNote: "Flat fields, then the first glimpse of hills.", backNote: "The plains again." },
  { name: "Kichha", lat: 28.912, lng: 79.517, km: 315, out: t(14, 45), back: t(13, 15), outNote: "Across into Uttarakhand.", backNote: "Back into Uttar Pradesh." },
  { name: "Haldwani", lat: 29.2183, lng: 79.513, km: 350, out: t(15, 45), back: t(12, 20), outNote: "Last big town before the climb.", backNote: "Down out of the hills." },
  { name: "Kathgodam", lat: 29.265, lng: 79.545, km: 356, out: t(16, 5), back: t(12), outNote: "The road starts to wind uphill. Windows down.", backNote: "The last hairpin." },
  { name: "Bhimtal", lat: 29.344, lng: 79.563, km: 378, out: t(17, 15), back: t(11), outNote: "The lake, the forest and the villa. We're here.", backNote: "Slow breakfast, one last look at the lake, and we roll." },
];

export const ROUTE_MAPS_URL = "https://www.google.com/maps/dir/Lucknow,+Uttar+Pradesh/Bareilly,+Uttar+Pradesh/Bhimtal,+Uttarakhand/";
