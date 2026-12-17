/**
 * Every photo, video and cut-out on the public site comes from this file.
 * To use your own: put the file in /public/media (e.g. /public/media/diwali-01.jpg)
 * and replace the URL below with "/media/diwali-01.jpg".
 *
 * Default photos are free-licence images from Unsplash (unsplash.com/license),
 * plus the villa photos from the Airbnb listing.
 */
const u = (id: string, w = 1600) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=72`;
const airbnb = (path: string) => `https://a0.muscache.com/im/pictures/hosting/${path}?im_w=1440`;

export const media = {
  /** Optional looping video behind the "Frames" strip. Export an Instagram reel as .mp4 into /public/media. */
  reelVideo: "",

  /** Instagram reel or post links to embed on the homepage, e.g. "https://www.instagram.com/reel/XXXXXXX/". */
  instagramReels: [] as string[],

  /**
   * Generated in Google Flow (Nano Banana) and cut out for the site. They live in /public/media:
   * bonfire.webp, hand-reach-left.webp, hand-reach-right.webp, hand-marsh.webp,
   * hand-chai.webp, wine-hand.webp, hero-hills.webp, nye-*.webp, bus-side.webp (map marker), bus-road.webp, bus-inside.webp.
   * Replace any of them with a file of the same name to change it everywhere.
   */
  busRoad: "/media/bus-road.webp",
  busInside: "/media/bus-inside.webp",

  bhimtalLake: u("photo-1683973200791-47539048cf63", 2000),
  bhimtalHills: u("photo-1655710087360-c81f9af7bb7b", 1800),
  mountainRoad: u("photo-1713011509401-58f8ab3747c0", 1800),
  villa: airbnb("Hosting-1743409918847592357/original/7c5c7400-9456-414b-8365-5e6d5d2f8f96.jpeg"),

  /** Horizontal strip of moments on the homepage. */
  frames: [
    { src: u("photo-1470225620780-dba8ba36b745", 1200), caption: "Behind the decks" },
    { src: u("photo-1504609813442-a8924e83f76e", 1200), caption: "The floor fills up" },
    { src: u("photo-1478131143081-80f7f84ca84d", 1200), caption: "Fire at the end of the night" },
    { src: u("photo-1545128485-c400e7702796", 1200), caption: "House party hours" },
    { src: u("photo-1516450360452-9312f5e86fc7", 1200), caption: "Hands up" },
    { src: u("photo-1627631995525-c9aadc696149", 1200), caption: "Golden hour" },
  ],

  /** Fallback photo per event (used when the event has no cover image set in admin). */
  events: {
    "one-for-the-road": "/media/bus-road.webp",
    "sunset-session": u("photo-1627631995525-c9aadc696149", 1400),
    "thxgiving-26": u("photo-1545128485-c400e7702796", 1400),
    "diwali-house-party": u("photo-1509824227185-9c5a01ceba0d", 1400),
  } as Record<string, string>,
  eventFallback: u("photo-1541126274323-dbac58d14741", 1400),

  founder: "/brand/founder.jpg",
};

export const eventImage = (slug: string, cover?: string) => cover || media.events[slug] || media.eventFallback;
