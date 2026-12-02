"use client";

import dynamic from "next/dynamic";

const SnowGlobeHero3D = dynamic(() => import("./SnowGlobeHero3D"), {
  ssr: false,
  loading: () => (
    <div className="flex aspect-[4/4.2] w-full flex-col items-center justify-center rounded-3xl border border-amber-300/20 bg-[radial-gradient(circle_at_center,rgba(251,191,36,0.16),rgba(6,10,24,0.95))] p-6 text-center">
      <div className="h-32 w-32 animate-pulse rounded-full border-2 border-amber-300/40 bg-amber-300/10 shadow-[0_0_50px_rgba(251,191,36,0.2)]" />
      <p className="mt-4 text-xs font-medium tracking-wider text-amber-200/80">Warming up 3D Snow Globe…</p>
    </div>
  ),
});

export default function SnowGlobeHeroLazy() {
  return <SnowGlobeHero3D />;
}
