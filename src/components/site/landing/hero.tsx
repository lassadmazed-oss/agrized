import type { ReactNode } from "react";

import Link from "@/components/site/link";
import { estimateLabel } from "@/components/site/site-header";
import { PhotoMarquee } from "@/components/site/landing/photo-marquee";
import { coverSlots, type PublicConfig, settingJson, settingText, t } from "@/lib/config";
import type { Locale } from "@/lib/i18n/locales";

/*
 * The hero of the home page, rebuilt from the owner's reference drawing (2026-09-21).
 *
 * THE ONE MOVE THAT DECIDES EVERYTHING: the photograph is no longer darkened. The page used to run a
 * forest gradient over the grove and set the headline in paper on top of it; the reference washes the
 * TEXT SIDE of the picture almost to paper and sets the words in forest and gold on that wash, leaving
 * the sky and the trees on the other side plainly visible. So the scrim is now directional and only as
 * wide as the words: strong where the column is, absent where the picture is.
 *
 * MIRRORING. The drawing is an LTR composition with Arabic pasted into it — logo at the far left, text
 * column at the left, the figures slab at the right, the primary button to the left of the secondary.
 * Rendered literally on an RTL page the headline would start from the wrong side of the screen and the
 * button pair would read backwards. What is built here mirrors the PAGE-LEVEL sides (text column and
 * logo at the inline-start, slab and decoration at the inline-end, primary button first) and keeps every
 * block's internal composition as drawn, because those are already RTL-correct: the eyebrow's hairline
 * trails, each icon leads its label, and every arrow points toward the inline-end, which is forward.
 *
 * NOTHING HERE WRITES COPY. Every sentence arrives through `heroCopy()` / `heroPromises()` below, which
 * read `settings` with the wording the owner already seeded as the fallback. The drawing tells us where
 * a sentence sits and how big it is; it never tells us what it says — its own Arabic is full of
 * generator typos («بينة» for «بيئة», «تكير» for «تكبر») and none of it may be copied off the image.
 */

/* -------------------------------------------------------------------------------------------------
 * Icons
 *
 * Inline SVG, no icon library (they would be a dependency and a download for five glyphs). They live in
 * this file because the landing module is not allowed a fifth file today; they belong in
 * `landing/icons.tsx` the moment someone is allowed to make one.
 * ---------------------------------------------------------------------------------------------- */

import { LandingIcon, landingIconName } from "@/components/site/landing/icons";
import type { LandingIconName } from "@/components/site/landing/icons";

// Re-exported so the pages that already read a glyph out of this file keep working.
export { LandingIcon, landingIconName };
export type { LandingIconName } from "@/components/site/landing/icons";


/**
 * The grove pictures the hero drifts through, in the order they were uploaded for their own sections. They
 * are site_media slots, so the owner changes what the hero shows by uploading, never by editing this list —
 * and a slot he has not filled is skipped rather than drawn as a placeholder (PhotoMarquee). `home.hero`
 * leads because it is the one chosen for this position and it is the frame a visitor lands on.
 */
/**
 * NO LONGER THE LIST — now only the FALLBACK for it (owner, 2026-10-03: «in the cover giv me in the admin
 * some acsess to manige the imges of the cover thing that is auto sliding»).
 *
 * Which pictures slide on the home page is his decision and it is made in الإعدادات ← صور الموقع, one
 * checkbox per picture, ordered the way that screen already orders them (0123 puts `in_cover` on
 * public.site_media). Read it with `coverSlots(config, HERO_SLOTS)`.
 *
 * This array survives for one window: a database that has not had 0123 applied answers `in_cover` for
 * nothing, and without a fallback the home page would open on an empty frame. It is also what 0123 seeds
 * as ticked, so applying it changes nothing on screen — it only moves the decision off this line.
 */
export const HERO_SLOTS = ["home.hero", "home.journey", "home.coverage", "home.land", "home.closing"] as const;

