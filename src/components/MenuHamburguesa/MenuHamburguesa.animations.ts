"use client";

import { useEffect, useRef, type RefObject } from "react";
import { withGsap } from "@/lib/loadGsap";

export function useMenuHamburguesaAnimations(
  scopeRef: RefObject<HTMLDivElement | null>,
  isOpen: boolean,
) {
  const initializedRef = useRef(false);

  useEffect(() => {
    const scope = scopeRef.current;
    if (!scope) return;

    const backdrop = scope.querySelector<HTMLElement>(".mobileMenuBackdrop");
    const panel = scope.querySelector<HTMLElement>(".mobileMenuPanel");
    const content = scope.querySelectorAll<HTMLElement>(
      ".mobileMenuHeading, .menuHamburguesaItem, .mobileMenuFooter",
    );
    if (!backdrop || !panel) return;

    return withGsap((gsap) => {
      const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;

      if (!initializedRef.current) {
        initializedRef.current = true;
        gsap.set(scope, {
          visibility: isOpen ? "visible" : "hidden",
          pointerEvents: isOpen ? "auto" : "none",
        });
        gsap.set(backdrop, { opacity: isOpen ? 1 : 0 });
        gsap.set(panel, { xPercent: isOpen ? 0 : 100 });
        if (!isOpen) return;
      }

      if (reducedMotion) {
        gsap.set(scope, {
          visibility: isOpen ? "visible" : "hidden",
          pointerEvents: isOpen ? "auto" : "none",
        });
        gsap.set(backdrop, { opacity: isOpen ? 1 : 0 });
        gsap.set(panel, { xPercent: isOpen ? 0 : 100 });
        gsap.set(content, { clearProps: "all" });
        return;
      }

      const timeline = gsap.timeline();
      if (isOpen) {
        gsap.set(scope, { visibility: "visible", pointerEvents: "auto" });
        timeline
          .to(backdrop, { opacity: 1, duration: 0.24, ease: "power2.out" }, 0)
          .to(panel, { xPercent: 0, duration: 0.34, ease: "power3.out" }, 0)
          .fromTo(
            content,
            { autoAlpha: 0, x: 16 },
            {
              autoAlpha: 1,
              x: 0,
              duration: 0.32,
              stagger: 0.045,
              ease: "power3.out",
            },
            0.1,
          );
      } else {
        timeline
          .to(content, {
            autoAlpha: 0,
            x: 12,
            duration: 0.16,
            stagger: 0.018,
            ease: "power2.in",
          })
          .to(panel, { xPercent: 100, duration: 0.28, ease: "power3.in" }, 0.08)
          .to(backdrop, { opacity: 0, duration: 0.22 }, 0.08)
          .set(scope, { visibility: "hidden", pointerEvents: "none" });
      }

      return () => timeline.kill();
    });
  }, [isOpen, scopeRef]);
}
