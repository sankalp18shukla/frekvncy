"use client";
import { useState } from "react";

type Photo = {src:string;alt:string;caption?:string};
export default function PhotoEditor({name,label,initial,reset="",multiple=false}:{name:string;label:string;initial:Photo[];reset?:string;multiple?:boolean}) {
  const [list,setList]=useState(initial);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [url,setUrl]=useState("");
  function add(photos:Photo[],index?:number) {
    setList(prev=>{
      if (!multiple) return photos;
      if (index===undefined) return [...prev,...photos];
      return prev.map((p,i)=>i===index?{...p,src:photos[0].src}:p);
    });
  }
  async function upload(files:File[],index?:number) {
    setBusy(true);
    setError("");
    try {
      for(const file of files) {
        if (file.size>8388608) throw Error("Choose files up to 8 MB each.");
        const r=await fetch("/api/admin/photos",{method:"POST",body:file});
        const data=await r.json();
        if(!r.ok) throw Error(data.error);
        add([{src:data.src,alt:""}],index);
      }
    } catch(e) {setError(e instanceof Error?e.message:"Upload failed.");}
    finally {setBusy(false);}
  }
  const picker=(title:string,index?:number)=><label className="b light sm file-pick">
    {title}<input type="file" aria-label={title+" "+label} disabled={busy} accept="image/jpeg,image/png,image/webp,image/avif" multiple={multiple&&index===undefined}
      onChange={event=>{const files=Array.from(event.target.files||[]);event.target.value="";if(files.length) void upload(files,index);}} />
  </label>;
  return <section className="photo-editor">
    <b>{label}</b>
    <input type="hidden" name={name} value={multiple?JSON.stringify(list):list[0]?.src||""}/>
    {busy && <input className="upload-lock" aria-label="Please wait for the upload" required value="" onChange={()=>{}}/>}
    <div className={multiple?"photo-grid":"photo-single"}>
      {list.map((photo,i)=><div key={i} className="photo-item">
        {photo.src && <img src={photo.src} alt={photo.alt||label} loading="lazy"/>}
        {multiple && <>
          <input aria-label={"Photo "+(i+1)+" description"} placeholder="Describe this photo" value={photo.alt} onChange={e=>setList(list.map((p,j)=>j===i?{...p,alt:e.target.value}:p))}/>
          <input aria-label={"Photo "+(i+1)+" caption"} placeholder="Caption (optional)" value={photo.caption||""} onChange={e=>setList(list.map((p,j)=>j===i?{...p,caption:e.target.value}:p))}/>
          <div className="row">
            {picker("Replace",i)}
            {i>0 && <button type="button" className="b light sm" disabled={busy} onClick={()=>{const copy=list.slice();copy.splice(i-1,0,...copy.splice(i,1));setList(copy)}}>Move earlier</button>}
            <button type="button" className="b light sm" disabled={busy} onClick={()=>setList(list.filter((_,j)=>i!==j))}>Remove</button>
          </div>
        </>}
      </div>)}
    </div>
    <div className="row">
      {picker(multiple?"Add photos":list.length?"Replace":"Upload")}
      {!multiple && <button type="button" className="b light sm" disabled={busy} onClick={()=>setList(reset?[{src:reset,alt:label}]:[])}>{reset?"Reset":"Clear"}</button>}
    </div>
    <details><summary>Use an image URL</summary>
      <input aria-label={label+" URL"} placeholder="https://…" value={url} onChange={e=>setUrl(e.target.value)}/>
      <button className="b light sm" type="button" disabled={busy||!url} onClick={()=>{
        if(!/^https:\/\/|^\/(?!\/)/.test(url.trim())) return setError("Enter an HTTPS or local image URL.");
        add([{src:url.trim(),alt:""}]); setUrl("");setError("");
      }}>Use image</button>
    </details>
    {busy && <span role="status">Uploading…</span>}
    {error && <span role="alert">{error}</span>}
  </section>;
}
