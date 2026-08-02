"use client";

import { useEffect, type RefObject } from "react";
import { withGsap } from "@/lib/loadGsap";

export function useHeaderAnimations(
  scopeRef: RefObject<HTMLElement | null>,
  controlState: string,
) {
  useEffect(() => {
    const scope = scopeRef.current;
    if (!scope) return;

    return withGsap((gsap) => {
      const context = gsap.context(() => {
      const targets = [".logoLink", ".headerActions"];
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        gsap.set(targets, { clearProps: "all" });
        return;
      }

      gsap
        .timeline({ defaults: { ease: "power3.out" } })
        .fromTo(
          ".logoLink",
          { autoAlpha: 0, x: -16 },
          { autoAlpha: 1, x: 0, duration: 0.48 },
        )
        .fromTo(
          ".headerActions",
          { autoAlpha: 0, x: 14 },
          { autoAlpha: 1, x: 0, duration: 0.42 },
          "-=0.3",
        );
      }, scope);
      return () => context.revert();
    });
  }, [scopeRef]);

  useEffect(() => {
    const scope = scopeRef.current;
    if (!scope || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    const icons = scope.querySelectorAll<SVGElement>(".headerActions button svg");
    return withGsap((gsap) => {
      gsap.fromTo(
        icons,
        { rotate: -24, scale: 0.72 },
        { rotate: 0, scale: 1, duration: 0.34, ease: "back.out(2)" },
      );
      return () => gsap.killTweensOf(icons);
    });
  }, [controlState, scopeRef]);
}
