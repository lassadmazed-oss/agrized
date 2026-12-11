"use client";
/* eslint-disable @next/next/no-img-element -- small static pictures made for the page, sized in offers.css */

import { useMemo, useState, type CSSProperties, type ReactNode } from "react";

import { Icon } from "@/components/site/icon";
import Link from "@/components/site/link";

import "@/app/offers.css";

/**
 * THE CATALOGUE, at every width (owner, 2026-12-11: «fully redesign the /projects page … super compact,
 * clean, fast»). It replaces two screens that had drifted apart — a phone list with a search box and a
 * desktop page with a server-side filter form — by one: a head that fits on a row, a bar that searches
 * and narrows what is ALREADY on the page (so it answers on the keystroke and never asks the database
 * for a second list), and the offers as tiles. A tile is a row on a phone and a card from a tablet up;
 * the markup is the same, only the stylesheet turns it (offers.css).
 *
 * The chips are built from the offers themselves: only the governorates that have an offer, then the
 * words the offers describe themselves with. A list of twenty-four governorates to filter three offers
 * was a form, not a filter.
 *
 * Every word and figure arrives formatted from the server component; nothing here knows a price.
 */
export type BrowserOffer = {
  id: string;
  href: string;
  name: string;
  place: string;
  /** «45 زيتونة متاحة» — already counted and worded. */
  trees: string;
  areaPerTree: string | null;
  takenPercent: number | null;
  takenLabel: string | null;
  price: string | null;
  status: string | null;
  open: boolean;
  closed: boolean;
  facets: string[];
  search: string;
  image: ReactNode;
};

export type OffersBrowserProps = {
  title: string;
  intro: string;
  stat: { value: string; label: string } | null;
  offers: BrowserOffer[];
  mapHref: string;
  clearHref: string | null;
  /** What stands in the list's place when nothing matches. */
  emptyAction: ReactNode;
  note: ReactNode;
  copy: {
    all: string;
    search: string;
    empty: string;
    pricePending: string;
    from: string;
    perTree: string;
    map: string;
    clear: string;
    openTitle: string;
    closedTitle: string;
  };
};

type Pick = { kind: "place" | "facet"; value: string } | null;

export function OffersBrowser({
  title,
  intro,
  stat,
  offers,
  mapHref,
  clearHref,
  emptyAction,
  note,
  copy,
}: OffersBrowserProps) {
  const [query, setQuery] = useState("");
  const [pick, setPick] = useState<Pick>(null);

  const places = useMemo(
    () => [...new Set(offers.map((offer) => offer.place).filter(Boolean))],
    [offers],
  );
  const facets = useMemo(
    () => [...new Set(offers.flatMap((offer) => offer.facets))],
    [offers],
  );

  const shown = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return offers.filter((offer) => {
      if (pick?.kind === "place" && offer.place !== pick.value) return false;
      if (pick?.kind === "facet" && !offer.facets.includes(pick.value))
        return false;
      return !needle || offer.search.includes(needle);
    });
  }, [offers, query, pick]);

  const open = shown.filter((offer) => !offer.closed);
  const closed = shown.filter((offer) => offer.closed);
  const isPicked = (kind: "place" | "facet", value: string) =>
    pick?.kind === kind && pick.value === value;
  const toggle = (kind: "place" | "facet", value: string) =>
    setPick(isPicked(kind, value) ? null : { kind, value });

  return (
    <div className="of-page">
      {/* The catalogue opens on a hillside of olive rows, under the site's bar, fading into the page. It is
          a child of this full-width box, not of the centred column, so it runs from edge to edge. */}
      <div aria-hidden="true" className="of-backdrop">
        <img
          src="/offers/head.webp"
          alt=""
          width={1672}
          height={941}
          fetchPriority="high"
          decoding="async"
        />
      </div>
      <div className="of of-cat">
        <header className="of-top">
          <div className="of-top__words">
            <h1 className="of-title">
              <img
                aria-hidden="true"
                className="of-title__sprig"
                src="/grove/sprig.webp"
                alt=""
                loading="lazy"
                decoding="async"
              />
              {title}
            </h1>
            {intro ? <p className="of-intro">{intro}</p> : null}
          </div>
          {stat ? (
            <p className="of-stat">
              <img
                aria-hidden="true"
                className="of-stat__art"
                src="/icons3d/tree.webp"
                alt=""
                width={295}
                height={300}
                decoding="async"
              />
              <b>{stat.value}</b>
              <span>{stat.label}</span>
            </p>
          ) : null}
        </header>

        <div className="of-bar">
          <label className="of-search">
            <Icon name="search" className="size-4" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={copy.search}
              aria-label={copy.search}
            />
          </label>

          <div className="of-chips">
            <button
              type="button"
              className="of-chip"
              aria-pressed={pick === null}
              onClick={() => setPick(null)}
            >
              {copy.all}
            </button>
            {places.length > 1
              ? places.map((place) => (
                  <button
                    key={`p-${place}`}
                    type="button"
                    className="of-chip"
                    aria-pressed={isPicked("place", place)}
                    onClick={() => toggle("place", place)}
                  >
                    <Icon name="pin" />
                    {place}
                  </button>
                ))
              : null}
            {facets.map((word) => (
              <button
                key={`f-${word}`}
                type="button"
                className="of-chip"
                aria-pressed={isPicked("facet", word)}
                onClick={() => toggle("facet", word)}
              >
                {word}
              </button>
            ))}
            {clearHref ? (
              <Link href={clearHref} className="of-chip of-chip--gold">
                <Icon name="close" />
                {copy.clear}
              </Link>
            ) : null}
            <Link href={mapHref} className="of-chip of-chip--gold">
              <Icon name="map" />
              {copy.map}
            </Link>
          </div>
        </div>

        {shown.length === 0 ? (
          <div className="of-empty">
            <img src="/icons/i-map.webp" alt="" width={104} height={104} />
            <p>{copy.empty}</p>
            {emptyAction}
          </div>
        ) : null}

        {open.length > 0 ? (
          <>
            {closed.length > 0 ? (
              <h2 className="of-sub">{copy.openTitle}</h2>
            ) : null}
            <ul className="of-grid">
              {open.map((offer, index) => (
                <Tile key={offer.id} offer={offer} index={index} copy={copy} />
              ))}
            </ul>
          </>
        ) : null}

        {closed.length > 0 ? (
          <>
            <h2 className="of-sub">{copy.closedTitle}</h2>
            <ul className="of-grid">
              {closed.map((offer, index) => (
                <Tile key={offer.id} offer={offer} index={index} copy={copy} />
              ))}
            </ul>
          </>
        ) : null}

        <div className="of-note">{note}</div>
      </div>
    </div>
  );
}

