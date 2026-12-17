const paths = {
  overview: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  guests: "M3 20v-2a5 5 0 0 1 5-5h3a5 5 0 0 1 5 5v2M13 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0M16 4a3.5 3.5 0 0 1 0 6.7M18 14a5 5 0 0 1 3 5",
  date: "M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2M3 10h18M8 3v4m8-4v4M8 15h2m4 0h2",
  photos: "M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2M3 18l5-5 4 4 5-6 4 4M11 8a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
  code: "M3 4h9l9 9-8 8-10-10zM9 8a1 1 0 1 1-2 0 1 1 0 1 1 2 0",
  cash: "M6 4h13M6 9h13M7 4h2a5 5 0 0 1 0 10H7l7 7",
  clock: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2",
  ticket: "M3 5h18v5a2 2 0 1 0 0 4v5H3v-5a2 2 0 1 0 0-4zM14 6v2m0 3v2m0 3v2",
  chat: "M21 12a9 9 0 0 1-13 8l-5 1 1-5a9 9 0 1 1 17-4ZM8 8c0 4 4 8 8 8l1-2-3-1-1 1m-3-3 1-1-1-3-2 1",
  copy: "M9 8h10a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2ZM3 16V5a2 2 0 0 1 2-2h11",
  arrow: "M5 19 19 5M6 5h13v13",
  exit: "M10 4H4v16h6m-1-8h12m-5-5 5 5-5 5",
};
export default function Icon({ name }: { name: keyof typeof paths }) {
  return <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} /></svg>;
}
