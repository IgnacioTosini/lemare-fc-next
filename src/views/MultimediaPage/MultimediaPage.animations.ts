"use client";

import { useEffect, type RefObject } from "react";
import gsap from "gsap";

export function useMultimediaPageAnimations(
  scopeRef: RefObject<HTMLElement | null>,
) {
  useEffect(() => {
    const scope = scopeRef.current;
    if (!scope) return;

    const context = gsap.context(() => {
      const elements = [
        ".multimediaEyebrow",
        ".multimediaPageHeader h1",
        ".multimediaPageHeader > p",
      ];

      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        gsap.set(elements, { clearProps: "all" });
        return;
      }

      gsap
        .timeline({ defaults: { ease: "power3.out" } })
        .fromTo(
          ".multimediaEyebrow",
          { autoAlpha: 0, y: 12 },
          { autoAlpha: 1, y: 0, duration: 0.35 },
        )
        .fromTo(
          ".multimediaPageHeader h1",
          { autoAlpha: 0, y: 30 },
          { autoAlpha: 1, y: 0, duration: 0.65 },
          "-=0.18",
        )
        .fromTo(
          ".multimediaPageHeader > p",
          { autoAlpha: 0, y: 18 },
          { autoAlpha: 1, y: 0, duration: 0.5 },
          "-=0.42",
        );
    }, scope);

    return () => context.revert();
  }, [scopeRef]);
}
