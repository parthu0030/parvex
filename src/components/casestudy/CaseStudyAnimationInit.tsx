"use client";

import { useLayoutEffect } from "react";
import { useHeroAnimation } from "@/hooks/useHeroAnimation";
import { usePathname } from "next/navigation";
import { armReveal, onLandingPage } from "@/hooks/useReveal";

/**
 * CaseStudyAnimationInit — lightweight client boundary that boots
 * the hero animation sequence and scroll-reveal system for case study pages.
 * Keeps the parent page component a Server Component.
 * Renders nothing to the DOM.
 */
export function CaseStudyAnimationInit() {
  useHeroAnimation();
  const pathname = usePathname();

  // Activate all [data-reveal] elements on this page via a shared observer.
  // What is on screen when the visit lands has been visible since the
  // first paint; everything else is armed until it scrolls into view
  // (see hooks/useReveal.ts).
  useLayoutEffect(() => {
    const landing = onLandingPage(pathname);
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            (entry.target as HTMLElement).setAttribute("data-revealed", "true");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.06, rootMargin: "0px 0px -40px 0px" }
    );

    document.querySelectorAll<HTMLElement>("[data-reveal]").forEach((el) => {
      if (armReveal(el, landing)) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [pathname]);

  return null;
}
