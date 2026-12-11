"use client";

import { useEffect } from "react";

import s from "./lazy-backgrounds.module.css";

/**
 * PICTURES FAR DOWN THE PAGE WAIT UNTIL THE READER IS NEAR THEM (owner, 2026-12-11: «images take ages to
 * load, i want a super compact website»).
 *
 * An <img loading="lazy"> already waits. A picture set as a CSS background does not: the browser fetches
 * every background of every element it lays out, wherever it is on the page — and the grove bands at the
 * bottom of this one are painted with backgrounds. Measured on a phone, the first screen was downloading
 * half a megabyte of pictures that sit five screens further down, in competition with the photograph the
 * visitor is actually looking at.
 *
 * THE MECHANISM IS ALL IN THE STYLESHEET; this component only decides who waits.
 *   1. Until anything has been decided, the stylesheet holds back every background inside the bands named in
 *      TARGETS. That rule is live from the first byte, so nothing is fetched early.
 *   2. After hydration, the effect below marks the bands that really are far below the window
 *      (`data-bg-wait`), then lifts the blanket rule by adding one <meta id="agz-bg-go"> to the head. Bands
 *      on or near the screen get their pictures at that moment.
 *   3. An IntersectionObserver unmarks each waiting band when it comes within about a screen and a half.
 *
 * NOTHING MAY BE LEFT BLANK IF THIS NEVER RUNS. The inline script lifts the blanket by itself at the first
 * scroll (a reader who scrolls before the page has hydrated gets everything at once, as before) and six
 * seconds after the page's `load` event; with scripting off, the stylesheet's rule does not apply at all.
 *
 * SIX SECONDS AFTER `load`, NOT EIGHT AFTER THE FIRST BYTE (2026-12-11). The old timer counted from the
 * moment the HTML was parsed. On a slow first visit — measured: a page whose `load` came at 13 s — it went
 * off at 9.7 s, BEFORE the effect below had run, and released 460 KB of pictures from five screens down
 * into the same connection that was still bringing the scripts and the hero. `load` only fires once the
 * first screen has everything it asked for, so the safety net can no longer open under the page it protects.
 *
 * WHY THE MARK IS AN ATTRIBUTE SET AFTER HYDRATION, and the early switch a node in <head>: an attribute put
 * on a server-rendered element before React hydrates it is reported as a mismatch. The <meta> is not React's.
 *
 * The inline script is written as HTML into a hidden element rather than rendered as a <script>: it runs
 * while the server's HTML is parsed, and React does not try (and fail, with a warning) to run it again when
 * the page is reached by a link inside the site.
 */
const TARGETS = ".gv, footer";
const GO = "agz-bg-go";

const EARLY = `(function(){function go(){if(!document.getElementById("${GO}")){var m=document.createElement("meta");m.id="${GO}";document.head.appendChild(m)}}addEventListener("scroll",go,{once:true,passive:true});function arm(){setTimeout(go,6000)}if(document.readyState==="complete")arm();else addEventListener("load",arm,{once:true})})()`;

function release() {
  if (document.getElementById(GO)) return;
  const meta = document.createElement("meta");
  meta.id = GO;
  document.head.appendChild(meta);
}

export function LazyBackgrounds() {
  useEffect(() => {
    if (!("IntersectionObserver" in window)) {
      release();
      return;
    }
    const far = window.innerHeight + 700;
    const waiting = [...document.querySelectorAll<HTMLElement>(TARGETS)].filter(
      (element) => element.getBoundingClientRect().top > far,
    );
    for (const element of waiting) element.setAttribute("data-bg-wait", "");
    release();

    const watcher = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.removeAttribute("data-bg-wait");
          watcher.unobserve(entry.target);
        }
      },
      { rootMargin: "1200px 0px" },
    );
    for (const element of waiting) watcher.observe(element);

    return () => {
      watcher.disconnect();
      for (const element of waiting) element.removeAttribute("data-bg-wait");
    };
  }, []);

  return (
    <i
      hidden
      className={s.marker}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: `<script>${EARLY}</script>` }}
    />
  );
}
