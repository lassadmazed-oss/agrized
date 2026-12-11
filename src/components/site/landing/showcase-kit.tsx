import { Readex_Pro } from "next/font/google";
import type { CSSProperties, ReactNode } from "react";

import "@/app/showcase.css";

/**
 * The face the reference is set in — as near as a real typeface comes to it.
 *
 * HOW IT WAS CHOSEN. The reference is a rendered picture, so its letters belong to no font exactly. Forty
 * Arabic faces were set in the drawing's own sentences (the headline, the line under it, a card's name) and
 * each was scored against the drawing's ink: the overlap of the two silhouettes, and whether the size that
 * matches the ink's HEIGHT also matches its WIDTH. Readex Pro is the one family that stays near the top on
 * all three lines and whose two sizes agree; Noto Sans Arabic wins the headline alone and loses the small
 * print, Tajawal — the first guess, by eye — is last on two lines of three.
 *
 * LOADED HERE and not in src/app/fonts.ts on purpose: the showcase is the only thing on the site set in it,
 * so only the page that draws the showcase pays for it, and the site's own faces stay what they were.
 * It is a variable font that stops at 700; the stylesheet asks for nothing heavier.
 */
const showcaseFace = Readex_Pro({
  variable: "--font-showcase",
  subsets: ["arabic", "latin"],
  display: "swap",
  // The showcase starts under the first screen: a preload would be paid for by the hero that does not use it.
  preload: false,
});

/**
 * The shared furniture of the showcase — the four bands under the first screen that the owner drew as one
 * picture (2026-12-11): offers, the four steps, the figures band, the clients' words.
 *
 * WHY THERE IS A WRAPPER AT ALL. In the reference the four bands are not four boxes: they stand on ONE sheet
 * of warm paper with slow folds of light across it, and the leaves at its corners belong to the sheet rather
 * than to any band. So the ground is painted once, here, and every band inside is transparent — two sessions
 * draw the bands (showcase-* and stage-*), and a ground painted per band would show a seam exactly where
 * their work meets.
 *
 * THE UNIT. The reference is a 1024-wide render of a design meant for about 1440. Everything in the showcase
 * is therefore written in REFERENCE PIXELS times one unit, `--u`, declared on this wrapper (showcase.css):
 * at a 1024 viewport one unit is one pixel and the page can be laid over the drawing and measured; wider, it
 * grows with the screen and stops at 1.5; on a phone it is a fixed 1.2 and the bands restack.
 */
export function ShowcaseFlow({ children, still }: { children: ReactNode; still?: boolean }) {
  return (
    // `data-still` holds every plane at its rest position. Only the measuring page sets it.
    <div className={`showcase-flow ${showcaseFace.variable}`} data-still={still ? "" : undefined}>
      {/* The folds of light. Two planes so they can drift against each other; both are decoration. */}
      <div className="showcase-flow__silk showcase-flow__silk--a" aria-hidden="true" />
      <div className="showcase-flow__silk showcase-flow__silk--b" aria-hidden="true" />
      {children}
    </div>
  );
}

/** The pale pill above a band's title, with its small picture on the start side. */
export function ShowcasePill({ icon, children }: { icon: string; children: ReactNode }) {
  return (
    <span className="showcase-pill">
      {/* Decoration beside words that already say it, so it is empty to a screen reader. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="showcase-pill__icon" src={icon} alt="" width={56} height={56} loading="lazy" decoding="async" />
      <span>{children}</span>
    </span>
  );
}

/** Pill, title and the line under it — the head every band opens with. Any of the three can be empty. */
export function ShowcaseHead({
  id,
  badge,
  badgeIcon,
  title,
  lead,
}: {
  id: string;
  badge: string;
  badgeIcon: string;
  title: string;
  lead?: string;
}) {
  return (
    <header className="showcase-head">
      {badge ? (
        <span className="showcase-rise">
          <ShowcasePill icon={badgeIcon}>{badge}</ShowcasePill>
        </span>
      ) : null}
      {title ? (
        <h2 id={id} className="showcase-title showcase-rise" style={{ "--d": 1 } as CSSProperties}>
          {title}
        </h2>
      ) : null}
      {lead ? (
        <p className="showcase-lead showcase-rise" style={{ "--d": 2 } as CSSProperties}>
          {lead}
        </p>
      ) : null}
    </header>
  );
}

export type ShowcaseLeaf = {
  /** Which cut-out: a file under /landing/showcase/. */
  src: string;
  /** Where it hangs — a modifier class in showcase.css, which also carries how far it travels. */
  slot: string;
  width: number;
  height: number;
  /** In front of the cards rather than behind them. */
  near?: boolean;
  /**
   * The third depth: right against the lens. Larger than any other leaf, far out of focus (the blur is
   * baked into the picture) and crossing the view faster than everything behind it.
   */
  front?: boolean;
};

/**
 * One leaf plane. The wrapper carries the position and the parallax, the picture inside it carries the sway,
 * so the two transforms never fight over one element.
 */
export function ShowcaseLeafPlane({ leaf }: { leaf: ShowcaseLeaf }) {
  return (
    <span
      className={`showcase-leaf showcase-leaf--${leaf.slot}${leaf.near ? " showcase-leaf--near" : ""}${leaf.front ? " showcase-leaf--front" : ""}`}
      aria-hidden="true"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={leaf.src} alt="" width={leaf.width} height={leaf.height} loading="lazy" decoding="async" />
    </span>
  );
}
