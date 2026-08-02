"use client";

import { useEffect, type RefObject } from "react";
import gsap from "gsap";

export function useVideoModalAnimations(
  cardRef: RefObject<HTMLElement | null>,
  featured: boolean,
  videoId: string,
) {
  useEffect(() => {
    const card = cardRef.current;
    if (!card) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const canHover = window.matchMedia("(hover: hover)").matches;
    let onPointerEnter: (() => void) | undefined;
    let onPointerLeave: (() => void) | undefined;

    const context = gsap.context(() => {
      if (reducedMotion) {
        gsap.set(card, { clearProps: "all" });
        return;
      }

      if (featured) {
        gsap
          .timeline({ defaults: { ease: "power3.out" } })
          .fromTo(
            card,
            { autoAlpha: 0, x: 24 },
            { autoAlpha: 1, x: 0, duration: 0.5 },
          )
          .fromTo(
            ".videoVisual img",
            { scale: 1.035 },
            { scale: 1, duration: 0.75 },
            0,
          )
          .fromTo(
            ".videoInfo > *",
            { autoAlpha: 0, x: 14 },
            {
              autoAlpha: 1,
              x: 0,
              duration: 0.42,
              stagger: 0.055,
            },
            0.12,
          );
      }

      if (!featured && canHover) {
        const moveCard = gsap.quickTo(card, "y", {
          duration: 0.22,
          ease: "power2.out",
        });

        onPointerEnter = () => moveCard(-3);
        onPointerLeave = () => moveCard(0);
        card.addEventListener("pointerenter", onPointerEnter);
        card.addEventListener("pointerleave", onPointerLeave);
      }
    }, card);

    return () => {
      if (onPointerEnter) card.removeEventListener("pointerenter", onPointerEnter);
      if (onPointerLeave) card.removeEventListener("pointerleave", onPointerLeave);
      context.revert();
    };
  }, [cardRef, featured, videoId]);
}
