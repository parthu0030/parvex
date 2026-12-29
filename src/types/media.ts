export interface MediaItem {
  id: string;
  type: "photo" | "video";
  src: string;
  alt: string;
  aspect: "portrait" | "landscape" | "square";
}

export interface Photo extends MediaItem {
  type: "photo";
  category?: string;
  /** Pixel dimensions of the served file — used to lay out without cropping. */
  width?: number;
  height?: number;
  /** Short gallery caption (descriptive only — no invented places or clients). */
  caption?: string;
  /** Original camera file in /public/assets/photography this export came from. */
  source?: string;
  /** Colour original shown in monochrome to match the collection. */
  mono?: boolean;
  /** Who took the photograph — shown as "Photo by …" beneath it. */
  photographer?: string;
}

export interface Video extends MediaItem {
  type: "video";
  category?: string;
  /** Optional poster/still frame shown before playback (no autoplay, per design rules). */
  posterSrc?: string;
  /** Display title (taken from the film's own on-screen title where it has one). */
  title?: string;
  /** Quiet second line under the title, e.g. the event and place. */
  subtitle?: string;
  /** Production credits, shown as film-credit lines ("Edited by …"). Only where known. */
  credits?: { role: string; name: string }[];
  /** Short description of what is actually visible in the film. */
  description?: string;
  /** Short, silent, low-bitrate loop played on hover (desktop only). */
  previewSrc?: string;
  /**
   * Smaller encodes of the same film in newer codecs (AV1, HEVC), best
   * first. The browser plays the first one it supports; `src` (H.264) is
   * the fallback for everything else.
   */
  sources?: { src: string; type: string }[];
  /** Running time in seconds. */
  duration?: number;
  /** Pixel dimensions of the served file. */
  width?: number;
  height?: number;
  /** Original file in /Videos (project root) this web version was made from. */
  source?: string;
}
