"use client";

import { useLayoutEffect, useRef, RefObject } from "react";
import { usePathname } from "next/navigation";

interface UseRevealOptions {
  threshold?: number;
  rootMargin?: string;
  once?: boolean;
  delay?: number;
}

/*
 * How reveals start (see "Scroll reveal system" in globals.css)
 *
 * The server HTML shows every reveal element, so nothing on screen waits
 * for JavaScript: what is on screen when a visit lands comes in with the
 * page's own entrance. When these hooks run they arm (data-reveal-armed)
 * whatever is off screen: armed elements stay hidden until they scroll
 * into view and then fade in (data-revealed), as before.
 *
 * Only the page a visit lands on is painted before the hooks run. After a
 * client-side navigation they arm every element before its first paint —
 * the scroll position may still be the previous page's at that moment —
 * so later pages reveal on scroll exactly as they always have.
 */
let landingPath: string | null = null;
let navigated = false;

/**
 * Whether the visitor is still on the page the visit landed on, given the
 * pathname a component rendered with. Call it from an effect: the first
 * effects to run are the landing page's own, during hydration.
 */
export function onLandingPage(pathname: string): boolean {
  if (landingPath === null) landingPath = pathname;
  else if (pathname !== landingPath) navigated = true;
  return !navigated;
}

function onScreen(el: Element): boolean {
  const r = el.getBoundingClientRect();
  return r.width + r.height > 0 && r.bottom > 0 && r.top < window.innerHeight;
}

/**
 * Sets how one reveal element starts. On screen on the landing page it has
 * been visible since the first paint, so it is just marked revealed;
 * otherwise it is armed (hidden). Returns true if it still has to be
 * revealed when it scrolls into view.
 */
export function armReveal(el: HTMLElement, landing: boolean): boolean {
  if (el.hasAttribute("data-revealed")) return false;
  if (landing && onScreen(el)) {
    el.setAttribute("data-revealed", "true");
    return false;
  }
  el.setAttribute("data-reveal-armed", "");
  return true;
}

const reducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * useReveal — Intersection Observer hook for scroll-triggered reveals.
 * Adds `data-revealed="true"` to the element when it enters the viewport.
 * CSS handles all animation via [data-reveal] and [data-reveal][data-revealed] selectors.
 * Zero JS animation overhead — GPU composited via CSS transform/opacity.
 * A layout effect, so a client-side navigation arms elements before they paint.
 */
export function useReveal<T extends HTMLElement = HTMLDivElement>(
  options: UseRevealOptions = {}
): RefObject<T | null> {
  const {
    threshold = 0.12,
    rootMargin = "0px 0px -60px 0px",
    once = true,
    delay = 0,
  } = options;

  const ref = useRef<T>(null);
  const pathname = usePathname();

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const landing = onLandingPage(pathname);

    // Respect prefers-reduced-motion
    if (reducedMotion()) {
      el.setAttribute("data-revealed", "true");
      return;
    }

    if (!armReveal(el, landing) && once) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const target = entry.target as HTMLElement;
          if (entry.isIntersecting) {
            const show = () => target.setAttribute("data-revealed", "true");
            if (delay > 0) setTimeout(show, delay);
            else show();
            if (once) observer.unobserve(target);
          } else if (!once) {
            target.setAttribute("data-reveal-armed", "");
            target.removeAttribute("data-revealed");
          }
        });
      },
      { threshold, rootMargin }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [threshold, rootMargin, once, delay, pathname]);

  return ref;
}

/**
 * useRevealChildren — observe a parent, stagger-reveal all [data-reveal-child] elements.
 * Cleaner than wrapping each child in its own observer. Children follow
 * their container: if it is on screen when the visit lands, they have
 * been visible since the first paint.
 */
export function useRevealChildren<T extends HTMLElement = HTMLDivElement>(
  staggerMs = 80,
  options: Omit<UseRevealOptions, "delay"> = {}
): RefObject<T | null> {
  const { threshold = 0.08, rootMargin = "0px 0px -40px 0px", once = true } =
    options;

  const ref = useRef<T>(null);
  const pathname = usePathname();

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const landing = onLandingPage(pathname);
    const children = () =>
      el.querySelectorAll<HTMLElement>("[data-reveal-child]");

    if (reducedMotion() || (landing && onScreen(el))) {
      children().forEach((child) => child.setAttribute("data-revealed", "true"));
      return;
    }

    const waiting = [...children()].filter(
      (child) => !child.hasAttribute("data-revealed")
    );
    if (!waiting.length) return;
    waiting.forEach((child) => child.setAttribute("data-reveal-armed", ""));

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const children = entry.target.querySelectorAll("[data-reveal-child]");
            children.forEach((child, i) => {
              setTimeout(() => {
                (child as HTMLElement).setAttribute("data-revealed", "true");
              }, i * staggerMs);
            });
            if (once) observer.unobserve(entry.target);
          }
        });
      },
      { threshold, rootMargin }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [staggerMs, threshold, rootMargin, once, pathname]);

  return ref;
}
