type GsapInstance = typeof import("gsap")["default"];
type Cleanup = void | (() => void);

export function withGsap(setup: (gsap: GsapInstance) => Cleanup) {
  let disposed = false;
  let cleanup: Cleanup;

  void import("gsap").then(({ default: gsap }) => {
    if (!disposed) cleanup = setup(gsap);
  });

  return () => {
    disposed = true;
    cleanup?.();
  };
}
