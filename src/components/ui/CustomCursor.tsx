"use client";

import { useEffect, useRef } from "react";

/**
 * CustomCursor — PARVEX premium cursor.
 *
 * Architecture:
 * - Uses refs + direct DOM style manipulation — zero React state on mousemove.
 * - requestAnimationFrame-based lerp for smoothness without React render cycles;
 *   the loop sleeps once the ring has caught up with the pointer.
 * - Disabled on touch / coarse pointer devices.
 * - Respects prefers-reduced-motion (instant follow, no lerp).
 * - pointer-events: none — never blocks clicks.
 * - Theme-aware: white over dark surfaces, near-black over light ones. The
 *   site's dark theme is marked per section (data-nav-theme="dark", the same
 *   marker the Navbar inverts on) and by the full-screen viewers
 *   (role="dialog"); dark buttons, the nav pill, translucent overlays and
 *   photos inside light sections are read from what is painted under the
 *   pointer. Colours live in CSS variables and ease over 200ms.
 * - Works under a browser's forced dark mode. The cursor opts out of being
 *   repainted. Chrome's Auto Dark Mode is detected, so surfaces are read as
 *   it paints them. Safari's Adaptive Dark Mode hides itself from scripts,
 *   so over the near-white surfaces it would darken the cursor inverts what
 *   is actually painted instead: black on a white page, white on one the
 *   browser has darkened.
 */

/**
 * Ink of the cursor: "light" = white with a soft glow (dark surfaces),
 * "dark" = near-black (mid-tones and photos), "invert" = white blended with
 * difference (near-white page surfaces: black on white, white where the
 * browser has darkened them).
 */
type Tone = "light" | "dark" | "invert";
type Surface = { rgb: RGB; photo: boolean };
type RGB = [number, number, number];
type RGBA = [number, number, number, number];

const DARK_THEME = '[data-nav-theme="dark"], [role="dialog"]';
const DARK_SURFACE: RGB = [10, 10, 10];
const PAGE: RGB = [255, 255, 255];
// Relative-luminance thresholds either side of the white/black contrast
// crossover (~0.18), so a mid-grey edge can't flip the cursor back and forth.
const TO_LIGHT_BELOW = 0.16;
const TO_DARK_ABOVE = 0.2;

let probe: CanvasRenderingContext2D | null = null;
function getProbe() {
  if (!probe) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 3;
    probe = canvas.getContext("2d", { willReadFrequently: true });
  }
  return probe;
}

// Computed colours arrive as rgb(), lab() or oklab() (Tailwind's opacity
// modifiers), so normalise them by painting one pixel. Cached per string.
const colourCache = new Map<string, RGBA | null>();
function parseColour(value: string): RGBA | null {
  if (!value || value === "transparent" || value === "rgba(0, 0, 0, 0)") return null;
  const cached = colourCache.get(value);
  if (cached !== undefined) return cached;
  const ctx = getProbe();
  if (!ctx) return null;
  const sentinel = "#010203";
  ctx.fillStyle = sentinel;
  ctx.fillStyle = value;
  let rgba: RGBA | null = null;
  if (ctx.fillStyle !== sentinel) {
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
    rgba = a ? [r, g, b, a / 255] : null;
  }
  colourCache.set(value, rgba);
  return rgba;
}

const channel = (c: number) => {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};
const luminance = ([r, g, b]: RGB | RGBA) =>
  0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
// Perceived brightness on a 0–255 scale — the measure browsers' forced dark
// modes use to decide which backgrounds to darken.
const brightness = ([r, g, b]: RGB | RGBA) => 0.299 * r + 0.587 * g + 0.114 * b;
// Page surfaces brighter than this are ones a dark mode darkens (Chrome's
// cut-off is 205), so the cursor inverts what is painted there.
const NEAR_WHITE = 200;

/*
 * Forced dark — Chrome's "Auto Dark Mode for Web Contents" (and the same
 * feature in other Chromium browsers) repaints light backgrounds dark at paint
 * time. Computed styles still report the original colours, so without help
 * the cursor would pick black ink over a white section that is actually
 * painted near-black, and the browser would also darken the cursor's own
 * white ink (the cursor opts out of that with `color-scheme: only light`).
 *
 * The mode can't be queried directly, but it also darkens the system colour
 * Canvas for elements that haven't opted out — even when the OS is dark and
 * forced dark is off, a `color-scheme: normal` element keeps a white Canvas.
 */
