"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

/**
 * Everything about the site's bar that moves (site-header.tsx draws it, site-header.css styles it).
 *
 * It renders nothing. It finds the bar it was printed in and writes three facts onto it, which the
 * stylesheet turns into motion — so the bar stays a server component and none of this is needed to use it:
 *
 *   data-scrolled   the page has left its top: the bar condenses.
 *   data-deep       the first screen has gone by: on the home page the calculator button unfolds.
 *   data-away       the reader is scrolling DOWN (a phone hides the bar; the stylesheet decides who obeys).
 *
 * And it places THE GLIDER, the one dark pill under the sections: on the link under the pointer or the
 * keyboard, otherwise on the current one. «Current» is, in order: the section of this page being read (a
 * link to `/#million` while #million is on screen), the link the page marked (`aria-current`), the home
 * link on the home page. A page none of the links belongs to has no glider at rest, which is the truth.
 *
 * A reader who asked for less motion gets the facts without the travel: the stylesheet drops every
 * transition, and the bar is never sent away.
 */
export function SiteHeaderMotion() {
  const marker = useRef<HTMLSpanElement | null>(null);
  // A client-side navigation changes which link is current without remounting the layout's bar.
  const pathname = usePathname();

  useEffect(() => {
    const bar = marker.current?.closest<HTMLElement>(".hx");
    if (!bar) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // 1 · where the page is ---------------------------------------------------------------------------
    let last = window.scrollY;
    let frame = 0;
    const read = () => {
      frame = 0;
      const y = Math.max(0, window.scrollY);
      bar.toggleAttribute("data-scrolled", y > 12);
      bar.toggleAttribute("data-deep", y > window.innerHeight * 0.72);
      // Down by more than a twitch, and already past the first screenful of bar: away. Any way up: back.
      if (!calm && y > 220 && y - last > 6) bar.setAttribute("data-away", "");
      else if (y < 220 || last - y > 4) bar.removeAttribute("data-away");
      last = y;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    read();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    // 2 · the glider ----------------------------------------------------------------------------------
    const nav = bar.querySelector<HTMLElement>(".hx-nav");
    const links = nav ? [...nav.querySelectorAll<HTMLAnchorElement>(".hx-link")] : [];
    let spied: HTMLAnchorElement | null = null;
    let pointed: HTMLAnchorElement | null = null;

    const resting = () =>
      spied ??
      links.find((link) => link.getAttribute("aria-current") === "page") ??
      (document.querySelector('[data-page="home"]') ? links.find((link) => link.dataset.nav === "home") : undefined) ??
      null;

    const place = () => {
      if (!nav) return;
      const target = pointed ?? resting();
      for (const link of links) link.toggleAttribute("data-on", link === target);
      // A link the stylesheet is hiding (the button's twin) has no box to glide to.
      if (!target || target.offsetParent === null) {
        nav.removeAttribute("data-live");
        return;
      }
      const box = target.getBoundingClientRect();
      const frameBox = nav.getBoundingClientRect();
      // Boxes are read as drawn on screen; the pill is placed in the nav's own pixels. The two differ when
      // the bar is shrunk with `zoom` (narrow windows, site-header.css), so the drawn sizes are divided by
      // that factor — which is 1 everywhere else. Measured, not assumed: drawn width over laid-out width.
      const scale = nav.offsetWidth > 0 && frameBox.width > 0 ? frameBox.width / nav.offsetWidth : 1;
      nav.style.setProperty("--pill-x", `${((box.left - frameBox.left) / scale).toFixed(1)}px`);
      nav.style.setProperty("--pill-y", `${((box.top - frameBox.top) / scale).toFixed(1)}px`);
      nav.style.setProperty("--pill-w", `${(box.width / scale).toFixed(1)}px`);
      nav.style.setProperty("--pill-h", `${(box.height / scale).toFixed(1)}px`);
      nav.setAttribute("data-live", "");
    };

    const onOver = (event: Event) => {
      const link = (event.target as Element | null)?.closest<HTMLAnchorElement>(".hx-link");
      if (link && link !== pointed) {
        pointed = link;
        place();
      }
    };
    const onOut = () => {
      pointed = null;
      place();
    };
    nav?.addEventListener("pointerover", onOver);
    nav?.addEventListener("focusin", onOver);
    nav?.addEventListener("pointerleave", onOut);
    nav?.addEventListener("focusout", onOut);

    // The sections of THIS page that the bar links to: while one is being read, its link is the current one.
    const here = window.location.pathname.replace(/\/$/, "");
    const spy = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const link = links.find((item) => item.hash === `#${entry.target.id}`) ?? null;
          if (entry.isIntersecting) spied = link;
          else if (spied === link) spied = null;
        }
        place();
      },
      { rootMargin: "-35% 0px -45% 0px" },
    );
    for (const link of links) {
      if (!link.hash || link.pathname.replace(/\/$/, "") !== here) continue;
      const section = document.getElementById(link.hash.slice(1));
      if (section) spy.observe(section);
    }

    // The bar changes size when it condenses, when the fonts arrive and when the window does.
    const sizes = new ResizeObserver(place);
    if (nav) sizes.observe(nav);
    for (const link of links) sizes.observe(link);
    place();

    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      nav?.removeEventListener("pointerover", onOver);
      nav?.removeEventListener("focusin", onOver);
      nav?.removeEventListener("pointerleave", onOut);
      nav?.removeEventListener("focusout", onOut);
      spy.disconnect();
      sizes.disconnect();
    };
  }, [pathname]);

  return <span ref={marker} hidden />;
}
