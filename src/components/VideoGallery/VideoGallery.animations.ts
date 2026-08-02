"use client";

import { useEffect, type RefObject } from "react";
import gsap from "gsap";

export function useVideoGalleryAnimations(
  scopeRef: RefObject<HTMLElement | null>,
  visibleVideoKey: string,
  featuredVideoKey: string,
) {
  useEffect(() => {
    const scope = scopeRef.current;
    if (!scope) return;

    const context = gsap.context(() => {
      const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      const entranceElements = [
        ".videoFilterGroup",
        ".videoSearch",
        ".featuredNavigation",
      ];

      if (reducedMotion) {
        gsap.set(entranceElements, { clearProps: "all" });
        return;
      }

      gsap
        .timeline({ defaults: { ease: "power3.out" }, delay: 0.12 })
        .fromTo(
          ".videoFilterGroup",
          { autoAlpha: 0, y: 16 },
          { autoAlpha: 1, y: 0, duration: 0.45, stagger: 0.08 },
        )
        .fromTo(
          ".videoSearch",
          { autoAlpha: 0, x: 18 },
          { autoAlpha: 1, x: 0, duration: 0.42 },
          "-=0.35",
        )
        .fromTo(
          ".featuredNavigation",
          { autoAlpha: 0, y: 10 },
          { autoAlpha: 1, y: 0, duration: 0.4 },
          "-=0.18",
        );
    }, scope);

    return () => context.revert();
  }, [scopeRef]);

  useEffect(() => {
    const scope = scopeRef.current;
    if (!scope) return;

    const context = gsap.context(() => {
      const cards = gsap.utils.toArray<HTMLElement>(
        ".videoGallery .videoItem",
      );
      if (!cards.length) return;

      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        gsap.set(cards, { clearProps: "all" });
        return;
      }

      gsap.fromTo(
        cards,
        { autoAlpha: 0, y: 24 },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.5,
          stagger: 0.045,
          ease: "power3.out",
          clearProps: "transform",
          overwrite: "auto",
        },
      );
    }, scope);

    return () => context.revert();
  }, [scopeRef, visibleVideoKey]);

  useEffect(() => {
    const scope = scopeRef.current;
    if (!scope || !featuredVideoKey) return;

    const context = gsap.context(() => {
      const activeCreator = ".featuredCreators .isActive";
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        gsap.set(activeCreator, { clearProps: "all" });
        return;
      }

      gsap.fromTo(
        activeCreator,
        { scale: 0.96 },
        { scale: 1, duration: 0.3, ease: "back.out(2)", overwrite: true },
      );
    }, scope);

    return () => context.revert();
  }, [featuredVideoKey, scopeRef]);
}
