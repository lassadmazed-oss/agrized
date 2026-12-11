import Image from "next/image";
import type { CSSProperties, ReactNode } from "react";

import { DepthMotion } from "@/components/site/landing/depth-motion";
import Link from "@/components/site/link";
import { settingJson, settingText, type PublicConfig } from "@/lib/config";

import s from "./depth-scene.module.css";

/**
 * «لماذا تختارنا؟» and the call band under it — one scene, drawn to the owner's reference render
 * (2026-12-11: «look so deep as the img … make sure the work match it exactly»).
 *
 * WHY THE TWO ARE ONE COMPONENT. In the render they share a sheet of paper and a set of leaves that hang
 * past both; cut into two sections, each would need its own ground and the leaves would stop at the seam.
 * So there is one scene with one backdrop, and the two blocks stand on it. Each block still hides on its
 * own when the owner empties the setting that feeds it, and the scene draws nothing at all when neither
 * has anything to say.
 *
 * THE RENDER HAD A THIRD BLOCK, «أشجارنا .. ثروتنا» — a row of tree cards. It is gone (owner, 2026-12-11,
 * with that row pasted beside the offers row: «remove this section … we mix them and keep one»). Two rows
 * of cards a screen apart were one too many, and the offers are the real ones: 0187 takes the trees'
 * settings out with the drawing.
 *
 * NOT ONE SENTENCE IS WRITTEN HERE. Every word is a `home.*` row (0184), in the page's language, and the
 * list arrives already translated (config.ts resolves a json setting to the whole translated array). What
 * IS written here is the drawing: which picture a card's `icon` names, where each leaf hangs, and how far
 * each plane moves. `icon` is a lookup, not a word — a card whose lookup names nothing is skipped rather
 * than drawn with a hole in it, and 125_home_depth_sections.sql fails the build before that can ship.
 *
 * THE PICTURES are in public/landing: the six sage tiles, the leaves (each already out of focus by its own
 * amount and already toned to the render's olive — see the stylesheet for why the blur is baked), the
 * grove and the paper. They are generated to the reference.
 *
 * NO LEAF STARTS IN MID-AIR (owner, 2026-12-11: «the leaf root is growing from nowhere … make it make
 * sense»). Each one either hangs in from the window's edge with its stem off the glass, is cut by the band's
 * own frame, or — the two lit leaves — has no stem at all and starts on the seam between the photograph and
 * the panel. Which, and by how much, is the stylesheet's business; the rule is stated here because a leaf
 * added later has to obey it too.
 *
 * THE LEAVES ARE AT SEVERAL DISTANCES (owner, same day: «i love the base level but add more blured leefs to
 * show closer and more fast stuff»). The base ones are the render's. The three `near*` sprays are closer to
 * the lens than anything else on the page: twice the size, three times as far out of focus, in front of
 * the cards and the photograph, and they travel about twice as far under the scroll and the pointer.
 *
 * `ctaHref` is decided by the page, which knows which modules are open: a button to a closed form is not a
 * button, so with no door the band keeps its words and loses only the button.
 */

type WhyItem = { key: string; icon: string; title: string; text: string };

const WHY_ICONS: Record<string, string> = {
  leaf: "/landing/sage-leaf.38b11f.webp",
  chart: "/landing/sage-chart.cdccec.webp",
  headset: "/landing/sage-headset.427d73.webp",
  bolt: "/landing/sage-bolt.1f7a65.webp",
  phone: "/landing/sage-phone.f56f21.webp",
  shield: "/landing/sage-shield.497d88.webp",
};

/**
 * The leaf pictures. The sprays (`cards`, `olive` and the three `near*`) are drawn with their twigs running
 * off one side of the picture — that side is the one the stylesheet hangs past an edge. `soft` and `ghost`
 * are single blades; `seam` is the two lit leaves on the panel's edge, which have no stem at all.
 */
