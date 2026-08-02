"use client";

import { useEffect, type RefObject } from "react";
import { withGsap } from "@/lib/loadGsap";

export function useFooterAnimations(scopeRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const scope = scopeRef.current;
    if (!scope) return;

    return withGsap((gsap) => {
      let observer: IntersectionObserver | undefined;
      const context = gsap.context(() => {
      const columns = gsap.utils.toArray<HTMLElement>(
        ".footerBrand, .footerNavigation, .footerCommunity",
      );
      const bottom = scope.querySelector<HTMLElement>(".footerBottom");
      const targets = bottom ? [...columns, bottom] : columns;

      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        gsap.set(targets, { clearProps: "all" });
        return;
      }

      gsap.set(columns, { autoAlpha: 0, y: 28 });
      if (bottom) gsap.set(bottom, { autoAlpha: 0, y: 16 });

      observer = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) return;
          const timeline = gsap.timeline({ defaults: { ease: "power3.out" } });
          timeline.to(columns, {
            autoAlpha: 1,
            y: 0,
            duration: 0.58,
            stagger: 0.1,
          });
          if (bottom) {
            timeline.to(
              bottom,
              { autoAlpha: 1, y: 0, duration: 0.45 },
              "-=0.25",
            );
          }
          observer?.disconnect();
        },
        { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
      );
      observer.observe(scope);
      }, scope);

      return () => {
        observer?.disconnect();
        context.revert();
      };
    });
  }, [scopeRef]);
}
