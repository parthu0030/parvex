"use client";

import { InstagramButton, InstagramHandle } from "@/components/ui/InstagramLink";
import { INSTAGRAM } from "@/data/social";
import { useReveal } from "@/hooks/useReveal";

/**
 * FooterInstagram — a slim line at the top of the footer pointing to more
 * work on Instagram. Text only, with an outlined button, so on every page it
 * stays quieter than the "Start your project" block above it and doesn't
 * repeat the previews on the photography and videography pages.
 */
export function FooterInstagram() {
  const ref = useReveal<HTMLElement>({ threshold: 0.1 });
  if (!INSTAGRAM) return null;

  return (
    <section
      ref={ref}
      data-reveal
      aria-labelledby="footer-instagram-heading"
      className="grid grid-cols-1 lg:grid-cols-[1fr_auto] items-end gap-x-8 gap-y-8 py-14 md:py-16 border-b border-white/[0.08]"
    >
      <div className="flex flex-col gap-4">
        <h2
          id="footer-instagram-heading"
          className="font-semibold tracking-[-0.035em] leading-[1.05]"
          style={{ fontSize: "clamp(28px, 3vw, 46px)" }}
        >
          There&apos;s more{" "}
          <span className="block sm:inline font-light italic text-white/45">behind every frame.</span>
        </h2>
        <p className="text-[15px] text-white/55 leading-[1.7] max-w-[440px]">
          Explore more of our visual work, creative experiments and cinematic stories.
        </p>
      </div>
      <div className="flex flex-col sm:flex-row sm:items-center gap-x-8 gap-y-6">
        <InstagramHandle />
        <InstagramButton label="Explore our Instagram" variant="outline" />
      </div>
    </section>
  );
}
