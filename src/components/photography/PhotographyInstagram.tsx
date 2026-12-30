import Image from "next/image";
import { Container } from "@/components/ui/Container";
import { InstagramButton, InstagramHandle } from "@/components/ui/InstagramLink";
import { getPhoto } from "@/data/photography";
import { placeholder } from "@/data/placeholders";
import { INSTAGRAM } from "@/data/social";
import { cn } from "@/lib/utils";

/**
 * The preview: details of photographs from the portfolio, all by the
 * photographer whose profile it links to. `zoom` and `origin` choose the
 * detail. `sizes` repeats what the gallery above asks for (PhotoLayouts), so
 * the browser shows the files it already has instead of fetching new ones.
 */
const DETAILS = {
  mother: { id: "street-mother", zoom: 1.4, origin: "46% 26%", sizes: "(max-width: 1023px) 50vw, (max-width: 1440px) 30vw, 433px" },
  stage: { id: "stage-performance", zoom: 1.9, origin: "64% 86%", sizes: "(max-width: 768px) 100vw, 27vw" },
  sculptor: { id: "street-sculptor", zoom: 1.45, origin: "72% 6%", sizes: "(max-width: 1023px) 50vw, (max-width: 1440px) 30vw, 433px" },
  elders: { id: "street-elders", zoom: 1.5, origin: "30% 34%", sizes: "(max-width: 1023px) 50vw, (max-width: 1440px) 18vw, 260px" },
} as const;

/**
 * PhotographyInstagram — closes the photography portfolio with an invitation
 * to the Instagram profile: a small gallery wall of details beside the
 * heading. Pointing at a frame eases it open to the whole photograph.
 *
 * A Server Component with no scripts of its own. Nothing is loaded from
 * Instagram: its official embed adds over a megabyte and a follower-count
 * widget, so the preview uses the studio's own photographs.
 */
export function PhotographyInstagram() {
  if (!INSTAGRAM) return null;

  return (
    <section
      data-nav-theme="dark"
      // Overlaps the portfolio by a pixel, so the white page can't show
      // through a fractional seam between the two.
      className="-mt-px bg-[#0A0A0A] text-white pb-24 md:pb-32 lg:pb-40"
      aria-labelledby="photography-instagram-heading"
    >
      <Container>
        {/* Phones: one column. Tablets: heading and button, wall below.
            Desktop: wall beside the heading over the button. */}
        <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] lg:grid-cols-12 lg:grid-rows-[1fr_auto] gap-y-10 md:gap-y-12 md:gap-x-8 lg:gap-x-16 border-t border-white/10 pt-14 md:pt-20">
          <div data-reveal className="lg:col-span-5 lg:col-start-8 flex flex-col gap-6 md:gap-7">
            <InstagramHandle />
            <h2
              id="photography-instagram-heading"
              className="font-semibold tracking-[-0.045em] leading-[1.0]"
              style={{ fontSize: "clamp(38px, 4.6vw, 68px)" }}
            >
              More Frames.
              <span className="block font-light italic text-white/45">More Stories.</span>
            </h2>
            <p className="text-[16px] md:text-[18px] text-white/60 leading-[1.75] max-w-[420px]">
              Explore more photography, creative experiments and visual stories on Instagram.
            </p>
          </div>

          <div data-reveal className="md:col-span-2 md:row-start-2 lg:col-span-7 lg:col-start-1 lg:row-start-1 lg:row-span-2">
            {/* A second way to the same page as the button, so it is left out
                of the tab order and hidden from screen readers. */}
            <a
              href={INSTAGRAM.href}
              target="_blank"
              rel="noopener noreferrer"
              data-cursor="View"
              aria-hidden="true"
              tabIndex={-1}
              className="flex items-end gap-2 md:gap-4"
            >
              <Detail {...DETAILS.mother} className="flex-[54]" />
              <span className="flex min-w-0 flex-[31] flex-col gap-2 md:gap-4">
                <Detail {...DETAILS.stage} />
                <Detail {...DETAILS.sculptor} />
              </span>
              <Detail {...DETAILS.elders} className="hidden sm:block flex-[31] self-center" />
            </a>
            <p className="mt-3 md:mt-4 text-[11px] md:text-[12px] text-white/50">Photographs by Parth Panchal</p>
          </div>

          <div data-reveal className="md:self-end lg:col-span-5 lg:col-start-8 lg:row-start-2">
            <InstagramButton label="Explore more photography" />
          </div>
        </div>
      </Container>
    </section>
  );
}

function Detail({
  id,
  zoom,
  origin,
  sizes,
  className,
}: {
  id: string;
  zoom: number;
  origin: string;
  sizes: string;
  className?: string;
}) {
  const photo = getPhoto(id);
  return (
    <span
      className={cn("group/frame relative block min-w-0 aspect-[3/4] overflow-hidden rounded-[6px] bg-white/[0.04]", className)}
      style={{ backgroundImage: placeholder(photo.src) }}
    >
      <Image
        src={photo.src}
        alt=""
        fill
        sizes={sizes}
        className={cn(
          "object-cover scale-(--zoom) transition-transform duration-[1400ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/frame:scale-100",
          photo.mono && "img-mono"
        )}
        style={{ ["--zoom" as string]: String(zoom), transformOrigin: origin }}
      />
    </span>
  );
}
