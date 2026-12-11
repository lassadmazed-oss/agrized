"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * One band of the showcase, listening to the pointer.
 *
 * WHAT IT DOES. It writes two numbers onto its own <section> as custom properties — `--px` and `--py`,
 * each −1…1, where the pointer is across the band — and nothing else. Every plane inside turns those into
 * a transform in CSS (showcase.css), each by its own distance, which is the whole of the parallax. React
 * renders this once; a mousemove re-renders nothing, lays nothing out, and is coalesced to one write per
 * frame.
 *
 * WHAT IT DOES NOT DO. The scroll. A plane's travel with the scroll is a view() timeline in the stylesheet,
 * so it runs on the compositor and keeps moving even while the main thread is busy; a scroll listener here
 * would be the one thing able to make it stutter.
 *
 * A reader who asked for less motion gets no listener at all: the planes stay at their rest position, which
 * is the composition as drawn.
 */
export function ShowcaseScene({
  className,
  labelledBy,
  id,
  children,
}: {
  className: string;
  labelledBy: string;
  id?: string;
  children: ReactNode;
}) {
  const scene = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const node = scene.current;
    if (!node) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // A finger has no hover position to follow; the scroll timelines carry the depth there on their own.
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    let frame = 0;
    let px = 0;
    let py = 0;
    const write = () => {
      frame = 0;
      node.style.setProperty("--px", px.toFixed(4));
      node.style.setProperty("--py", py.toFixed(4));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(write);
    };
    const onMove = (event: PointerEvent) => {
      const box = node.getBoundingClientRect();
      px = Math.max(-1, Math.min(1, ((event.clientX - box.left) / box.width) * 2 - 1));
      py = Math.max(-1, Math.min(1, ((event.clientY - box.top) / box.height) * 2 - 1));
      schedule();
    };
    const onLeave = () => {
      px = 0;
      py = 0;
      schedule();
    };

    node.addEventListener("pointermove", onMove, { passive: true });
    node.addEventListener("pointerleave", onLeave, { passive: true });
    return () => {
      if (frame) cancelAnimationFrame(frame);
      node.removeEventListener("pointermove", onMove);
      node.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <section ref={scene} id={id} className={`showcase-band ${className}`} aria-labelledby={labelledBy}>
      {children}
    </section>
  );
}
