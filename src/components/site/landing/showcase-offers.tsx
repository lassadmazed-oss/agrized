/* eslint-disable @next/next/no-img-element --
   The small pictures here (the pin, the bars, the tree, the leaves) are planes of a composed scene: placed by
   showcase.css in the drawing's own pixels and already cut to size as bundled WebP. next/image would wrap
   each one in its own sizing and loading logic and fight the layout this file exists to control. An offer's
   photograph is NOT one of them — it arrives as a node, so the page can hand in next/image for a real cover. */
import Link from "next/link";
import type { ReactNode } from "react";

import { ShowcaseHead, ShowcaseLeafPlane, type ShowcaseLeaf } from "@/components/site/landing/showcase-kit";
import { ShowcaseRail, type ShowcaseRailLabels } from "@/components/site/landing/showcase-rail";
import { ShowcaseScene } from "@/components/site/landing/showcase-scene";

/**
 * «فرص استثمارية مختارة بعناية» — the offers, as the owner's reference draws them (2026-12-11): a pill, a
 * title, a line, and a row of glass cards that goes sideways between two round arrows, with a line of dots
 * under it and leaves hanging into the band from its corners.
 *
 * THIS FILE DRAWS; IT DECIDES NOTHING. Every word and every figure arrives already written, in the page's
 * language and the site's own units — the page composes them from the live offers (page.tsx), the measuring
 * page from the drawing's sample (dev/showcase). So the same card can be laid over the reference with the
 * reference's content and then shown to a visitor with the catalogue's, and there is one drawing to keep.
 *
 * WHAT A CARD SAYS. The reference prints three figures along the bottom: a price, a number over a caption,
 * and a size under a small tree. Each of the three is optional here — an offer whose price is not public
 * yet, or whose trees are not numbered, simply has a shorter row, never an invented figure (0054's rule:
 * an unknown stock is not «0»).
 *
 * THE WHOLE CARD IS THE LINK. The pill at its foot is the reference's button, but a visitor aims at the
 * photograph; a card that opens only from its smallest part is a card that looks broken.
 */

export type ShowcaseOffer = {
  key: string;
  href: string;
  /** The photograph, already sized to fill its frame. */
  photo: ReactNode;
  /** The green chip over the photograph. Empty hides it. */
  place: string;
  name: string;
  /** The grey line under the name. */
  kind: string;
  /** «2 500 د.ت», with the small line printed above it. Null while prices are not public. */
  price: { amount: string; note: string } | null;
  /** The middle figure: a number beside the bars, a caption under it, and an optional bold line. */
  count: { figure: string; label: string; value?: string } | null;
  /** The figure under the small tree: «20 هكتار». */
  extent: string | null;
};

const ASSET = "/landing/showcase";

/**
 * The leaves of this band, back to front. The first two are far: small, soft, behind the cards. The last
 * three are near, in front of everything — and the reader's eye takes the difference for distance. Every
 * one of them comes in over an edge of the screen (showcase.css says why); none starts in mid-air.
 */
const LEAVES: readonly ShowcaseLeaf[] = [
  { src: `${ASSET}/leaf-one-soft.webp`, slot: "o-tl", width: 342, height: 300 },
  { src: `${ASSET}/leaf-one-far.webp`, slot: "o-l", width: 312, height: 278 },
  { src: `${ASSET}/leaf-twig.webp`, slot: "o-tr", width: 476, height: 404, near: true },
  { src: `${ASSET}/leaf-one-soft.webp`, slot: "o-r1", width: 342, height: 300, near: true },
  { src: `${ASSET}/leaf-pair-far.webp`, slot: "o-br", width: 470, height: 371, near: true },
  // The third depth: against the lens, far out of focus, the fastest thing on the sheet.
  { src: `${ASSET}/leaf-one-near.webp`, slot: "o-f1", width: 564, height: 505, front: true },
  { src: `${ASSET}/leaf-twig-near.webp`, slot: "o-f2", width: 449, height: 391, front: true },
];