function Tile({
  offer,
  index,
  copy,
}: {
  offer: BrowserOffer;
  index: number;
  copy: OffersBrowserProps["copy"];
}) {
  return (
    <li>
      <Link
        href={offer.href}
        className="of-tile"
        data-closed={offer.open ? undefined : ""}
        style={{ "--n": index } as CSSProperties}
      >
        <div className="of-tile__pic">
          {offer.image}
          {offer.place ? (
            <span className="of-tile__place">
              <Icon name="pin" />
              {offer.place}
            </span>
          ) : null}
          {offer.status ? (
            <span className="of-tile__status of-pill of-pill--status">
              {offer.status}
            </span>
          ) : null}
        </div>

        <div className="of-tile__body">
          <h3 className="of-tile__name">{offer.name}</h3>

          {/* One line of facts, in the order they are asked: where, how many, how much land each. */}
          <ul className="of-facts">
            {offer.place ? (
              <li className="of-facts__place">
                <Icon name="pin" />
                {offer.place}
              </li>
            ) : null}
            <li>
              <Icon name="tree" />
              {offer.trees}
            </li>
            {offer.areaPerTree ? (
              <li>
                <Icon name="area" />
                {offer.areaPerTree}
              </li>
            ) : null}
          </ul>

          {/* A share nobody has taken yet is the same «0٪» on every offer: the bar appears once it moves. */}
          {offer.takenPercent !== null &&
          offer.takenPercent > 0 &&
          offer.takenLabel ? (
            <div className="of-taken">
              <span aria-hidden="true" className="of-taken__bar">
                <i style={{ inlineSize: `${offer.takenPercent}%` }} />
              </span>
              {offer.takenLabel}
            </div>
          ) : null}

          <div className="of-tile__foot">
            {offer.price ? (
              <p className="of-price">
                <img
                  aria-hidden="true"
                  className="of-price__coin"
                  src="/icons3d/coins.webp"
                  alt=""
                  width={300}
                  height={258}
                  loading="lazy"
                  decoding="async"
                />
                <b>{offer.price}</b>
                {/* «ابتداءً من» is never dropped: this is the smallest of the offer's planting classes. */}
                <span>
                  {[copy.perTree, copy.from].filter(Boolean).join(" · ")}
                </span>
              </p>
            ) : (
              <p className="of-price--pending">
                {offer.open ? copy.pricePending : ""}
              </p>
            )}
            {offer.status ? (
              <span className="of-tile__status-inline of-pill of-pill--status">
                {offer.status}
              </span>
            ) : null}
            <span aria-hidden="true" className="of-go">
              <Icon name="arrow" />
            </span>
          </div>
        </div>
      </Link>
    </li>
  );
}