function detectForcedDark(): boolean {
  const el = document.createElement("div");
  el.style.cssText =
    "position:fixed;top:0;left:0;width:0;height:0;visibility:hidden;pointer-events:none;color-scheme:normal;background-color:Canvas";
  document.body.appendChild(el);
  const canvas = parseColour(getComputedStyle(el).backgroundColor);
  el.remove();
  return !!canvas && luminance(canvas) < 0.5;
}

// What forced dark paints for a background: colours brighter than 205 on
// the 0–255 brightness scale (0.299R + 0.587G + 0.114B) have their lightness
// inverted — white → rgb(18,18,18), #F5F5F5 → rgb(34,34,34), a 206 grey →
// rgb(64,64,64); everything else, and photos, are left alone (measured in
// Chrome 159). Returned as a neutral grey of that lightness, which is all
// the tone choice needs; alpha is kept, as the browser keeps it.
function forcedDarkPaint(c: RGBA): RGBA {
  const a = c[3];
  if (brightness(c) <= 205) return c;
  const y = luminance(c);
  const lightness = y > 0.008856 ? 116 * Math.cbrt(y) - 16 : 903.3 * y;
  const inverted = Math.max(6, 126 - 1.2 * lightness);
  const y2 = ((inverted + 16) / 116) ** 3;
  const v = 255 * (y2 <= 0.0031308 ? 12.92 * y2 : 1.055 * y2 ** (1 / 2.4) - 0.055);
  return [v, v, v, a];
}

// Average colour of the patch of an <img> under the ring, honouring
// object-fit / object-position. Null when it can't be read (not loaded,
// cross-origin, pointer over letterboxing) so the surfaces behind decide.
const unreadable = new WeakSet<HTMLImageElement>();
function sampleImage(img: HTMLImageElement, x: number, y: number): RGB | null {
  if (unreadable.has(img) || !img.complete || !img.naturalWidth) return null;
  const box = img.getBoundingClientRect();
  if (!box.width || !box.height) return null;
  const nw = img.naturalWidth;
  const nh = img.naturalHeight;
  const style = getComputedStyle(img);
  let sx = box.width / nw;
  let sy = box.height / nh;
  const fit = style.objectFit;
  if (fit === "cover" || fit === "contain" || fit === "scale-down" || fit === "none") {
    let s = fit === "cover" ? Math.max(sx, sy) : fit === "none" ? 1 : Math.min(sx, sy);
    if (fit === "scale-down") s = Math.min(1, s);
    sx = sy = s;
  }
  const [posX, posY] = style.objectPosition.split(" ");
  const offset = (v: string | undefined, free: number) =>
    v?.endsWith("%") ? (parseFloat(v) / 100) * free : v?.endsWith("px") ? parseFloat(v) : free / 2;
  const left = box.left + offset(posX, box.width - nw * sx);
  const top = box.top + offset(posY, box.height - nh * sy);
  const R = 12;
  const x0 = Math.max(0, (x - R - left) / sx);
  const y0 = Math.max(0, (y - R - top) / sy);
  const x1 = Math.min(nw, (x + R - left) / sx);
  const y1 = Math.min(nh, (y + R - top) / sy);
  if (x1 <= x0 || y1 <= y0) return null;
  const ctx = getProbe();
  if (!ctx) return null;
  try {
    ctx.clearRect(0, 0, 3, 3);
    ctx.drawImage(img, x0, y0, x1 - x0, y1 - y0, 0, 0, 3, 3);
    const d = ctx.getImageData(0, 0, 3, 3).data;
    let r = 0;
    let g = 0;
    let b = 0;
    let a = 0;
    for (let i = 0; i < d.length; i += 4) {
      const w = d[i + 3];
      r += d[i] * w;
      g += d[i + 1] * w;
      b += d[i + 2] * w;
      a += w;
    }
    return a > 255 * 4.5 ? [r / a, g / a, b / a] : null;
  } catch {
    unreadable.add(img);
    return null;
  }
}

