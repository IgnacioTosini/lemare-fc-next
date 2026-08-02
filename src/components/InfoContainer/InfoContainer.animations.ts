"use client";

import { useEffect, type RefObject } from "react";
import gsap from "gsap";

export function useInfoContainerAnimations(
  scopeRef: RefObject<HTMLDivElement | null>,
) {
  useEffect(() => {
    const scope = scopeRef.current;
    if (!scope) return;

    const observers: IntersectionObserver[] = [];
    const context = gsap.context(() => {
      const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      const groups = [
        {
          trigger: scope.querySelector<HTMLElement>(".exploreSection"),
          targets: gsap.utils.toArray<HTMLElement>(
            ".exploreHeading > *, .exploreCard",
          ),
        },
        {
          trigger: scope.querySelector<HTMLElement>(".kitSection"),
          targets: gsap.utils.toArray<HTMLElement>(
            ".kitCopy > *, .kitGallery figure",
          ),
        },
      ];

      groups.forEach(({ trigger, targets }) => {
        if (!trigger || !targets.length) return;
        if (reducedMotion) {
          gsap.set(targets, { clearProps: "all" });
          return;
        }

        gsap.set(targets, { autoAlpha: 0, y: 30 });
        const observer = new IntersectionObserver(
          ([entry]) => {
            if (!entry.isIntersecting) return;
            gsap.to(targets, {
              autoAlpha: 1,
              y: 0,
              duration: 0.62,
              stagger: 0.1,
              ease: "power3.out",
            });
            observer.disconnect();
          },
          { threshold: 0.12, rootMargin: "0px 0px -10% 0px" },
        );
        observer.observe(trigger);
        observers.push(observer);
      });
    }, scope);

    return () => {
      observers.forEach((observer) => observer.disconnect());
      context.revert();
    };
  }, [scopeRef]);
}
