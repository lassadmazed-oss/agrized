"use client";

import { useEffect } from "react";

/**
 * The grove sections' one piece of browser code: it renders nothing and makes three things happen.
 *
 *   1 · ARRIVAL. Anything marked `.gv-reveal` rises into place the first time it is scrolled to. The hidden
 *       state exists only once this has run (`html[data-gv="on"]`, grove.css), so a visitor whose script
 *       never arrives reads a complete page — and what is already on screen when it does run is marked
 *       BEFORE the rule switches on, so nothing in view blinks.
 *   2 · DEPTH. A `.gv-scene` gets `--gy`, −1 … 1: where its middle is relative to the middle of the
 *       screen. Its picture planes multiply it by their own distance (grove.css) — the same device the
 *       first screen uses, driven by the scroll alone.
 *   3 · COUNTING. A figure marked `data-gv-count` counts up to itself once, when it is first seen. Only a
 *       figure written in plain digits is animated; anything the formatter grouped or wrote in another
 *       script is left exactly as the server printed it.
 *
 * `prefers-reduced-motion` gets none of the three: everything is simply there.
 */
export function GroveMotion() {
  useEffect(() => {
    const reveals = [...document.querySelectorAll<HTMLElement>(".gv-reveal")];
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (still || typeof IntersectionObserver === "undefined") return;

    const height = window.innerHeight;
    for (const node of reveals) {
      const box = node.getBoundingClientRect();
      if (box.width > 0 && box.top < height * 0.94 && box.bottom > 0) node.dataset.in = "";
    }
    document.documentElement.dataset.gv = "on";

    const seen = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          (entry.target as HTMLElement).dataset.in = "";
          seen.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -7% 0px", threshold: 0.1 },
    );
    for (const node of reveals) if (!("in" in node.dataset)) seen.observe(node);

    const counted = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          counted.unobserve(entry.target);
          const node = entry.target as HTMLElement;
          const text = node.textContent ?? "";
          if (!/^\d{1,7}$/.test(text)) continue;
          const goal = Number(text);
          const started = performance.now();
          const tick = (now: number) => {
            const t = Math.min(1, (now - started) / 1100);
            node.textContent = String(Math.round(goal * (1 - Math.pow(1 - t, 3))));
            if (t < 1) requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        }
      },
      { threshold: 0.6 },
    );
    document.querySelectorAll("[data-gv-count]").forEach((node) => counted.observe(node));

    const scenes = [...document.querySelectorAll<HTMLElement>(".gv-scene")];
    let frame = 0;
    const paint = () => {
      frame = 0;
      const h = window.innerHeight;
      for (const scene of scenes) {
        const box = scene.getBoundingClientRect();
        if (box.height === 0 || box.bottom < -160 || box.top > h + 160) continue;
        const where = (box.top + box.height / 2 - h / 2) / (h / 2 + box.height / 2);
        scene.style.setProperty("--gy", Math.max(-1, Math.min(1, where)).toFixed(3));
      }
    };
    const queue = () => {
      if (!frame) frame = requestAnimationFrame(paint);
    };
    paint();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);

    return () => {
      seen.disconnect();
      counted.disconnect();
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return null;
}
