import PhotoEditor from "../PhotoEditor";
import { saveEvent } from "../../actions";
import type { EventRow } from "@/lib/types";

export default function EventForm({ e }: { e?: EventRow }) {
  const {album,showAlbum,gallery,...advanced}=e?.details||{};
  return (
    <form action={saveEvent} className="grid">
      <input type="hidden" name="id" value={e?.id ?? ""} />
      <div className="grid g3">
        <label className="f">
          Title
          <input name="title" defaultValue={e?.title} required />
        </label>
        <label className="f">
          URL slug <small>/events/…</small>
          <input name="slug" defaultValue={e?.slug} required pattern="[a-z0-9-]+" />
        </label>
        <label className="f">
          Type <small>House party, Sunset session, Expedition…</small>
          <input name="kind" defaultValue={e?.kind ?? "House party"} />
        </label>
      </div>
      <label className="f">
        Tagline
        <input name="tagline" defaultValue={e?.tagline} />
      </label>
      <small>Pick a past date for an archive entry or a future date for an upcoming event.</small>
      <div className="grid g4">
        <label className="f">
          Starts
          <input type="date" name="starts_on" defaultValue={e?.starts_on} required />
        </label>
        <label className="f">
          Ends <small>multi-day only</small>
          <input type="date" name="ends_on" defaultValue={e?.ends_on ?? ""} />
        </label>
        <label className="f">
          Time
          <input name="time_label" defaultValue={e?.time_label} placeholder="7 PM onwards" />
        </label>
        <label className="f">
          City or route
          <input name="city" defaultValue={e?.city ?? "Lucknow"} />
        </label>
      </div>
      <div className="grid g2">
        <label className="f">
          Venue <small>or “Shared with registered guests”</small>
          <input name="venue" defaultValue={e?.venue} />
        </label>
        <PhotoEditor name="cover_image" label="Event cover" initial={e?.cover_image?[{src:e.cover_image,alt:e.title}]:[]}/>
      </div>
      <div className="card grid">
        <label className="check"><input type="checkbox" name="showAlbum" defaultChecked={showAlbum}/> Show photo gallery after the event</label>
        <small>Once the event ends, visitors open this gallery from Past nights. Turn it off to keep the regular event page without losing your photos. Images are public by URL once uploaded.</small>
        <PhotoEditor name="album" label="Event photos" multiple initial={album||[]}/>
      </div>
      <details open={!!gallery?.length}>
        <summary>Venue and stay photos</summary>
        <PhotoEditor name="gallery" label="Event page photos" multiple initial={gallery||[]}/>
      </details>
      <label className="f">
        Summary <small>one or two sentences, used in lists</small>
        <textarea name="summary" defaultValue={e?.summary} style={{ minHeight: 60 }} />
      </label>
      <label className="f">
        Description <small>the opening paragraph on the event page</small>
        <textarea name="description" defaultValue={e?.description} />
      </label>
      <div className="row">
        <label className="f" style={{ width: 220 }}>
          Page layout
          <select name="layout" defaultValue={e?.layout ?? "standard"}>
            <option value="standard">Standard night</option>
            <option value="expedition">Expedition (route map)</option>
          </select>
        </label>
        <label className="check">
          <input type="checkbox" name="published" defaultChecked={e ? Boolean(e.published) : true} /> Show on the website
        </label>
        <label className="check">
          <input type="checkbox" name="ticketing" defaultChecked={Boolean(e?.ticketing)} /> Sell passes on the website
        </label>
      </div>
      <details>
        <summary className="tiny" style={{ cursor: "pointer" }}>
          Advanced: itinerary, FAQ and inclusions (JSON)
        </summary>
        <label className="f" style={{ marginTop: 10 }}>
          <small>
            Keys: includes [text], itinerary [{"{date, title, place, body}"}], faq [{"{q, a}"}], stayName, stayUrl, stayNote, lineup.
          </small>
          <textarea className="code" name="details" defaultValue={JSON.stringify(advanced, null, 2)} />
        </label>
      </details>
      <div>
        <button className="b" type="submit">
          {e ? "Save event" : "Create event"}
        </button>
      </div>
    </form>
  );
}
