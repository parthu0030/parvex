import type { Video } from "@/types";

/**
 * PARVEX — videography portfolio (Videography Showcase).
 *
 * Every film here is Parvex's own work. Originals stay untouched in the
 * `Videos/` folder at the project root (`source`). The site serves
 * web-ready versions from /public/videos:
 *   - 720p H.264 originals: streams copied as-is (no re-encode), only
 *     remuxed with +faststart so playback starts before the download ends.
 *   - 4K originals (HEVC or H.264), or any original over GitHub's 100 MB
 *     file limit: re-encoded once to 1080×1920 H.264 (CRF 21, ≤ 6 Mbps;
 *     audio copied where it is already AAC) — HEVC doesn't play in
 *     Chrome/Firefox.
 *   - Those 1080p films also come in smaller encodes made from the same
 *     originals (1080×1920, 30 fps, same audio): HEVC (x265) and AV1
 *     (SVT-AV1), capped at 4.5 Mbps, quality setting chosen per film so the
 *     measured picture quality (VMAF against the original) is at least that
 *     of the H.264 file. A film only lists an encode that passed that check.
 *     The player picks the first one the browser can play; H.264 remains
 *     the fallback.
 * Posters are single frames from each film; previews are 6-second silent
 * 540p loops used only on hover.
 *
 * Titles use each film's own on-screen title where it has one. Descriptions
 * stick to what is visible in the footage — no invented places or clients.
 */
const V = "/videos";

// HEVC first: decoded in hardware on Apple devices and most Android and
// Windows machines. AV1 next (Firefox, and Chrome without HEVC support).
const HEVC = 'video/mp4; codecs="hvc1.1.6.L120.90, mp4a.40.2"';
const AV1 = 'video/mp4; codecs="av01.0.08M.10, mp4a.40.2"';
const smallerEncodes = (id: string, codecs: ("hevc" | "av1")[] = ["hevc", "av1"]) =>
  codecs.map((c) => ({ src: `${V}/${id}.${c}.mp4`, type: c === "hevc" ? HEVC : AV1 }));

/** Production credits, filming first, as they read under each title. */
const filmCredits = (filmedBy: string, editedBy = "Parth Panchal") => [
  { role: "Filmed by", name: filmedBy },
  { role: "Edited by", name: editedBy },
];

export const VIDEO_CATEGORIES = ["Event", "Travel", "Behind the Scenes", "Food"] as const;

