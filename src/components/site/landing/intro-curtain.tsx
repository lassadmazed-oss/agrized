"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import { Wordmark } from "@/components/brand/wordmark";

import s from "./intro-curtain.module.css";

/**
 * THE ENTRANCE: a curtain of paper over the home page while its first pictures arrive, which then opens
 * like an iris — ONCE (owner, 2026-12-11: «a loading entrance, like a very nice animation, but this one
 * happens one time so it doesn't get annoying»).
 *
 * WHAT A VISITOR SEES, the first time only: the olive tree grows from its foot, a thread of gold circles
 * it, the name and the motto rise under it, and a hairline shimmers while the page loads. When the page's
 * own pictures are in (never sooner than 1.7s — an entrance cut short reads as a glitch — and never later
 * than 4.5s), the mark lifts away and the paper opens from the tree outward onto the hero.
 *
 * "ONCE" IS A PROMISE, SO IT IS DECIDED BEFORE THE FIRST PAINT, NOT AFTER HYDRATION.
 * The curtain is in the page's HTML for everybody (the page is static: the server cannot know who is
 * visiting). The inline script below runs while that HTML is parsed, BEFORE the curtain's element:
 *   · someone who has seen it (localStorage) — or who asked for reduced motion, or whose storage is closed —
 *     gets a <style> in <head> that removes the curtain before it can be painted. No flash;
 *   · a first visit gets `window.__agzIntro`, the stamp this component looks for.
 * No stamp means "do not play": that is also what a visitor finds who reaches the home page by a link
 * INSIDE the site, where the script never ran — an entrance in the middle of a visit is not an entrance.
 *
 * IT CANNOT TRAP THE PAGE. If this component never runs (script error, hydration that does not happen),
 * the stylesheet takes the curtain away by itself after seven seconds; with scripting off it never shows.
 *
 * The stamp is read with useSyncExternalStore so that the server's render (curtain present) and the
 * client's (present or not) may differ without a hydration error, and with no state set inside an effect.
 */
const KEY = "agz-intro-v1";

const EARLY = `(function(){var seen=true;try{seen=!!localStorage.getItem("${KEY}")}catch(e){}if(seen||matchMedia("(prefers-reduced-motion: reduce)").matches){var s=document.createElement("style");s.textContent="[data-agz-intro]{display:none!important}";document.head.appendChild(s)}else{window.__agzIntro=performance.now()}})()`;

type IntroWindow = Window & { __agzIntro?: number };

const MIN_MS = 1700;
const MAX_MS = 4500;
const OPEN_MS = 950;

const subscribe = () => () => {};
const readStamp = () => (window as IntroWindow).__agzIntro ?? null;
/** The server always draws the curtain; `0` is "drawn, not yet known whether it plays". */
const serverStamp = () => 0;

export function IntroCurtain({ tagline }: { tagline: string }) {
  const stamp = useSyncExternalStore<number | null>(subscribe, readStamp, serverStamp);
  const [phase, setPhase] = useState<"play" | "open" | "gone">("play");
  const curtain = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (stamp === null || stamp === 0) return;
    const node = curtain.current;
    const timers: number[] = [];
    let opened = false;

    // The page under the curtain is not scrolled by a wheel or a thumb that cannot see it.
    const hold = (event: Event) => event.preventDefault();
    node?.addEventListener("wheel", hold, { passive: false });
    node?.addEventListener("touchmove", hold, { passive: false });

    const open = () => {
      if (opened) return;
      opened = true;
      try {
        localStorage.setItem(KEY, "1");
      } catch {
        // Storage closed: the early script already treats that as "seen" on the next visit.
      }
      setPhase("open");
      // The stamp is dropped only once the opening has PLAYED. It is what keeps the curtain mounted:
      // dropped here, the next render would read "no stamp" and remove the curtain before its first frame.
      timers.push(
        window.setTimeout(() => {
          (window as IntroWindow).__agzIntro = undefined;
          setPhase("gone");
        }, OPEN_MS),
      );
    };
    const whenLoaded = () => {
      timers.push(window.setTimeout(open, Math.max(0, MIN_MS - (performance.now() - stamp))));
    };

    if (document.readyState === "complete") whenLoaded();
    else window.addEventListener("load", whenLoaded, { once: true });
    timers.push(window.setTimeout(open, Math.max(0, MAX_MS - (performance.now() - stamp))));

    return () => {
      window.removeEventListener("load", whenLoaded);
      node?.removeEventListener("wheel", hold);
      node?.removeEventListener("touchmove", hold);
      for (const timer of timers) window.clearTimeout(timer);
    };
  }, [stamp]);

  return (
    <>
      <i hidden suppressHydrationWarning dangerouslySetInnerHTML={{ __html: `<script>${EARLY}</script>` }} />
      {stamp === null || phase === "gone" ? null : (
        <div ref={curtain} className={s.curtain} data-agz-intro="" data-phase={phase} aria-hidden="true">
          <div className={s.stack}>
            <div className={s.emblem}>
              <span className={s.halo} />
              <span className={s.thread} />
              <span className={s.mark} />
            </div>
            <Wordmark className={s.name} />
            {tagline ? <p className={s.tagline}>{tagline}</p> : null}
            <span className={s.bar}>
              <i />
            </span>
          </div>
        </div>
      )}
    </>
  );
}
