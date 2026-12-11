/* eslint-disable @next/next/no-img-element -- the page's pictures are static files, sized in abroad.css */
import type { Metadata } from "next";

import { AbroadClocks } from "@/components/site/abroad/abroad-clocks";
import { CallChooser, WhatsAppMark } from "@/components/site/call-chooser";
import Link from "@/components/site/link";
import { ComingSoon, PreviewBanner } from "@/components/site/module-gate";
import { ShareButton } from "@/components/site/share-button";
import { RemotePhoto } from "@/components/site/site-photo";
import { Texts } from "@/components/site/texts";
import { videoDays, videoMinutes } from "@/lib/abroad";
import { flagState, getPublicConfig, settingText, t, type PublicConfig } from "@/lib/config";
import { moduleAccess } from "@/lib/modules";
import { getPublicProjects, type PublicProject } from "@/lib/public-projects";
import { createPublicClient } from "@/lib/supabase/public";

import { VideoVisitForm } from "./video-visit-form";

import "@/app/abroad.css";
import { Icon } from "@/components/site/icon";

export async function generateMetadata(): Promise<Metadata> {
  const config = await getPublicConfig();
  return {
    title: t(config, "ui.abroad.meta_title"),
    description: t(config, "ui.abroad.meta_description"),
  };
}

// The free times move as people book them, and «from tomorrow» moves at midnight.
export const dynamic = "force-dynamic";

/** How many offers the virtual-visit row shows; the catalogue holds the rest. */
const TOUR_OFFERS = 6;

/**
 * للتوانسة اللي برّا (owner, 2026-10-05: «something special … i want it to feel special for them more than
 * the insiders»).
 *
 * Everything a person at home does by driving to the grove, this page does from where they are:
 *   01 · the title, and the hour at home beside their own — the page knows where they are before it says so;
 *   02 · a virtual visit of each offer (/projects/<code>/visit), built from what the offer already publishes;
 *   03 · a LIVE video visit — the one dark band, because it is the event: someone from the team walks the grove
 *        with a phone, at a time picked on the visitor's own clock;
 *   04 · the whole path from abroad, in four steps;
 *   05 · a way to send the page on to someone else who lives abroad;
 *   06 · the summer, when they come home, and a way to reach the team from any country.
 *
 * Every word is `ui.abroad.*`, every hour and limit is `abroad.*`, and the module `abroad` opens and closes the
 * page. The pictures are files made for it (owner, 2026-12-11, from his drawn reference): the opening
 * photograph and the hand in public/abroad/, the 3D objects in public/icons3d/ — see app/abroad.css. The person who books is the CRM's ordinary person, marked
 * `lives_abroad` — the flag 0121 already gave the forms.
 */
