"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { SCENE_THEMES } from "@/lib/themes";
import type { CardRecord } from "@/lib/types";

export default function StoryVideoExporter({ card }: { card: CardRecord }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [recording, setRecording] = useState(false);
  const [progress, setProgress] = useState(0);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [fileExt, setFileExt] = useState<"mp4" | "webm">("webm");
  const [error, setError] = useState("");

  const drawFrame = useCallback(
    (ctx: CanvasRenderingContext2D, t: number, w: number, h: number) => {
      const theme = SCENE_THEMES[card.theme];
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, theme.skyTop);
      grad.addColorStop(0.6, theme.skyBottom);
      grad.addColorStop(1, "#050409");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Moon halo
      const moonGrad = ctx.createRadialGradient(w * 0.72, h * 0.2, 8, w * 0.72, h * 0.2, 110);
      moonGrad.addColorStop(0, "#fff8db");
      moonGrad.addColorStop(0.45, `${theme.accentHex}88`);
      moonGrad.addColorStop(1, "transparent");
      ctx.fillStyle = moonGrad;
      ctx.beginPath();
      ctx.arc(w * 0.72, h * 0.2, 110, 0, Math.PI * 2);
      ctx.fill();

      // Falling snow particles
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      for (let i = 0; i < 42; i++) {
        const x = ((i * 73 + Math.sin(t * 1.4 + i) * 28) % w + w) % w;
        const y = ((i * 59 + t * 110) % h + h) % h;
        const r = 1.6 + (i % 3);
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Golden border frame
      ctx.strokeStyle = theme.accentHex;
      ctx.lineWidth = 3;
      ctx.strokeRect(24, 24, w - 48, h - 48);

      // Header pill
      ctx.fillStyle = theme.accentHex;
      ctx.font = "600 18px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`✦ SANTALIVE · FOR ${card.content.recipientName.toUpperCase()}`, w / 2, 92);

      // Title
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 40px Georgia, serif";
      const titleWords = card.content.title.split(" ");
      let line = "";
      let y = 175;
      for (const word of titleWords) {
        const test = line ? `${line} ${word}` : word;
        if (ctx.measureText(test).width > w - 100) {
          ctx.fillText(line, w / 2, y);
          line = word;
          y += 48;
        } else {
          line = test;
        }
      }
      if (line) ctx.fillText(line, w / 2, y);

      // Scroll Card
      const cardY = 340;
      ctx.fillStyle = "rgba(255, 250, 238, 0.94)";
      ctx.beginPath();
      ctx.roundRect(44, cardY, w - 88, 360, 24);
      ctx.fill();

      ctx.fillStyle = "#2d2015";
      ctx.font = "italic 22px Georgia, serif";
      const msgWords = card.content.messagePlain.slice(0, 210).split(/\s+/);
      let mLine = "";
      let my = cardY + 58;
      for (const word of msgWords) {
        const test = mLine ? `${mLine} ${word}` : word;
        if (ctx.measureText(test).width > w - 140) {
          ctx.fillText(mLine, w / 2, my);
          mLine = word;
          my += 32;
          if (my > cardY + 290) break;
        } else {
          mLine = test;
        }
      }
      if (mLine && my <= cardY + 300) ctx.fillText(mLine, w / 2, my);

      ctx.fillStyle = "#7c2d12";
      ctx.font = "bold 20px Georgia, serif";
      ctx.fillText(`With love, ${card.content.senderName}`, w / 2, cardY + 332);

      // Animated sparkle wave & Footer CTA
      const pulse = 0.7 + 0.3 * Math.sin(t * 4);
      ctx.fillStyle = `rgba(253, 230, 138, ${pulse})`;
      ctx.font = "bold 22px sans-serif";
      ctx.fillText("Tap link to open 3D Santa card", w / 2, h - 105);

      ctx.fillStyle = "#ffffff";
      ctx.font = "16px monospace";
      ctx.fillText(`/c/${card.slug}`, w / 2, h - 68);
    },
    [card]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    const start = performance.now();
    const render = (now: number) => {
      drawFrame(ctx, (now - start) / 1000, canvas.width, canvas.height);
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [drawFrame]);

  const handleExport = () => {
    const canvas = canvasRef.current;
    if (!canvas || typeof MediaRecorder === "undefined") {
      setError("Your browser does not support in-browser video capture.");
      return;
    }
    setError("");
    setRecording(true);
    setProgress(0);
    if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    setDownloadUrl(null);

    const stream = canvas.captureStream(30);
    const preferredTypes = ["video/mp4;codecs=avc1", "video/webm;codecs=vp9", "video/webm"];
    const mimeType = preferredTypes.find((m) => MediaRecorder.isTypeSupported(m)) || "video/webm";
    setFileExt(mimeType.includes("mp4") ? "mp4" : "webm");

    const chunks: BlobPart[] = [];
    const rec = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 2_200_000 });
    rec.ondataavailable = (ev) => {
      if (ev.data.size > 0) chunks.push(ev.data);
    };
    rec.onstop = () => {
      const blob = new Blob(chunks, { type: mimeType });
      setDownloadUrl(URL.createObjectURL(blob));
      setRecording(false);
      setProgress(100);
    };

    rec.start(250);
    const durationMs = 5500;
    const startedAt = Date.now();
    const tick = setInterval(() => {
      const pct = Math.min(99, Math.round(((Date.now() - startedAt) / durationMs) * 100));
      setProgress(pct);
      if (Date.now() - startedAt >= durationMs) {
        clearInterval(tick);
        if (rec.state === "recording") rec.stop();
      }
    }, 150);
  };

  return (
    <div className="space-y-3 rounded-3xl border border-white/15 bg-white/[0.04] p-5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="font-serif text-xl font-bold text-white">9:16 Story Video Export</h3>
          <p className="text-xs text-white/60">Instagram Reels &amp; WhatsApp Status vertical teaser</p>
        </div>
        <button
          type="button"
          onClick={handleExport}
          disabled={recording}
          className="rounded-full bg-amber-300 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-200 disabled:opacity-60"
        >
          {recording ? `Recording ${progress}%…` : "Render 6s Story Video"}
        </button>
      </div>

      <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-start">
        <canvas
          ref={canvasRef}
          width={540}
          height={960}
          className="h-72 w-auto rounded-2xl border border-amber-300/30 shadow-xl"
        />
        <div className="flex-1 space-y-2 text-xs text-white/75">
          <p>Generates an animated vertical Story preview directly on your device using WebGL/Canvas MediaRecorder — zero server queue wait.</p>
          {downloadUrl && (
            <a
              href={downloadUrl}
              download={`santalive-${card.slug}-story.${fileExt}`}
              className="inline-flex rounded-full bg-emerald-400 px-5 py-2.5 text-xs font-bold text-slate-950 hover:bg-emerald-300"
            >
              Download Story (.{fileExt}) ↓
            </a>
          )}
          {error && <p className="text-rose-400">{error}</p>}
          <p className="text-[11px] text-white/50">
            Tip: For server-side H.264 MP4 rendering at scale, pair this layout with Remotion/FFmpeg in the worker queue documented in LAUNCH_CHECKLIST.md.
          </p>
        </div>
      </div>
    </div>
  );
}
