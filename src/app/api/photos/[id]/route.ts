import { q1 } from "@/lib/db";
import { ensurePhotos } from "@/lib/photos";

export async function GET(_:Request,{params}:{params:Promise<{id:string}>}) {
  await ensurePhotos();
  const photo=await q1<{bytes:ArrayBuffer}>("SELECT bytes FROM photo_files WHERE id=?",[(await params).id]);
  if (!photo) return new Response(null,{status:404});
  return new Response(new Uint8Array(photo.bytes),{headers:{"Content-Type":"image/webp","Cache-Control":"public, max-age=31536000, immutable","X-Content-Type-Options":"nosniff"}});
}