export default async function AbroadPage({ searchParams }: PageProps<"/[lang]/abroad">) {
  const config = await getPublicConfig();
  const access = await moduleAccess(config, "abroad");
  if (access === "closed") return <ComingSoon title={t(config, "ui.abroad.nav")} />;

  const offersOpen = flagState(config, "projects") === "public";
  const [offers, taken] = await Promise.all([
    offersOpen ? liveOffers(config) : Promise.resolve([] as PublicProject[]),
    takenTimes(),
  ]);
  const days = videoDays(config, taken);
  const wanted = (await searchParams).offer;
  const defaultOffer = typeof wanted === "string" && offers.some((offer) => offer.code === wanted) ? wanted : null;

  const phone = settingText(config, "site.contact_phone");
  const whatsapp = settingText(config, "site.contact_whatsapp") || phone;
  const whatsappHref = whatsapp ? `https://wa.me/${whatsapp.replace(/\D/g, "")}` : null;
  const place = (offer: PublicProject) => config.governorates.find((g) => g.id === offer.governorate_id)?.name ?? "";

  const steps = (
    [
      ["choose", "ui.abroad.step_choose_title", "ui.abroad.step_choose_text"],
      ["book", "ui.abroad.step_book_title", "ui.abroad.step_book_text"],
      ["sign", "ui.abroad.step_sign_title", "ui.abroad.step_sign_text"],
      ["follow", "ui.abroad.step_follow_title", "ui.abroad.step_follow_text"],
    ] as const
  )
    // The owner hides a step by emptying its title.
    .map(([icon, title, text]) => ({ icon, title: t(config, title), text: t(config, text) }))
    .filter((step) => step.title.trim() !== "");

  return (
    <div className="ab">
      {access === "preview" ? <PreviewBanner /> : null}

      {/* 01 · THE PHOTOGRAPH AND THE WORDS. A man far from home, the grove on his phone and behind it. The words
          are live text on the picture's open side; the two clocks hang on its other side as a glass card. */}
      <section className="ab-hero">
        <picture className="ab-hero__pic">
          <source media="(width < 48rem)" srcSet="/abroad/hero-phone.webp" />
          <img src="/abroad/hero.webp" alt="" width={1536} height={1024} fetchPriority="high" decoding="async" />
        </picture>
        <span aria-hidden="true" className="ab-hero__haze" />
        <div className="ab-hero__in">
          <div className="ab-hero__words">
            <p className="ab-eyebrow">
              <Icon name="plane" />
              {t(config, "ui.abroad.eyebrow")}
            </p>
            <h1 className="ab-title">{t(config, "ui.abroad.title")}</h1>
            <p className="ab-lead">{t(config, "ui.abroad.lead")}</p>
            <div className="ab-hero__cta">
              {offers.length > 0 ? (
                <Link href={`/projects/${encodeURIComponent(offers[0].code)}/visit`} className="ab-btn ab-btn--ink">
                  <Icon name="video" />
                  {t(config, "ui.abroad.cta_tour")}
                  <Icon name="arrow" className="ab-go" />
                </Link>
              ) : null}
              <a href="#video" className="ab-btn ab-btn--glass">
                <Icon name="calendar" />
                {t(config, "ui.abroad.cta_live")}
              </a>
            </div>
          </div>
          <div className="ab-hero__clock">
            <Texts prefixes={["ui.abroad.clock_"]}>
              <AbroadClocks />
            </Texts>
          </div>
        </div>
      </section>

      {/* 02 · THE VIRTUAL VISIT, one card per offer: the cover, the place, the name, the way in. */}
      {offers.length > 0 ? (
        <section id="tour" className="ab-sec">
          <header className="ab-head">
            <h2 className="ab-h2 ab-h2--ruled">{t(config, "ui.abroad.tour_title")}</h2>
            <p className="ab-sub">{t(config, "ui.abroad.tour_text")}</p>
          </header>
          <ul className="ab-tours">
            {offers.map((offer) => (
              <li key={offer.id}>
                <Link href={`/projects/${encodeURIComponent(offer.code)}/visit`} className="ab-tour">
                  <div className="ab-tour__pic">
                    <RemotePhoto
                      url={offer.cover_url}
                      alt={offer.cover_alt_ar}
                      seed={offer.id}
                      sizes="(min-width: 1024px) 24rem, (min-width: 768px) 45vw, 76vw"
                    />
                    {place(offer) ? (
                      <span className="ab-chip">
                        <Icon name="pin" />
                        {place(offer)}
                      </span>
                    ) : null}
                    <span aria-hidden="true" className="ab-tour__play">
                      <span>
                        <Icon name="play" />
                      </span>
                    </span>
                  </div>
                  {/* `auto`: an offer named only in Arabic keeps its own direction on a French page, so the cut falls
                      at its end and not at its beginning. */}
                  <p dir="auto" className="ab-tour__name">
                    {offer.name}
                  </p>
                  <span className="ab-btn ab-btn--ink ab-btn--sm">
                    {t(config, "ui.abroad.tour_cta")}
                    <Icon name="arrow" className="ab-go" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* 03 · THE LIVE VIDEO VISIT: what it is, in three plain facts, a hand holding the call, and the form that
          books it at a time on the visitor's own clock. */}
      <section id="video" className="ab-sec">
        <div className="ab-live">
          <div className="ab-live__copy">
            <h2 className="ab-h2 ab-live__title">
              <img src="/icons3d/camera.webp" alt="" width={300} height={249} loading="lazy" decoding="async" />
              {t(config, "ui.abroad.live_title")}
            </h2>
            <p className="ab-live__text">{t(config, "ui.abroad.live_text")}</p>
            <ul className="ab-points">
              <li>
                <span>
                  <Icon name="calendar" />
                </span>
                {t(config, "ui.abroad.live_point_time")}
              </li>
              <li>
                <span>
                  <Icon name="family" />
                </span>
                {t(config, "ui.abroad.live_point_family")}
              </li>
              <li>
                <span>
                  <Icon name="clock" />
                </span>
                {t(config, "ui.abroad.live_point_length", { minutes: videoMinutes(config) })}
              </li>
            </ul>
            <img className="ab-live__art" src="/abroad/hand-phone.webp" alt="" width={720} height={1151} loading="lazy" decoding="async" />
          </div>

          <div className="ab-form">
            <h3 className="ab-form__title">
              <img src="/icons3d/calendar.webp" alt="" width={300} height={260} loading="lazy" decoding="async" />
              {t(config, "ui.abroad.form_title")}
            </h3>
            <Texts prefixes={["ui.abroad.", "legal.consent_text"]}>
              <VideoVisitForm
                days={days}
                offers={offers.map((offer) => ({ code: offer.code, name: offer.name }))}
                defaultOffer={defaultOffer}
                whatsappHref={whatsappHref}
              />
            </Texts>
          </div>
        </div>
      </section>

      {/* 04 · THE WHOLE PATH FROM ABROAD, each step with its own object. */}
      {steps.length > 0 ? (
        <section className="ab-sec">
          <h2 className="ab-h2 ab-h2--ruled">{t(config, "ui.abroad.steps_title")}</h2>
          <ol className="ab-steps">
            {steps.map((step, index) => (
              <li key={step.icon} className="ab-step">
                <div>
                  <span aria-hidden="true" className="ab-step__n">
                    {index + 1}
                  </span>
                  <p className="ab-step__t">{step.title}</p>
                  <p className="ab-step__x">{step.text}</p>
                </div>
                <img src={`/icons3d/${STEP_ART[step.icon]}.webp`} alt="" width={300} height={260} loading="lazy" decoding="async" />
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      {/* 05 · PASS IT ON (owner, 2026-10-06: «partager»). Most people who live abroad will hear of this page from
          someone at home, so it asks the reader to send it on — with a sentence written for the one receiving it. */}
      <section className="ab-sec">
        <div className="ab-share">
          <img src="/hero/field2.webp" alt="" loading="lazy" decoding="async" />
          <div className="ab-share__panel">
            <img src="/icons3d/plane.webp" alt="" width={300} height={260} loading="lazy" decoding="async" />
            <div>
              <h2>{t(config, "ui.abroad.share_title")}</h2>
              <p>{t(config, "ui.abroad.share_text")}</p>
            </div>
            <ShareButton text={t(config, "ui.abroad.share_message")} className="ab-btn ab-btn--paper">
              <WhatsAppMark className="size-5" />
              {t(config, "ui.abroad.share_cta")}
            </ShareButton>
          </div>
        </div>
      </section>

      {/* 06 · THE SUMMER, AND A LINE HOME. */}
      <section className="ab-sec ab-duo">
        <div className="ab-note ab-note--sun">
          <img src="/icons3d/sun.webp" alt="" width={300} height={270} loading="lazy" decoding="async" />
          <div>
            <h2>{t(config, "ui.abroad.summer_title")}</h2>
            <p>{t(config, "ui.abroad.summer_text")}</p>
            <Link href={offersOpen ? "/projects" : "/start"} className="ab-btn ab-btn--ink ab-btn--sm">
              {t(config, "ui.abroad.summer_cta")}
              <Icon name="arrow" className="ab-go" />
            </Link>
          </div>
        </div>
        <div className="ab-note">
          <img src="/icons3d/headset.webp" alt="" width={265} height={300} loading="lazy" decoding="async" />
          <div>
            <h2>{t(config, "ui.abroad.contact_title")}</h2>
            <p>{t(config, "ui.abroad.contact_text")}</p>
            {phone ? (
              <CallChooser phone={phone} whatsapp={whatsapp} className="ab-btn ab-btn--line ab-btn--sm">
                <WhatsAppMark className="size-5 text-[#128c4a]" />
                {t(config, "ui.abroad.contact_cta")}
              </CallChooser>
            ) : whatsappHref ? (
              <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="ab-btn ab-btn--line ab-btn--sm">
                <WhatsAppMark className="size-5 text-[#128c4a]" />
                {t(config, "ui.abroad.contact_cta")}
              </a>
            ) : null}
          </div>
        </div>
      </section>
    </div>
  );
}

/** The 3D object of each step (public/icons3d/), by the step's key. */
const STEP_ART = { choose: "map", book: "calendar", sign: "suitcase", follow: "laptop" } as const;

/** The offers anyone may see, in the visitor's language, the ones with a picture first. */
async function liveOffers(config: PublicConfig): Promise<PublicProject[]> {
  try {
    const projects = await getPublicProjects("anon", config.locale);
    return [...projects]
      .filter((project) => project.code)
      .sort((a, b) => Number(Boolean(b.cover_url)) - Number(Boolean(a.cover_url)))
      .slice(0, TOUR_OFFERS);
  } catch (error) {
    console.error(error);
    return [];
  }
}

/** The full times; an error leaves every time open, and the database still refuses a full one on submit. */
async function takenTimes(): Promise<string[]> {
  const { data, error } = await createPublicClient().rpc("video_visit_taken");
  if (error) {
    console.error("video_visit_taken failed", error);
    return [];
  }
  return Array.isArray(data) ? data.filter((value): value is string => typeof value === "string") : [];
}
