"use client";

import { useEffect, useRef, useState } from "react";

export default function Camera({ scan, close }: { scan: (value: string) => void; close: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const player = video.current!;
    let stream: MediaStream | undefined;
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;
    function stop() {
      stopped = true;
      clearTimeout(timer);
      stream?.getTracks().forEach(track => track.stop());
      player.srcObject = null;
    }
    function hide() {
      if (document.hidden) { stop(); close(); }
    }
    async function start() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setError("Camera unavailable. Open this page over HTTPS in Safari or Chrome.");
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 960 } },
        });
        if (stopped) return stop();
        player.srcObject = stream;
        await player.play();
        const { default: decode } = await import("jsqr");
        if (stopped) return;
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) throw new Error("Canvas unavailable");
        setReady(true);
        function read() {
          if (stopped) return;
          const w = player.videoWidth, h = player.videoHeight;
          const side = Math.min(w, h);
          if (side && player.readyState >= 2) {
            const size = Math.min(720, side);
            if (canvas.width !== size) canvas.width = canvas.height = size;
            ctx!.drawImage(player, (w-side)/2, (h-side)/2, side, side, 0, 0, size, size);
            const code = decode(ctx!.getImageData(0, 0, size, size).data, size, size, { inversionAttempts: "dontInvert" });
            if (code) {
              stop();
              scan(code.data);
              return;
            }
          }
          timer = setTimeout(read, 150);
        }
        read();
      } catch (e) {
        if (stopped) return;
        stop();
        setError(e instanceof Error && e.name === "NotAllowedError"
          ? "Allow camera access in your browser settings, then try again."
          : "Camera unavailable. Close any other app using it and try again.");
      }
    }
    document.addEventListener("visibilitychange", hide);
    void start();
    return () => { document.removeEventListener("visibilitychange", hide); stop(); };
  }, [scan, close]);

  return <div className="door-camera">
    <div className="door-view" hidden={!!error}>
      <video ref={video} playsInline muted autoPlay />
      <span aria-hidden="true" />
    </div>
    <p role="status">{error || (ready ? "Centre one entry QR in the frame." : "Opening camera…")}</p>
    <button type="button" className="b light" onClick={close}>{error ? "Back to list" : "Stop camera"}</button>
  </div>;
}
