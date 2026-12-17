import { media } from "@/content/media";
import { db, q } from "./db";

export const slots = [
  ["Hero", "balcony", "Balcony · 16:9", "/media/home-balcony.webp"],
  ["Hero", "glass", "Wine glass · transparent", "/media/home-wine.webp"],
  ["Hero", "interior", "Featured trip · interior", media.busInside],
  ...media.frames.map((frame,i)=>["From the nights","frame"+i,frame.caption,frame.src]),
  ["Team","founder","Mugdha Roy",media.founder],
  ["Team","aditya","Aditya",""], ["Team","arjun","Arjun",""], ["Team","shafaz","Shafaz",""],
  ...["trip-departure","trip-kumaon","trip-villa-night","nye-dawn","bus-inside","trip-celebration","nye-sparklers","nye-toast","trip-atlas","trip-fire-center","trip-fire-warm-left","trip-fire-warm-right","trip-fire-paneer","trip-fire-chai-upright","trip-winter-toast","trip-burgundy-room"].map(name=>["One for the Road",name,name.replace(/^(trip-|nye-)/,"").replaceAll("-"," "),"/media/"+name+".webp"]),
];
export function validPhoto(src: string) {
  if (/^\/(?!\/)[a-zA-Z0-9._/-]+$/.test(src)) return true;
  try { return new URL(src).protocol === "https:"; } catch { return false; }
}

let ready: Promise<unknown> | undefined;
export function ensurePhotos() {
  return ready ??= db().then(c => c.migrated ? undefined : c.batch([
    "CREATE TABLE IF NOT EXISTS photo_slots (slot TEXT PRIMARY KEY, src TEXT NOT NULL)",
    "CREATE TABLE IF NOT EXISTS photo_files (id TEXT PRIMARY KEY, bytes BLOB NOT NULL)",
  ],"write")).catch(error=>{ready=undefined;throw error;});
}

export async function photos() {
  await ensurePhotos();
  const result: Record<string,string> = Object.fromEntries(slots.map(([,id,,src])=>[id,src]));
  for (const row of await q<{slot:string;src:string}>("SELECT slot,src FROM photo_slots")) result[row.slot]=row.src;
  return result;
}
