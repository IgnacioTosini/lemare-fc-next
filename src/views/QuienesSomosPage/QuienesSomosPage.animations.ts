"use client";

import { useEffect, type RefObject } from "react";
import gsap from "gsap";

type AnimationGroup = {
  trigger: HTMLElement | null;
  targets: HTMLElement[];
  from: gsap.TweenVars;
  stagger?: number;
};

export function useQuienesSomosPageAnimations(
  scopeRef: RefObject<HTMLElement | null>,
) {
  useEffect(() => {
    const scope = scopeRef.current;
    if (!scope) return;

    const observers: IntersectionObserver[] = [];
    const animatedTargets: HTMLElement[] = [];
    const context = gsap.context(() => {
      const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;

      if (!reducedMotion) {
        gsap
          .timeline({ defaults: { ease: "power3.out" } })
          .fromTo(
            ".aboutHeroImage",
            { scale: 1.055 },
            { scale: 1, duration: 1.35, ease: "power2.out" },
            0,
          )
          .fromTo(
            ".aboutHeroShade",
            { autoAlpha: 0 },
            { autoAlpha: 1, duration: 0.5 },
            0,
          )
          .fromTo(
            ".aboutHeroContent > span",
            { autoAlpha: 0, y: 14 },
            { autoAlpha: 1, y: 0, duration: 0.36 },
            0.12,
          )
          .fromTo(
            ".aboutHeroContent h1",
            { autoAlpha: 0, y: 34 },
            { autoAlpha: 1, y: 0, duration: 0.68 },
            0.2,
          )
          .fromTo(
            ".aboutHeroContent p",
            { autoAlpha: 0, y: 20 },
            { autoAlpha: 1, y: 0, duration: 0.5 },
            0.38,
          );
      }

      const select = (selector: string) =>
        Array.from(scope.querySelectorAll<HTMLElement>(selector));
      const groups: AnimationGroup[] = [
        {
          trigger: scope.querySelector(".aboutOrigin"),
          targets: select(
            ".aboutOrigin > header > *, .aboutOriginLead, .aboutOriginCopy > div > p",
          ),
          from: { autoAlpha: 0, y: 28 },
          stagger: 0.09,
        },
        {
          trigger: scope.querySelector(".aboutIdentity"),
          targets: select(
            ".aboutShield, .aboutIdentityCopy > span, .aboutIdentityCopy > h2, .aboutIdentityCopy > p, .aboutFacts > div",
          ),
          from: { autoAlpha: 0, y: 26 },
          stagger: 0.075,
        },
        {
          trigger: scope.querySelector(".aboutValues"),
          targets: select(
            ".aboutValues > header > *, .aboutValuesGrid article",
          ),
          from: { autoAlpha: 0, y: 28 },
          stagger: 0.085,
        },
        {
          trigger: scope.querySelector(".aboutStaff"),
          targets: select(".aboutStaff > header > *, .staffCard"),
          from: { autoAlpha: 0, y: 28 },
          stagger: 0.085,
        },
        {
          trigger: scope.querySelector(".aboutNext"),
          targets: select(".aboutNext > div > *, .aboutNext nav a"),
          from: { autoAlpha: 0, y: 22 },
          stagger: 0.075,
        },
      ];

      groups.forEach(({ trigger, targets, from, stagger }) => {
        if (!trigger || !targets.length) return;
        animatedTargets.push(...targets);

        if (reducedMotion) {
          gsap.set(targets, { clearProps: "all" });
          return;
        }

        gsap.set(targets, from);
        const observer = new IntersectionObserver(
          ([entry]) => {
            if (!entry.isIntersecting) return;
            gsap.to(targets, {
              autoAlpha: 1,
              x: 0,
              y: 0,
              scale: 1,
              duration: 0.62,
              stagger,
              ease: "power3.out",
              overwrite: "auto",
            });
            observer.disconnect();
          },
          { threshold: 0.14, rootMargin: "0px 0px -9% 0px" },
        );
        observer.observe(trigger);
        observers.push(observer);
      });
    }, scope);

    return () => {
      observers.forEach((observer) => observer.disconnect());
      gsap.killTweensOf(animatedTargets);
      context.revert();
    };
  }, [scopeRef]);
}