// The colour actually painted under (x, y): walk the hit-test stack from the
// top, composite translucent layers, stop at the first opaque surface, a dark
// theme marker or a readable photo. Under forced dark, background colours are
// taken as the browser repaints them. `photo` says the colour came from an
// image, which dark modes leave alone.
function surfaceAt(x: number, y: number, forcedDark: boolean): Surface {
  const layers: RGBA[] = [];
  let base: RGB | null = null;
  let photo = false;
  const paint = (c: RGBA) => (forcedDark ? forcedDarkPaint(c) : c);

  // Fixed chrome that ignores pointer events (the header's frosted bar) still
  // paints over the page, so it never shows up in elementsFromPoint. Its tint
  // sits below its own children (the header's links) and above everything
  // else, so it is inserted when the walk first leaves it.
  const overlays: { el: HTMLElement; tint: RGBA }[] = [];
  document.querySelectorAll<HTMLElement>("[data-cursor-overlay]").forEach((el) => {
    const r = el.getBoundingClientRect();
    if (x < r.left || x > r.right || y < r.top || y > r.bottom) return;
    const tint = parseColour(getComputedStyle(el).backgroundColor);
    if (tint) overlays.push({ el, tint: paint(tint) });
  });

  for (const el of document.elementsFromPoint(x, y)) {
    for (let i = overlays.length - 1; i >= 0; i--) {
      if (!overlays[i].el.contains(el)) {
        layers.push(overlays[i].tint);
        overlays.splice(i, 1);
      }
    }
    if (el.matches(DARK_THEME)) {
      base = DARK_SURFACE;
      break;
    }
    const style = getComputedStyle(el);
    const opacity = parseFloat(style.opacity);
    if (el instanceof HTMLImageElement) {
      if (opacity < 0.5) continue;
      const sample = sampleImage(el, x, y);
      if (sample) {
        base = sample;
        photo = true;
        break;
      }
      continue;
    }
    const parsed = parseColour(style.backgroundColor);
    if (!parsed) continue;
    const c = paint(parsed);
    const alpha = c[3] * opacity;
    if (alpha >= 0.99) {
      base = [c[0], c[1], c[2]];
      break;
    }
    if (alpha > 0.02) layers.push([c[0], c[1], c[2], alpha]);
  }

  const page = paint([...PAGE, 1]);
  const out: RGB = base ? [...base] : [page[0], page[1], page[2]];
  for (let i = layers.length - 1; i >= 0; i--) {
    const [r, g, b, a] = layers[i];
    out[0] = r * a + out[0] * (1 - a);
    out[1] = g * a + out[1] * (1 - a);
    out[2] = b * a + out[2] * (1 - a);
  }
  return { rgb: out, photo };
}

