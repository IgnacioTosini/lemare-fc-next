"use client";

import { useEffect, type RefObject } from "react";
import gsap from "gsap";

export function useBannerAnimations(scopeRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const scope = scopeRef.current;
    if (!scope) return;

    const context = gsap.context(() => {
      const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      if (reducedMotion) {
        gsap.set(".bannerContent, .bannerImage, .bannerShade", {
          clearProps: "all",
        });
        return;
      }

      gsap
        .timeline({ defaults: { ease: "power3.out" } })
        .fromTo(
          ".bannerImage",
          { scale: 1.055 },
          { scale: 1, duration: 1.35, ease: "power2.out" },
          0,
        )
        .fromTo(
          ".bannerShade",
          { autoAlpha: 0 },
          { autoAlpha: 1, duration: 0.55 },
          0,
        )
        .fromTo(
          ".bannerEyebrow",
          { autoAlpha: 0, y: 14 },
          { autoAlpha: 1, y: 0, duration: 0.4 },
          0.12,
        )
        .fromTo(
          ".banner h1",
          { autoAlpha: 0, y: 34 },
          { autoAlpha: 1, y: 0, duration: 0.68 },
          0.2,
        )
        .fromTo(
          ".bannerLead",
          { autoAlpha: 0, y: 22 },
          { autoAlpha: 1, y: 0, duration: 0.52 },
          0.36,
        )
        .fromTo(
          ".bannerActions",
          { autoAlpha: 0, y: 18 },
          { autoAlpha: 1, y: 0, duration: 0.48 },
          0.48,
        )
        .fromTo(
          ".bannerNext",
          { autoAlpha: 0, x: 22 },
          { autoAlpha: 1, x: 0, duration: 0.5 },
          0.58,
        );
    }, scope);

    return () => context.revert();
  }, [scopeRef]);
}
