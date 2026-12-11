/* eslint-disable @next/next/no-img-element -- the 3D objects are small static files, sized in offers.css */
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { Icon } from "@/components/site/icon";
import Link from "@/components/site/link";
import { ComingSoon, PreviewBanner } from "@/components/site/module-gate";
import {
  areaPerTree,
  getOfferStock,
  LegalNotes,
  offersTitle,
  stockCounted,
  stockLabels,
} from "@/components/site/offers";
import { ProjectVideo } from "@/components/site/project-video";
import { ShareButton, ShareMark } from "@/components/site/share-button";
import { RemotePhoto } from "@/components/site/site-photo";
import { flagState, formatFor, getPublicConfig, optionsFor, settingBool, settingText, t, type PublicConfig } from "@/lib/config";
import type { SiteFormat } from "@/lib/format";
import { moduleAccess } from "@/lib/modules";
import { publicStatusKey } from "@/lib/projects";
import { findProject, getProjectPage, getPublicProjects, publicMode } from "@/lib/public-projects";

import "@/app/offers.css";
import "@/app/topo.css";


/**
 * The tab said «مشروع» — a word this page stopped using on 2026-09-18 and the last hard-coded one on it.
 * It then named the catalogue it belongs to (2026-09-19), which made every offer the same «عروضنا» to a
 * search engine and in a list of tabs. Since 0109 the offer has a name and a description in every language,
 * so the tab carries the offer's own name — «Domaine Chaal · Nos offres» — and its description is the
 * offer's, cut at a sentence a result page can show. A closed module or an unknown code keeps the catalogue's
 * title; the page itself decides what to answer.
 */
export async function generateMetadata({ params }: PageProps<"/[lang]/projects/[code]">): Promise<Metadata> {
  const config = await getPublicConfig();
  const catalogue = offersTitle(config);
  const { code } = await params;
  if (!CODE.test(code) || flagState(config, "projects") !== "public") return { title: catalogue };
  const [projects, page] = await Promise.all([
    getPublicProjects("anon", config.locale),
    getProjectPage(code, "anon", config.locale),
  ]).catch(() => [[], null] as const);
  const project = findProject([...projects], code);
  if (!project) return { title: catalogue };
  const about = (page?.description ?? project.location_description ?? "").replace(/\s+/g, " ").trim();
  return {
    title: `${project.name} · ${catalogue}`,
    description: about.length > 160 ? `${about.slice(0, 157).replace(/\s\S*$/, "")}…` : about || undefined,
    openGraph: project.cover_url ? { images: [{ url: project.cover_url, alt: project.cover_alt_ar ?? project.name }] } : undefined,
  };
}

export const dynamic = "force-dynamic";

const CODE = /^[A-Za-z0-9][A-Za-z0-9-]{0,30}$/;

/**
 * A short description is a lead line, not a band. Above this many characters it keeps its own section and
 * its own heading; below it, it rides under the title in the hero. Measured, not a business rule: 140
 * characters is about two lines at 375px, and a 30px «على المشروع» heading over one line was the first
 * thing under the hero that read as unfinished (owner, 2026-09-19).
 */
const LEAD_MAX_CHARS = 140;

/**
 * One offer, read in the order a visitor reads it (owner, 2026-09-18, on the live page at 375px):
 * who and where → the two figures he came for → the picture → the facts, in named groups → this
 * offer's own form.
 *
 * What the 2026-09-19 redesign changed, and nothing else — every figure, every rule and every answer the
 * form asks for is untouched:
 *  · the hero is ONE object: title, place, figures and picture bound together, the reference code demoted
 *    to the foot of the figures and the map link moved onto the picture of the place it opens;
 *  · the cover survives an arbitrary upload — one ratio (the catalogue card's 16:9), a forest scrim over
 *    the whole frame and AgriZed's own words set on it, so a promotional collage reads as texture behind
 *    a caption instead of shouting a foreign yield figure louder than the offer's own price;
 *  · the two mid-page doors are gone. They said the form's own title 144px above the form, and the second
 *    one teleported the visitor 1,684px into the middle of it. The form is the next thing on the page and
 *    carries its own bar on a phone;
 *  · «طريقة الدفع» is folded into the payment question inside the form, where it answers something being
 *    asked, and the services are a fact of the offer beside the other facts — so nothing after the form
 *    asks for a scroll it has not earned;
 *  · the legal note rides at the foot of the figures it qualifies (PRN-01) instead of holding a band of
 *    its own, and the hero's own amount carries an estimate note where it is read.
 *
 * Report v3 §20 still orders what comes after the hero: gallery, video, description, documents, prices,
 * payment, services, visit.
 */
