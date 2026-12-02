import type { CardRecord } from "./types";

const futureIso = (days: number) => new Date(Date.now() + days * 86400_000).toISOString();
const nowIso = () => new Date().toISOString();

export function createSampleCards(): CardRecord[] {
  return [
    {
      id: "card-sample-party",
      ownerId: "user-demo-creator",
      slug: "snowy-party",
      theme: "snowy-village",
      plan: "premium",
      status: "published",
      passwordHash: null,
      expiresAt: futureIso(90),
      viewsCount: 142,
      createdAt: nowIso(),
      updatedAt: nowIso(),
      content: {
        occasion: "christmas_party",
        theme: "snowy-village",
        title: "Snowlight Christmas Soirée",
        messageHtml:
          "Dear friends, step inside our <b>Snowy Village</b> for mulled cocoa, carols by the tree, and midnight gift surprises under the moonlit sleigh.",
        messagePlain:
          "Dear friends, step inside our Snowy Village for mulled cocoa, carols by the tree, and midnight gift surprises under the moonlit sleigh.",
        senderName: "Aarav & Diya",
        recipientName: "Rhea, Kabir & Friends",
        eventDateTime: "2026-12-24T20:00",
        timezone: "Asia/Kolkata",
        venueName: "The Glasshouse Lawn, Indiranagar",
        addressText: "100 Feet Road, Indiranagar, Bengaluru, Karnataka 560038",
        lat: 12.9716,
        lng: 77.5946,
        dressCode: "Velvet Crimson, Ivory & Gold",
        rsvpEnabled: true,
        musicTrack: "jingle-joy",
        voiceCaptions:
          "Ho ho ho! Aarav and Diya warmly invite Rhea, Kabir and all friends to the Snowlight Christmas Soiree in Indiranagar!",
        media: [
          {
            id: "m-1",
            kind: "photo",
            url: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='320' height='320'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0' stop-color='%23991b1b'/%3E%3Cstop offset='1' stop-color='%231e293b'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='320' height='320' fill='url(%23g)'/%3E%3Ccircle cx='160' cy='125' r='55' fill='%23fde68a' opacity='0.25'/%3E%3Ctext x='160' y='168' text-anchor='middle' fill='%23fef3c7' font-family='Georgia' font-size='28'%3ECocoa %26 Carols%3C/text%3E%3C/svg%3E",
            caption: "Last Winter's Cocoa Toast",
          },
          {
            id: "m-2",
            kind: "photo",
            url: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='320' height='320'%3E%3Cdefs%3E%3ClinearGradient id='g2' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0' stop-color='%23064e3b'/%3E%3Cstop offset='1' stop-color='%230f172a'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='320' height='320' fill='url(%23g2)'/%3E%3Ctext x='160' y='168' text-anchor='middle' fill='%23d1fae5' font-family='Georgia' font-size='28'%3EMidnight Tree%3C/text%3E%3C/svg%3E",
            caption: "Lighting the Pine Tree",
          },
        ],
        surpriseMode: "tap",
        gift: {
          enabled: true,
          mode: "upi_gift",
          upiId: "santalive@upi",
          payeeName: "Aarav & Diya Secret Santa Pool",
          amountInr: 501,
          wishlistUrl: "https://santalive.app/wishlist-demo",
          voucherNote: "Dress warm & bring a tiny wrapped book for our midnight exchange!",
        },
      },
    },
    {
      id: "card-sample-wish",
      ownerId: "user-demo-creator",
      slug: "warm-wish",
      theme: "cozy-fireplace",
      plan: "premium",
      status: "published",
      passwordHash: null,
      expiresAt: futureIso(90),
      viewsCount: 89,
      createdAt: nowIso(),
      updatedAt: nowIso(),
      content: {
        occasion: "christmas_wish",
        theme: "cozy-fireplace",
        title: "Warm Fireside Christmas Wishes",
        messageHtml:
          "May your home glow with laughter, your heart stay light, and every wish you whisper tonight come true with <i>peace &amp; wonder</i>.",
        messagePlain:
          "May your home glow with laughter, your heart stay light, and every wish you whisper tonight come true with peace and wonder.",
        senderName: "Meera & Family",
        recipientName: "Dearest Nani & Family",
        rsvpEnabled: false,
        musicTrack: "fireside-cocoa",
        voiceCaptions: "Merry Christmas Nani! Wishing the whole family warmth, health, and cozy nights by the fire.",
        media: [],
        surpriseMode: "shake",
        gift: {
          enabled: false,
          mode: "upi_gift",
        },
      },
    },
    {
      id: "card-sample-gift",
      ownerId: "user-demo-creator",
      slug: "secret-gift",
      theme: "golden-luxe",
      plan: "business",
      status: "published",
      passwordHash: null,
      expiresAt: futureIso(180),
      viewsCount: 214,
      createdAt: nowIso(),
      updatedAt: nowIso(),
      content: {
        occasion: "gift",
        theme: "golden-luxe",
        title: "Golden Luxe Surprise Gift Box",
        messageHtml:
          "Scratch the golden foil or tap the gift box under the crystal tree to unveil your <mark>holiday surprise</mark>!",
        messagePlain:
          "Scratch the golden foil or tap the gift box under the crystal tree to unveil your holiday surprise!",
        senderName: "Vikram Studio",
        recipientName: "For Ananya",
        rsvpEnabled: true,
        musicTrack: "golden-waltz",
        voiceCaptions: "Hello Ananya! Santa brought a golden surprise box waiting just for you.",
        media: [],
        surpriseMode: "scratch",
        gift: {
          enabled: true,
          mode: "upi_gift",
          upiId: "ananya.gift@okaxis",
          payeeName: "Ananya Holiday Gift",
          amountInr: 1001,
          wishlistUrl: "https://example.com/holiday-treat",
          voucherNote: "Treat yourself to winter coffee & cake on us!",
        },
        customBrandName: "Atelier Lumiere Studio",
      },
    },
  ];
}
