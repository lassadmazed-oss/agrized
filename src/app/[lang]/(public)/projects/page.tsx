import type { Metadata } from "next";

import Link from "@/components/site/link";
import { ComingSoon, PreviewBanner } from "@/components/site/module-gate";
import {
  areaPerTree,
  getOfferStocks,
  LegalNotes,
  offerCardLabels,
  offersTitle,
  offerTreePrice,
  stockCounted,
} from "@/components/site/offers";
import { RemotePhoto } from "@/components/site/site-photo";
import { estimateLabel } from "@/components/site/site-header";
import { getPublicConfig, t, type PublicConfig } from "@/lib/config";
import { moduleAccess } from "@/lib/modules";
import { projectHref } from "@/lib/public-hrefs";
import { getPublicProjects, publicMode, type PublicProject } from "@/lib/public-projects";

import { OffersBrowser, type BrowserOffer } from "./offers-browser";

export async function generateMetadata(): Promise<Metadata> {
  const config = await getPublicConfig();
  return {
    title: offersTitle(config),
    description: t(config, "projects.meta_description"),
  };
}

/** PRJ-02: the public list is read fresh, so availability shown here is the database's (PRC-07). */
export const dynamic = "force-dynamic";

type Filters = {
  gov: number | null;
  del: number | null;
  available: boolean;
};

/**
 * «عروضنا» — the catalogue.
 *
 * One screen for every width since 2026-12-11 (owner: «fully redesign the /projects page … super compact,
 * clean, fast»): <OffersBrowser> draws the head, the search-and-chips bar and the tiles, and narrows the
 * list in the browser. This component only reads what is published and words it — every figure a tile
 * shows is formatted here, from the database, so the browser never computes a price or a count.
 *
 * `?gov=`, `?del=` and `?available=1` still narrow the list on the server: links that carry them keep
 * working, and the bar shows one chip to drop them.
 */
export default async function ProjectsPage({ searchParams }: PageProps<"/[lang]/projects">) {
  const config = await getPublicConfig();
  const access = await moduleAccess(config, "projects");
  if (access === "closed") {
    return <ComingSoon title={offersTitle(config)} />;
  }

  const mode = publicMode(access);
  const projects = await getPublicProjects(mode, config.locale);
  const filters = readFilters(await searchParams, config);
  const filtered = filters.gov !== null || filters.del !== null || filters.available;
  const shown = projects.filter((project) => matches(project, filters));

  const isOpen = (project: PublicProject) => project.status === "published" || project.status === "internal";
  const isClosed = (project: PublicProject) => project.status === "sold_out" || project.status === "operating";
  const listed = [...shown.filter(isOpen), ...shown.filter(isClosed)];
  const place = (governorateId: number) => config.governorates.find((g) => g.id === governorateId)?.name ?? "";
  const delegation = (delegationId: number | null) => config.delegations.find((d) => d.id === delegationId)?.name ?? "";
  const pricingOpen = (await moduleAccess(config, "pricing")) !== "closed";

  // One read for the whole page: per offer, how many trees are free, reserved and contracted (0101).
  const stockOf = await getOfferStocks(
    listed.map((project) => project.id),
    mode,
  );
  const treesAvailable = listed.filter(isOpen).reduce((sum, project) => {
    const stock = stockOf.get(project.id);
    return stockCounted(stock) ? sum + stock.available : sum;
  }, 0);

  const cardLabels = offerCardLabels(config);
  const fmt = cardLabels.format;

  const offerWords = (project: PublicProject) =>
    [
      project.production_status ? cardLabels.production(project.production_status) : null,
      project.plantation_system ? cardLabels.plantation(project.plantation_system) : null,
    ].filter((word): word is string => Boolean(word));

  const browserOffer = (project: PublicProject): BrowserOffer => {
    const stock = stockOf.get(project.id);
    const counted = stockCounted(stock);
    const trees = counted ? stock.available : (project.tree_count ?? 0);
    const price = offerTreePrice(project, pricingOpen);
    const perTree = areaPerTree(project);
    const all = counted ? stock.available + stock.reserved + stock.sold : 0;
    const takenPercent = counted && all > 0 ? Math.round(((stock.reserved + stock.sold) / all) * 100) : null;
    const soldOut = counted && stock.available === 0;
    return {
      id: project.id,
      href: projectHref(project.code),
      name: project.name,
      place: place(project.governorate_id),
      trees: t(config, counted ? "ui.cards.available_count" : "ui.cards.trees_count", { count: trees }),
      areaPerTree: perTree ? fmt.formatArea(Math.round(perTree)) : null,
      takenPercent,
      takenLabel: takenPercent === null ? null : t(config, "ui.catalogue.taken_share", { percent: takenPercent }),
      price: price === null ? null : fmt.formatMillimes(price),
      status: project.status === "published" ? null : cardLabels.status(project.status),
      open: project.offered && !soldOut,
      closed: isClosed(project),
      facets: offerWords(project),
      search: [project.name, place(project.governorate_id), delegation(project.delegation_id), project.code]
        .join(" ")
        .toLowerCase(),
      image: (
        <RemotePhoto
          url={project.cover_url}
          alt={project.cover_alt_ar}
          seed={project.id}
          sizes="(min-width: 640px) 22rem, 6rem"
          className="size-full rounded-none"
        />
      ),
    };
  };

  return (
    <>
      {access === "preview" ? <PreviewBanner /> : null}

      <OffersBrowser
        title={offersTitle(config)}
        intro={t(config, "projects.intro")}
        stat={
          treesAvailable > 0
            ? { value: fmt.formatCount(treesAvailable), label: cardLabels.available(treesAvailable) }
            : null
        }
        offers={listed.map(browserOffer)}
        mapHref="/projects/map"
        clearHref={filtered ? "/projects" : null}
        emptyAction={
          <Link href="/start" className="of-btn of-btn--ink">
            {estimateLabel(config)}
          </Link>
        }
        note={<LegalNotes config={config} />}
        copy={{
          all: t(config, "offers.filter_all"),
          search: t(config, "offers.search_placeholder"),
          empty: t(config, "projects.empty_text"),
          pricePending: cardLabels.pricePending,
          from: cardLabels.from,
          perTree: cardLabels.pricePerTree,
          map: t(config, "ui.catalogue.map_link"),
          clear: t(config, "ui.catalogue.filter_clear"),
          openTitle: t(config, "projects.open_title"),
          closedTitle: t(config, "projects.closed_title"),
        }}
      />
    </>
  );
}

/** Unknown or mismatched ids are dropped rather than trusted: the list simply shows everything. */
function readFilters(params: Record<string, string | string[] | undefined>, config: PublicConfig): Filters {
  const text = (value: string | string[] | undefined) => (typeof value === "string" && value ? value : null);
  const gov = Number(text(params.gov));
  const del = Number(text(params.del));
  const validGov = config.governorates.some((g) => g.id === gov) ? gov : null;
  return {
    gov: validGov,
    del: validGov !== null && config.delegations.some((d) => d.id === del && d.governorate_id === validGov) ? del : null,
    available: text(params.available) === "1",
  };
}

function matches(project: PublicProject, filters: Filters): boolean {
  if (filters.gov !== null && project.governorate_id !== filters.gov) return false;
  if (filters.del !== null && project.delegation_id !== filters.del) return false;
  if (filters.available && !project.offered) return false;
  return true;
}
