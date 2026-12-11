"use client";

import { useEffect, useId, useRef } from "react";

import Link from "@/components/site/link";
import { HeroDevice, type DeviceTile } from "@/components/site/landing/hero-device";

/**
 * The home page's first screen, built in depth rather than in columns (owner, 2026-12-11, from his
 * reference mock-up: «everything as separate images and layers, and give them motion to add depth»).
 *
 * EVERY PLANE IS A PICTURE OF ITS OWN. The grove, the paper texture, the rock, the phone, the ring of
 * light, each leaf and each icon are separate files in `public/hero/`, generated from the reference and
 * cut out one by one. Nothing in the scene is drawn in CSS except the glass and the light in the air:
 * a plane can be regenerated and dropped over its file without this component knowing.
 *
 * THE ORDER, back to front — it is the whole design:
 *   land → haze and sun → the plants behind the rock → the rock → the phone
 *   → the glass bar → the words.
 *
 * NO RING OF LIGHT ANY MORE. The reference drew a glowing hoop round the phone; it was built three ways
 * and the owner refused each: the still hoop with a sweep («don't like the glowing thing on the phone»),
 * then two comet orbits shedding dust («i don't like the floating animation of the sparkling circles …
 * not that organized … the sparkling looks not modern and so cheap», 2026-12-11). What stands there now
 * is glass, the material the bar and the buttons are already made of: two panes fanned behind the phone
 * in the plane of its screen, and ONE sheen of light that crosses pane, screen and pane in order
 * (globals.css, «GLASS BEHIND THE PHONE»). Do not bring back particles, comets or anything that orbits.
 * The panes went the same way the same day (a screenshot of them, «fix this design problem»): nothing
 * stands behind the phone but the land. Only the sheen across its screen is kept.
 *
 * THE MEASURES ARE THE REFERENCE'S. Its canvas is 1206×1305; every size here was read off it and is
 * written as a share of the stage's width (`cqw`) or of the phone's (`--pw`): phone 39% of the width,
 * headline 6.6%, bar 8.9% tall and 82% wide, ring 1.34 phone-widths. A screen wider than it is tall
 * cannot hold a portrait poster, so there the same pieces keep their sizes relative to the PHONE and
 * the phone takes the height the screen has.
 *
 * HOW IT MOVES. React renders this once. The pointer and the scroll are eased toward in a rAF loop and
 * written onto the section as three numbers — `--px`/`--py` (−1…1) and `--sy` (0…1) — and every plane's
 * `translate` is a CSS expression over them with its own distance: a few pixels for the grove, ninety
 * for the leaves nearest the lens. The DIFFERENCE in travel is the depth. The loop stops by itself when
 * the numbers settle, and `prefers-reduced-motion` never starts it. On top of that each plane breathes
 * on its own clock (globals.css), so the scene is alive before the pointer ever moves.
 *
 * NOTHING HERE WRITES COPY. The words arrive as props, read from `settings` by the server page.
 */

/** `code` is the promise's icon code as the owner wrote it (`site.hero_promises`); see BAR_GLYPHS. */
export type HeroStagePromise = { title: string; text: string; code?: string };

export type HeroStageProps = {
  headline: string;
  sub: string;
  primaryLabel: string;
  primaryHref: string;
  secondaryLabel: string;
  secondaryHref: string;
  /** The glass bar along the bottom: the promises the owner already writes. */
  promises: HeroStagePromise[];
  /** The miniature screen inside the phone. */
  tiles: DeviceTile[];
  deviceCaption: string;
  deviceNote: string;
  deviceTabs: string[];
};

/** The four glyph tiles of the glass bar, in the reference's order: leaf, chart, shield, headset. */
const BAR_ICONS = ["/hero/glyph-1.webp", "/hero/glyph-2.webp", "/hero/glyph-6.webp", "/hero/glyph-3.webp"];

/**
 * The same pictures by NAME, so a promise is drawn with the glyph that says what it says and not the one
 * its place in the list happens to have (owner, 2026-12-11: «add more stuff» to the bar — four promises
 * now, and the third is about the contract whatever order he puts them in). A code with no picture here
 * (the `hand` and `people` that `start.values` writes) falls back to the picture of its position.
 */
const BAR_GLYPHS: Record<string, string> = {
  leaf: "/hero/glyph-1.webp",
  chart: "/hero/glyph-2.webp",
  headset: "/hero/glyph-3.webp",
  bolt: "/hero/glyph-4.webp",
  phone: "/hero/glyph-5.webp",
  shield: "/hero/glyph-6.webp",
};

/**
 * How much of the pointer's travel the planes follow. At 1 the nearest leaves swung ninety pixels and the
 * scene swam under the cursor (owner, 2026-12-11: «reduce the floating movement»); a third of that still
 * reads as depth and no longer as motion.
 */
