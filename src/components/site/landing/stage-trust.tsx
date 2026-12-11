/* eslint-disable @next/next/no-img-element --
   Every picture here is a plane of a composed scene: placed by stage.css in the drawing's own pixels,
   moved by stage-kit.tsx, and already cut to size as a bundled WebP. next/image would wrap each one in
   its own sizing and loading logic and fight the layout this file exists to control. */
import type { CSSProperties } from "react";

import "@/app/stage.css";

import { StageMotion } from "@/components/site/landing/stage-kit";
import type { AppStat } from "@/components/site/mobile/app-stats";
import { t, type PublicConfig } from "@/lib/config";
import { INTL_NUMBER } from "@/lib/i18n/locales";

/**
 * The dark band — «منصة موثوقة في السوق التونسي» — as the owner's reference draws it (2026-12-11).
 *
 * THE COMPOSITION. A rounded slab of forest green lying on the paper. From far to near: a photograph of a
 * grove under mist, taken down into the green by a shade so white type can stand on it; a ring of gold; an
 * olive branch reaching in from the edge; and in front, the pill, the title and the figures. Five planes,
 * five pictures (public/landing/stage/*), each moved a different distance by stage-kit.tsx.
 *
 * THE FIGURES ARE THE PAGE'S OWN. The reference prints 524 trees and 2,086 hectares because a drawing needs
 * numbers; this band prints `stats` — the same four the page already computed from the database for its
 * figures bar (trees, people, hectares, governorates), each dropped when nothing honest answers it. A band
 * headed «أرقامنا تتحدث» with no figure left to show is not drawn at all.
 *
 * EVERY WORD IS A SETTING (0186): the pill, the title and the line under it. The labels under the figures
 * come with `stats`, already in the page's language.
 */

/** The picture each kind of figure stands under. */
const STAT_ICONS: Record<AppStat["icon"], string> = {
  tree: "stat-tree",
  people: "stat-people",
  land: "stat-land",
  place: "stat-place",
};

const delay = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

export function StageTrust({ config, stats }: { config: PublicConfig; stats: readonly AppStat[] }) {
  const shown = stats.filter((stat) => stat.value !== null);
  if (shown.length === 0) return null;

  const badge = t(config, "home.trust_badge");
  const title = t(config, "home.trust_title");
  const lead = t(config, "home.trust_subtitle");

  return (
    <section className="stg stg-trust" data-stage="trust" aria-labelledby="stage-trust-title">
      <StageMotion numberLocale={INTL_NUMBER[config.locale]} />

      {/* The two nearer depths of the leaf that stage-steps.tsx hangs beside its title: closer and softer
          at the edge where the bands meet, closest and softest under the band's far corner. The larger
          `data-drift` is the point — a near leaf crosses the screen faster than a far one. */}
      <div className="stg-plane stg-leaf stg-leaf--2" data-depth="38" data-drift="-84" data-fade="" style={delay(640)} aria-hidden="true">
        <img src="/landing/stage/leaf-2.webp" alt="" width={571} height={800} loading="lazy" decoding="async" />
      </div>
      <div className="stg-plane stg-leaf stg-leaf--3" data-depth="58" data-drift="-130" data-fade="" style={delay(760)} aria-hidden="true">
        <img src="/landing/stage/leaf-3.webp" alt="" width={638} height={437} loading="lazy" decoding="async" />
      </div>

      <div className="stg-frame stg-trust__frame">
        <div className="stg-band" data-lift="">
          {/* Far to near. All of it decoration: the words and figures below say everything. */}
          <div className="stg-band__decor" aria-hidden="true">
            <div className="stg-plane stg-band__photo" data-depth="-7" data-drift="-16">
              <img
                src="/landing/stage/band.webp"
                srcSet="/landing/stage/band-sm.webp 1100w, /landing/stage/band.webp 2000w"
                sizes="(min-width: 64rem) 96vw, 100vw"
                alt=""
                width={2000}
                height={643}
                loading="lazy"
                decoding="async"
              />
            </div>
            <div className="stg-band__shade" />
            <div className="stg-band__sheen" />
            <div className="stg-plane stg-band__arcs" data-depth="6" data-drift="12" data-bloom="" style={delay(380)}>
              <img src="/landing/stage/arcs.webp" alt="" width={651} height={662} loading="lazy" decoding="async" />
            </div>
            <div className="stg-plane stg-band__branch" data-depth="14" data-drift="-22" data-swing="" style={delay(300)}>
              <img src="/landing/stage/branch.webp" alt="" width={900} height={861} loading="lazy" decoding="async" />
            </div>
          </div>

          <div className="stg-band__body">
            {badge ? (
              <p className="stg-pill stg-pill--band" data-rise="" style={delay(160)}>
                {/* The showcase's bars, recast in the pale gold the drawing gives them on the dark pill. */}
                <img className="stg-pill__mark" src="/landing/stage/pill-bars.webp" alt="" width={168} height={168} decoding="async" />
                <span>{badge}</span>
              </p>
            ) : null}
            <h2 id="stage-trust-title" className="stg-title stg-title--band" data-rise="" style={delay(240)}>
              {title}
            </h2>
            {lead ? (
              <p className="stg-lead stg-lead--band" data-rise="" style={delay(320)}>
                {lead}
              </p>
            ) : null}

            <ul className="stg-stats" style={{ "--n": shown.length } as CSSProperties}>
              {shown.map((stat, index) => (
                <li key={stat.label} className="stg-stat" data-rise="" style={delay(420 + index * 110)}>
                  <img
                    className="stg-stat__icon"
                    src={`/landing/stage/${STAT_ICONS[stat.icon]}.webp`}
                    alt=""
                    width={192}
                    height={192}
                    loading="lazy"
                    decoding="async"
                  />
                  {/* Left to right whatever the page: «+» belongs in front of the digits, and Arabic's own
                      ordering would carry it to their far side. `data-count` is what stage-kit counts up to;
                      it always lands back on the server's own string. */}
                  <p className="stg-stat__figure" dir="ltr">
                    {stat.growing ? <span>+</span> : null}
                    <span data-count={stat.value ?? undefined}>{stat.figure}</span>
                  </p>
                  <p className="stg-stat__label">{stat.label}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
