# SantaLive Asset & License Inventory (`ASSETS.md`)

Every asset shipped inside `santalive` is either **procedurally generated original IP** authored in this repository or **permissively licensed open-source software/fonts** so there are zero copyright or royalty blockers for commercial resale.

| Asset / Resource | Location | Source / Author | License | Commercial Use |
| :--- | :--- | :--- | :--- | :--- |
| Rigged 3D Santa GLB (`190.8 KB`) with `Jaw`, `ScrollProp`, and 4 clips (`idle`, `wave`, `laugh`, `reading_scroll`) | `public/models/santa.glb` via `scripts/build-santa-glb.mjs` | Original procedural Three.js build script authored for SantaLive | CC0 / First-Party Owned | Yes, unlimited |
| Procedural WebAudio Holiday Soundtracks (5 tracks + sleigh bells + sparkle chime + synthesized lip-sync fallback) | `src/lib/audio-engine.ts` | Original Web Audio API synthesis authored for SantaLive | First-Party Owned | Yes, 100% royalty-free |
| 5 Procedural 3D Scene Themes (`SnowyVillageTheme`, `CozyFireplaceTheme`, `NorthPoleWorkshopTheme`, `StarrySleighNightTheme`, `GoldenLuxeTheme`) | `src/components/three/themes/*` | Original Three.js / R3F meshes, lighting & shaders | First-Party Owned | Yes, unlimited |
| Snow Globe Hero (`SnowGlobeHero3D.tsx`), Gift Box (`InteractiveGiftBox3D.tsx`), Photo Ornaments (`PhotoOrnaments3D.tsx`) | `src/components/landing/*`, `src/components/three/*` | Original Three.js / R3F components | First-Party Owned | Yes, unlimited |
| Google Fonts (`Cormorant Garamond`, `Plus Jakarta Sans`) | `src/app/layout.tsx` | Google Fonts | SIL Open Font License (OFL 1.1) | Yes |
| Vector UI Icons (`lucide-react`) | `npm` dependency | Lucide Contributors | ISC License | Yes |
| QR Code Generator (`qrcode`) | `npm` dependency | node-qrcode | MIT License | Yes |
| Place Search & Map Deep Links (Nominatim + OpenStreetMap / Google Maps / Apple Maps URLs) | `src/components/studio/LocationPicker.tsx`, `src/components/recipient/EventRsvpDrawer.tsx` | OpenStreetMap Foundation (ODbL) | ODbL (attribution shown in picker) | Move high-volume geocoding to Mapbox/Google Places key in `.env` at scale |

## Replacing `santa.glb` with an Art-Directed Custom Character Later
- Keep the node names **`Jaw`** (for speech-amplitude rotation during voice playback) and **`ScrollProp`** (visible during `reading_scroll`), plus animation clip names **`idle`**, **`wave`**, **`laugh`**, and **`reading_scroll`**.
- Keep the final exported GLB under **500 KB** (Draco + 512px textures max) to preserve sub-3s load times on 4G Android WebViews.