export default async function ProjectPage({ params }: PageProps<"/[lang]/projects/[code]">) {
  const code = decodeURIComponent((await params).code);
  if (!CODE.test(code)) notFound();

  const config = await getPublicConfig();
  const access = await moduleAccess(config, "projects");
  if (access === "closed") {
    return <ComingSoon title={offersTitle(config)} />;
  }

  const mode = publicMode(access);
  const [projects, page] = await Promise.all([
    getPublicProjects(mode, config.locale),
    getProjectPage(code, mode, config.locale),
  ]);
  const project = findProject(projects, code);
  if (!project) notFound();
  const fmt = formatFor(config);
  const { formatArea, formatCount } = fmt;

  // An offer sold by the tree carries no parcel, so its own page showed no price and no way to ask for it
  // (owner, 2026-09-18). One tree prices the offer; the form multiplies, and the database prices it again on
  // submit. The figures are null while prices are closed, and the form then says so instead of an amount.
  //
  // What the count must NOT depend on is a price. It used to: `project.on_tree_pricing ? tree_count : 0`
  // hid the form on every offer, because on_tree_pricing is false until the offer lists a spacing class.
  // submit_offer_request (0049) asks for a visible offer and 1..tree_count trees, never for a price, so the
  // form is offered on the offer's own trees and the price rows fall back to «السعر يُعلن لاحقاً».
  const declaredTrees = project.tree_count ?? 0;

  // The stock is rows of `public.trees` (public_offer_stock, 0054), never the parcels this page used to
  // sum: there are none, so «متاحة» was the offer's declared tree_count relabelled and could not move when
  // a tree was reserved. An offer whose trees are not numbered yet has an UNKNOWN stock, not an empty one,
  // so nothing is counted for it and the page falls back to what the offer declares, named as such.
  const stock = await getOfferStock(project.id, mode);
  const counted = stockCounted(stock);
  // What the visitor may still ask for. Once trees are numbered, that is what is free — not what the
  // offer declares, which would let someone ask for 500 trees of which 400 are already sold.
  const sellableTrees = counted ? stock.available : declaredTrees;
  const perTree = areaPerTree(project);
  const governorate = config.governorates.find((g) => g.id === project.governorate_id)?.name;
  const delegation = config.delegations.find((d) => d.id === project.delegation_id)?.name;
  // The two irrigation words and the three production words are the public site's own (ui.offer.*); the
  // planting system is a Back Office list (plantation_system), so its word is the list's.
  const irrigation = project.irrigation ? t(config, `ui.offer.irrigation_${project.irrigation}`) : null;
  const plantation = project.plantation_system ? plantationLabel(config, project.plantation_system) : null;
  const production = project.production_status ? t(config, `ui.offer.production_${project.production_status}`) : null;
  const statusLabel = t(config, publicStatusKey(project.status));

  const pictures = page?.media ?? [];
  const cover = pictures[0] ?? null;
  // The first picture is the cover in the hero; the rest belong to the gallery.
  const gallery = pictures.slice(1);
  const water = page ? waterText(config, page.water_available, page.water_note) : null;
  const documents = chosenLabels(config, "land_document", page?.document_option_ids);
  const services = chosenLabels(config, "agrized_service", page?.service_option_ids);
  const mapHref =
    page && page.latitude !== null && page.longitude !== null
      ? `https://www.google.com/maps/search/?api=1&query=${page.latitude},${page.longitude}`
      : null;
  // Payment and visits only concern an offer that is still selling its trees.
  const selling = project.status === "published" || project.status === "internal";
  const interestOpen = flagState(config, "interest_form") === "public";
  const formOpen = selling && interestOpen && sellableTrees > 0;
  // The profitability study (0152–0154). Its own module, so it can be read by the owner on the live site
  // while «داخلي فقط» and opened to visitors when he has checked the figures.
  const studyOpen = (await moduleAccess(config, "study")) !== "closed";
  const videoTitle = t(config, "projects.video_title");
  const videoLink = t(config, "ui.offer.video_link");
  // Every label on this page is a key the Back Office holds, in the visitor's language. The
  // four stock words are the offer keys of migration 0054 — the tree's own three states — not the
  // seven-value parcel vocabulary this page used to borrow.
  const treesLabel = t(config, "start.row_trees");
  const stockWords = stockLabels(config);
  const fromPrefix = t(config, "start.from_prefix");
  const perTreeLabel = t(config, "start.row_area_per_tree");
  const paymentText = t(config, "projects.payment_text");

  // PRJ-03: a price is a permission (public_projects() publishes none while pricing is closed to this
  // visitor), stock and area are facts. So the price cell disappears on its own and the offer's area
  // takes its place in the hero — no land price, no planting cost, no margin, no formula, ever.
  const areaLabel = t(config, "start.row_total_area");
  const priceFigure = offerPrice(
    project,
    fmt,
    {
      prefix: fromPrefix,
      perTree: t(config, "start.row_price_per_tree"),
      cash: t(config, "ui.offer.cash_price_label"),
    },
    settingBool(config, "money.show_words"),
  );
  /**
   * The land one tree comes with, written the way the offer publishes it — a single area, or the range
   * between the offer's own two spacings. It is the third hero figure, so it is no longer a row of the
   * «الزيتون» card: what a tree costs, how many are left and how much land each one carries are one
   * answer, and two small numbers marooned in a wide panel read as content that failed to load.
   */
  const perTreeText = perTree
    ? project.area_per_tree_max_m2 && project.area_per_tree_max_m2 !== perTree
      ? `${formatCount(Math.round(perTree))} – ${formatArea(Math.round(project.area_per_tree_max_m2))}`
      : formatArea(Math.round(perTree))
    : null;

  /**
   * PRN-01, where the amount is actually read. The hero states a price two screens above the form that
   * carries the estimate note, so it carries one of its own. `projects.price_note` is the owner's wording
   * for this spot; until it is written the calculator's own note stands in — the same promise, same voice,
   * and no sentence is invented in the code.
   */
  const priceNote = priceFigure ? settingText(config, "projects.price_note") || t(config, "start.estimate_note") : "";

  /**
   * The place, said once. The hero used to print the governorate, then an address line that repeated the
   * governorate and the offer's own name, then a map link on a third line — four lines of chrome between
   * the title and the price. The place now sits on the picture of the place, with the map link beside it.
   */
  const region = [governorate, delegation].filter(Boolean).join(" · ");
  const address = project.location_description?.trim() ?? "";
  const placeLine = address && governorate && address.includes(governorate) ? address : region;
  const placeNote = placeLine === address ? "" : address;

  /** A single short line leads the hero; anything longer keeps its own section below the fold. */
  const description = page?.description?.trim() ?? "";
  const leadText = description && !description.includes("\n") && description.length <= LEAD_MAX_CHARS ? description : "";
  const aboutText = leadText ? "" : description;

  // The strip under the hero figures carries what is left, and only when it says something: an offer with
  // nothing reserved and nothing sold used to print «0 محجوزة · 0 متعاقد عليها», and its total repeated
  // the available count figure for figure. Now that the buckets are tree rows, they can actually move.
  const restStock: { label: string; value: number }[] = [];
  if (counted) {
    if (stock.total !== stock.available) restStock.push({ label: stockWords.total, value: stock.total });
    if (stock.reserved > 0) restStock.push({ label: stockWords.reserved, value: stock.reserved });
    if (stock.sold > 0) restStock.push({ label: stockWords.sold, value: stock.sold });
  }

  // Three tiles under the price: what is free to buy, how much land one tree carries, how big the ground
  // is. While the trees are not numbered yet the stock is unknown, so the offer's own declared count takes
  // the first tile under its own name instead of a false «0».
  const kpis: { icon: OfferArt; value: string; label: string }[] = [
    {
      icon: "tree",
      value: formatCount(counted ? stock.available : declaredTrees),
      label: counted ? stockWords.available : treesLabel,
    },
  ];
  if (perTreeText) kpis.push({ icon: "land", value: perTreeText, label: perTreeLabel });
  if (project.total_area_m2) kpis.push({ icon: "pin", value: formatArea(project.total_area_m2), label: areaLabel });

  // Named groups instead of one flat wall: the land, the olive trees, the stock, the paperwork, and what
  // AgriZed does on this offer. A row is written only when the offer states it, so nothing is a dash.
  type Row = { label: string; value: string };
  const landRows: Row[] = [];
  if (water) landRows.push({ label: t(config, "ui.offer.fact_water"), value: water });
  if (irrigation) landRows.push({ label: t(config, "ui.offer.fact_irrigation"), value: irrigation });

  const treeAge = project.tree_age_years ? t(config, "ui.offer.tree_age_value", { years: project.tree_age_years }) : null;
  const treeRows: Row[] = [];
  if (project.olive_variety) treeRows.push({ label: t(config, "ui.offer.fact_variety"), value: project.olive_variety });
  if (treeAge) treeRows.push({ label: t(config, "ui.offer.fact_tree_age"), value: treeAge });
  if (plantation) treeRows.push({ label: t(config, "ui.offer.fact_plantation_system"), value: plantation });
  if (production) treeRows.push({ label: t(config, "ui.offer.fact_production_status"), value: production });
  const stockRows: Row[] = restStock.map((cell) => ({ label: cell.label, value: formatCount(cell.value) }));

  const interestHref = `/projects/${encodeURIComponent(code)}/interest`;
  const tourHref = `/projects/${encodeURIComponent(code)}/visit`;

  /*
   * ONE SCREEN FOR EVERY WIDTH (owner, 2026-12-11: «fully redesign … even the project details page … the
   * compact look, very modern»). It used to be two — <OfferPhone> below `md` and a set of sections above
   * it — that had to be kept saying the same thing. Now: a way back and a share on one line; ONE panel
   * with the picture on one side and, on the other, everything a visitor decides with — the name, what a
   * tree costs, what is left, how much land it carries, and the way to ask for it; then the pictures as
   * a strip and the facts as small cards. On a phone the way to ask rides above the tab bar (offers.css).
   */
  return (
    <>
      {access === "preview" ? <PreviewBanner /> : null}

      <div className="of of-d topo" data-has-cta={formOpen ? "" : undefined}>
        <nav className="of-crumb">
          <Link href="/projects" className="of-crumb__back">
            <Icon name="arrow" />
            {offersTitle(config)}
          </Link>
          {/* The reference code: what a buyer quotes on the phone, never what he arrives for. */}
          <span dir="ltr" className="of-crumb__code">
            {project.code}
          </span>
          <ShareButton text={project.name} className="of-btn of-btn--line of-btn--sm">
            <ShareMark className="size-4" />
            {t(config, "ui.common.share_offer")}
          </ShareButton>
        </nav>

        <section className="of-hero">
          {/* The offer's own cover — the picture the catalogue card shows — with the place set on it. */}
          <figure className="of-media">
            <RemotePhoto
              url={cover?.url ?? project.cover_url}
              alt={cover?.alt ?? project.cover_alt_ar}
              seed={project.id}
              sizes="(min-width: 900px) 38rem, 100vw"
              className=""
            />
            <div className="of-media__top">
              {/* «زيارة افتراضية» (0130): the offer full screen, scene by scene, opened from its own picture. */}
              <Link href={tourHref} className="of-tour">
                <span className="of-tour__mark">
                  <Icon name="play" />
                </span>
                {t(config, "ui.tour.open")}
              </Link>
              {project.status !== "published" ? <span className="of-pill of-pill--status">{statusLabel}</span> : null}
            </div>
            <figcaption className="of-media__foot">
              {placeLine ? (
                <span className="of-media__place">
                  <Icon name="pin" />
                  <span>{placeLine}</span>
                </span>
              ) : null}
              {mapHref ? (
                <a href={mapHref} target="_blank" rel="noopener noreferrer" className="of-media__map">
                  <Icon name="map" />
                  {t(config, "projects.location_cta")}
                </a>
              ) : null}
              {placeNote ? <span className="of-media__note">{placeNote}</span> : null}
            </figcaption>
          </figure>

          <div className="of-sheet">
            <div className="of-sheet__head">
              <h1 className="of-title">{project.name}</h1>
            </div>
            {leadText ? <p className="of-lead">{leadText}</p> : null}

            {/* What a tree costs — read off what the database published, nothing computed here. A price is
                never shown unless one is published, and the offer still takes requests without it. */}
            {priceFigure ? (
              <p className="of-money">
                <img aria-hidden="true" className="of-money__coin" src="/icons3d/coins.webp" alt="" width={300} height={258} decoding="async" />
                {priceFigure.prefix ? <span className="of-money__from">{priceFigure.prefix}</span> : null}
                <span className="of-money__value">{priceFigure.value}</span>
                <span className="of-money__label">{priceFigure.label}</span>
                {priceFigure.spelled ? <span className="of-money__words">{priceFigure.spelled}</span> : null}
              </p>
            ) : selling ? (
              <p className="of-lead">{t(config, "projects.price_pending")}</p>
            ) : null}

            <ul className="of-kpis">
              {kpis.map((kpi) => (
                <li key={kpi.label} className="of-kpi">
                  <img aria-hidden="true" className="of-kpi__art" src={`/icons3d/${kpi.icon}.webp`} alt="" width={300} height={300} decoding="async" />
                  <p>
                    <b>{kpi.value}</b>
                    <span>{kpi.label}</span>
                  </p>
                </li>
              ))}
            </ul>

            {project.olive_variety || production || plantation ? (
              <ul className="of-tags">
                {project.olive_variety ? <li className="of-pill of-pill--leaf">{project.olive_variety}</li> : null}
                {production ? <li className="of-pill of-pill--status">{production}</li> : null}
                {plantation ? <li className="of-pill of-pill--line">{plantation}</li> : null}
              </ul>
            ) : null}

            {/* The way to ask (owner, 2026-09-18): this offer's own form, on its own page. «دراسة» is the
                step before it — a reader who has not decided yet is the one it was built for — and is drawn
                only when the `study` module is open to this reader. */}
            {formOpen ? (
              <div className="of-cta" data-floating-cta="">
                <Link href={interestHref} className="of-btn of-btn--ink">
                  {t(config, "offers.submit_label")}
                  <Icon name="arrow" className="of-flip" />
                </Link>
                {studyOpen ? (
                  <Link href={`/projects/${encodeURIComponent(code)}/study`} className="of-btn of-btn--line">
                    <Icon name="chart" />
                    {t(config, "ui.study.cta")}
                  </Link>
                ) : null}
              </div>
            ) : null}

            {/* PRN-01: an amount never appears without the note that says what it is. */}
            {priceNote ? <p className="of-fine">{priceNote}</p> : null}
          </div>
        </section>

        {/* The other pictures: one strip that slides, each opening full size. */}
        {gallery.length > 0 ? (
          <ul className="of-strip" aria-label={t(config, "projects.gallery_title")}>
            {gallery.map((picture) => (
              <li key={picture.id}>
                <figure>
                  <a href={picture.url} target="_blank" rel="noopener noreferrer">
                    <RemotePhoto
                      url={picture.url}
                      alt={picture.alt}
                      seed={picture.id}
                      sizes="12rem"
                      className="rounded-none"
                    />
                    {picture.caption ? <figcaption>{picture.caption}</figcaption> : null}
                  </a>
                </figure>
              </li>
            ))}
          </ul>
        ) : null}

        <section className="of-groups">
          {aboutText ? (
            <Group icon="drop" title={t(config, "projects.about_title")} wide>
              <p className="of-group__text">{aboutText}</p>
            </Group>
          ) : null}

          {landRows.length > 0 || page?.access_note ? (
            <Group icon="land" title={t(config, "projects.facts_land_title")}>
              <Rows rows={landRows} />
              {page?.access_note ? (
                <p>
                  <b>{t(config, "ui.offer.fact_access")}</b> · {page.access_note}
                </p>
              ) : null}
            </Group>
          ) : null}

          {treeRows.length > 0 ? (
            <Group icon="tree" title={t(config, "projects.facts_trees_title")}>
              <Rows rows={treeRows} />
            </Group>
          ) : null}

          {stockRows.length > 0 ? (
            <Group icon="chart" title={offersTitle(config)}>
              <Rows rows={stockRows} />
            </Group>
          ) : null}

          {documents.length > 0 ? (
            <Group icon="doc" title={t(config, "projects.documents_title")}>
              <ul className="of-tags">
                {documents.map((label) => (
                  <li key={label} className="of-pill of-pill--line">
                    {label}
                  </li>
                ))}
              </ul>
              <p>{t(config, "projects.documents_text")}</p>
            </Group>
          ) : null}

          {/* What AgriZed does on this offer. A property of the offer, so it is read beside the facts. */}
          {services.length > 0 ? (
            <Group icon="shield" title={t(config, "projects.services_title")}>
              <ul className="of-tags">
                {services.map((label) => (
                  <li key={label} className="of-pill of-pill--leaf">
                    {label}
                  </li>
                ))}
              </ul>
              <p>{t(config, "projects.services_text")}</p>
            </Group>
          ) : null}

          {page?.video_url ? (
            <Group icon="camera" title={videoTitle} wide>
              <div className="of-video">
                <ProjectVideo url={page.video_url} title={`${videoTitle} · ${project.name}`} linkLabel={videoLink} />
              </div>
            </Group>
          ) : null}

          {/* What an offer with no form still owes the reader: how paying works. While the form is open
              its own page carries this. */}
          {!formOpen && selling && paymentText ? (
            <Group icon="coins" title={t(config, "projects.payment_title")} wide>
              <p>{paymentText}</p>
            </Group>
          ) : null}
        </section>

        {!formOpen ? (
          <div className="of-note">
            <LegalNotes config={config} />
          </div>
        ) : null}
      </div>
    </>
  );
}

