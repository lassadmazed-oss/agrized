/* eslint-disable @next/next/no-img-element --
   Same reason as showcase-offers.tsx: every picture here is a small bundled plane (a star, the quotation
   mark, a leaf) placed by showcase.css in the drawing's own pixels. A client's portrait is a plain <img> too:
   it is fifty-eight pixels wide and comes from wherever the owner uploaded it, which next/image would need a
   remotePatterns entry for and would gain nothing from. */
import type { CSSProperties } from "react";

import { ShowcaseHead, ShowcaseLeafPlane, type ShowcaseLeaf } from "@/components/site/landing/showcase-kit";
import { ShowcaseRail, type ShowcaseRailLabels } from "@/components/site/landing/showcase-rail";
import { ShowcaseScene } from "@/components/site/landing/showcase-scene";

/**
 * «ثقة عملائنا .. هي أكبر دليل على نجاحنا» — what clients say, as the owner's reference draws it
 * (2026-12-11): a pill, a title, a row of glass cards (a portrait, two lines, five stars, a name and what the
 * person does), dots under the row, and leaves out of focus rising from the two bottom corners.
 *
 * THE WORDS IN THESE CARDS ARE OTHER PEOPLE'S. A sentence in quotation marks under a name is a claim that a
 * person said it, so this file prints only what it is handed and the page hands it only what the owner wrote
 * into `home.voices_items` (0185) — which is seeded EMPTY. With no voice written the band is not drawn; the
 * faces and sentences of the reference exist only on the measuring page (dev/showcase), which is not served
 * in production. A drawing is allowed sample text; a published page is not allowed sample clients.
 *
 * A VOICE WITHOUT A PORTRAIT keeps its place: the disc shows the first letter of the name instead, so the
 * owner can publish a sentence the day a client agrees to it and add the photograph when there is one.
 */

export type ShowcaseVoice = {
  key: string;
  text: string;
  name: string;
  /** What the person does: «فلاح ومستثمر». */
  role: string;
  /** 1 to 5. Anything else is drawn as five — a card with no stars reads as a bad review, not as no rating. */
  stars: number;
  /** A portrait's address, or empty for the letter disc. */
  photo: string;
};

const ASSET = "/landing/showcase";

/** Both grow up from under the sheet's bottom corners: the bunch far and out of focus, the pair near. */
const LEAVES: readonly ShowcaseLeaf[] = [
  { src: `${ASSET}/leaf-bunch-far.webp`, slot: "v-bl", width: 508, height: 373 },
  { src: `${ASSET}/leaf-pair-soft.webp`, slot: "v-br", width: 590, height: 445, near: true },
  // The third depth: against the lens, far out of focus, the fastest thing on the sheet.
  { src: `${ASSET}/leaf-one-near.webp`, slot: "v-f1", width: 564, height: 505, front: true },
  { src: `${ASSET}/leaf-pair-near.webp`, slot: "v-f2", width: 676, height: 541, front: true },
];

const clampStars = (value: number) => (Number.isInteger(value) && value >= 1 && value <= 5 ? value : 5);

export function ShowcaseVoices({
  badge,
  title,
  lead,
  /** «{count} من 5» — read to a screen reader in place of five pictures of a star. */
  starsLabel,
  labels,
  voices,
}: {
  badge: string;
  title: string;
  lead?: string;
  starsLabel: (stars: number) => string;
  labels: ShowcaseRailLabels;
  voices: readonly ShowcaseVoice[];
}) {
  const shown = voices.filter((voice) => voice?.text && voice?.name);
  if (shown.length === 0) return null;

  return (
    <ShowcaseScene className="showcase-voices" labelledBy="showcase-voices-title">
      {LEAVES.map((leaf) => (
        <ShowcaseLeafPlane key={leaf.slot} leaf={leaf} />
      ))}

      <ShowcaseHead
        id="showcase-voices-title"
        badge={badge}
        badgeIcon={`${ASSET}/icon-chat.webp`}
        title={title}
        lead={lead}
      />

      {/* The reference draws no arrows on this row: three short cards, and the dots say there are more. */}
      <ShowcaseRail labels={labels} arrows={false}>
        {shown.map((voice) => {
          const stars = clampStars(voice.stars);
          return (
            <figure key={voice.key} className="showcase-card showcase-voice">
              <span className="showcase-voice__face">
                {voice.photo ? (
                  // The name is printed right under the portrait, so the picture adds nothing to say aloud.
                  <img src={voice.photo} alt="" width={116} height={116} loading="lazy" decoding="async" draggable={false} />
                ) : (
                  <span className="showcase-voice__initial" aria-hidden="true">
                    {[...voice.name.trim()][0] ?? ""}
                  </span>
                )}
              </span>

              <blockquote className="showcase-voice__text">{voice.text}</blockquote>

              <img
                className="showcase-voice__mark"
                src={`${ASSET}/icon-quote.webp`}
                alt=""
                width={164}
                height={138}
                loading="lazy"
                decoding="async"
              />

              <figcaption className="showcase-voice__foot">
                <span className="showcase-stars" role="img" aria-label={starsLabel(stars)}>
                  {Array.from({ length: 5 }, (_, index) => (
                    <img
                      key={index}
                      src={`${ASSET}/icon-star.webp`}
                      alt=""
                      width={56}
                      height={56}
                      loading="lazy"
                      decoding="async"
                      data-off={index < stars ? undefined : ""}
                      style={{ "--i": index } as CSSProperties}
                    />
                  ))}
                </span>
                <span className="showcase-voice__who">
                  <span className="showcase-voice__name">{voice.name}</span>
                  {voice.role ? <span className="showcase-voice__role">{voice.role}</span> : null}
                </span>
              </figcaption>
            </figure>
          );
        })}
      </ShowcaseRail>
    </ShowcaseScene>
  );
}