const LEAF = {
  soft: { src: "/landing/blade-soft.ae025f.webp", width: 462, height: 446 },
  ghost: { src: "/landing/blade-ghost.392261.webp", width: 310, height: 301 },
  cards: { src: "/landing/spray-cards.2db948.webp", width: 440, height: 660 },
  olive: { src: "/landing/spray-olive.3f00c9.webp", width: 530, height: 510 },
  seam: { src: "/landing/blade-seam.02a758.webp", width: 434, height: 331 },
  nearTop: { src: "/landing/near-top.dbb77f.webp", width: 684, height: 700 },
  nearSide: { src: "/landing/near-side.113ce4.webp", width: 652, height: 760 },
  nearFoot: { src: "/landing/near-foot.a9a35b.webp", width: 752, height: 660 },
} as const;

/** `--i` is each child's place in the queue when its group arrives. */
const turnOf = (index: number) => ({ "--i": index }) as CSSProperties;

type DepthSceneProps = {
  config: PublicConfig;
  /** Where «ابدأ الآن» leads; null when no door is open, and then the band has no button. */
  ctaHref: string | null;
  /**
   * A section of the page that stands between «لماذا تختارنا؟» and the call band (owner, 2026-12-11, of
   * «للتوانسة بالخارج»: «i want this section before this section», quoting the band). It is the page's to
   * choose; the scene only gives it the place, and keeps its own two parts when there is none.
   */
  between?: ReactNode;
};

