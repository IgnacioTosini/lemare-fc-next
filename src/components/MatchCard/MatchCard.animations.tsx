"use client";

import { useEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";

type AnimatedMatchSectionProps = {
  children: ReactNode;
};

export function AnimatedMatchSection({ children }: AnimatedMatchSectionProps) {
  const sectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    let observer: IntersectionObserver | undefined;
    const context = gsap.context(() => {
      const targets = gsap.utils.toArray<HTMLElement>(
        ".nextMatchHeading > *, .nextMatchDate, .nextMatchFixture, .nextMatchAction, .nextMatchEmpty > *",
      );
      if (!targets.length) return;

      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        gsap.set(targets, { clearProps: "all" });
        return;
      }

      gsap.set(targets, { autoAlpha: 0, y: 24 });
      observer = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) return;
          gsap.to(targets, {
            autoAlpha: 1,
            y: 0,
            duration: 0.55,
            stagger: 0.08,
            ease: "power3.out",
          });
          observer?.disconnect();
        },
        { threshold: 0.18, rootMargin: "0px 0px -8% 0px" },
      );
      observer.observe(section);
    }, section);

    return () => {
      observer?.disconnect();
      context.revert();
    };
  }, []);

  return (
    <section
      className="nextMatchSection"
      aria-labelledby="next-match-title"
      ref={sectionRef}
    >
      {children}
    </section>
  );
}