export const VIDEOGRAPHY: Video[] = [
  {
    id: "navratri-nights",
    type: "video",
    title: "Navshakti — Volunteer's Meet",
    credits: filmCredits("Parth Panchal"),
    category: "Event",
    description:
      "An open-air evening for Navratri 2026 — musicians seated cross-legged on a low platform, a crowd packed in close, and a host moving through it, holding out a phone to collect reactions.",
    src: `${V}/navratri-nights.mp4`,
    sources: smallerEncodes("navratri-nights"),
    posterSrc: `${V}/posters/navratri-nights.jpg`,
    previewSrc: `${V}/previews/navratri-nights.mp4`,
    alt: "Musicians performing seated on a raised platform at a night-time outdoor gathering, surrounded by an audience",
    aspect: "portrait",
    width: 1080,
    height: 1920,
    duration: 94,
    source: "F857983A-890A-4FF2-BF5F-EBAF9F17554C.MP4",
  },
  {
    id: "ladakh",
    type: "video",
    title: "Ladakh",
    credits: filmCredits("Pritesh Pokiya"),
    category: "Travel",
    description:
      "A short film of the high desert, opening on “A place can't be that beautiful” — prayer flags snapping in the wind, a shepherd with his flock, a wind-ruffled lake, market streets after dark and an observatory under cloud.",
    src: `${V}/ladakh.mp4`,
    posterSrc: `${V}/posters/ladakh.jpg`,
    previewSrc: `${V}/previews/ladakh.mp4`,
    alt: "A turquoise lake seen from a high, barren slope under heavy cloud",
    aspect: "portrait",
    width: 720,
    height: 1280,
    duration: 11,
    source: "Video-40266.mp4",
  },
  {
    id: "festive-fashion-behind-the-scenes",
    type: "video",
    title: "Festive Wear — Behind the Scenes",
    credits: filmCredits("Parth Panchal"),
    category: "Behind the Scenes",
    description:
      "On set for a traditional-wear shoot: models in vivid lehengas against a deep red backdrop, haze cut by hard light, last touches from make-up, and the camera team working between setups.",
    src: `${V}/festive-fashion-behind-the-scenes.mp4`,
    posterSrc: `${V}/posters/festive-fashion-behind-the-scenes.jpg`,
    previewSrc: `${V}/previews/festive-fashion-behind-the-scenes.mp4`,
    alt: "Three models in colourful traditional outfits laughing together in front of a red studio backdrop",
    aspect: "portrait",
    width: 720,
    height: 1280,
    duration: 28,
    source: "Video-90191.mp4",
  },
  {
    id: "cakebae-behind-the-scenes",
    type: "video",
    title: "Behind the Scene ft. cakebae",
    credits: filmCredits("Parth Panchal"),
    category: "Behind the Scenes",
    description:
      "A dessert product shoot seen from the side of the set — gift hampers, pastry boxes and a cocoa-dusted tray styled by hand, each arrangement checked on a tripod-mounted camera before the shot.",
    src: `${V}/cakebae-behind-the-scenes.mp4`,
    posterSrc: `${V}/posters/cakebae-behind-the-scenes.jpg`,
    previewSrc: `${V}/previews/cakebae-behind-the-scenes.mp4`,
    alt: "A styled table of pastries and a ribbon-wrapped gift hamper on a soft beige set",
    aspect: "portrait",
    width: 720,
    height: 1280,
    duration: 29,
    source: "Video-29800.mp4",
  },
  {
    id: "eggless-french-toast",
    type: "video",
    title: "Eggless French Toast",
    credits: filmCredits("Parth Panchal"),
    category: "Food",
    description:
      "A recipe film in soft daylight: batter whisked in a wooden bowl, butter on the pan, the flip, then maple, raspberries and a final dusting of powdered sugar.",
    src: `${V}/eggless-french-toast.mp4`,
    sources: smallerEncodes("eggless-french-toast"),
    posterSrc: `${V}/posters/eggless-french-toast.jpg`,
    previewSrc: `${V}/previews/eggless-french-toast.mp4`,
    alt: "A stack of golden French toast glazed with maple on a white plate",
    aspect: "portrait",
    width: 1080,
    height: 1920,
    duration: 49,
    source: "B936F573-10FB-4BC3-A3A4-D166BA653BD7.mp4",
  },
  {
    id: "choco-chana-power-bites",
    type: "video",
    title: "Choco Chana Power Bites",
    credits: filmCredits("Parth Panchal"),
    category: "Food",
    description:
      "On a pale stone counter: chickpeas, dates and cocoa blended and pressed into a lined glass dish, finished with a chocolate layer and walnuts, then served stacked on a glass cake stand under a cloche.",
    src: `${V}/choco-chana-power-bites.mp4`,
    posterSrc: `${V}/posters/choco-chana-power-bites.jpg`,
    previewSrc: `${V}/previews/choco-chana-power-bites.mp4`,
    alt: "Chocolate-topped bites with walnuts stacked on a glass cake stand beside a cloche",
    aspect: "portrait",
    width: 720,
    height: 1280,
    duration: 42,
    source: "Video-38191.mp4",
  },
  {
    id: "protein-punch-sandwich",
    type: "video",
    title: "Protein Punch Sandwich",
    credits: filmCredits("Parth Panchal"),
    category: "Food",
    description:
      "A recipe film on a pale counter: grated fillings, carrot, capsicum and coriander tipped into a wooden bowl and mixed, spread thick on bread, then grill-pressed until striped and golden and served on a white plate.",
    src: `${V}/protein-punch-sandwich.mp4`,
    sources: smallerEncodes("protein-punch-sandwich"),
    posterSrc: `${V}/posters/protein-punch-sandwich.jpg`,
    previewSrc: `${V}/previews/protein-punch-sandwich.mp4`,
    alt: "A golden, grill-striped sandwich on an open sandwich press",
    aspect: "portrait",
    width: 1080,
    height: 1920,
    duration: 50,
    source: "7FADB691-282C-4E62-9AAB-8AD650535280.mov",
  },
  {
    id: "kankotri-lekhan",
    type: "video",
    title: "Kankotri Lekhan",
    credits: filmCredits("Parth Panchal"),
    category: "Event",
    description:
      "The writing of the first wedding invitation: a floor laid with rose petals and white blooms, cards and peacock-feather pens on flower-edged stools, family arriving, the couple writing side by side, and an embrace from an elder.",
    src: `${V}/kankotri-lekhan.mp4`,
    // No AV1: it fell short of the H.264 file in one fast transition.
    sources: smallerEncodes("kankotri-lekhan", ["hevc"]),
    posterSrc: `${V}/posters/kankotri-lekhan.jpg`,
    previewSrc: `${V}/previews/kankotri-lekhan.mp4`,
    alt: "A hennaed hand writing a wedding invitation with a peacock-feather pen, on a stool edged with white flowers and rose petals",
    aspect: "portrait",
    width: 1080,
    height: 1920,
    duration: 54,
    source: "CB37A941-9942-415D-B4CF-162E0A1F1E2D.mov",
  },
  {
    id: "rj-kunal-udaipur-reel",
    type: "video",
    title: "Rj Kunal Udaipur Reel",
    subtitle: "BNI Event | Udaipur",
    credits: [
      { role: "Edited by", name: "Parth Panchal" },
      { role: "Filmed by", name: "Bioscope" },
    ],
    category: "Event",
    description:
      "A daytime gathering on a lawn below green hills: the host, mic in hand in an embroidered pale-blue blazer, works a crowd on white chairs beside purple drapes — a glass raised, a hug between guests, dancing in the aisle, and a singer taking the mic at the close.",
    src: `${V}/rj-kunal-udaipur-reel.mp4`,
    sources: smallerEncodes("rj-kunal-udaipur-reel"),
    posterSrc: `${V}/posters/rj-kunal-udaipur-reel.jpg`,
    previewSrc: `${V}/previews/rj-kunal-udaipur-reel.mp4`,
    alt: "The host in sunglasses and an embroidered pale-blue blazer speaking into a microphone in front of purple drapes and white flowers",
    aspect: "portrait",
    width: 1080,
    height: 1920,
    duration: 69,
    source: "RJ Kunal Udaipur Reel.mp4",
  },
];