const POINTER_REACH = 0.3;

/** The phone picture's drawn size (hero-device.tsx); the stage scales it as one object. */
const PHONE = { width: 430, height: 699.5 };

export function HeroStage({
  headline,
  sub,
  primaryLabel,
  primaryHref,
  secondaryLabel,
  secondaryHref,
  promises,
  tiles,
  deviceCaption,
  deviceNote,
  deviceTabs,
}: HeroStageProps) {
  const stage = useRef<HTMLElement | null>(null);
  // The page prints this element twice (wide and phone placement); each heading needs its own id.
  const headingId = useId();

  useEffect(() => {
    const node = stage.current;
    if (!node) return;

    // The phone is a picture with a screen carried into it by a matrix measured in the picture's own
    // pixels, so it cannot be sized in percentages: it is drawn at its natural size and scaled as one
    // object. The scale is the largest that stands it on the rock (whose height follows the stage's
    // WIDTH) with its head clear of the bar above — or, on a narrow screen, that fits the width.
    const bar = node.querySelector<HTMLElement>(".hs-bar");
    const fit = () => {
      const box = node.getBoundingClientRect();
      if (!box.width) return;
      const W = box.width;
      let k: number;
      if (W >= 768) {
        // Where the phone's foot stands: above the glass bar's top edge, which is MEASURED — the bar is
        // as tall as what the owner wrote in it. `offsetTop` is layout, so the bar's own entrance and
        // parallax transforms do not disturb it. Between the two is the air of `--hs-bar-air` in
        // globals.css, the same figure (owner, 2026-12-11: «add some spacing on top of it, feel too
        // close» — it was 12px); a stage much taller than it is wide (a portrait tablet) adds the
        // reference's own on top.
        // The stage itself stops at three quarters of its width (`--hs-tall`, globals.css), so that is all
        // the height there is to be tall in — not the window's, which on an upright tablet shown the
        // desktop page (tablet-viewport.tsx) is 1840px for a stage of 960.
        const tall = Math.max(0, Math.min(window.innerHeight, W * 0.75) - W * 0.62);
        const barTop = bar ? node.offsetHeight - bar.offsetTop : W * 0.12;
        const foot = barTop + Math.max(28, W * 0.022, tall * 0.1);
        node.style.setProperty("--hs-base", `${foot.toFixed(1)}px`);
        // 124px is the site's bar; the reference leaves a little air between it and the phone's head.
        k = Math.min((box.height - foot - 124 - W * 0.014) / PHONE.height, (W * 0.39) / PHONE.width);
      } else {
        node.style.removeProperty("--hs-base");
        k = (W * 0.62) / PHONE.width;
      }
      node.style.setProperty("--k", Math.max(0.4, Math.min(1.5, k)).toFixed(4));
      node.dataset.ready = "";
    };
    fit();
    const sizes = new ResizeObserver(fit);
    sizes.observe(node);
    if (bar) sizes.observe(bar);

    // The composition as drawn is the rest position, so a reader who asks for less motion simply gets it.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return () => sizes.disconnect();

    const target = { x: 0, y: 0, s: 0 };
    const now = { x: 0, y: 0, s: 0 };
    let frame = 0;

    const tick = () => {
      // Eased, not snapped: each frame closes a fraction of the gap, which is what reads as weight.
      now.x += (target.x - now.x) * 0.075;
      now.y += (target.y - now.y) * 0.075;
      now.s += (target.s - now.s) * 0.14;
      node.style.setProperty("--px", now.x.toFixed(4));
      node.style.setProperty("--py", now.y.toFixed(4));
      node.style.setProperty("--sy", now.s.toFixed(4));
      const settled =
        Math.abs(target.x - now.x) < 0.0006 && Math.abs(target.y - now.y) < 0.0006 && Math.abs(target.s - now.s) < 0.0006;
      frame = settled ? 0 : requestAnimationFrame(tick);
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };

    const onPointer = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const box = node.getBoundingClientRect();
      target.x = POINTER_REACH * Math.max(-1, Math.min(1, ((event.clientX - box.left) / box.width) * 2 - 1));
      target.y = POINTER_REACH * Math.max(-1, Math.min(1, ((event.clientY - box.top) / box.height) * 2 - 1));
      wake();
    };
    const onLeave = () => {
      target.x = 0;
      target.y = 0;
      wake();
    };
    const onScroll = () => {
      const box = node.getBoundingClientRect();
      target.s = Math.max(0, Math.min(1, -box.top / Math.max(1, box.height)));
      wake();
    };

    onScroll();
    node.addEventListener("pointermove", onPointer, { passive: true });
    node.addEventListener("pointerleave", onLeave, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      sizes.disconnect();
      if (frame) cancelAnimationFrame(frame);
      node.removeEventListener("pointermove", onPointer);
      node.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <section ref={stage} className="hs" aria-labelledby={headingId}>
      {/* 0 · the land, and the light in the air */}
      <div className="hs-plane hs-bg" aria-hidden="true" />
      <div className="hs-plane hs-haze" aria-hidden="true" />
      <div className="hs-plane hs-sun" aria-hidden="true" />
      {/* greenery low in the far corner, half out of focus */}
      <div className="hs-plane hs-corner hs-corner--far" aria-hidden="true">
        <i style={{ backgroundImage: "url(/hero/plant-far.webp)" }} />
      </div>

      {/* 1 · THE SET. Everything that stands with the phone is placed from the phone's own box and sized
          in phone-widths (`--pw`), so rock, plants and glass keep their relation to it at every width —
          and follow it into the flow on a narrow screen. Back to front: the plants, the rock,
          the phone. */}
      <div className="hs-plane hs-device" aria-hidden="true">
        {/* NO GLASS BEHIND THE PHONE (owner, 2026-12-11, a second screenshot of this phone: «fix this design
            problem»). Two frosted panes stood here, fanned behind the phone. Moved behind the plants they
            still read as a ghost of the phone itself: two pale slabs at two heights, one edge ruled through
            the left plant. The phone stands alone between its plants now; the `.hs-panes` rules left in
            globals.css are unused. */}
        <div className="hs-set hs-set--plant">
          <i style={{ backgroundImage: "url(/hero/plant.webp)" }} />
        </div>
        {/* The second plant stands BEHIND the rock too, so its stems leave the picture behind the stone's
            edge. A plant drawn in front of the rock had to fade out at the foot, and a stem that fades
            into the air grows from nowhere (owner, 2026-12-11). */}
        <div className="hs-set hs-set--foot">
          <i style={{ backgroundImage: "url(/hero/plant.webp)" }} />
        </div>
        <div className="hs-set hs-set--rock" />
        <HeroDevice tiles={tiles} caption={deviceCaption} note={deviceNote} tabs={deviceTabs} />
      </div>

      {/* 2 · one branch against the lens, in the top corner */}
      <div className="hs-plane hs-corner hs-corner--top" aria-hidden="true">
        <i style={{ backgroundImage: "url(/hero/plant-corner.webp)" }} />
      </div>
      {/* 2b · both corners once more, nearer still: larger, softer, faster, and mostly out of frame */}
      <div className="hs-plane hs-corner hs-corner--far-near" aria-hidden="true">
        <i style={{ backgroundImage: "url(/hero/plant-far-b.webp)" }} />
      </div>
      <div className="hs-plane hs-corner hs-corner--top-near" aria-hidden="true">
        <i style={{ backgroundImage: "url(/hero/plant-corner-b.webp)" }} />
      </div>

      {/* 3 · the words */}
      <div className="hs-words">
        {/* No lockup here: the site's bar directly above carries it, and two logos a hand apart read as
            a mistake (owner, 2026-12-11). */}
        <h1 id={headingId} className="hs-headline" data-long={headline.length > 22 ? "" : undefined}>
          {headline}
        </h1>
        {sub ? (
          <p className="hs-sub" data-long={sub.length > 70 ? "" : undefined}>
            {sub}
          </p>
        ) : null}
        <svg className="hs-stroke" viewBox="0 0 220 14" aria-hidden="true" focusable="false">
          <path d="M4 9C58 3 128 2 216 7" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" pathLength={1} />
        </svg>
        <div className="hs-actions">
          <Link href={primaryHref} className="hs-btn hs-btn--solid">
            <svg viewBox="0 0 24 24" className="hs-btn__go" aria-hidden="true" focusable="false">
              <path d="M4 12h15M12 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span>{primaryLabel}</span>
          </Link>
          <Link href={secondaryHref} className="hs-btn hs-btn--glass">
            <svg viewBox="0 0 24 24" className="hs-btn__play" aria-hidden="true" focusable="false">
              <path d="M8 5.5v13l11-6.5-11-6.5Z" fill="currentColor" />
            </svg>
            <span>{secondaryLabel}</span>
          </Link>
        </div>
      </div>

      {/* 4 · the glass bar: the owner's promises, one per cell, divided by hairlines as the reference draws */}
      {promises.length > 0 ? (
        <ul className="hs-bar">
          {promises.map((promise, index) => (
            <li key={promise.title} className="hs-bar__cell">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                className="hs-bar__icon"
                src={BAR_GLYPHS[promise.code ?? ""] ?? BAR_ICONS[index % BAR_ICONS.length]}
                alt=""
                width={96}
                height={96}
              />
              <span className="hs-bar__text">
                <span className="hs-bar__title">{promise.title}</span>
                {promise.text ? <span className="hs-bar__note">{promise.text}</span> : null}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
