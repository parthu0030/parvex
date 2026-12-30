import { ArrowRight, ArrowUpRight } from "lucide-react";
import { InstagramIcon } from "@/components/ui/InstagramIcon";
import { INSTAGRAM } from "@/data/social";
import { cn } from "@/lib/utils";

/*
 * Links to the studio's Instagram profile. All of them take the address and
 * handle from data/social.ts, open in a new tab, and render nothing if no
 * profile is set. All are drawn for dark sections.
 */

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-4 focus-visible:ring-offset-[#0A0A0A]";

/** InstagramLink — small inline "more work on Instagram" link for the showcase intros. */
export function InstagramLink({ label, className }: { label: string; className?: string }) {
  if (!INSTAGRAM) return null;
  return (
    <a
      href={INSTAGRAM.href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn("group inline-flex w-fit items-center gap-2 text-[14px] text-white/80 hover:text-white transition-colors duration-200", className)}
    >
      <span className="link-draw">{label}</span>
      {INSTAGRAM.handle && <span className="text-white/45">{INSTAGRAM.handle}</span>}
      <ArrowUpRight size={15} aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
      <span className="sr-only">(opens Instagram in a new tab)</span>
    </a>
  );
}

/** InstagramHandle — the profile's identity: glyph and handle. */
export function InstagramHandle({ className }: { className?: string }) {
  if (!INSTAGRAM) return null;
  return (
    <a
      href={INSTAGRAM.href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        // The padding gives a thumb-sized target without moving anything.
        "group -my-3 inline-flex w-fit items-center gap-2.5 rounded-[4px] py-3 text-[15px] text-white/80 hover:text-white transition-colors duration-200",
        FOCUS_RING,
        className
      )}
    >
      <InstagramIcon size={18} />
      <span className="link-draw">{INSTAGRAM.handle ?? INSTAGRAM.platform}</span>{" "}
      <span className="sr-only">on Instagram (opens in a new tab)</span>
    </a>
  );
}

/**
 * InstagramButton — the prominent call to action. The arrow turns outward on
 * hover, since the link leaves the site. `outline` is the quieter version
 * for places where another button leads.
 */
export function InstagramButton({
  label,
  variant = "solid",
  className,
}: {
  label: string;
  variant?: "solid" | "outline";
  className?: string;
}) {
  if (!INSTAGRAM) return null;
  const solid = variant === "solid";
  return (
    <a
      href={INSTAGRAM.href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        // Full width on phones, set so the longest label fits at 320px.
        "group inline-flex w-full sm:w-fit items-center justify-between gap-2 sm:gap-4 rounded-full py-2 pl-5 sm:pl-7 pr-2 sm:whitespace-nowrap",
        "text-[11px] sm:text-[12px] font-semibold uppercase leading-[1.4] tracking-[0.04em] min-[360px]:tracking-[0.06em] sm:tracking-[0.1em] transition-colors duration-300",
        solid
          ? "bg-white text-[#0A0A0A] hover:bg-white/90"
          : "border border-white/20 text-white/90 hover:border-white hover:bg-white hover:text-[#0A0A0A]",
        FOCUS_RING,
        className
      )}
    >
      {label}{" "}
      <span
        className={cn(
          "flex shrink-0 items-center justify-center rounded-full transition-colors duration-300",
          solid ? "h-11 w-11 bg-[#0A0A0A] text-white" : "h-9 w-9 bg-white/10 group-hover:bg-[#0A0A0A] group-hover:text-white"
        )}
        aria-hidden="true"
      >
        <ArrowRight size={solid ? 18 : 16} className="transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-rotate-45" />
      </span>
      <span className="sr-only">(opens Instagram in a new tab)</span>
    </a>
  );
}
