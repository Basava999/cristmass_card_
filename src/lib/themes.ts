import type { OccasionId, ThemeId } from "./types";

export interface ThemeMeta {
  id: ThemeId;
  name: string;
  subtitle: string;
  skyTop: string;
  skyBottom: string;
  accentHex: string;
  snowTint: string;
  bloomIntensity: number;
  previewGradient: string;
}

export const SCENE_THEMES: Record<ThemeId, ThemeMeta> = {
  "snowy-village": {
    id: "snowy-village",
    name: "Snowy Village",
    subtitle: "Warm lantern cottages, evergreen square & moonlit sleigh",
    skyTop: "#050b1a",
    skyBottom: "#172546",
    accentHex: "#f5d061",
    snowTint: "#eef6ff",
    bloomIntensity: 0.72,
    previewGradient: "from-[#091227] via-[#132548] to-[#2e1620]",
  },
  "cozy-fireplace": {
    id: "cozy-fireplace",
    name: "Cozy Fireplace",
    subtitle: "Crackling hearth, velvet stockings & frosted window",
    skyTop: "#1a0a09",
    skyBottom: "#361612",
    accentHex: "#ffb266",
    snowTint: "#fff1e0",
    bloomIntensity: 0.85,
    previewGradient: "from-[#210b09] via-[#4a1c13] to-[#1a0d0b]",
  },
  "north-pole-workshop": {
    id: "north-pole-workshop",
    name: "North Pole Workshop",
    subtitle: "Candy-cane pillars, turning brass gears & toy conveyor",
    skyTop: "#06141f",
    skyBottom: "#182d3d",
    accentHex: "#4ade80",
    snowTint: "#e2f7ff",
    bloomIntensity: 0.75,
    previewGradient: "from-[#091928] via-[#1b3647] to-[#2e1118]",
  },
  "starry-sleigh-night": {
    id: "starry-sleigh-night",
    name: "Starry Sleigh Night",
    subtitle: "Emerald northern lights, alpine peaks & glowing moon",
    skyTop: "#030714",
    skyBottom: "#0c2238",
    accentHex: "#34f5c5",
    snowTint: "#dff5ff",
    bloomIntensity: 0.82,
    previewGradient: "from-[#030714] via-[#0c2d40] to-[#140e2e]",
  },
  "golden-luxe": {
    id: "golden-luxe",
    name: "Golden Luxe",
    subtitle: "Obsidian marble plaza, crystal tree & champagne gold",
    skyTop: "#08060d",
    skyBottom: "#241811",
    accentHex: "#fde68a",
    snowTint: "#fff9e6",
    bloomIntensity: 0.92,
    previewGradient: "from-[#0b0811] via-[#2b1d12] to-[#140e08]",
  },
};

export interface OccasionMeta {
  id: OccasionId;
  label: string;
  group: "christmas" | "festival_pack";
  defaultTheme: ThemeId;
  defaultTitle: string;
  defaultMessageHtml: string;
  defaultDressCode: string;
}

export const OCCASIONS: OccasionMeta[] = [
  {
    id: "christmas_party",
    label: "Christmas Party Invite",
    group: "christmas",
    defaultTheme: "snowy-village",
    defaultTitle: "You're Invited to Our Christmas Eve",
    defaultMessageHtml: "Wishing you a season filled with <b>joy, starlight &amp; warm cocoa</b>! Join us under the snow-globe square.",
    defaultDressCode: "Festive Red & Gold",
  },
  {
    id: "christmas_wish",
    label: "Christmas Wish",
    group: "christmas",
    defaultTheme: "cozy-fireplace",
    defaultTitle: "Merry Christmas & Warm Wishes",
    defaultMessageHtml: "May your hearth glow bright with <b>laughter, cozy warmth &amp; Christmas magic</b> all winter long.",
    defaultDressCode: "Cozy Sweaters",
  },
  {
    id: "new_year",
    label: "New Year Countdown",
    group: "christmas",
    defaultTheme: "golden-luxe",
    defaultTitle: "Ring In 2027 With Us",
    defaultMessageHtml: "Raise a toast to <b>brighter mornings, bold dreams &amp; golden celebrations</b> together at midnight!",
    defaultDressCode: "Champagne Gold & Black",
  },
  {
    id: "gift",
    label: "Santa's Gift Card",
    group: "christmas",
    defaultTheme: "north-pole-workshop",
    defaultTitle: "Santa Left a Special Gift For You",
    defaultMessageHtml: "Fresh off the North Pole conveyor — tap the glowing gift box below to unlock a <b>surprise reward</b>!",
    defaultDressCode: "Holiday Casual",
  },
  {
    id: "diwali",
    label: "Diwali (Template Pack)",
    group: "festival_pack",
    defaultTheme: "golden-luxe",
    defaultTitle: "Shubh Deepavali · Festival of Lights",
    defaultMessageHtml: "May a thousand glowing diyas fill your home with <b>prosperity, peace &amp; golden joy</b> this Deepavali!",
    defaultDressCode: "Ethnic Silk & Festive Gold",
  },
  {
    id: "pongal",
    label: "Pongal (Template Pack)",
    group: "festival_pack",
    defaultTheme: "golden-luxe",
    defaultTitle: "Happy Pongal · Harvest Blessings",
    defaultMessageHtml: "Celebrating abundant harvests, sweet pongal pots overflowing with <b>warmth, gratitude &amp; family smiles</b>!",
    defaultDressCode: "Traditional Pattu / Cotton",
  },
  {
    id: "eid",
    label: "Eid Mubarak (Template Pack)",
    group: "festival_pack",
    defaultTheme: "starry-sleigh-night",
    defaultTitle: "Eid Mubarak Under the Crescent Sky",
    defaultMessageHtml: "Wishing you and your loved ones a blessed Eid shining with <b>grace, lantern light &amp; endless barakah</b>.",
    defaultDressCode: "Festive Emerald & Ivory",
  },
  {
    id: "birthday",
    label: "Birthday (Template Pack)",
    group: "festival_pack",
    defaultTheme: "starry-sleigh-night",
    defaultTitle: "Birthday Magic Under the Stars",
    defaultMessageHtml: "Another unforgettable trip around the sun! Let's celebrate with <b>cake, music &amp; wishes floating high</b>.",
    defaultDressCode: "Party Glam",
  },
  {
    id: "wedding",
    label: "Wedding (Template Pack)",
    group: "festival_pack",
    defaultTheme: "golden-luxe",
    defaultTitle: "Written in the Stars · Wedding Invite",
    defaultMessageHtml: "With blessings and joyful hearts, we invite you to celebrate <b>two souls beginning forever</b> under the golden mandap.",
    defaultDressCode: "Traditional / Cocktail Evening",
  },
];