function offerPrice(
  project: { offered: boolean; min_price_per_tree_millimes: number | null; min_cash_price_millimes: number | null },
  fmt: SiteFormat,
  words: { prefix: string; perTree: string; cash: string },
  spelled: boolean,
): { value: string; label: string; prefix: string; spelled: string } | null {
  if (!project.offered) return null;
  const { prefix } = words;
  // Written out beside the figure, for the reason 0150 gives: «4 450» has three readings in Tunisian and
  // «أربعة آلاف وأربعمائة وخمسون ديناراً» has one. Empty outside Arabic, and empty when the owner has
  // switched it off.
  const inWords = (millimes: number) => (spelled ? fmt.formatMillimesInWords(millimes) : "");
  if (project.min_price_per_tree_millimes) {
    return {
      value: fmt.formatMillimes(project.min_price_per_tree_millimes),
      label: words.perTree,
      prefix,
      spelled: inWords(project.min_price_per_tree_millimes),
    };
  }
  if (project.min_cash_price_millimes) {
    return {
      value: fmt.formatMillimes(project.min_cash_price_millimes),
      label: words.cash,
      prefix,
      spelled: inWords(project.min_cash_price_millimes),
    };
  }
  return null;
}

/**
 * A hero number: the figure at --text-figure and what it counts small underneath, never the other way
 * round. «ابتداءً من» takes a line of its own above the amount — inline it stole the width of a phone
 * cell and broke «4,491 د.ت» in two. The cells are bottom-aligned, so a figure with a prefix and one
 * without still sit on the same line.
 */
