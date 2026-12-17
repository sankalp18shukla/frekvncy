import { requireAdmin } from "@/lib/auth";
import { photos,slots } from "@/lib/photos";
import { savePhotos } from "../../actions";
import PhotoEditor from "../PhotoEditor";
import Flash from "../Flash";
import Link from "next/link";

export default async function Photos({searchParams}:{searchParams:Promise<Record<string,string>>}) {
  await requireAdmin();
  const images=await photos();
  return <>
    <h1>Website photos</h1>
    <p className="sub">Upload photos up to 8 MB each or use HTTPS links. Save to publish your changes. Edit covers and albums in <Link href="/admin/events">Events and passes</Link>.</p>
    <Flash sp={searchParams}/>
    <form action={savePhotos}>
      {Array.from(new Set(slots.map(([group])=>group))).map(group=>
        <section className="card" key={group}>
          <h2>{group}</h2>
          {group==="Hero" && <p>Keep the same framing for the animated sparkler and mug. Use a transparent background for the glass.</p>}
          {group==="One for the Road" && <p>For the hands, toast and illustrated map, match the original positions and transparency.</p>}
          {group==="Team" && <p>Team portraits appear on the homepage as you add them.</p>}
          <div className="photo-grid">
            {slots.filter(([g])=>g===group).map(([,key,label,src])=>
              <PhotoEditor key={key} name={key} label={label} initial={images[key]?[{src:images[key],alt:label}]:[]} reset={src}/>)}
          </div>
        </section>)}
      <div className="photo-save"><button className="b">Save photos</button></div>
    </form>
  </>;
}