/** Featured projects — the large, alternating treatment, in this order. */
export const FEATURED_VIDEO_IDS = ["navratri-nights", "rj-kunal-udaipur-reel", "kankotri-lekhan"] as const;

/**
 * The categorised collections that follow the featured projects, in page
 * order. A film appears once: featured films are never repeated here, and
 * any film not listed anywhere still shows, in a trailing "More films" group.
 * `mirror` sets the heading flush right, beside a two-column card grid, so
 * a collection reads as its own section while sharing the same card and
 * player. `mixed` names each card's category, for groups of mixed films.
 */
export const VIDEO_COLLECTIONS: readonly {
  id: string;
  title: string;
  videoIds: readonly string[];
  mirror?: boolean;
  mixed?: boolean;
}[] = [
  {
    id: "other-videos",
    title: "Other Videos",
    videoIds: ["ladakh"],
    mixed: true,
  },
  {
    id: "food-and-recipes",
    title: "Food & Recipes",
    videoIds: ["protein-punch-sandwich", "eggless-french-toast", "choco-chana-power-bites"],
  },
  {
    id: "behind-the-scenes",
    title: "Behind the Scenes",
    videoIds: ["festive-fashion-behind-the-scenes", "cakebae-behind-the-scenes"],
    mirror: true,
  },
];

/** The Videography Showcase case study is the home of the film portfolio. */
export const VIDEOGRAPHY_SHOWCASE_SLUG = "videography-showcase";

export function formatDuration(seconds?: number): string {
  if (!seconds) return "";
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}