/** One small card of facts, with a pictured head. */
/** The 3D objects of the offer page (public/icons3d/), one per figure and per group. */
type OfferArt = "tree" | "land" | "pin" | "chart" | "doc" | "shield" | "camera" | "coins" | "drop";

function Group({ icon, title, wide, children }: { icon: OfferArt; title: string; wide?: boolean; children: ReactNode }) {
  return (
    <div className={`of-group ${wide ? "of-group--wide" : ""}`}>
      <h2 className="of-group__head">
        <img aria-hidden="true" className="of-group__art" src={`/icons3d/${icon}.webp`} alt="" width={300} height={300} loading="lazy" decoding="async" />
        {title}
      </h2>
      {children}
    </div>
  );
}

function Rows({ rows }: { rows: { label: string; value: string }[] }) {
  if (rows.length === 0) return null;
  return (
    <dl className="of-rows">
      {rows.map((row) => (
        <div key={row.label}>
          <dt>{row.label}</dt>
          <dd>{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function waterText(config: PublicConfig, available: boolean | null, note: string | null): string | null {
  const state =
    available === true
      ? t(config, "ui.offer.water_available")
      : available === false
        ? t(config, "ui.offer.water_unavailable")
        : null;
  return [state, note].filter(Boolean).join(" · ") || null;
}

/** Names of the active list items a project picked, in the list's own order and the visitor's language. */
function chosenLabels(config: PublicConfig, listKey: string, ids: string[] | undefined): string[] {
  const chosen = new Set(ids ?? []);
  return optionsFor(config, listKey)
    .filter((option) => chosen.has(option.id))
    .map((option) => option.label);
}

/**
 * The planting system in the visitor's language: the word of the Back Office list `plantation_system`, whose
 * codes are the ones a project stores (traditional, intensive, other). A code the list no longer offers is
 * printed as stored rather than hidden.
 */
function plantationLabel(config: PublicConfig, code: string): string {
  return optionsFor(config, "plantation_system").find((option) => option.code === code)?.label ?? code;
}
