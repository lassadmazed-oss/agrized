"use client";

import { useEffect, useRef } from "react";

/**
 * The part of a stage band that needs a browser: where the pointer is, how far the band has travelled
 * up the window, and whether it has arrived yet. Nothing else.
 *
 * THE BAND IS FINISHED WITHOUT THIS FILE. stage-steps.tsx and stage-trust.tsx are drawn on the server and
 * stage.css places every picture; a visitor whose script never arrives, or who asked their system for less
 * motion, gets the same band standing still with nothing missing from it.
 *
 * It mounts as an empty hidden <span> inside the band and finds the band from there (`[data-stage]`), so the
 * band itself stays a Server Component and no ref has to cross the boundary.
 *
 * WHAT MAKES IT SMOOTH. Scroll and pointer events only write a TARGET. One requestAnimationFrame loop eases
 * the current value toward it (a tenth of the distance per frame) and writes one `translate3d` per plane —
 * a compositor property, so no layout and no paint. The loop stops by itself when it has caught up and does
 * not run at all while the band is off screen. Easing toward the target rather than jumping to it is what
 * gives the planes weight: they keep gliding for a moment after the wheel stops.
 *
 * The transforms are written straight onto each plane instead of as custom properties on the band, because
 * a custom property is inherited: changing one restyles every element in the section on every frame.
 */

type Plane = { el: HTMLElement; depth: number; drift: number };

/** The stylesheet's `--u`, computed the way stage.css computes it. */
function unit(): number {
  return window.innerWidth >= 768 ? Math.min(window.innerWidth / 1024, 1.5) : 1.2;
}

