import type { ReactNode } from "react";

import "@/app/grove.css";

import Link from "@/components/site/link";
import { optionsFor, settingJson, t, type PublicConfig } from "@/lib/config";

import { storyPicture } from "./grove-glyphs";
import { GroveMotion } from "./grove-motion";
import { Icon } from "@/components/site/icon";

/**
 * «لمن الزيتونة؟» as a scene (owner, 2026-12-11, from his two-band reference: «redesign these 2 sections,
 * something super clean as the images, and create the icons and the images»).
 *
 * The question is the same one 0164 put on the page — whose tree would it be — and every answer is still a
 * door into /start with that answer given. What changed is the drawing: an olive tree stands in a landscape
 * on the far side of the band, and the five answers are five cards with a picture each.
 *
 * EVERY PICTURE IS A FILE of its own in public/grove/ (he asked for images, not drawn vectors): the
 * landscape plate, the tree cut out of it, the leaves against the lens, the sprig beside the title and one
 * illustration per answer. Each plane travels its own distance as the band is scrolled (`--gy`, written by
 * <GroveMotion>), which is the depth.
 *
 * NOTHING GROWS FROM NOWHERE (owner, same day): the tree stands on its own patch of ground on the plate's
 * slope, and the out-of-focus branch enters from the band's corner — its stem is outside the picture.
 *
 * Everything written on it is the owner's: the answers are the list `tree_for`, each line its pair in
 * `start.for_lines`, the heading `home.for_title` / `home.for_subtitle`. An empty list draws nothing.
 *
 * `before` is a card that belongs above the question — the reminder of a simulation left unfinished (0166).
 */
export function GroveStory({ config, before }: { config: PublicConfig; before?: ReactNode }) {
  const answers = optionsFor(config, "tree_for");
  if (answers.length === 0) return null;
  const lines = settingJson<Record<string, Record<string, unknown>>>(config, "start.for_lines", {});
  const line = (code: string | null) => {
    const pair = code ? lines[code] : undefined;
    const value = pair?.[config.locale] ?? pair?.ar;
    return typeof value === "string" && value.trim() ? value : null;
  };
  const title = t(config, "home.for_title");
  const subtitle = t(config, "home.for_subtitle");

  return (
    <section aria-labelledby="grove-story-title" className="gv gv-story gv-scene">
      {/* nearer than the branch by the tree: the same olive, out of focus, on the words' side */}
      {/* No drifting leaf on this band (owner, 2026-12-11, a screenshot of the window's edge above «وين وصلنا؟»:
          «fix this design problem»). The band clips what leaves it — it has to, for the land at its foot — and a
          leaf that travels with the scroll crossed that edge and was cut in a straight line; the counter right
          below hangs the same branch on the same side, so there were two of it, one of them sawn off. */}
      <GroveMotion />

      <div className="gv-story__art" aria-hidden="true">
        <div className="gv-story__land" />
        <div className="gv-story__arc" />
        <div className="gv-story__tree" />
        <div className="gv-story__near" />
      </div>

      <div className="gv-wrap">
        {before}
        <div className="gv-story__body">
          <header className="gv-head gv-reveal">
            <h2 id="grove-story-title" className="gv-title">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="gv-title__sprig" src="/grove/sprig.webp" alt="" />
              {title}
            </h2>
            {subtitle ? <p className="gv-lead">{subtitle}</p> : null}
          </header>

          <ul className="gv-doors">
            {answers.map((answer, index) => {
              const text = line(answer.code);
              return (
                <li key={answer.id} className="gv-reveal" style={{ "--i": index + 1 } as React.CSSProperties}>
                  <Link href={`/start?for=${encodeURIComponent(answer.id)}`} className="gv-door">
                    <span className="gv-door__art">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={storyPicture(answer.code)} alt="" loading="lazy" />
                    </span>
                    <span className="gv-door__words">
                      <span className="gv-door__title">{answer.label}</span>
                      {text ? <span className="gv-door__text">{text}</span> : null}
                    </span>
                    <span className="gv-door__go" aria-hidden="true">
                      <Icon name="arrow" className="" />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