/**
 * The text of one row of a list the owner writes with a field per language — `start.values`, `site.quotes`,
 * the tier taglines: `{ "ar": "…", "fr": "…" }`. A list arrives already in the page's language once it is
 * translated (src/lib/config.ts); a row that still carries one field per language is read in the page's
 * language first and in Arabic, the source, after it. A plain string is its own text.
 */
export function rowText(row: unknown, locale: Locale): string {
  if (typeof row === "string") return row.trim();
  if (!row || typeof row !== "object") return "";
  const fields = row as Record<string, unknown>;
  const own = fields[locale];
  if (typeof own === "string" && own.trim()) return own.trim();
  return typeof fields.ar === "string" ? fields.ar.trim() : "";
}

/** The olive sprig the reference draws beside its calculator mock. A line drawing, not a photograph. */
export function OliveSprig({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} fill="none" aria-hidden="true" focusable="false">
      <path
        d="M14 108C34 88 56 70 84 58c12-5 20-14 22-28"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <g fill="currentColor">
        <ellipse cx="44" cy="76" rx="13" ry="7.5" transform="rotate(-36 44 76)" />
        <ellipse cx="66" cy="58" rx="13" ry="7.5" transform="rotate(-36 66 58)" />
        <ellipse cx="86" cy="42" rx="12" ry="7" transform="rotate(-36 86 42)" />
        <ellipse cx="58" cy="88" rx="11" ry="6.5" transform="rotate(26 58 88)" />
        <ellipse cx="80" cy="70" rx="11" ry="6.5" transform="rotate(26 80 70)" />
        <circle cx="52" cy="62" r="6.5" />
        <circle cx="74" cy="46" r="6" />
      </g>
    </svg>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Copy
 * ---------------------------------------------------------------------------------------------- */

export type HeroCopy = {
  eyebrow: string;
  /** The whole sentence, as the owner wrote it. */
  headline: string;
  /** The word of it set in gold. Empty means «the last word», which survives the owner rewriting it. */
  headlineAccent: string;
  /** The darker of the two sub-lines. */
  subLead: string;
  /** The lighter one: today the «registering is free» notice. */
  subNote: string;
  primaryLabel: string;
  secondaryLabel: string;
};

/** Every sentence of the hero, from settings, in the request's language. */
export function heroCopy(config: PublicConfig): HeroCopy {
  return {
    eyebrow: t(config, "site.hero_eyebrow"),
    headline: t(config, "site.home_headline"),
    // OPTIONAL key. Without it the rule below colours the last word, which is «مشروعك» today and stays
    // right if the owner rewrites the headline — so nothing has to be seeded for the drawing to be met.
    headlineAccent: settingText(config, "site.home_headline_accent"),
    subLead: t(config, "site.home_subheadline"),
    subNote: t(config, "site.free_interest_notice"),
    // The calculator says the same word here, in the header, on the card below and in the sticky bar
    // (site-header.tsx:15-21). The drawing's longer «احسب مشروعك الآن» would be a fourth variant.
    primaryLabel: estimateLabel(config),
    secondaryLabel: t(config, "site.cta_offers_label"),
  };
}

/**
 * `icon` is the row's code folded onto the drawn icon set (anything unknown lands on a leaf); `code` is the
 * code exactly as the owner wrote it, for a reader with pictures of its own — the stage's glass bar has a
 * shield and a phone that the drawn set does not (hero-stage.tsx).
 */
export type HeroPromise = { title: string; text: string; icon: LandingIconName; code: string };

type PromiseRow = { title?: unknown; text?: unknown; icon?: unknown };
type ValueRow = { ar?: unknown; icon?: unknown; [language: string]: unknown };

/**
 * The three rows of the floating card.
 *
 * `site.hero_promises` is the key that owns them (see the report). Until it exists the card falls back to
 * `start.values` — six slogans the owner already writes, each carrying an icon code of its own — MINUS
 * any slogan the hero is printing anyway. That subtraction is the whole point: the first three entries of
 * `start.values` are, verbatim, the headline, the sub-line and the eyebrow, so taking them would print
 * the same three sentences twice inside one screen.
 *
 * It also settles the warning the reference raises: its «مدخول إضافي — مع الوقت» is a statement about
 * income, and the site's own legal line says «AgriZed لا تضمن أي إنتاج أو مردود مالي». Nothing here can
 * say it unless the owner writes it, and whatever he writes he can delete.
 */
export function heroPromises(config: PublicConfig, limit = 3): HeroPromise[] {
  const own = settingJson<PromiseRow[]>(config, "site.hero_promises", []);
  if (Array.isArray(own) && own.length > 0) {
    return own
      .flatMap((row) => {
        const title = typeof row?.title === "string" ? row.title.trim() : "";
        return title
          ? [
              {
                title,
                text: typeof row?.text === "string" ? row.text : "",
                icon: landingIconName(row?.icon),
                code: typeof row?.icon === "string" ? row.icon : "",
              },
            ]
          : [];
      })
      .slice(0, limit);
  }

  const said = [
    t(config, "site.hero_eyebrow"),
    t(config, "site.home_headline"),
    t(config, "site.home_subheadline"),
  ].filter(Boolean);
  const values = settingJson<ValueRow[]>(config, "start.values", []);
  if (!Array.isArray(values)) return [];

  return values
    .flatMap((row) => {
      // The slogan in the page's language: one line, never the Arabic and French pair /start prints.
      const title = rowText(row, config.locale);
      if (!title) return [];
      // A slogan the hero already prints, in either direction: the sub-line opens with one of them word
      // for word, so «is one inside the other» is the test, not equality.
      if (said.some((line) => line.includes(title) || title.includes(line))) return [];
      return [{ title, text: "", icon: landingIconName(row?.icon), code: typeof row?.icon === "string" ? row.icon : "" }];
    })
    .slice(0, limit);
}

/** Splits the headline so its last word — or the word the owner named — can be set in gold. */
function splitHeadline(headline: string, accent: string): { lead: string; accent: string } {
  const line = headline.trim();
  if (!line) return { lead: "", accent: "" };
  const named = accent.trim();
  if (named && line.endsWith(named)) return { lead: line.slice(0, line.length - named.length).trim(), accent: named };
  const at = line.lastIndexOf(" ");
  return at <= 0 ? { lead: "", accent: line } : { lead: line.slice(0, at), accent: line.slice(at + 1) };
}

/* -------------------------------------------------------------------------------------------------
 * The band
 * ---------------------------------------------------------------------------------------------- */

export type HeroProps = {
  config: PublicConfig;
  copy: HeroCopy;
  /** Empty hides the floating card entirely, exactly like every other block on this page. */
  promises: HeroPromise[];
  primaryHref: string;
  /** Empty hides the second button; the first one then widens. */
  secondaryHref?: string;
  /** `<HeroStats …>`, or nothing while the statistics module is closed. */
  stats?: ReactNode;
};

export function Hero({ config, copy, promises, primaryHref, secondaryHref = "", stats }: HeroProps) {
  const { lead, accent } = splitHeadline(copy.headline, copy.headlineAccent);

  return (
    <section className="relative isolate min-h-[34rem] overflow-hidden sm:min-h-[38rem] lg:min-h-[44rem]">
      {/* The photograph drifts through the site's own grove pictures instead of standing still (owner,
          2026-09-21: «i want the thing to feel alive»). Slow on purpose — one picture a minute — because the
          headline, the promises card and the figures all sit ON this, and a strip that moves faster than
          weather turns the words into something the eye has to hold still against. Slots with no upload drop
          out, and with one photograph left it renders exactly what this line rendered before. */}
      <PhotoMarquee
        config={config}
        slots={coverSlots(config, HERO_SLOTS)}
        seconds={7}
        eager="first"
        priority
        sizes="100vw"
      />

      {/* THE WASH, and the readability rule that governs it: it must hold paper at ~90 % or more across
          the whole width of the text column, so the contrast is AA whatever photograph the owner uploads
          next. It is measured against the column, never against the picture.
          Two layers rather than one gradient with breakpoint variants, because overriding `from-*`,
          `via-*` and `to-*` per breakpoint is a way to end up with half a gradient.
          At 375 there is no «beside», so the wash rotates: it rises from the foot and the whole text
          stack sits on it, and the top of the photograph stays a photograph. */}
      {/* Below lg the stops are LENGTHS, not percentages, and they are tuned against the padding below:
          the photograph is untouched for the first 5.5rem, has become solid paper by 12.5rem, and the
          text stack begins at 13rem. A percentage stop cannot do that — the band's height depends on how
          much the owner wrote, so the fade would drift up into the headline the longer the copy gets. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[linear-gradient(to_bottom,transparent_0,transparent_5.5rem,var(--color-paper)_12.5rem)] lg:hidden"
      />
      {/* From lg the wash runs along the inline axis instead. `to left` is the inline-end on the Arabic site
          (`<html dir="rtl">`) and `to right` on a left-to-right one, because a gradient has no logical form.
          The stops are pulled in again at xl: the text column is a much bigger share of a 1024px screen
          than of a 1600px one, and the rule is that the column must sit on ≥90 % paper at EVERY width —
          measured against the column, never against whichever photograph is in the slot this month. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 hidden bg-linear-to-l from-paper from-52% via-paper/70 via-72% to-transparent to-92% lg:block xl:from-46% xl:via-60% xl:to-82% ltr:bg-linear-to-r"
      />

      {/* The top padding suits a header bar whether it floats over this band (the drawing) or still sits
          in the flow above it, which is what `sticky top-0` does today — the hero does not depend on that
          decision, which belongs to another file. The foot clears the 96px the two cards pull up by, and
          leaves ~48px of photograph between the figures slab and their top edge. */}
      <div className="relative mx-auto max-w-7xl px-4 pb-cozy pt-[13rem] sm:px-6 sm:pt-[15rem] lg:pb-36 lg:pt-[7.5rem]">
        {/* The text column runs to a 34rem measure so the headline breaks into two big lines; the end
            column holds the promises card at its top and the figures slab at its foot, which is the
            diagonal the drawing composes on. */}
        <div className="grid gap-roomy lg:grid-cols-[minmax(0,34rem)_minmax(0,1fr)] lg:items-stretch lg:gap-roomy">
          <div className="max-w-[34rem]">
            {copy.eyebrow ? (
              <p className="flex items-center gap-snug text-label font-semibold text-gold">
                {/* No letter-spacing: tracking breaks the joins in Arabic. The drawing's spaced «AGRIZED»
                    is Latin, and it is the brand name where our setting holds a sentence. */}
                {copy.eyebrow}
                <span aria-hidden="true" className="h-px w-8 bg-gold/40 sm:w-14" />
              </p>
            ) : null}

            {/* 44px at 375 → 72px from 1280 up. `_` is the space CSS requires around `+` inside clamp(). */}
            {accent ? (
              <h1 className="mt-snug font-display text-[clamp(2.75rem,1.45rem_+_4.4vw,4.5rem)] font-bold leading-[1.12] text-forest-700">
                {lead ? <span className="block">{lead}</span> : null}
                {/* The accent is presentation applied to the owner's own sentence: no second string to
                    keep in step, and the gold word keeps a line of its own, which is the composition. */}
                <span className="block text-gold">{accent}</span>
              </h1>
            ) : null}

            {copy.subLead ? (
              <p className="mt-cozy max-w-[32rem] text-[1.0625rem] leading-8 text-ink/80 sm:text-lg">{copy.subLead}</p>
            ) : null}
            {copy.subNote ? (
              <p className="mt-tight max-w-[32rem] text-caption leading-7 text-muted sm:text-base">{copy.subNote}</p>
            ) : null}

            {/* Primary first, so the RTL reader meets it first. At 375 the pair stacks full-width: two
                56px pills side by side do not fit 343px of usable screen. */}
            {copy.primaryLabel || (secondaryHref && copy.secondaryLabel) ? (
              <div className="mt-roomy flex flex-col gap-snug sm:flex-row sm:items-center">
                {copy.primaryLabel ? (
                  <Link
                    href={primaryHref}
                    className="btn btn-primary min-h-14 w-full px-7 text-base sm:w-auto sm:min-w-56 sm:text-lg"
                  >
                    <span
                      aria-hidden="true"
                      className="grid size-8 shrink-0 place-items-center rounded-lg bg-paper/15 text-paper"
                    >
                      <LandingIcon name="leaf" className="size-4" />
                    </span>
                    {copy.primaryLabel}
                  </Link>
                ) : null}
                {secondaryHref && copy.secondaryLabel ? (
                  <Link
                    href={secondaryHref}
                    className="btn btn-secondary min-h-14 w-full border-line px-7 text-base shadow-[var(--shadow-card)] sm:w-auto sm:text-lg"
                  >
                    {copy.secondaryLabel}
                    <LandingIcon name="arrow" className="size-5" />
                  </Link>
                ) : null}
              </div>
            ) : null}

            {/* The drawing puts «+1,200 مستثمر تونسي انضم لينا» here, over four investor portraits. There
                are twenty participants, we hold no portraits and no consent to publish any, and the same
                drawing contradicts itself with «+0 مستثمر» four inches away. Nothing is rendered in this
                slot: the real participant count is in the figures slab, where it comes from
                million_progress() and appears only while it is greater than zero. On a page whose whole
                argument is «بلا وعود», an invented crowd is the one thing that must never ship. */}
          </div>

          <div className="flex flex-col gap-cozy lg:justify-between lg:gap-roomy">
            {promises.length > 0 ? (
              /* THE FLOATING PROMISES CARD. It hangs beside the headline at desktop, translucent over the
                 sky with a blur behind it. At 375 it cannot float beside anything, so it becomes a plain
                 full-width card under the buttons, opaque and settled rather than hovering: a translucent
                 card over a photograph, read on a phone in sunlight, is the commonest readability failure
                 on a page like this one. The rows stay ROWS at every width — three columns of 100px break
                 «أصل حقيقي وملموس» into three ragged lines.
                 No filter on any ancestor of this card: a `drop-shadow-[…]` above it makes `backdrop-blur`
                 a no-op, which is the lesson the old hero already wrote down. */
              <div className="card border-transparent p-card shadow-[var(--shadow-card)] lg:w-[16.5rem] lg:bg-surface/92 lg:p-roomy lg:shadow-[var(--shadow-float)] lg:backdrop-blur-sm">
                <ul className="grid gap-cozy lg:gap-roomy">
                  {promises.map((promise) => (
                    <li key={promise.title} className="flex items-center gap-snug">
                      <span
                        aria-hidden="true"
                        className="grid size-11 shrink-0 place-items-center rounded-2xl bg-leaf-soft text-forest lg:size-12"
                      >
                        <LandingIcon name={promise.icon} className="size-5" />
                      </span>
                      <span className="min-w-0">
                        <span className="block font-semibold leading-snug text-forest">{promise.title}</span>
                        {promise.text ? (
                          <span className="mt-0.5 block text-caption leading-6 text-muted">{promise.text}</span>
                        ) : null}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {stats}
          </div>
        </div>
      </div>

      {/* The paper ground rises over the photograph in a very shallow arc, highest at the inline-start —
          the drawing's own foot. `preserveAspectRatio="none"` lets one path stretch to any width. */}
      <svg
        viewBox="0 0 1440 56"
        preserveAspectRatio="none"
        aria-hidden="true"
        focusable="false"
        className="absolute inset-x-0 bottom-0 h-8 w-full sm:h-14"
      >
        <path d="M0 56V34C380 18 900 2 1440 4v52Z" fill="var(--color-paper)" />
      </svg>
    </section>
  );
}
