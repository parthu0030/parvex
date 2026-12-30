"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { Container } from "@/components/ui/Container";
import { InstagramLink } from "@/components/ui/InstagramLink";
import { FEATURED_VIDEO_IDS, VIDEOGRAPHY, VIDEO_COLLECTIONS, formatDuration } from "@/data/videography";
import { useReveal, useRevealChildren } from "@/hooks/useReveal";
import { VideoCredits, VideoFrame, VideoMeta } from "@/components/videography/VideoCard";
import { VideoPlayer } from "@/components/videography/VideoPlayer";
import { cn } from "@/lib/utils";
import type { Video } from "@/types";

type OpenFilm = (video: Video, trigger: HTMLElement) => void;

interface Collection {
  id: string;
  title: string;
  videos: Video[];
  /** A group that mixes categories, so its cards name theirs. */
  mixed?: boolean;
  /** Heading flush right beside a two-column grid — the section's own look. */
  mirror?: boolean;
}

const FEATURED_ID = "featured-projects";

const filmCount = (n: number) => `${n} ${n === 1 ? "film" : "films"}`;
const runningTime = (videos: Video[]) => formatDuration(videos.reduce((n, v) => n + (v.duration ?? 0), 0));
const pad = (n: number) => String(n).padStart(2, "0");

/**
 * VideoPortfolio — Parvex's film work, on the Videography Showcase page.
 *
 * Two tiers, in this order: featured projects in large alternating split
 * layouts, then the categorised collections (Other Videos, Food & Recipes,
 * Behind the Scenes) as rows of smaller 9:16 cards. Every film uses the same card,
 * hover preview and player. Nothing autoplays with sound; posters load
 * lazily, hover previews load on first hover, and full films load only when
 * opened in the player.
 */
