import "@/app/grove.css";

import { optionsFor, t, type PublicConfig } from "@/lib/config";

import { servicePicture } from "./grove-glyphs";

/**
 * «إنت تستثمر، وإحنا نتلهاو» and «وين تحب تكون أرضك؟» — the two cards of services-map.tsx, redrawn (owner,
 * 2026-12-11: «more images, animations and icon images»).
 *
 * Neither card holds a word of its own. The services are the list `agrized_service` and the regions are the
 * active governorates; the titles, the sentences and the note are `site.services_*` / `site.coverage_*`. A
 * card whose title the owner has emptied is not drawn, and with both empty the band is not there.
 *
 * EACH SERVICE HAS A PICTURE NOW, looked up by the row's `code` (grove-glyphs.ts) — the code, not the
 * label, so the owner can reword a service in any language and keep its picture, and one he adds later is
 * drawn with the tree until somebody draws it.
 *
 * `offerPlaces` are the governorates that hold a live offer today — the page already knows them. They are
 * the lit chips, and they are rows, not decoration.
 */
export function GroveServices({ config, offerPlaces = [] }: { config: PublicConfig; offerPlaces?: string[] }) {
  const servicesTitle = t(config, "site.services_title");
  const services = servicesTitle ? optionsFor(config, "agrized_service") : [];
  const servicesText = t(config, "site.services_text");
  const servicesNote = t(config, "site.services_note");

  const coverageTitle = t(config, "site.coverage_title");
  const coverageText = t(config, "site.coverage_text");
  const governorates = coverageTitle ? config.governorates : [];

  if (!servicesTitle && !coverageTitle) return null;
  const live = new Set(offerPlaces);

  return (
    <section className="gv gv-services gv-scene">
      <i aria-hidden="true" className="gv-leaf gv-leaf--2 gv-leaf--end" style={{ "--at": "34%" } as React.CSSProperties} />
      <div className="gv-wrap">
        <div className="gv-sgrid" data-both={servicesTitle && coverageTitle ? "" : undefined}>
          {servicesTitle ? (
            <article className="gv-care">
              <header className="gv-reveal">
                <h2 className="gv-title gv-title--md">{servicesTitle}</h2>
                {servicesText ? <p className="gv-lead">{servicesText}</p> : null}
              </header>

              {services.length > 0 ? (
                <ul className="gv-care__list">
                  {services.map((service, i) => (
                    <li key={service.id} className="gv-care__item gv-reveal" style={{ "--i": i } as React.CSSProperties}>
                      <span className="gv-care__art" aria-hidden="true">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={servicePicture(service.code)} alt="" loading="lazy" />
                      </span>
                      <span className="gv-care__label">{service.label}</span>
                    </li>
                  ))}
                </ul>
              ) : null}

              {servicesNote ? <p className="gv-care__note gv-reveal">{servicesNote}</p> : null}
            </article>
          ) : null}

          {coverageTitle ? (
            <article className="gv-where">
              {/* The pin stands on its own hill, and the hill on the card's floor. */}
              <span className="gv-where__art" aria-hidden="true" />
              <header className="gv-reveal">
                <h2 className="gv-title gv-title--md">{coverageTitle}</h2>
                {coverageText ? <p className="gv-lead">{coverageText}</p> : null}
              </header>

              {governorates.length > 0 ? (
                <ul className="gv-where__list gv-reveal">
                  {governorates.map((governorate) => {
                    const hasOffer = live.has(governorate.name);
                    return (
                      <li key={governorate.id}>
                        <span className="gv-chip" aria-current={hasOffer ? "true" : undefined}>
                          {governorate.name}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              ) : null}
            </article>
          ) : null}
        </div>
      </div>
    </section>
  );
}
