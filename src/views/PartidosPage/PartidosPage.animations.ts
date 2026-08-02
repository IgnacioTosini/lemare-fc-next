"use client";

import { useEffect, type RefObject } from "react";
import gsap from "gsap";

export function usePartidosPageAnimations(
  scopeRef: RefObject<HTMLElement | null>,
  matchesKey: string,
) {
  useEffect(() => {
    const scope = scopeRef.current;
    if (!scope) return;

    let summaryObserver: IntersectionObserver | undefined;
    let archiveObserver: IntersectionObserver | undefined;
    const context = gsap.context(() => {
      const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      const heroTargets = [
        ".matchesHero > div > span",
        ".matchesHero h1",
        ".matchesHero > p",
        ".featuredMatch > header",
        ".featuredFixture .matchTeam:first-child",
        ".featuredVersus",
        ".featuredFixture .matchTeam:last-child",
        ".featuredNotes",
        ".featuredMatchEmpty > *",
      ];
      const summaryItems = gsap.utils.toArray<HTMLElement>(
        ".matchesSummary > div",
      );
      const archiveTargets = gsap.utils.toArray<HTMLElement>(
        ".matchesArchiveHeader > *, .matchFilters",
      );

      if (reducedMotion) {
        gsap.set([...heroTargets, ...summaryItems, ...archiveTargets], {
          clearProps: "all",
        });
        return;
      }

      gsap
        .timeline({ defaults: { ease: "power3.out" } })
        .fromTo(
          ".matchesHero > div > span",
          { autoAlpha: 0, y: 12 },
          { autoAlpha: 1, y: 0, duration: 0.34 },
        )
        .fromTo(
          ".matchesHero h1",
          { autoAlpha: 0, y: 30 },
          { autoAlpha: 1, y: 0, duration: 0.64 },
          "-=0.16",
        )
        .fromTo(
          ".matchesHero > p",
          { autoAlpha: 0, y: 20 },
          { autoAlpha: 1, y: 0, duration: 0.48 },
          "-=0.4",
        )
        .fromTo(
          ".featuredMatch > header, .featuredMatchEmpty > *",
          { autoAlpha: 0, y: 22 },
          { autoAlpha: 1, y: 0, duration: 0.5, stagger: 0.07 },
          "-=0.2",
        )
        .fromTo(
          ".featuredFixture .matchTeam:first-child, .featuredVersus, .featuredFixture .matchTeam:last-child",
          { autoAlpha: 0, y: 24 },
          { autoAlpha: 1, y: 0, duration: 0.55, stagger: 0.09 },
          "-=0.3",
        )
        .fromTo(
          ".featuredNotes",
          { autoAlpha: 0, y: 14 },
          { autoAlpha: 1, y: 0, duration: 0.4 },
          "-=0.3",
        );

      const summary = scope.querySelector<HTMLElement>(".matchesSummary");
      if (summary && summaryItems.length) {
        gsap.set(summaryItems, { autoAlpha: 0, y: 20 });
        summaryObserver = new IntersectionObserver(
          ([entry]) => {
            if (!entry.isIntersecting) return;
            gsap.to(summaryItems, {
              autoAlpha: 1,
              y: 0,
              duration: 0.48,
              stagger: 0.055,
              ease: "power3.out",
            });
            summaryItems.forEach((item, index) => {
              const valueElement = item.querySelector<HTMLElement>("strong");
              const targetValue = Number(valueElement?.textContent ?? 0);
              if (!valueElement || !Number.isFinite(targetValue)) return;
              const counter = { value: 0 };
              gsap.to(counter, {
                value: targetValue,
                duration: 0.7,
                delay: index * 0.055,
                ease: "power2.out",
                onUpdate: () => {
                  valueElement.textContent = String(Math.round(counter.value));
                },
              });
            });
            summaryObserver?.disconnect();
          },
          { threshold: 0.3 },
        );
        summaryObserver.observe(summary);
      }

      const archive = scope.querySelector<HTMLElement>(".matchesArchive");
      if (archive && archiveTargets.length) {
        gsap.set(archiveTargets, { autoAlpha: 0, y: 22 });
        archiveObserver = new IntersectionObserver(
          ([entry]) => {
            if (!entry.isIntersecting) return;
            gsap.to(archiveTargets, {
              autoAlpha: 1,
              y: 0,
              duration: 0.52,
              stagger: 0.09,
              ease: "power3.out",
            });
            archiveObserver?.disconnect();
          },
          { threshold: 0.12, rootMargin: "0px 0px -8% 0px" },
        );
        archiveObserver.observe(archive);
      }
    }, scope);

    return () => {
      summaryObserver?.disconnect();
      archiveObserver?.disconnect();
      context.revert();
    };
  }, [scopeRef]);

  useEffect(() => {
    const scope = scopeRef.current;
    if (!scope) return;

    let listObserver: IntersectionObserver | undefined;
    const details = Array.from(
      scope.querySelectorAll<HTMLDetailsElement>(".matchItem"),
    );
    const listContainer =
      scope.querySelector<HTMLElement>(".matchesList") ??
      scope.querySelector<HTMLElement>(".matchesEmpty");
    const listItems = details.length
      ? details
      : listContainer
        ? [listContainer]
        : [];
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    const animateList = () => {
      gsap.to(listItems, {
        autoAlpha: 1,
        y: 0,
        duration: 0.5,
        stagger: 0.055,
        ease: "power3.out",
        overwrite: "auto",
      });
    };

    if (listContainer && listItems.length && !reducedMotion) {
      gsap.set(listItems, { autoAlpha: 0, y: 24 });
      const bounds = listContainer.getBoundingClientRect();
      if (bounds.top < window.innerHeight && bounds.bottom > 0) {
        animateList();
      } else {
        listObserver = new IntersectionObserver(
          ([entry]) => {
            if (!entry.isIntersecting) return;
            animateList();
            listObserver?.disconnect();
          },
          { threshold: 0.08, rootMargin: "0px 0px -8% 0px" },
        );
        listObserver.observe(listContainer);
      }
    }

    const toggleHandlers = new Map<HTMLDetailsElement, (event: Event) => void>();
    details.forEach((detail) => {
      const handler = () => {
        if (!detail.open || reducedMotion) return;
        const targets = detail.querySelectorAll<HTMLElement>(
          ".matchNotes, .matchSquad > header, .matchStatsHead, .matchStatsRow, .matchStatsEmpty",
        );
        gsap.fromTo(
          targets,
          { autoAlpha: 0, y: 14 },
          {
            autoAlpha: 1,
            y: 0,
            duration: 0.4,
            stagger: 0.045,
            ease: "power3.out",
            overwrite: "auto",
          },
        );
      };
      detail.addEventListener("toggle", handler);
      toggleHandlers.set(detail, handler);
    });

    return () => {
      listObserver?.disconnect();
      gsap.killTweensOf(listItems);
      toggleHandlers.forEach((handler, detail) => {
        detail.removeEventListener("toggle", handler);
      });
    };
  }, [matchesKey, scopeRef]);
}
