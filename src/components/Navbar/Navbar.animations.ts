"use client";

import { useEffect, type RefObject } from "react";
import { withGsap } from "@/lib/loadGsap";

export function useNavbarAnimations(
  scopeRef: RefObject<HTMLElement | null>,
  pathname: string,
) {
  useEffect(() => {
    const scope = scopeRef.current;
    if (!scope) return;

    return withGsap((gsap) => {
      const context = gsap.context(() => {
      const items = gsap.utils.toArray<HTMLElement>(".navItem");
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        gsap.set(items, { clearProps: "all" });
        return;
      }

      gsap.fromTo(
        items,
        { autoAlpha: 0, y: -10 },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.4,
          stagger: 0.045,
          ease: "power3.out",
        },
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

    const activeLink = scope.querySelector<HTMLElement>(".navLink.active");
    if (!activeLink) return;
    return withGsap((gsap) => {
      gsap.fromTo(
        activeLink,
        { scale: 0.97 },
        { scale: 1, duration: 0.3, ease: "back.out(2)" },
      );
      return () => gsap.killTweensOf(activeLink);
    });
  }, [pathname, scopeRef]);
}
