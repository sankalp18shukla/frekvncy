"use client";
import { useRef, useState } from "react";

export default function EventAlbum({pictures,title}:{pictures:{src:string;alt:string;caption?:string}[];title:string}) {
  const dialog=useRef<HTMLDialogElement>(null);
  const [index,setIndex]=useState(0);
  const move=(step:number)=>setIndex(i=>(i+step+pictures.length)%pictures.length);
  const active=pictures[index];
  return <>
    <div className="event-album">
      {pictures.map((pic,i)=><figure key={i}>
        <button aria-label={`Enlarge photo ${i+1}`} onClick={()=>{setIndex(i);dialog.current?.showModal();}}>
          <img loading="lazy" src={pic.src} alt={pic.alt||title}/>
        </button>
        {pic.caption&&<figcaption>{pic.caption}</figcaption>}
      </figure>)}
    </div>
    <dialog aria-label={title+" photos"} ref={dialog} className="photo-viewer" onKeyDown={e=>{
      if(e.key==="ArrowLeft")move(-1);
      if(e.key==="ArrowRight")move(1);
    }}>
      <button className="btn" onClick={()=>dialog.current?.close()}>Close ×</button>
      <img src={active.src} alt={active.alt||title}/>
      <p>{active.caption}</p>
      <div>
        <button className="btn line" onClick={()=>move(-1)}>Previous</button>
        {index+1} / {pictures.length}
        <button className="btn line" onClick={()=>move(1)}>Next</button>
      </div>
    </dialog>
  </>;
}
