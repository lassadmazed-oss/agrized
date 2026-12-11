/* eslint-disable @next/next/no-img-element -- small local pictures, already sized, compressed and lazy */

import { Icon } from "@/components/site/icon";
import Link from "@/components/site/link";
import { flagState, t, type PublicConfig } from "@/lib/config";

import { AbroadBridgeChips } from "./abroad-bridge-chips";
import s from "./abroad-bridge.module.css";

/**
 * «للتوانسة بالخارج» — A SECTION OF ITS OWN ON THE HOME PAGE (owner, 2026-12-11: «i want this to be a
 * separate section in the landing page, something more valued … idk how but clean»).
 *
 * Until now a Tunisian abroad got one narrow column inside the journey panel: a plane glyph, three lines
 * and a button, sharing a card with something else. This is his own panel, between the journey and the
 * questions (the `abroad` slot of home-phone.tsx), and it says the whole promise instead of hinting at it:
 *
 *   · the title of his page («إنت بعيد، وزيتونتك في البلاد») and the sentence that used to be the card's;
 *   · THE FOUR STEPS that can all happen from where he is — choose, book, sign, follow — with the same
 *     3D objects his page gives them (STEP_ART in app/[lang]/(public)/abroad/page.tsx: keep the two lists
 *     the same);
 *   · a small scene that draws the distance: a hand holding the grove on a phone, a paper plane crossing
 *     to a pin on a hill, and at each end of the flight the hour it is there, live.
 *
 * NOT ONE NEW WORD AND NOT ONE NEW PICTURE. Every sentence is a `ui.abroad.*` text the owner already wrote
 * for /abroad, in five languages, so this panel and the page it opens cannot say two different things; a
 * step whose title he empties disappears here as it does there. The pictures are the abroad page's own
 * (public/icons3d/), all lazy — this panel is seven screens down — and two of them are lighter copies in
 * public/landing/: the hand at two thirds of its size (abroad-hand.webp), and the paper plane WITHOUT the
 * ground shadow baked under the 3D object (abroad-plane.webp): a shadow that turns with a flying plane
 * reads as a smear beside it.
 *
 * A server component. Only the two clock chips need the browser (abroad-bridge-chips.tsx). It draws
 * nothing while the module `abroad` is not public, so the panel leaves with the page it leads to.
 */

/** The 3D object of each step, by the step's key — the abroad page's own choices. */
const STEP_ART = { choose: "map", book: "calendar", sign: "suitcase", follow: "laptop" } as const;
const STEP_KEYS = ["choose", "book", "sign", "follow"] as const;

export function AbroadBridge({ config }: { config: PublicConfig }) {
  if (flagState(config, "abroad") !== "public") return null;

  const text = (key: string) => {
    const value = t(config, key);
    // t() hands back the key itself when the owner has no such text: that is nothing to print.
    return value === key ? "" : value;
  };
  const steps = STEP_KEYS.map((key) => ({
    key,
    title: text(`ui.abroad.step_${key}_title`),
    text: text(`ui.abroad.step_${key}_text`),
  })).filter((step) => step.title);
  const stepsTitle = text("ui.abroad.steps_title");
  const live = text("ui.abroad.cta_live");

  return (
    <section className={s.section} aria-labelledby="abroad-bridge-title">
      <div className={s.panel}>
        <div className={s.words}>
          <p className={s.eyebrow}>
            <Icon name="plane" className={s.eyebrowMark} />
            {t(config, "ui.abroad.nav")}
          </p>
          <h2 id="abroad-bridge-title" className={s.title}>
            {t(config, "ui.abroad.title")}
          </h2>
          <p className={s.lead}>{t(config, "ui.abroad.home_text")}</p>

          {steps.length > 0 ? (
            <div className={s.stepsBlock}>
              {stepsTitle ? <p className={s.stepsTitle}>{stepsTitle}</p> : null}
              <ol className={s.steps}>
                {steps.map((step, index) => (
                  <li key={step.key} className={s.step} style={{ "--i": index } as React.CSSProperties}>
                    <span className={s.stepArt}>
                      <img src={`/icons3d/${STEP_ART[step.key]}.webp`} alt="" width={300} height={260} loading="lazy" decoding="async" />
                      <i aria-hidden="true">{index + 1}</i>
                    </span>
                    <span className={s.stepWords}>
                      <b>{step.title}</b>
                      {step.text ? <small>{step.text}</small> : null}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          ) : null}

          <div className={s.actions}>
            <Link href="/abroad" className={s.cta}>
              {t(config, "ui.abroad.home_cta")}
              <Icon name="arrow" className={s.ctaArrow} />
            </Link>
            {live ? (
              <Link href="/abroad#video" className={s.ghost}>
                <Icon name="video" className={s.ghostMark} />
                {live}
              </Link>
            ) : null}
          </div>
        </div>

        {/* THE SCENE. Every piece is its own picture on its own plane: the sky, the flight line, the plane,
            the hill with its pin, the hand. The hand enters from the panel's edge — nothing here floats in
            from nowhere. Decoration, except the two chips, which are read. */}
        <div className={s.scene}>
          <i aria-hidden="true" className={s.glow} />
          <i aria-hidden="true" className={s.route}>
            <i className={s.plane}>
              <img src="/landing/abroad-plane.webp" alt="" width={220} height={165} loading="lazy" decoding="async" />
            </i>
          </i>
          <img aria-hidden="true" className={s.pin} src="/icons3d/pin.webp" alt="" width={300} height={283} loading="lazy" decoding="async" />
          <img aria-hidden="true" className={s.hand} src="/landing/abroad-hand.webp" alt="" width={500} height={799} loading="lazy" decoding="async" />
          <AbroadBridgeChips
            tunisLabel={t(config, "ui.abroad.clock_tunis")}
            youLabel={t(config, "ui.abroad.clock_you")}
            promise={text("ui.abroad.live_point_time")}
          />
        </div>
      </div>
    </section>
  );
}