export function StageMotion({ numberLocale }: { numberLocale?: string }) {
  const anchor = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const scene = anchor.current?.closest<HTMLElement>("[data-stage]");
    if (!scene) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const undo: Array<() => void> = [];
    const timers: number[] = [];
    undo.push(() => timers.forEach((timer) => window.clearTimeout(timer)));

    /* ── 1 · the figures count up as the band arrives ───────────────────────────────────────────────── */
    const counters = Array.from(scene.querySelectorAll<HTMLElement>("[data-count]"))
      .map((el) => ({ el, to: Number(el.dataset.count), final: el.textContent ?? "" }))
      .filter((counter) => Number.isFinite(counter.to) && counter.to > 0);
    const format = new Intl.NumberFormat(numberLocale || undefined);
    let counting = 0;

    const runCounters = () => {
      const started = performance.now();
      const step = (now: number) => {
        let pending = false;
        counters.forEach((counter, index) => {
          // Each figure starts a beat after the one before it, and all of them land on the server's own
          // string — the formatting a visitor ends up reading is never this file's.
          const progress = Math.min(1, Math.max(0, (now - started - 350 - index * 140) / 1500));
          if (progress < 1) {
            pending = true;
            const eased = 1 - Math.pow(1 - progress, 4);
            counter.el.textContent = format.format(Math.round(counter.to * eased));
          } else if (counter.el.textContent !== counter.final) {
            counter.el.textContent = counter.final;
          }
        });
        counting = pending ? requestAnimationFrame(step) : 0;
      };
      counting = requestAnimationFrame(step);
    };
    undo.push(() => {
      if (counting) cancelAnimationFrame(counting);
      counters.forEach((counter) => (counter.el.textContent = counter.final));
    });

    /* ── 2 · arrival ───────────────────────────────────────────────────────────────────────────────── */
    // Armed only while the band is still below the window. One that is already in view when the script
    // wakes — a reload half way down the page — is left exactly as the server drew it.
    if ("IntersectionObserver" in window && scene.getBoundingClientRect().top > window.innerHeight * 0.88) {
      scene.setAttribute("data-armed", "");
      counters.forEach((counter) => (counter.el.textContent = format.format(0)));
      const arrival = new IntersectionObserver(
        (entries) => {
          if (!entries.some((entry) => entry.isIntersecting)) return;
          arrival.disconnect();
          scene.removeAttribute("data-armed");
          scene.setAttribute("data-inview", "");
          runCounters();
          // The delays belong to the arrival only; afterwards a hover must answer at once.
          timers.push(window.setTimeout(() => scene.removeAttribute("data-inview"), 3600));
        },
        { rootMargin: "0px 0px -16% 0px", threshold: 0 },
      );
      arrival.observe(scene);
      undo.push(() => {
        arrival.disconnect();
        scene.removeAttribute("data-armed");
        scene.removeAttribute("data-inview");
      });
    }

    /* ── 3 · the planes ────────────────────────────────────────────────────────────────────────────── */
    // `data-depth`: how many of the drawing's pixels a plane slides when the pointer is at the window's
    // edge. `data-drift`: how many it gains while the band crosses the window. Near things carry large
    // numbers, far things small or negative ones.
    const planes: Plane[] = Array.from(scene.querySelectorAll<HTMLElement>("[data-depth], [data-drift]")).map((el) => ({
      el,
      depth: Number(el.dataset.depth ?? 0) || 0,
      drift: Number(el.dataset.drift ?? 0) || 0,
    }));

    if (planes.length > 0) {
      let u = unit();
      let targetX = 0;
      let targetY = 0;
      let targetScroll = 0;
      let x = 0;
      let y = 0;
      let scroll = 0;
      let frame = 0;
      let onScreen = false;
      let scrollStale = true;

      const tick = () => {
        frame = 0;
        if (scrollStale) {
          scrollStale = false;
          const box = scene.getBoundingClientRect();
          // −1 while the band is a window below the middle, 0 when it is centred, +1 a window above.
          targetScroll = Math.max(-1, Math.min(1, (window.innerHeight / 2 - (box.top + box.height / 2)) / window.innerHeight));
        }
        x += (targetX - x) * 0.085;
        y += (targetY - y) * 0.085;
        scroll += (targetScroll - scroll) * 0.11;
        for (const plane of planes) {
          const dx = x * plane.depth * u;
          const dy = y * plane.depth * 0.55 * u + scroll * plane.drift * u;
          plane.el.style.transform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0)`;
        }
        const settled =
          Math.abs(targetX - x) < 0.0015 && Math.abs(targetY - y) < 0.0015 && Math.abs(targetScroll - scroll) < 0.0015;
        if (onScreen && !settled) frame = requestAnimationFrame(tick);
      };
      const wake = () => {
        if (!frame && onScreen) frame = requestAnimationFrame(tick);
      };

      const onScroll = () => {
        scrollStale = true;
        wake();
      };
      const onResize = () => {
        u = unit();
        onScroll();
      };
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onResize, { passive: true });
      undo.push(() => {
        window.removeEventListener("scroll", onScroll);
        window.removeEventListener("resize", onResize);
      });

      // A mouse has a position between clicks; a finger does not, so a touch screen gets the scroll alone.
      if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
        const onPointer = (event: PointerEvent) => {
          if (event.pointerType !== "mouse" || !onScreen) return;
          targetX = (event.clientX / window.innerWidth) * 2 - 1;
          targetY = (event.clientY / window.innerHeight) * 2 - 1;
          wake();
        };
        const onLeave = () => {
          targetX = 0;
          targetY = 0;
          wake();
        };
        window.addEventListener("pointermove", onPointer, { passive: true });
        document.documentElement.addEventListener("pointerleave", onLeave, { passive: true });
        undo.push(() => {
          window.removeEventListener("pointermove", onPointer);
          document.documentElement.removeEventListener("pointerleave", onLeave);
        });
      }

      if ("IntersectionObserver" in window) {
        const presence = new IntersectionObserver(
          (entries) => {
            onScreen = entries.some((entry) => entry.isIntersecting);
            if (onScreen) onScroll();
          },
          { rootMargin: "25% 0px 25% 0px" },
        );
        presence.observe(scene);
        undo.push(() => presence.disconnect());
      } else {
        onScreen = true;
        onScroll();
      }

      undo.push(() => {
        if (frame) cancelAnimationFrame(frame);
        planes.forEach((plane) => plane.el.style.removeProperty("transform"));
      });
    }

    return () => undo.forEach((fn) => fn());
  }, [numberLocale]);

  return <span ref={anchor} hidden />;
}