export function CustomCursor() {
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const posRef = useRef({ x: -100, y: -100 });
  const ringPosRef = useRef({ x: -100, y: -100 });
  const rafRef = useRef<number>(0);
  const isReducedMotion = useRef(false);

  useEffect(() => {
    // Hide on non-pointer or touch devices
    const mq = window.matchMedia("(pointer: coarse)");
    if (mq.matches) return;

    isReducedMotion.current = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const dot = dotRef.current;
    const ring = ringRef.current;
    const label = labelRef.current;
    if (!dot || !ring || !label) return;

    // Show cursor elements
    dot.style.opacity = "1";
    ring.style.opacity = "1";

    // Hide native cursor
    document.documentElement.style.cursor = "none";

    // Tone checks run at the start of a frame (before any style writes): at
    // once after the hovered element changes or the page scrolls, every frame
    // for a moment after a hover (so hover fills that fade to black are
    // caught), and every 200ms otherwise (dialogs opening, photos under a
    // moving pointer).
    let tone: Tone = "dark";
    let forcedDark = detectForcedDark();
    let toneDirty = false;
    let boostUntil = 0;
    let lastToneCheck = 0;
    let inside = false;

    const updateTone = () => {
      const { x, y } = posRef.current;
      if (x < 0 || y < 0) return;
      const surface = surfaceAt(x, y, forcedDark);
      const l = luminance(surface.rgb);
      let next: Tone =
        tone === "light" ? (l > TO_DARK_ABOVE ? "dark" : "light") : l < TO_LIGHT_BELOW ? "light" : "dark";
      // A near-white page surface may be painted dark by a browser dark mode
      // that the page can't see (Safari's), so invert what is painted there.
      if (next === "dark" && !surface.photo && brightness(surface.rgb) > NEAR_WHITE) next = "invert";
      if (next !== tone || ring.dataset.tone !== next) {
        // "dark" and "invert" both read black on a white page: swap them
        // without easing the ink, or the ring would flash pale in between.
        if ((tone === "dark" && next === "invert") || (tone === "invert" && next === "dark")) {
          ring.dataset.snap = "";
          dot.dataset.snap = "";
          requestAnimationFrame(() => {
            delete ring.dataset.snap;
            delete dot.dataset.snap;
          });
        }
        tone = next;
        ring.dataset.tone = next;
        dot.dataset.tone = next;
      }
    };

    // The frame loop runs only while there is something to do: the ring
    // catching up with the pointer, or a tone check due. Once the ring has
    // settled it stops, and a check every 200ms (one frame each) catches
    // what changes under a still pointer — a dialog opening, a preview
    // playing. Any pointer or scroll event starts it again.
    let idleTimer = 0;
    const wake = () => {
      if (!rafRef.current) rafRef.current = requestAnimationFrame(animate);
    };

    const onMouseMove = (e: MouseEvent) => {
      inside = true;
      posRef.current = { x: e.clientX, y: e.clientY };
      // Dot follows immediately
      dot.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
      wake();
    };

    const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
    const lerpFactor = isReducedMotion.current ? 1 : 0.1;

    const animate = (now: number) => {
      rafRef.current = 0;
      if (inside && (toneDirty || now < boostUntil || now - lastToneCheck > 200)) {
        toneDirty = false;
        lastToneCheck = now;
        updateTone();
      }

      const { x: tx, y: ty } = posRef.current;
      const rx = ringPosRef.current.x;
      const ry = ringPosRef.current.y;

      const nx = lerp(rx, tx, lerpFactor);
      const ny = lerp(ry, ty, lerpFactor);

      const moving = Math.abs(nx - rx) > 0.01 || Math.abs(ny - ry) > 0.01;
      if (moving) {
        ringPosRef.current = { x: nx, y: ny };
        ring.style.transform = `translate(${nx}px, ${ny}px)`;
      }

      if (moving || toneDirty || now < boostUntil) {
        rafRef.current = requestAnimationFrame(animate);
      } else if (inside && !idleTimer) {
        idleTimer = window.setTimeout(() => {
          idleTimer = 0;
          toneDirty = true;
          wake();
        }, 200);
      }
    };

    wake();

    // Cursor state: expand on interactive elements
    const onMouseOver = (e: MouseEvent) => {
      const target = e.target as HTMLElement;

      toneDirty = true;
      boostUntil = performance.now() + 450;
      wake();

      const interactive = target.closest(
        "a, button, [data-cursor], [role='button'], input, textarea, select, label"
      ) as HTMLElement | null;

      if (interactive) {
        const cursorLabel = interactive.getAttribute("data-cursor") || "";
        ring.setAttribute("data-expanded", "true");
        if (cursorLabel && label) {
          label.textContent = cursorLabel;
          label.style.opacity = "1";
        }
      } else {
        ring.removeAttribute("data-expanded");
        if (label) {
          label.style.opacity = "0";
          label.textContent = "";
        }
      }
    };

    // Content moving under a still pointer (wheel, trackpad, Lenis) changes
    // what the cursor sits on without any mouse event.
    const onScroll = () => {
      toneDirty = true;
      wake();
    };

    // Chromium may switch forced dark with the browser's own light/dark theme.
    const schemeQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const onSchemeChange = () => {
      forcedDark = detectForcedDark();
      toneDirty = true;
      wake();
    };

    const onMouseLeave = () => {
      inside = false;
      dot.style.opacity = "0";
      ring.style.opacity = "0";
    };

    const onMouseEnter = () => {
      inside = true;
      toneDirty = true;
      wake();
      dot.style.opacity = "1";
      ring.style.opacity = "1";
    };

    document.addEventListener("mousemove", onMouseMove, { passive: true });
    document.addEventListener("mouseover", onMouseOver, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    schemeQuery.addEventListener("change", onSchemeChange);
    document.documentElement.addEventListener("mouseleave", onMouseLeave);
    document.documentElement.addEventListener("mouseenter", onMouseEnter);

    return () => {
      document.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("mouseover", onMouseOver);
      window.removeEventListener("scroll", onScroll);
      schemeQuery.removeEventListener("change", onSchemeChange);
      document.documentElement.removeEventListener("mouseleave", onMouseLeave);
      document.documentElement.removeEventListener("mouseenter", onMouseEnter);
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
      window.clearTimeout(idleTimer);
      document.documentElement.style.cursor = "";
    };
  }, []);

  return (
    <>
      {/* Dot — follows pointer instantly */}
      <div
        ref={dotRef}
        aria-hidden="true"
        className="cursor-dot"
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          width: 6,
          height: 6,
          borderRadius: "50%",
          backgroundColor: "var(--cursor-ink)",
          pointerEvents: "none",
          zIndex: 9999,
          opacity: 0,
          transform: "translate(-100px, -100px)",
          marginTop: -3,
          marginLeft: -3,
          willChange: "transform",
          transition: "background-color 200ms ease-out",
        }}
      />
      {/* Ring — lerp-follows for smooth feel */}
      <div
        ref={ringRef}
        aria-hidden="true"
        className="cursor-ring"
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          width: 36,
          height: 36,
          borderRadius: "50%",
          border: "1.5px solid var(--cursor-ink)",
          pointerEvents: "none",
          zIndex: 9998,
          opacity: 0,
          transform: "translate(-100px, -100px)",
          marginTop: -18,
          marginLeft: -18,
          willChange: "transform",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          transition:
            "width 300ms cubic-bezier(0.16, 1, 0.3, 1), height 300ms cubic-bezier(0.16, 1, 0.3, 1), margin 300ms cubic-bezier(0.16, 1, 0.3, 1), background-color 200ms ease-out, border-color 200ms ease-out, box-shadow 200ms ease-out",
        }}
        data-expanded={undefined}
      >
        <span
          ref={labelRef}
          style={{
            fontSize: 9,
            fontWeight: 600,
            letterSpacing: "0.12em",
            textTransform: "uppercase",
            color: "var(--cursor-paper)",
            opacity: 0,
            transition: "opacity 200ms ease-out, color 200ms ease-out",
            userSelect: "none",
            whiteSpace: "nowrap",
          }}
        />
      </div>

      {/* Cursor theme + expansion styles */}
      <style>{`
        .cursor-dot,
        .cursor-ring {
          --cursor-ink: #0a0a0a;
          --cursor-paper: #ffffff;
          /* Keep a browser's forced dark mode from repainting the ink —
             the tone logic already accounts for it. */
          color-scheme: light only;
        }
        .cursor-dot[data-tone="light"],
        .cursor-ring[data-tone="light"],
        .cursor-dot[data-tone="invert"],
        .cursor-ring[data-tone="invert"] {
          --cursor-ink: #ffffff;
          --cursor-paper: #0a0a0a;
        }
        .cursor-ring[data-tone="light"] {
          box-shadow: 0 0 10px rgba(255, 255, 255, 0.22);
        }
        .cursor-dot[data-tone="invert"],
        .cursor-ring[data-tone="invert"] {
          mix-blend-mode: difference;
        }
        .cursor-dot[data-snap] {
          transition: none !important;
        }
        .cursor-ring[data-snap] {
          transition-property: width, height, margin, box-shadow !important;
        }
        .cursor-ring[data-snap] > span {
          transition-property: opacity !important;
        }
        .cursor-ring[data-expanded="true"] {
          width: 60px;
          height: 60px;
          margin-top: -30px;
          margin-left: -30px;
          background-color: var(--cursor-ink);
        }
        @media (pointer: coarse) {
          .cursor-dot,
          .cursor-ring {
            display: none !important;
          }
        }
      `}</style>
    </>
  );
}
