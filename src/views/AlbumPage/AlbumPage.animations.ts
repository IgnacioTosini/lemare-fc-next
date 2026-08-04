"use client";

import gsap from "gsap";
import { useEffect, type RefObject } from "react";

export function useAlbumPageAnimations(scopeRef: RefObject<HTMLElement | null>, stickerCount: number) {
  useEffect(() => {
    const scope = scopeRef.current;
    if (!scope) return;

    const context = gsap.context(() => {
      const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reducedMotion) {
        gsap.set([".albumEyebrow", ".albumIntro h1", ".albumIntroCopy", ".albumControls", ".albumStickerCard"], { clearProps: "all" });
        return;
      }

      gsap.timeline({ defaults: { ease: "power3.out" } })
        .fromTo(".albumEyebrow", { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: .35 })
        .fromTo(".albumIntro h1", { autoAlpha: 0, y: 28 }, { autoAlpha: 1, y: 0, duration: .65 }, "-=.18")
        .fromTo(".albumIntroCopy", { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: .5 }, "-=.4")
        .fromTo(".albumControls", { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: .45 }, "-=.3")
        .fromTo(".albumStickerCard", { autoAlpha: 0, y: 28 }, { autoAlpha: 1, y: 0, duration: .5, stagger: .06 }, "-=.22");
    }, scope);

    return () => context.revert();
  }, [scopeRef, stickerCount]);
}