export function ShowcaseOffers({
  badge,
  title,
  lead,
  cta,
  labels,
  offers,
}: {
  badge: string;
  title: string;
  lead: string;
  /** The words on the pill at the foot of every card. */
  cta: string;
  labels: ShowcaseRailLabels;
  offers: readonly ShowcaseOffer[];
}) {
  // A carousel of nothing is a heading over an empty box: with no live offer the band is not drawn at all.
  if (offers.length === 0) return null;

  return (
    <ShowcaseScene className="showcase-offers" labelledBy="showcase-offers-title">
      {LEAVES.map((leaf) => (
        <ShowcaseLeafPlane key={leaf.slot} leaf={leaf} />
      ))}

      <ShowcaseHead
        id="showcase-offers-title"
        badge={badge}
        badgeIcon={`${ASSET}/icon-leaf.webp`}
        title={title}
        lead={lead}
      />

      <ShowcaseRail labels={labels}>
        {offers.map((offer) => (
          <OfferCard key={offer.key} offer={offer} cta={cta} />
        ))}
      </ShowcaseRail>
    </ShowcaseScene>
  );
}

function OfferCard({ offer, cta }: { offer: ShowcaseOffer; cta: string }) {
  const facts = [offer.price, offer.count, offer.extent].filter(Boolean).length;

  return (
    // `draggable={false}`: the row can be grabbed with a mouse, and a browser that starts dragging the LINK
    // instead (its ghost image under the cursor) takes the gesture away from the row.
    <Link href={offer.href} className="showcase-card showcase-offer" draggable={false}>
      <span className="showcase-offer__photo">{offer.photo}</span>

      {/* Outside the photograph's frame on purpose: the frame clips, and a clipped box is flat. Sitting on
          the card itself the chip keeps its own depth and slides over the picture as the card leans. */}
      {offer.place ? (
        <span className="showcase-chip">
          <span>{offer.place}</span>
          <img src={`${ASSET}/icon-pin.webp`} alt="" width={75} height={100} loading="lazy" decoding="async" />
        </span>
      ) : null}

      <span className="showcase-offer__body">
        <strong className="showcase-offer__name">{offer.name}</strong>
        <span className="showcase-offer__kind">{offer.kind}</span>

        {facts > 0 ? (
          <span className="showcase-facts" data-count={facts}>
            {offer.price ? (
              <span className="showcase-fact showcase-fact--price">
                <span className="showcase-fact__note">{offer.price.note}</span>
                <span className="showcase-fact__price">{offer.price.amount}</span>
              </span>
            ) : null}

            {offer.count ? (
              <span className="showcase-fact">
                {/* One group, so the three short lines share a starting edge while the group is centred. */}
                <span className="showcase-fact__group">
                  <span className="showcase-fact__top">
                    <span>{offer.count.figure}</span>
                    <img src={`${ASSET}/icon-bars.webp`} alt="" width={56} height={56} loading="lazy" decoding="async" />
                  </span>
                  <span className="showcase-fact__label">{offer.count.label}</span>
                  {offer.count.value ? <span className="showcase-fact__value">{offer.count.value}</span> : null}
                </span>
              </span>
            ) : null}

            {offer.extent ? (
              <span className="showcase-fact">
                <img
                  className="showcase-fact__badge"
                  src={`${ASSET}/icon-tree.webp`}
                  alt=""
                  width={56}
                  height={56}
                  loading="lazy"
                  decoding="async"
                />
                <span className="showcase-fact__text">{offer.extent}</span>
              </span>
            ) : null}
          </span>
        ) : null}

        <span className="showcase-offer__go">
          <span>{cta}</span>
          {/* Points the way the page reads: toward the left in Arabic, mirrored by the stylesheet elsewhere. */}
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path
              d="M20 12H4.5m0 0 6-6m-6 6 6 6"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
      </span>
    </Link>
  );
}
