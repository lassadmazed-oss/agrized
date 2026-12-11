import "@/app/grove.css";

import type { JourneyCopy } from "@/components/site/journey/copy";
import type { PublicConfig } from "@/lib/config";

import { GroveJourneyPlayer } from "./grove-journey-player";

/**
 * «رحلتك مع AgriZed» as one panel (owner, 2026-12-11, the second band of his reference): the journey's title,
 * its steps as a numbered line, a phone playing the journey — and, at the panel's start, the door for
 * Tunisians abroad. It replaces three separate blocks: the phone demo, «كيفاش تخدم AgriZed؟» and the dark
 * «عايش برّا تونس؟» card.
 *
 * WHAT IT PRINTS IS UNCHANGED, and all of it is the owner's: the eleven scenes (site.journey_scenes), the
 * steps (site.journey_steps), the demo's words (ui.journey.*) and the abroad card's (ui.abroad.*). An
 * emptied scene list still switches the whole panel off, as it switched the demo off; the abroad column is
 * drawn only while the module `abroad` is public, exactly as the card was.
 *
 * The player is the one client component: it owns which scene is on the phone, and the steps' line follows
 * it as the journey's progress.
 *
 * THE ABROAD COLUMN HAS LEFT THIS PANEL (owner, 2026-12-11: «i want this to be a separate section in the
 * landing page, something more valued»). «للتوانسة بالخارج» is a panel of its own directly under this one
 * (landing/abroad-bridge.tsx, the page's `abroad` slot), so the player gets no `aside` and the journey has
 * the panel's whole width. The player still takes an `aside`, for a page that wants one.
 */
export function GroveJourney({
  config,
  journey,
  offersHref,
  interestHref,
}: {
  config: PublicConfig;
  journey: JourneyCopy;
  offersHref: string;
  interestHref: string;
}) {
  if (journey.scenes.length === 0) return null;

  return (
    <section className="gv gv-journey" aria-labelledby="grove-journey-title">
      <div className="gv-wrap">
        <GroveJourneyPlayer
          scenes={journey.scenes}
          steps={journey.steps}
          copy={journey.demo}
          stepsLabel={journey.howTitle}
          locale={config.locale}
          offersHref={offersHref}
          interestHref={interestHref}
          aside={null}
        />
      </div>
    </section>
  );
}
