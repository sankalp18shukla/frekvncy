import sharp from "sharp";
import { isAdmin } from "@/lib/auth";
import { ensurePhotos } from "@/lib/photos";
import { newId,run } from "@/lib/db";

export async function POST(req:Request) {
  if (!(await isAdmin())) return Response.json({error:"Sign in again."},{status:401});
  const size = Number(req.headers.get("content-length"));
  if (!size || size>8*1024*1024) return Response.json({error:"Choose a photo up to 8 MB."},{status:413});
  let bytes: Buffer;
  try {
    const img = sharp(Buffer.from(await req.arrayBuffer()),{limitInputPixels:40000000});
    const {format}=await img.metadata();
    if(!["png","jpeg","webp","avif","heif"].includes(format)) throw Error();
    bytes=await img.rotate().resize(2200,2200,{fit:"inside",withoutEnlargement:true}).webp({quality:88}).toBuffer();
  } catch {
    return Response.json({error:"Choose a valid JPEG, PNG, WebP or AVIF up to 40 megapixels."},{status:400});
  }
  const id=newId("photo_");
  await ensurePhotos();
  await run("INSERT INTO photo_files(id,bytes) VALUES(?,?)",[id,bytes]);
  return Response.json({src:"/api/photos/"+id});
}
