import { useEffect } from 'react';
import { withGsap } from '@/lib/loadGsap';

/**
 * Hook para animar un array de refs con fade-in y subida.
 * @param refs - Array de refs de elementos a animar
 * @param delayStart - Delay inicial
 * @param delayStep - Paso de delay entre elementos
 */
export function useGsapFadeInUpArray(refs: React.RefObject<(HTMLElement | null)[]>, delayStart = 0, delayStep = 0.15) {
    useEffect(() => {
        return withGsap((gsap) => {
            const elements = refs.current.filter((element): element is HTMLElement => Boolean(element));
            elements.forEach((element, i) => {
                gsap.fromTo(
                    element,
                    { opacity: 0, y: 40 },
                    { opacity: 1, y: 0, duration: 0.6, delay: delayStart + i * delayStep, ease: 'power3.out' }
                );
            });
            return () => gsap.killTweensOf(elements);
        });
    }, [refs, delayStart, delayStep]);
}
