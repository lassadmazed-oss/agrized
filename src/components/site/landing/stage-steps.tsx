/* eslint-disable @next/next/no-img-element --
   Every picture here is a plane of a composed scene: placed by stage.css in the drawing's own pixels,
   moved by stage-kit.tsx, and already cut to size as a bundled WebP. next/image would wrap each one in
   its own sizing and loading logic and fight the layout this file exists to control. */
import type { CSSProperties } from "react";

import "@/app/stage.css";

import { StageMotion } from "@/components/site/landing/stage-kit";
import { formatFor, settingJson, t, type PublicConfig } from "@/lib/config";

/**
 * «بكل بساطة، في 4 خطوات» — how it works, as the owner's reference draws it (2026-12-11).
 *
 * THE COMPOSITION. Four cards along the start side, each a number, a picture on a pale disc, a title and a
 * line; and at the other end the thing the page is about: an olive tree on a block of its own soil. The tree
 * is not an illustration beside the text — it is the front of a small scene, with rings of light, a hedge out
 * of focus, glass bars and a glass arrow behind it, and one leaf in front of the whole band. Each is its own picture on
 * its own plane (public/landing/stage/*), which is what lets them slide past one another as the page moves.
 *
 * EVERY WORD IS A SETTING (0186): the pill, the title, the line under it and the steps themselves, in the
 * page's language. The title carries `{count}` and is filled with the number of steps actually drawn, so
 * «في 4 خطوات» cannot disagree with the cards under it. `icon` in a step is a lookup, not a word — it names
 * one of the pictures below; a step that names a picture this file does not have, or that has no title, is
 * not drawn. An emptied list draws nothing at all.
 */

export type StageStep = { key: string; icon: string; title: string; text: string };

/** The pictures a step can ask for by name. Test 127 fails the build when the seeded list names another. */
const STEP_ICONS: Record<string, string> = {
  search: "icon-search",
  list: "icon-list",
  deal: "icon-deal",
  grow: "icon-grow",
  visit: "icon-visit",
  phone: "icon-phone",
  tree: "icon-tree",
  contract: "icon-contract",
};

const delay = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

export function StageSteps({ config }: { config: PublicConfig }) {
  const steps = settingJson<StageStep[]>(config, "home.steps_items", []).filter(
    (step) => step?.title && STEP_ICONS[step.icon],
  );
  if (steps.length === 0) return null;

  const fmt = formatFor(config);
  const badge = t(config, "home.steps_badge");
  const title = t(config, "home.steps_title", { count: steps.length });
  const lead = t(config, "home.steps_subtitle");

  return (
    <section className="stg stg-steps" data-stage="steps" aria-labelledby="stage-steps-title">
      <StageMotion />

      {/* In front of everything: the leaf the drawing itself hangs in from the screen's edge. It is the
          first of three depths; the two closer ones are in stage-trust.tsx (see «leaves» in stage.css). */}
      <div className="stg-plane stg-leaf stg-leaf--1" data-depth="22" data-drift="-46" data-fade="" style={delay(520)} aria-hidden="true">
        <img src="/landing/stage/leaf-1.webp" alt="" width={602} height={753} loading="lazy" decoding="async" />
      </div>

      <div className="stg-frame stg-steps__frame">
        <header className="stg-head">
          {badge ? (
            <p className="stg-pill" data-rise="">
              {/* The same leaf the other bands' pills carry (showcase-kit.tsx): one picture for one mark. */}
              <img className="stg-pill__mark" src="/landing/showcase/icon-leaf.webp" alt="" width={168} height={168} decoding="async" />
              <span>{badge}</span>
            </p>
          ) : null}
          <h2 id="stage-steps-title" className="stg-title" data-rise="" style={delay(90)}>
            {title}
          </h2>
          {lead ? (
            <p className="stg-lead" data-rise="" style={delay(170)}>
              {lead}
            </p>
          ) : null}
        </header>

        {/* The grove, far to near. Decoration: the cards say everything a screen reader needs. */}
        <div className="stg-grove" aria-hidden="true">
          <div className="stg-plane stg-grove__rings" data-depth="-7" data-drift="16" data-bloom="" style={delay(120)}>
            <img src="/landing/stage/rings.webp" alt="" width={766} height={764} loading="lazy" decoding="async" />
          </div>
          <div className="stg-plane stg-grove__hedge" data-depth="-11" data-drift="24" data-fade="" style={delay(260)}>
            <img src="/landing/stage/hedge-far.webp" alt="" width={760} height={230} loading="lazy" decoding="async" />
          </div>
          <div className="stg-plane stg-grove__bars" data-depth="-5" data-drift="12" data-grow="" style={delay(480)}>
            <img src="/landing/stage/bars.webp" alt="" width={458} height={480} loading="lazy" decoding="async" />
          </div>
          <div className="stg-plane stg-grove__arrow" data-depth="-2" data-drift="5" data-wipe="" style={delay(760)}>
            <img src="/landing/stage/arrow.webp" alt="" width={279} height={322} loading="lazy" decoding="async" />
          </div>
          <div className="stg-plane stg-grove__shadow" data-depth="4" data-drift="-6" data-fade="" style={delay(360)} />
          <div className="stg-plane stg-grove__tree" data-depth="9" data-drift="-14" data-grow="" style={delay(240)}>
            <img src="/landing/stage/tree-block.webp" alt="" width={724} height={760} loading="lazy" decoding="async" />
          </div>
        </div>

        <ol className="stg-steps__row" style={{ "--n": steps.length } as CSSProperties}>
          {steps.map((step, index) => (
            <li key={step.key} className="stg-step" data-rise="" style={delay(280 + index * 120)}>
              <span className="stg-step__num" data-pop="" style={delay(520 + index * 120)}>
                {fmt.formatCount(index + 1)}
              </span>
              <span className="stg-step__disc" data-pop="" style={delay(440 + index * 120)}>
                <img src={`/landing/stage/${STEP_ICONS[step.icon]}.webp`} alt="" width={192} height={192} loading="lazy" decoding="async" />
              </span>
              <h3 className="stg-step__title">{step.title}</h3>
              {step.text ? <p className="stg-step__text">{step.text}</p> : null}
              {index < steps.length - 1 ? (
                <svg className="stg-step__next" viewBox="0 0 9 13" fill="none" aria-hidden="true" focusable="false">
                  <path d="M7 1.5 2 6.5l5 5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              ) : null}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
