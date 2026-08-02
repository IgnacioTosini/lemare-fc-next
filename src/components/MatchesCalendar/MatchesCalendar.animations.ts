"use client";

import gsap from "gsap";
import { useEffect, type RefObject } from "react";

export function useMatchesCalendarAnimations(
  scopeRef: RefObject<HTMLElement | null>,
  monthKey: string,
  selectedDate: string,
) {
  useEffect(() => {
    const scope = scopeRef.current;
    if (!scope || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const cells = scope.querySelectorAll<HTMLElement>(".matchCalendarDay");
    gsap.fromTo(cells, { autoAlpha: 0, y: 8 }, {
      autoAlpha: 1,
      y: 0,
      duration: 0.28,
      stagger: 0.008,
      ease: "power2.out",
      overwrite: true,
    });

    return () => gsap.killTweensOf(cells);
  }, [monthKey, scopeRef]);

  useEffect(() => {
    const scope = scopeRef.current;
    if (!scope || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const agendaItems = scope.querySelectorAll<HTMLElement>(".matchCalendarAgenda > *");
    gsap.fromTo(agendaItems, { autoAlpha: 0, y: 8 }, {
      autoAlpha: 1,
      y: 0,
      duration: 0.3,
      stagger: 0.035,
      ease: "power2.out",
      overwrite: true,
    });

    return () => gsap.killTweensOf(agendaItems);
  }, [scopeRef, selectedDate]);
}
