"use client";

import QRCode from "qrcode";
import { useEffect, useRef, useState } from "react";

interface PlaceHit {
  display_name: string;
  lat: string;
  lon: string;
}

export default function LocationPicker({
  venueName,
  addressText,
  lat,
  lng,
  previewUrl,
  onChange,
}: {
  venueName: string;
  addressText: string;
  lat?: number;
  lng?: number;
  previewUrl: string;
  onChange: (patch: { venueName?: string; addressText?: string; lat?: number; lng?: number }) => void;
}) {
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<PlaceHit[]>([]);
  const [loading, setLoading] = useState(false);
  const qrCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!qrCanvasRef.current || !previewUrl) return;
    QRCode.toCanvas(qrCanvasRef.current, previewUrl, {
      width: 140,
      margin: 1,
      color: { dark: "#090d1a", light: "#fffcf2" },
    }).catch(() => {});
  }, [previewUrl]);

  const searchPlaces = async () => {
    const q = query.trim();
    if (!q) return;
    setLoading(true);
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=4&q=${encodeURIComponent(q)}`);
      if (res.ok) {
        setHits((await res.json()) as PlaceHit[]);
      }
    } catch {
      /* ignore network fail */
    } finally {
      setLoading(false);
    }
  };

  const mapsLink =
    lat != null && lng != null
      ? `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`
      : addressText
        ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(addressText)}`
        : null;

  return (
    <div className="space-y-3 rounded-2xl border border-white/12 bg-white/[0.03] p-4">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-wider text-amber-200">Location Pin &amp; Auto QR</p>
        {mapsLink && (
          <a
            href={mapsLink}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[11px] font-medium text-emerald-300 underline"
          >
            Open in Maps ↗
          </a>
        )}
      </div>

      <div className="flex gap-2">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), searchPlaces())}
          placeholder="Search venue, cafe, hotel, city…"
          className="flex-1 rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white placeholder:text-white/40 focus:border-amber-300 focus:outline-none"
        />
        <button
          type="button"
          onClick={searchPlaces}
          disabled={loading}
          className="rounded-xl bg-amber-300 px-3.5 text-xs font-semibold text-slate-950 hover:bg-amber-200 disabled:opacity-50"
        >
          {loading ? "…" : "Find"}
        </button>
      </div>

      {hits.length > 0 && (
        <ul className="max-h-32 overflow-y-auto rounded-xl border border-white/15 bg-[#070b17] divide-y divide-white/10">
          {hits.map((h, i) => (
            <li key={i}>
              <button
                type="button"
                onClick={() => {
                  onChange({
                    venueName: h.display_name.split(",")[0].slice(0, 90),
                    addressText: h.display_name.slice(0, 240),
                    lat: parseFloat(h.lat),
                    lng: parseFloat(h.lon),
                  });
                  setHits([]);
                }}
                className="w-full px-3 py-2 text-left text-xs text-white/85 hover:bg-white/10"
              >
                {h.display_name}
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="grid gap-2 sm:grid-cols-2">
        <input
          type="text"
          value={venueName}
          onChange={(e) => onChange({ venueName: e.target.value })}
          placeholder="Venue name"
          className="rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white"
        />
        <input
          type="text"
          value={addressText}
          onChange={(e) => onChange({ addressText: e.target.value })}
          placeholder="Street address"
          className="rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white"
        />
      </div>

      <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/30 p-2.5 text-[11px] text-white/70">
        <div>
          <p className="font-medium text-white">Auto-Generated Card QR</p>
          <p>{lat != null && lng != null ? `Pin: ${lat.toFixed(4)}°, ${lng.toFixed(4)}°` : "Search or enter address above"}</p>
        </div>
        <div className="rounded-lg bg-[#fffcf2] p-1">
          <canvas ref={qrCanvasRef} className="h-14 w-14" />
        </div>
      </div>
    </div>
  );
}