export function DepthScene({ config, ctaHref, between }: DepthSceneProps) {
  const whyItems = settingJson<WhyItem[]>(config, "home.why_items", []).filter(
    (item) => WHY_ICONS[item.icon],
  );
  const whyTitle = settingText(config, "home.why_title");
  const growLines = [
    settingText(config, "home.grow_title"),
    settingText(config, "home.grow_title_2"),
  ].filter(Boolean);

  const showWhy = whyItems.length > 0;
  const showGrow = growLines.length > 0;
  if (!showWhy && !showGrow) return null;

  const whyBadge = settingText(config, "home.why_badge");
  const whyLead = settingText(config, "home.why_subtitle");
  const growBadge = settingText(config, "home.grow_badge");
  const growText = settingText(config, "home.grow_text");
  const growCta = settingText(config, "home.grow_cta");

  return (
    <div className={s.scene} data-depth-scene="">
      <div className={s.backdrop} aria-hidden="true">
        <div className={s.paper}>
          <Image src="/landing/paper.webp" alt="" fill sizes="100vw" />
        </div>
        <div className={s.tone} />
        <div className={s.sun} data-depth="-22" />
        <div className={s.sunLow} data-depth="-14" />
      </div>

      {showWhy ? (
        <section
          className={s.block}
          aria-labelledby={whyTitle ? "why-us-title" : undefined}
        >
          <LeafPlane
            className={s.leafTopRight}
            picture={LEAF.soft}
            depth={24}
          />
          <LeafPlane
            className={s.leafLeftFar}
            picture={LEAF.ghost}
            depth={10}
          />
          <LeafPlane
            className={s.leafLeftNear}
            picture={LEAF.cards}
            depth={36}
          />
          {/* Nearer still: against the lens, over bare paper beside the heading and at the cards' far edge. */}
          <LeafPlane
            className={s.leafNearTop}
            picture={LEAF.nearTop}
            depth={62}
          />
          <LeafPlane
            className={s.leafNearSide}
            picture={LEAF.nearSide}
            depth={54}
          />

          <header className={`${s.head} ${s.rise}`} data-reveal="">
            {whyBadge ? (
              <span className={s.chip} style={turnOf(0)}>
                <LeafGlyph />
                <span>{whyBadge}</span>
              </span>
            ) : null}
            {whyTitle ? (
              <h2 id="why-us-title" className={s.title} style={turnOf(1)}>
                {whyTitle}
              </h2>
            ) : null}
            {whyLead ? (
              <p className={s.lead} style={turnOf(2)}>
                {whyLead}
              </p>
            ) : null}
            <svg
              className={s.swoosh}
              viewBox="0 0 130 8"
              aria-hidden="true"
              style={turnOf(3)}
            >
              <path
                fill="currentColor"
                d="M0 7.6 Q 65 -3.4 130 7.6 Q 65 1.6 0 7.6 Z"
              />
            </svg>
          </header>

          <ul className={s.grid} data-reveal="" data-depth="6">
            {whyItems.map((item, index) => (
              <li key={item.key} className={s.cell} style={turnOf(index)}>
                <article className={s.card} data-tilt="">
                  <Image
                    className={s.iconTile}
                    src={WHY_ICONS[item.icon]}
                    alt=""
                    width={224}
                    height={224}
                    sizes="64px"
                  />
                  <h3 className={s.cardTitle}>{item.title}</h3>
                  <p className={s.cardText}>{item.text}</p>
                </article>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {between ? <div className={s.between}>{between}</div> : null}

      {showGrow ? (
        <div className={`${s.bandWrap} ${s.rise}`} data-reveal="">
          {/* The nearest leaf of all crosses the foot of the photograph from the window's edge. It is a
              sibling of the band, not a child: the band's frame would cut it, and it is in front of the frame. */}
          <LeafPlane
            className={s.leafNearFoot}
            picture={LEAF.nearFoot}
            depth={66}
          />
          <section className={s.band} aria-labelledby="grow-title">
            <div className={s.bandPhoto}>
              <div className={s.bandPhotoInner} data-depth="-10">
                <Image
                  src="/landing/grove.f76b4e.webp"
                  alt=""
                  fill
                  sizes="(min-width: 48rem) 44rem, 100vw"
                />
              </div>
            </div>

            {/* Inside the frame: the band's own rounded corner cuts it, as the render's does. */}
            <LeafPlane
              className={s.bandBranch}
              picture={LEAF.olive}
              depth={12}
            />

            <div className={s.bandPanelHolder}>
              <div className={s.bandPanel}>
                <BandLines />
                <div className={s.bandCopy}>
                  {growBadge ? (
                    <span className={s.bandChip} style={turnOf(0)}>
                      <LeafGlyph />
                      <span>{growBadge}</span>
                    </span>
                  ) : null}
                  <h2 id="grow-title" className={s.bandTitle} style={turnOf(1)}>
                    {growLines.map((line) => (
                      <span key={line}>{gilded(line)}</span>
                    ))}
                  </h2>
                  {growText ? (
                    <p className={s.bandText} style={turnOf(2)}>
                      {growText}
                    </p>
                  ) : null}
                  {ctaHref && growCta ? (
                    <Link href={ctaHref} className={s.cta} style={turnOf(3)}>
                      <ArrowGlyph />
                      {growCta}
                    </Link>
                  ) : null}
                </div>
              </div>
            </div>

            {/* No `data-depth`: these two start ON the seam, and a leaf that slid off its root under the pointer
                would be the very thing the owner asked to be rid of. They turn about that root instead. */}
            <div className={s.bandLeaf} aria-hidden="true">
              <span className={s.bandLeafFace}>
                <Image
                  {...LEAF.seam}
                  alt=""
                  sizes="(min-width: 48rem) 9rem, 6rem"
                />
                <span className={s.spark} />
              </span>
            </div>
          </section>
        </div>
      ) : null}

      <DepthMotion />
    </div>
  );
}

/**
 * One leaf plane. Where it hangs, how big it is and how it turns are its class's; `depth` is the pointer's
 * pull on it in pixels — near leaves get more, and that difference between planes is the whole effect.
 */
function LeafPlane({
  className,
  picture,
  depth,
}: {
  className: string;
  picture: { src: string; width: number; height: number };
  depth: number;
}) {
  return (
    <div className={className} data-depth={depth} aria-hidden="true">
      <Image
        {...picture}
        alt=""
        sizes="(min-width: 64rem) 22rem, (min-width: 48rem) 30vw, 11rem"
      />
    </div>
  );
}

/**
 * «مستقبل *أفضل*» → the part between the asterisks in gold. Exactly one pair, or none: anything else is a
 * typing slip in the Back Office, and the line is printed plain rather than with a stray star in it.
 */
function gilded(line: string): ReactNode {
  const parts = line.split("*");
  if (parts.length !== 3) return line.replaceAll("*", "");
  return (
    <>
      {parts[0]}
      <em className={s.gold}>{parts[1]}</em>
      {parts[2]}
    </>
  );
}

/**
 * The panel's hairlines, in the render's own coordinates (the panel is 564 x 353 there). The first is the
 * one that matters: an arc of a 320px circle that comes down from the panel's top edge THROUGH THE TIP OF
 * THE LONG LEAF — which is why the leaf's glint sits where it does — and is brightest there. Each arc is
 * drawn twice: once faint and whole, once as a single short dash that the stylesheet walks along it. The
 * `pathLength` makes every arc the same length to the dash arithmetic, so one keyframe serves all three.
 */
function BandLines() {
  const arcs = [
    { d: "M 223 -1 A 320 320 0 0 0 101.5 354", stroke: "url(#depth-arc-lit)" },
    { d: "M 20 262 Q 112 288 150 354", stroke: "url(#depth-arc-dim)" },
    { d: "M 236 120 A 182 182 0 0 1 118 354", stroke: "url(#depth-arc-dim)" },
  ];
  return (
    <svg
      className={s.bandLines}
      viewBox="0 0 564 353"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id="depth-arc-lit"
          gradientUnits="userSpaceOnUse"
          x1="0"
          y1="0"
          x2="0"
          y2="353"
        >
          <stop offset="0" stopColor="#e9e48a" stopOpacity="0.3" />
          <stop offset="0.21" stopColor="#f4ec9a" stopOpacity="0.62" />
          <stop offset="0.42" stopColor="#b7d37c" stopOpacity="0.2" />
          <stop offset="1" stopColor="#b7d37c" stopOpacity="0.1" />
        </linearGradient>
        <linearGradient
          id="depth-arc-dim"
          gradientUnits="userSpaceOnUse"
          x1="0"
          y1="110"
          x2="0"
          y2="353"
        >
          <stop offset="0" stopColor="#b7d37c" stopOpacity="0" />
          <stop offset="0.5" stopColor="#b7d37c" stopOpacity="0.12" />
          <stop offset="1" stopColor="#b7d37c" stopOpacity="0.16" />
        </linearGradient>
      </defs>
      {arcs.map((arc) => (
        <path key={arc.d} d={arc.d} stroke={arc.stroke} />
      ))}
      {arcs.map((arc) => (
        <path
          key={arc.d}
          d={arc.d}
          className={s.glint}
          pathLength={1470}
          stroke="#fff3c4"
          strokeOpacity="0.6"
          strokeLinecap="round"
        />
      ))}
    </svg>
  );
}

/* The two small marks. They are type-sized furniture — a chip's leaf and an arrow — and
   are drawn as vectors so they stay sharp at 16px on any screen; the pictures that carry the look of the
   scene (the tiles, the leaves, the photographs, the paper) are the image files. */

function LeafGlyph() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <path
        fill="currentColor"
        d="M16.9 2.6c.3 5.4-.9 9.300-3.700 11.500-2.200 1.700-5 2-7.400 1.100l-1.500 2.300a.8.8 0 0 1-1.400-.8l1.600-2.500C2.700 12 2.600 8.700 4.700 6.200 7 3.500 11.200 2.400 16.900 2.600Zm-4.600 3.900c-2.500 1.500-4.400 3.700-5.700 6.300a.6.6 0 0 0 1.100.5c1.200-2.400 2.900-4.400 5.200-5.800a.6.6 0 1 0-.6-1Z"
      />
    </svg>
  );
}

/** Drawn pointing left — forward, in Arabic; the stylesheet turns it for the Latin sites. */
function ArrowGlyph() {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        d="M16 10H4.500M9 5l-5 5 5 5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