export function VideoPortfolio() {
  const headerRef = useReveal<HTMLDivElement>({ threshold: 0.1 });
  const [open, setOpen] = useState<number | null>(null);
  const lastTrigger = useRef<HTMLElement | null>(null);

  // Each film is placed exactly once. Viewer order = on-screen order.
  const { featured, collections, order } = useMemo(() => {
    const placed = new Set<string>();
    const take = (ids: readonly string[]) => {
      const out: Video[] = [];
      for (const id of ids) {
        const video = VIDEOGRAPHY.find((v) => v.id === id);
        if (video && !placed.has(video.id)) {
          placed.add(video.id);
          out.push(video);
        }
      }
      return out;
    };

    const featured = take(FEATURED_VIDEO_IDS);
    const collections: Collection[] = VIDEO_COLLECTIONS.map((c) => ({
      id: c.id,
      title: c.title,
      videos: take(c.videoIds),
      mixed: c.mixed,
      mirror: c.mirror,
    }));
    // Never drop a film that hasn't been given a section yet.
    const unplaced = VIDEOGRAPHY.filter((v) => !placed.has(v.id));
    if (unplaced.length > 0) {
      collections.push({ id: "more-films", title: "More films", videos: unplaced, mixed: true });
    }
    const shown = collections.filter((c) => c.videos.length > 0);
    return { featured, collections: shown, order: [...featured, ...shown.flatMap((c) => c.videos)] };
  }, []);

  const openFilm = useCallback<OpenFilm>(
    (video, trigger) => {
      lastTrigger.current = trigger;
      setOpen(order.indexOf(video));
    },
    [order]
  );
  const close = useCallback(() => {
    setOpen(null);
    lastTrigger.current?.focus();
  }, []);
  const numberOf = useCallback((video: Video) => order.indexOf(video) + 1, [order]);

  if (VIDEOGRAPHY.length === 0) return null;

  const sections = [
    ...(featured.length > 0 ? [{ id: FEATURED_ID, title: "Featured Projects" }] : []),
    ...collections.map((c) => ({ id: c.id, title: c.title })),
  ];

  return (
    <section
      id="films"
      data-nav-theme="dark"
      className="bg-[#0A0A0A] text-white py-24 md:py-32 lg:py-40"
      aria-labelledby="films-heading"
    >
      <Container>
        {/* Intro */}
        <div
          ref={headerRef}
          data-reveal
          className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-end pb-8 md:pb-16"
        >
          <div className="lg:col-span-7 flex flex-col gap-7">
            <span className="eyebrow !text-white/40">Films</span>
            <h2
              id="films-heading"
              className="font-semibold tracking-[-0.045em] leading-[0.98]"
              style={{ fontSize: "clamp(40px, 6.4vw, 92px)" }}
            >
              Stories told
              <span className="font-light italic text-white/45"> in motion.</span>
            </h2>
            <p className="text-[16px] md:text-[18px] text-white/60 leading-[1.75] max-w-[560px]">
              Events, travel, product sets and recipes — shot vertical for the
              way people actually watch now. Hover to preview, click to play
              with sound.
            </p>
            <InstagramLink label="More films on Instagram" />
          </div>
          <div className="lg:col-span-5">
            <dl className="grid grid-cols-3 border-t border-white/10">
              {[
                { label: "Films", value: String(VIDEOGRAPHY.length) },
                { label: "Featured", value: String(featured.length) },
                { label: "Running time", value: runningTime(VIDEOGRAPHY) },
              ].map((s) => (
                <div key={s.label} className="flex flex-col gap-1.5 pt-5">
                  <dt className="text-[11px] tracking-[0.16em] uppercase text-white/40">{s.label}</dt>
                  <dd className="text-[24px] md:text-[30px] font-semibold tracking-[-0.03em] tabular-nums">{s.value}</dd>
                </div>
              ))}
            </dl>
            {/* In-page index — the showcase's structure at a glance. */}
            <nav aria-label="Showcase sections" className="pt-5">
              <ul className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] text-white/40">
                {sections.map((s, i) => (
                  <li key={s.id} className="inline-flex items-center gap-2.5">
                    {i > 0 && <span className="w-1 h-1 rounded-full bg-white/25" aria-hidden="true" />}
                    <a
                      href={`#${s.id}`}
                      // The site-wide anchor handler scrolls but leaves focus
                      // here; move it too, so Tab and screen readers continue
                      // from the section.
                      onClick={() => document.getElementById(s.id)?.focus({ preventScroll: true })}
                      className="hover:text-white focus-visible:text-white transition-colors duration-300 focus-visible:outline-none focus-visible:underline underline-offset-4"
                    >
                      {s.title}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </div>

        {/* 1 — Featured projects: large, alternating, identical treatment */}
        {featured.length > 0 && (
          // Sections carry pt-8 (with that much less margin above) so the site's
          // anchor scroll, which stops 80px above its target, clears the header.
          <section id={FEATURED_ID} aria-labelledby={`${FEATURED_ID}-heading`} tabIndex={-1} className="pt-8 outline-none">
            <div className="flex items-end justify-between gap-6 pb-6 mb-14 md:mb-20 border-b border-white/10">
              <h3
                id={`${FEATURED_ID}-heading`}
                className="font-semibold tracking-[-0.035em] leading-[1.02]"
                style={{ fontSize: "clamp(28px, 3.4vw, 48px)" }}
              >
                Featured Projects
              </h3>
              <span className="text-[12px] text-white/40 tabular-nums whitespace-nowrap">{filmCount(featured.length)}</span>
            </div>
            <div className="flex flex-col gap-20 md:gap-28">
              {featured.map((video, i) => (
                <FeaturedFilm key={video.id} video={video} index={i} flip={i % 2 === 1} onOpen={openFilm} />
              ))}
            </div>
          </section>
        )}

        {/* 2–4 — Categorised collections: smaller cards; Behind the Scenes mirrored */}
        {collections.map((collection, i) => (
          <FilmCollection
            key={collection.id}
            collection={collection}
            mirror={!!collection.mirror}
            numberOf={numberOf}
            onOpen={openFilm}
            className={featured.length > 0 || i > 0 ? "mt-20 md:mt-32" : undefined}
          />
        ))}
      </Container>

      {open !== null && (
        <VideoPlayer videos={order} index={open} onIndexChange={setOpen} onClose={close} />
      )}
    </section>
  );
}

function FeaturedFilm({
  video,
  index,
  flip,
  onOpen,
}: {
  video: Video;
  index: number;
  flip: boolean;
  onOpen: OpenFilm;
}) {
  const ref = useReveal<HTMLElement>({ threshold: 0.1 });
  return (
    <article
      ref={ref}
      data-reveal
      className="grid grid-cols-1 lg:grid-cols-12 gap-8 md:gap-12 lg:gap-20 items-center"
      aria-labelledby={`${video.id}-title`}
    >
      <div className={cn("lg:col-span-5 w-full max-w-[460px] mx-auto lg:mx-0", flip && "lg:order-last lg:justify-self-end")}>
        <VideoFrame
          video={video}
          onOpen={(el) => onOpen(video, el)}
          sizes="(max-width: 520px) 90vw, 460px"
        />
      </div>
      <div className={cn("lg:col-span-7 flex flex-col gap-6 w-full max-w-[460px] mx-auto lg:max-w-none lg:mx-0", flip && "lg:pl-8")}>
        <span className="text-[13px] text-white/35 tabular-nums">{pad(index + 1)} — Featured</span>
        <VideoMeta video={video} />
        {/* Title block — title, then the quieter event line and credits. */}
        <div className="flex flex-col gap-3">
          <h4
            id={`${video.id}-title`}
            className="font-semibold tracking-[-0.04em] leading-[1.0]"
            style={{ fontSize: "clamp(34px, 5vw, 72px)" }}
          >
            {video.title}
          </h4>
          {video.subtitle && (
            <p className="text-[16px] md:text-[18px] text-white/55 tracking-[-0.01em] leading-[1.4]">{video.subtitle}</p>
          )}
          <VideoCredits video={video} className="mt-1" />
        </div>
        <p className="text-[16px] md:text-[18px] text-white/60 leading-[1.75] max-w-[520px]">{video.description}</p>
        <button
          type="button"
          onClick={(e) => onOpen(video, e.currentTarget)}
          className="group inline-flex w-fit items-center gap-3 rounded-full bg-white text-[#0A0A0A] pl-6 pr-2 py-2 text-[14px] font-semibold hover:bg-white/90 transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0A0A0A]"
        >
          Play film
          <span className="w-9 h-9 rounded-full bg-[#0A0A0A] text-white flex items-center justify-center transition-transform duration-500 group-hover:scale-110" aria-hidden="true">
            <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor"><path d="M3 1.5v9l7.5-4.5z" /></svg>
          </span>
        </button>
      </div>
    </article>
  );
}

/**
 * FilmCollection — one category: a short heading beside a row of 9:16 cards.
 * Cards are three columns of the 12-column grid wide on desktop (four on
 * tablet) in every collection, so all categories share one card size and
 * line up down the page (columns 4–12 on desktop); the heading sits left of
 * the cards, or right of them when `mirror` is set.
 */
function FilmCollection({
  collection,
  mirror,
  numberOf,
  onOpen,
  className,
}: {
  collection: Collection;
  mirror: boolean;
  numberOf: (video: Video) => number;
  onOpen: OpenFilm;
  className?: string;
}) {
  const headingRef = useReveal<HTMLElement>({ threshold: 0.2 });
  const gridRef = useRevealChildren<HTMLDivElement>(90, { threshold: 0.05 });
  const { id, title, videos, mixed } = collection;
  // On phones (two columns) an odd last card — or a lone one — is centred,
  // not left beside a gap.
  const centreLast = videos.length % 2 === 1;

  return (
    <section
      id={id}
      aria-labelledby={`${id}-heading`}
      tabIndex={-1}
      className={cn("pt-8 outline-none grid grid-cols-1 md:grid-cols-12 gap-y-8 md:gap-x-5 md:gap-y-12", className)}
    >
      <header
        ref={headingRef}
        data-reveal
        className={cn(
          "flex flex-col gap-3 border-t border-white/10 pt-6",
          // Mirrored collections set their heading flush right at every width.
          mirror && "items-end text-right",
          mirror
            ? "md:col-span-4 md:col-start-9 md:row-start-1 lg:col-span-3 lg:col-start-10"
            : "md:col-span-12 lg:col-span-3"
        )}
      >
        <h3
          id={`${id}-heading`}
          className="font-semibold tracking-[-0.035em] leading-[1.02]"
          style={{ fontSize: "clamp(28px, 3.4vw, 48px)" }}
        >
          {title}
        </h3>
        <p className="text-[12px] text-white/40 tabular-nums">
          {filmCount(videos.length)} · {runningTime(videos)}
        </p>
      </header>

      <div
        ref={gridRef}
        className={cn(
          "grid grid-cols-2 gap-x-3 gap-y-10 md:gap-x-5 md:gap-y-14",
          mirror
            ? "md:col-span-8 md:col-start-1 md:row-start-1 lg:col-span-6 lg:col-start-4"
            : "md:col-span-12 md:grid-cols-3 lg:col-span-9"
        )}
      >
        {videos.map((video, i) => (
          <article
            key={video.id}
            data-reveal-child
            className={cn(
              "flex flex-col gap-4",
              centreLast &&
                i === videos.length - 1 &&
                cn(
                  "col-span-2 w-[calc(50%-6px)] mx-auto",
                  // Mirrored grids stay two columns on larger screens (gap 20px).
                  mirror ? "md:w-[calc(50%-10px)]" : "md:col-span-1 md:w-auto md:mx-0"
                )
            )}
            aria-labelledby={`${video.id}-title`}
          >
            <VideoFrame
              video={video}
              onOpen={(el) => onOpen(video, el)}
              sizes="(max-width: 767px) 50vw, (max-width: 1023px) 31vw, (max-width: 1400px) 22vw, 300px"
            />
            <div className="flex flex-col gap-2">
              {mixed && <VideoMeta video={video} />}
              <h4 id={`${video.id}-title`} className="text-[17px] md:text-[20px] font-medium tracking-[-0.02em] leading-[1.2]">
                <span className="text-white/35 tabular-nums mr-2 text-[13px]">{pad(numberOf(video))}</span>
                {video.title}
              </h4>
              {/* A step smaller on phones, where two cards share the row, so
                  "Filmed by Pritesh Pokiya" stays on one line. */}
              <VideoCredits video={video} className="text-[12px]" />
              <p className="text-[14px] text-white/55 leading-[1.65] line-clamp-3 md:line-clamp-none">{video.description}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
