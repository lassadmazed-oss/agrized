import "@/app/grove.css";

import {
  formatShare,
  millionCounterCopy,
  type MillionFigures,
} from "@/components/site/million-counter";
import { SitePhoto } from "@/components/site/site-photo";
import type { PublicConfig } from "@/lib/config";
import { formatMessage } from "@/lib/i18n/message";

import { tileGlyph } from "./grove-glyphs";

type TileKey = "requested" | "reserved" | "contracted" | "planted" | "participants" | "projects";

/** A figure the counter actually answered with, or null — `0` is a count, a missing key is not. */
function figure(value: number | null | undefined): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

/**
 * «وين وصلنا؟» as a set of tiles beside a photograph (owner, 2026-12-11: redesign these sections).
 *
 * WHAT IS COUNTED AND HOW IT IS WORDED IS million-counter.tsx's, unchanged — this is a second drawing of
 * the same reading, and it keeps every rule that file states:
 *   · each figure is `public.million_progress()`; none is written here;
 *   · a stage the counter did not answer for is ABSENT, never a zero, and a tile needs its label;
 *   · the people and the projects are context, shown only while greater than zero;
 *   · the bar needs both the count and a goal, or it is not drawn at all.
 * The words are `millionCounterCopy(config)` — the title, the line the people band earns, the encouragement
 * and the note that says the figures are real.
 *
 * THE PHOTOGRAPH is the slot this band has always had, `home.coverage`, shown clean on its own tile with
 * the people standing in front of it, instead of dimmed under the whole section. The section keeps
 * `id="million"`, which the header and the footer link to.
 */
export function GroveProgress({ config, progress }: { config: PublicConfig; progress: MillionFigures }) {
  const copy = millionCounterCopy(config);
  const fmt = copy.format;

  const pick = (entries: [TileKey, number | null | undefined][]) =>
    entries.flatMap(([key, raw]) => {
      const value = figure(raw);
      return copy.tiles[key].label && value !== null ? [{ key, value }] : [];
    });
  const stages = pick([
    ["requested", progress.treesRequested],
    ["reserved", progress.treesReserved],
    ["contracted", progress.treesContracted],
    ["planted", progress.treesPlanted],
  ]);
  const context = pick([
    ["participants", progress.participants],
    ["projects", progress.projectsUnderStudy],
  ]).filter((tile) => tile.value > 0);

  const participants = figure(progress.participants);
  const reached =
    participants === null
      ? []
      : copy.peopleBands.filter((band) => Number.isFinite(band.min) && participants >= band.min);
  const band = reached.length > 0 ? reached.reduce((best, item) => (item.min > best.min ? item : best)) : null;
  const peopleLine = band && copy.peopleLead ? formatMessage(fmt.locale, copy.peopleLead, { people: band.text }) : "";

  const goal = figure(progress.goal) ?? 0;
  const requested = figure(progress.treesRequested);
  const treesRequested = requested ?? 0;
  const share = goal > 0 && requested !== null ? Math.min(treesRequested / goal, 1) : 0;
  const barWidth = treesRequested > 0 ? Math.max(share * 100, 0.8) : 0;
  const caption = treesRequested > 0 ? copy.barCaption : copy.barEmpty;
  const captionText = caption
    ? formatMessage(fmt.locale, caption, {
        count: treesRequested,
        goal,
        share: formatShare(share, copy.shareBelow, fmt.locale),
      })
    : "";
  const goalText = copy.goalLabel ? formatMessage(fmt.locale, copy.goalLabel, { goal }) : "";

  return (
    <section id="million" className="gv gv-progress gv-scene scroll-mt-24" aria-labelledby="grove-progress-title">
      <i aria-hidden="true" className="gv-leaf gv-leaf--3 gv-leaf--start" style={{ "--at": "52%" } as React.CSSProperties} />
      <div className="gv-wrap">
        <div className="gv-pgrid">
          <header className="gv-phead gv-reveal">
            <h2 id="grove-progress-title" className="gv-title">
              {copy.title}
            </h2>
            {peopleLine ? <p className="gv-phead__line">{peopleLine}</p> : null}
            {copy.peopleEncourage ? <p className="gv-lead">{copy.peopleEncourage}</p> : null}
            {copy.note ? <p className="gv-phead__note">{copy.note}</p> : null}
          </header>

          <div className="gv-pboard">
            {stages.length > 0 ? (
              <dl className="gv-tiles">
                {stages.map((tile, i) => (
                  <div key={tile.key} className="gv-tile gv-reveal" style={{ "--i": i } as React.CSSProperties}>
                    <dd className="gv-tile__mark" aria-hidden="true">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={tileGlyph(tile.key)} alt="" loading="lazy" />
                    </dd>
                    <dd className="gv-tile__figure" data-gv-count="">
                      {fmt.formatCount(tile.value)}
                    </dd>
                    <dt className="gv-tile__label">{copy.tiles[tile.key].label}</dt>
                    {copy.tiles[tile.key].hint ? <dd className="gv-tile__hint">{copy.tiles[tile.key].hint}</dd> : null}
                  </div>
                ))}
              </dl>
            ) : null}

            {/* The land itself, clean — with the people who have started standing in front of it. */}
            <div className="gv-pphoto gv-reveal" style={{ "--i": stages.length } as React.CSSProperties}>
              <SitePhoto config={config} slot="home.coverage" fill sizes="(min-width: 1024px) 26vw, 100vw" />
              {context.length > 0 ? (
                <dl className="gv-pphoto__facts">
                  {context.map((tile) => (
                    <div key={tile.key}>
                      <dd className="gv-pphoto__figure" data-gv-count="">
                        {fmt.formatCount(tile.value)}
                      </dd>
                      <dt>{copy.tiles[tile.key].label}</dt>
                    </div>
                  ))}
                </dl>
              ) : null}
            </div>

            {goal > 0 && requested !== null ? (
              <div className="gv-pbar gv-reveal">
                <div
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={goal}
                  aria-valuenow={treesRequested}
                  aria-label={captionText || copy.title}
                  className="gv-pbar__track"
                >
                  <span style={{ inlineSize: `${barWidth}%` }} />
                </div>
                <p className="gv-pbar__words">
                  {goalText ? <span>{goalText}</span> : null}
                  {captionText ? <span>{captionText}</span> : null}
                </p>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
