"use client";

import { useEffect, useRef } from "react";

/**
 * The part of the depth scene that has to run in the browser, and nothing else.
 *
 * THE SCENE IS FINISHED WITHOUT THIS FILE. Everything is drawn on the server, and the scroll-tied motion is
 * CSS (depth-scene.module.css). What a stylesheet cannot do is know where the pointer is, or whether a
 * group has reached the window yet — those two things are here, and a visitor whose script never arrives
 * gets the same page with nothing missing from it.
 *
 * It mounts as an empty, hidden <span> inside the scene and finds the scene from there, rather than taking a
 * ref through props: the scene is a Server Component and stays one.
 */
export function DepthMotion() {
  const anchor = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const scene = anchor.current?.closest<HTMLElement>("[data-depth-scene]");
    if (!scene) return;
    // Someone who asked their system for less movement gets the finished frame: nothing armed, nothing
    // following the pointer. The stylesheet stops the loops for the same reader.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const undo: Array<() => void> = [];

    /*
     * 1 · ARRIVAL. A group is armed only if it is still BELOW the window when the script wakes up. One that
     * is already on screen — a reload half way down the page, a slow connection — is left exactly as the
     * server drew it: hiding something the reader is looking at in order to animate it back is the flash
     * every «reveal on scroll» library is disliked for.
     *
     * `data-armed` is the from-state; `data-inview` carries the transitions and is taken off again once
     * they have run (the stylesheet says why that matters for the pointer).
     */
    if ("IntersectionObserver" in window) {
      const timers: number[] = [];
      const observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            const group = entry.target as HTMLElement;
            observer.unobserve(group);
            group.setAttribute("data-inview", "");
            group.removeAttribute("data-armed");
            timers.push(window.setTimeout(() => group.removeAttribute("data-inview"), 3000));
          }
        },
        { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
      );
      for (const group of scene.querySelectorAll<HTMLElement>("[data-reveal]")) {
        if (group.getBoundingClientRect().top < window.innerHeight * 0.92) continue;
        group.setAttribute("data-armed", "");
        observer.observe(group);
      }
      undo.push(() => {
        observer.disconnect();
        for (const timer of timers) window.clearTimeout(timer);
        for (const group of scene.querySelectorAll("[data-armed], [data-inview]")) {
          group.removeAttribute("data-armed");
          group.removeAttribute("data-inview");
        }
      });
    }

    /*
     * 2 · THE POINTER, for a mouse only — a finger has no «where it is» between touches.
     *
     * Every plane carries `data-depth`: how many pixels it moves when the pointer is at the window's edge.
     * A near leaf has a large one, the paper's light a negative one, the cards a small one; the planes
     * sliding past each other by different amounts is what the eye reads as distance.
     *
     * ONE WRITE PER PLANE, STRAIGHT TO `transform`. The obvious version sets two custom properties on the
     * scene and lets CSS do the arithmetic — and every frame restyles every element in the section, because
     * a custom property is inherited by all of them. A dozen direct writes of a compositor property cost a
     * dozen. The planes keep `translate`, `rotate` and `scale` for the stylesheet, so nothing here competes
     * with the scroll or the sway.
     *
     * The loop eases toward the pointer and STOPS when it has arrived; an idle page runs no frame.
     */
    if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      const planes = Array.from(scene.querySelectorAll<HTMLElement>("[data-depth]"), (el) => ({
        el,
        depth: Number(el.dataset.depth) || 0,
      }));
      let targetX = 0;
      let targetY = 0;
      let x = 0;
      let y = 0;
      let frame = 0;
      let tilted: HTMLElement | null = null;

      const paint = () => {
        x += (targetX - x) * 0.075;
        y += (targetY - y) * 0.075;
        for (const { el, depth } of planes) {
          el.style.transform = `translate3d(${(x * depth).toFixed(2)}px, ${(y * depth).toFixed(2)}px, 0)`;
        }
        frame = Math.abs(targetX - x) + Math.abs(targetY - y) > 0.002 ? window.requestAnimationFrame(paint) : 0;
      };
      const wake = () => {
        if (!frame) frame = window.requestAnimationFrame(paint);
      };
      const untilt = () => {
        if (!tilted) return;
        for (const name of ["--tx", "--ty", "--gx", "--gy"]) tilted.style.removeProperty(name);
        tilted = null;
      };

      const onMove = (event: PointerEvent) => {
        if (event.pointerType === "touch") return;
        targetX = (event.clientX / window.innerWidth - 0.5) * 2;
        targetY = (event.clientY / window.innerHeight - 0.5) * 2;
        wake();

        // The card under the pointer leans toward it, and a light follows the pointer across its glass.
        // Measured on the cell, which never rotates — the card's own box moves as it tilts.
        const card = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-tilt]") : null;
        if (card !== tilted) untilt();
        const cell = card?.parentElement;
        if (!card || !cell) return;
        const box = cell.getBoundingClientRect();
        const px = Math.min(1, Math.max(0, (event.clientX - box.left) / box.width));
        const py = Math.min(1, Math.max(0, (event.clientY - box.top) / box.height));
        card.style.setProperty("--tx", ((px - 0.5) * 2).toFixed(3));
        card.style.setProperty("--ty", ((py - 0.5) * 2).toFixed(3));
        card.style.setProperty("--gx", `${(px * 100).toFixed(1)}%`);
        card.style.setProperty("--gy", `${(py * 100).toFixed(1)}%`);
        tilted = card;
      };
      const onLeave = () => {
        targetX = 0;
        targetY = 0;
        wake();
        untilt();
      };

      scene.addEventListener("pointermove", onMove, { passive: true });
      scene.addEventListener("pointerleave", onLeave);
      undo.push(() => {
        scene.removeEventListener("pointermove", onMove);
        scene.removeEventListener("pointerleave", onLeave);
        if (frame) window.cancelAnimationFrame(frame);
        untilt();
        for (const { el } of planes) el.style.removeProperty("transform");
      });
    }

    return () => {
      for (const step of undo) step();
    };
  }, []);

  return <span ref={anchor} hidden />;
}
