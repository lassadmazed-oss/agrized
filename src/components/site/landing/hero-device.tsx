/**
 * The phone standing on the rock, and the AgriZed screen inside it.
 *
 * THE PHONE IS A PICTURE: `public/hero/phone.webp`, generated from the owner's reference at the same
 * angle, with its screen cut out to nothing. The screen is NOT part of that picture. It is ordinary
 * markup — the cover photographs (four, sliding), the icon tiles, the last-operation row, each its own image file — laid
 * flat at 300×650 and then carried onto the hole by a `matrix3d` measured from the picture itself (the
 * four corners of its screen were found by fitting its edges; scripts kept with the assets). The frame
 * is printed over it, so the bezel's rounded corners and the island do the masking.
 *
 * Why go to that trouble instead of generating the phone with its screen already in it: a generated
 * screen says whatever the generator wrote, in letters that are almost Arabic. This one says what
 * `settings` says, in the page's language, and stays sharp at any density.
 *
 * Decoration, not a control: the caller marks the whole group `aria-hidden` and nothing here can be
 * focused.
 */

import type { CSSProperties } from "react";

export type DeviceTile = { label: string };

/**
 * THE COVER SLIDES (owner, 2026-12-11: «in the phone add animation, sliding animation, more than one image
 * inside the phone»). Four pictures in the order an olive lives — the grove, the fruit, the harvest, the
 * oil — which is also what the app is for: following one's tree from one to the next.
 *
 * FOUR, AND THE STYLESHEET KNOWS IT: the track's keyframes (`hs-slide`, globals.css) are written in
 * quarters and the dots and the zoom are timed in the same quarters. Adding or removing a picture here
 * means rewriting those keyframes, so this list is not a setting. The first picture is printed once more
 * at the end of the track: the loop ends on it and restarts on it, and nobody sees the seam.
 *
 * The three new pictures were generated as one sheet and cut (500×500, about 30 KB each); only the first
 * is needed for the first paint, so the others are fetched at low priority. NOT `loading="lazy"`: the
 * waiting pictures are clipped out of the cover, and a browser that counts a clipped picture as off screen
 * would fetch each one only as it slid in — an empty slide on the first turn.
 */
const COVER_SLIDES = ["/hero/grove2.webp", "/hero/slide-olives.webp", "/hero/slide-harvest.webp", "/hero/slide-oil.webp"];

/** The tile glyphs, in the order the reference's screen shows them. */
const TILE_ICONS = ["/hero/glyph-1.webp", "/hero/glyph-2.webp", "/hero/glyph-4.webp", "/hero/glyph-6.webp"];
const TAB_ICONS = ["/hero/glyph-5.webp", "/hero/glyph-2.webp", "/hero/glyph-1.webp"];

export function HeroDevice({
  tiles,
  caption,
  note,
  tabs,
}: {
  tiles: DeviceTile[];
  caption: string;
  note: string;
  tabs: string[];
}) {
  return (
    <div className="hs-phone">
      <div className="hs-phone__shadow" />
      <div className="hs-phone__body">
        <div className="hs-screen">
          <div className="hs-screen__cover">
            <div className="hs-slides">
              {[...COVER_SLIDES, COVER_SLIDES[0]].map((src, index) => (
                <i key={index} className="hs-slide" style={{ "--i": index } as CSSProperties}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={src}
                    alt=""
                    decoding="async"
                    fetchPriority={index === 0 ? undefined : "low"}
                  />
                </i>
              ))}
            </div>
            {/* One dot per picture; the lit one stretches into a pill for as long as its picture stays. */}
            <ol className="hs-dots">
              {COVER_SLIDES.map((src, index) => (
                <li key={src} style={{ "--i": index } as CSSProperties} />
              ))}
            </ol>
            {/* No wordmark on the screen (owner, 2026-12-11: «in the phone screen remove the agrized»): the
                real lockup is already printed above the headline, and a second, bent one read as a stamp. */}
            {/* The bell is a button one can see (owner, 2026-12-11, «fix this design problem»): it was a
                17px hairline drawn in white on a photograph, which read as a scratch on the glass. A dark
                disc, the site's own bell picture (public/icons/bell.webp, as a mask) and one gold point. */}
            <span className="hs-screen__bell">
              <i />
            </span>
          </div>

          <ul className="hs-screen__tiles">
            {tiles.slice(0, 4).map((tile, index) => (
              <li key={tile.label}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={TILE_ICONS[index]} alt="" />
                <span>{tile.label}</span>
              </li>
            ))}
          </ul>

          <p className="hs-screen__caption">{caption}</p>
          <div className="hs-screen__row">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="hs-screen__thumb" src="/hero/thumb2.webp" alt="" />
            <span className="hs-screen__rowtext">{note}</span>
            <span className="hs-screen__check">
              <i />
            </span>
          </div>

          <ul className="hs-screen__tabs">
            {tabs.slice(0, 3).map((tab, index) => (
              <li key={tab} data-on={index === 0 ? "" : undefined}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={TAB_ICONS[index]} alt="" />
                <span>{tab}</span>
              </li>
            ))}
          </ul>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="hs-phone__frame" src="/hero/phone.webp" alt="" width={860} height={1399} />
      </div>
    </div>
  );
}
