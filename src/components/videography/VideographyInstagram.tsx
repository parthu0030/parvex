import Image from "next/image";
import { Container } from "@/components/ui/Container";
import { InstagramButton, InstagramHandle } from "@/components/ui/InstagramLink";
import { placeholder } from "@/data/placeholders";
import { INSTAGRAM } from "@/data/social";
import { cn } from "@/lib/utils";

/**
 * The preview: one frame each from five of the studio's films (saved in
 * public/videos/stills), chosen from moments the posters don't show. All
 * five were filmed and edited by the person whose profile it links to.
 * `dim` is how far each frame sits in the dark until the strip is pointed at.
 */
const STILLS = [
  { film: "festive-fashion-behind-the-scenes", dim: 0 },
  { film: "kankotri-lekhan", dim: 0.3 },
  { film: "navratri-nights", dim: 0.45 },
  { film: "eggless-french-toast", dim: 0.6 },
  { film: "cakebae-behind-the-scenes", dim: 0.7 },
] as const;

/**
 * VideographyInstagram — closes the film showcase with an invitation to the
 * Instagram profile: five vertical frames set edge to edge as one widescreen
 * strip that runs off the screen. Light falls on the first; pointing at the
 * strip carries it along to the last.
 *
 * A Server Component with no scripts of its own. Stills only — no video is
 * loaded, and nothing comes from Instagram.
 */
export function VideographyInstagram() {
  if (!INSTAGRAM) return null;

  return (
    <section
      data-nav-theme="dark"
      // Overlaps the films section by a pixel, so the white page can't show
      // through a fractional seam between the two.
      className="-mt-px overflow-x-clip bg-[#0A0A0A] text-white pb-24 md:pb-32 lg:pb-40"
      aria-labelledby="videography-instagram-heading"
    >
      <Container>
        {/* Phones: one column. Tablets: heading and button, strip below.
            Desktop: heading over button, strip beside them. */}
        <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] xl:grid-cols-12 xl:grid-rows-[1fr_auto] gap-y-10 md:gap-y-12 md:gap-x-8 xl:gap-x-16 border-t border-white/10 pt-14 md:pt-20">
          <div data-reveal className="xl:col-span-4 flex flex-col gap-6 md:gap-7">
            <InstagramHandle />
            <h2
              id="videography-instagram-heading"
              className="font-semibold tracking-[-0.045em] leading-[1.0]"
              style={{ fontSize: "clamp(38px, 4.1vw, 62px)" }}
            >
              More Stories
              <span className="block font-light italic text-white/45">in Motion.</span>
            </h2>
            <p className="text-[16px] md:text-[18px] text-white/60 leading-[1.75] max-w-[420px]">
              Discover more cinematic edits, event films, creative projects and{" "}
              <span className="whitespace-nowrap">behind-the-scenes</span> moments.
            </p>
          </div>

          <div data-reveal className="md:col-span-2 md:row-start-2 xl:col-span-8 xl:col-start-5 xl:row-start-1 xl:row-span-2 flex flex-col xl:-mr-[max(4rem,calc((100vw-1400px)/2+4rem))]">
            {/* A second way to the same page as the button, so it is left out
                of the tab order and hidden from screen readers. */}
            <a
              href={INSTAGRAM.href}
              target="_blank"
              rel="noopener noreferrer"
              data-cursor="Watch"
              aria-hidden="true"
              tabIndex={-1}
              className="group flex flex-1 flex-col"
            >
              {/* 9:16 frames; beside a taller text column they stretch to it. */}
              <span className="flex flex-1 gap-1 overflow-hidden rounded-[6px] xl:rounded-r-none">
                {STILLS.map(({ film, dim }, i) => {
                  const src = `/videos/stills/${film}.jpg`;
                  return (
                    <span
                      key={film}
                      className={cn("relative min-w-0 flex-1 aspect-[9/16] overflow-hidden bg-white/[0.04]", i > 2 ? "hidden md:block" : "block")}
                      style={{ backgroundImage: placeholder(src) }}
                    >
                      <Image src={src} alt="" fill sizes="(max-width: 767px) 30vw, (max-width: 1279px) 18vw, 13vw" className="object-cover" />
                      <span
                        className="absolute -inset-px bg-[#0A0A0A] opacity-(--dim) transition-opacity duration-700 ease-out group-hover:opacity-0 motion-reduce:delay-0!"
                        style={{ ["--dim" as string]: String(dim), transitionDelay: `${i * 90}ms` }}
                      />
                    </span>
                  );
                })}
              </span>
              {/* A playhead that follows the light: at rest it is as long as
                  the first frame is wide (three across on phones, five above). */}
              <span className="mt-3 md:mt-4 block h-px bg-white/15">
                <span className="block h-full origin-left scale-x-33 md:scale-x-20 bg-white/70 transition-transform duration-[1100ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-x-100" />
              </span>
            </a>
            <p className="mt-3 text-[11px] md:text-[12px] text-white/50">Stills from films by Parth Panchal</p>
          </div>

          <div data-reveal className="md:self-end xl:col-span-4 xl:row-start-2">
            <InstagramButton label="Watch more videos" />
          </div>
        </div>
      </Container>
    </section>
  );
}
