import "@/app/grove.css";

import Link from "@/components/site/link";
import type { ExampleStep } from "@/components/site/journey/copy";

import { exampleGlyph } from "./grove-glyphs";
import { Icon } from "@/components/site/icon";

/**
 * «مثال» — one person all the way through, as a lit path on a dark panel (owner, 2026-12-11: redesign these
 * sections, super clean, with images and icons).
 *
 * It is the same list it always was (site.journey_example, with ui.journey.example_* around it): nine steps
 * whose point is their ORDER. So they are drawn as one line — across the panel on a wide screen, down it on
 * a narrow one — and the line draws itself, bead after bead, when the panel is first scrolled to.
 *
 * The portrait beside the title is a picture of nobody: an illustration, which is what the note under the
 * path says the person is («شخصية توضيحية»). An emptied list draws nothing.
 */
export function GroveExample({
  copy,
  steps,
  interestHref,
}: {
  copy: { eyebrow: string; title: string; lead: string; note: string; cta: string };
  steps: readonly ExampleStep[];
  interestHref: string;
}) {
  if (steps.length === 0) return null;
  return (
    <section className="gv gv-example gv-scene" aria-labelledby="grove-example-title">
      <i aria-hidden="true" className="gv-leaf gv-leaf--2 gv-leaf--end" style={{ "--at": "-18%" } as React.CSSProperties} />
      <div className="gv-wrap">
        <div className="gv-epanel">
          <div className="gv-epanel__land" aria-hidden="true" />

          <header className="gv-ehead gv-reveal">
            <span className="gv-ehead__who" aria-hidden="true">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/grove/who.webp" alt="" loading="lazy" />
            </span>
            <div className="gv-ehead__words">
              {copy.eyebrow ? <p className="gv-pill">{copy.eyebrow}</p> : null}
              <h2 id="grove-example-title" className="gv-title">
                {copy.title}
              </h2>
              {copy.lead ? <p className="gv-lead">{copy.lead}</p> : null}
            </div>
            {copy.cta ? (
              <Link href={interestHref} className="gv-btn gv-btn--gold">
                {copy.cta}
                <Icon name="arrow" className="" />
              </Link>
            ) : null}
          </header>

          <ol className="gv-path" style={{ "--n": steps.length } as React.CSSProperties}>
            {steps.map((step, i) => (
              <li key={step.key} className="gv-path__step gv-reveal" style={{ "--i": i } as React.CSSProperties}>
                <span className="gv-path__dot">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={exampleGlyph(step.key)} alt="" loading="lazy" />
                  <span className="gv-path__n" aria-hidden="true">
                    {i + 1}
                  </span>
                </span>
                <span className="gv-path__words">
                  <span className="gv-path__label">{step.label}</span>
                  <span className="gv-path__detail">{step.detail}</span>
                </span>
              </li>
            ))}
          </ol>

          {copy.note ? <p className="gv-enote">{copy.note}</p> : null}
        </div>
      </div>
    </section>
  );
}
