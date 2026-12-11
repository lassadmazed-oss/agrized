/* eslint-disable @next/next/no-img-element -- the stand-in picture is a bundled WebP at the frame's own size; a real cover goes through next/image (RemotePhoto). */
import { ShowcaseOffers, type ShowcaseOffer } from "@/components/site/landing/showcase-offers";
import { ShowcaseVoices, type ShowcaseVoice } from "@/components/site/landing/showcase-voices";
import { getOfferStocks, offerTreePrice, stockCounted } from "@/components/site/offers";
import { RemotePhoto } from "@/components/site/site-photo";
import { formatFor, settingJson, t, type PublicConfig } from "@/lib/config";
import { projectHref } from "@/lib/public-hrefs";
import type { PublicProject } from "@/lib/public-projects";

/**
 * The home page's showcase bands, filled from the site's own data.
 *
 * showcase-offers.tsx and showcase-voices.tsx draw what they are handed and decide nothing; the measuring
 * page hands them the reference's sample. THIS file is the other caller — the real one: it turns the live
 * catalogue into cards and the owner's settings into words, so the home page itself adds two lines and
 * makes no decision about money, stock or units.
 *
 * WHAT A REAL CARD SAYS, AGAINST THE DRAWING'S THREE FIGURES:
 *   · the price is the smallest price of one tree, shown only while prices are public (offerTreePrice);
 *   · where the drawing prints «عائد سنوي ≈ 16%», the card prints the trees still AVAILABLE — counted over
 *     rows of public.trees (0054), or the declared number of trees when the stock is not counted yet. No
 *     offer carries a yield, and this page does not make one up;
 *   · the figure under the small tree is the offer's area, in the site's own unit.
 */

/** Twelve cards is four screenfuls of three — the four dots of the drawing. The catalogue is one tap away. */
const MOST = 12;

/** The pictures generated to the drawing, for an offer whose own cover has not been uploaded yet. */
const STAND_INS = ["offer-1", "offer-2", "offer-3"] as const;

const railLabels = (config: PublicConfig) => ({
  previous: t(config, "home.rail_prev"),
  next: t(config, "home.rail_next"),
  // {step} and {total} are filled by the rail, per dot, in the browser — so they are handed over as written.
  dot: t(config, "home.rail_dot", { step: "{step}", total: "{total}" }),
});

export async function HomeShowcaseOffers({
  config,
  offers,
  pricingOpen,
}: {
  config: PublicConfig;
  /** The live offers, in the catalogue's order. An empty list draws nothing. */
  offers: readonly PublicProject[];
  pricingOpen: boolean;
}) {
  const shown = offers.slice(0, MOST);
  if (shown.length === 0) return null;

  const fmt = formatFor(config);
  // The same cached anon read the catalogue makes, one row per offer.
  const stockOf = await getOfferStocks(shown.map((offer) => offer.id), "anon");
  const placeOf = (governorateId: number) => config.governorates.find((g) => g.id === governorateId)?.name ?? "";

  const cards: ShowcaseOffer[] = shown.map((offer, index) => {
    const price = offerTreePrice(offer, pricingOpen);
    const stock = stockOf.get(offer.id);
    // An offer whose trees are not numbered yet has an UNKNOWN stock, not an empty one (0054).
    const free = stockCounted(stock) ? stock.available : null;

    return {
      key: offer.id,
      href: projectHref(offer.code),
      photo: offer.cover_url ? (
        <RemotePhoto
          url={offer.cover_url}
          alt={offer.cover_alt_ar}
          seed={offer.id}
          // Three to a row inside a row that is 85% of the screen; two on a tablet; most of the screen on a phone.
          sizes="(min-width: 1024px) 28vw, (min-width: 640px) 44vw, 82vw"
          className="size-full"
        />
      ) : (
        <img src={`/landing/showcase/${STAND_INS[index % STAND_INS.length]}.webp`} alt="" width={1200} height={606} loading="lazy" decoding="async" draggable={false} />
      ),
      place: placeOf(offer.governorate_id),
      name: offer.name,
      kind:
        offer.tree_age_years !== null && offer.tree_age_years > 0
          ? t(config, "home.offers_kind_aged", { count: offer.tree_age_years })
          : t(config, "home.offers_kind"),
      price: price === null ? null : { amount: fmt.formatMillimes(price), note: t(config, "home.offers_price_note") },
      count:
        free !== null
          ? { figure: fmt.formatCount(free), label: t(config, "home.offers_fact_available") }
          : offer.tree_count !== null
            ? { figure: fmt.formatCount(offer.tree_count), label: t(config, "home.offers_fact_trees") }
            : null,
      extent: offer.total_area_m2 !== null ? fmt.formatArea(Number(offer.total_area_m2)) : null,
    };
  });

  return (
    <ShowcaseOffers
      badge={t(config, "home.offers_badge")}
      title={t(config, "home.offers_title")}
      lead={t(config, "home.offers_subtitle")}
      cta={t(config, "home.offers_cta")}
      labels={railLabels(config)}
      offers={cards}
    />
  );
}

/** One row of `home.voices_items` as the owner typed it — every field optional until proven otherwise. */
type VoiceRow = { key?: string; name?: string; role?: string; text?: string; stars?: number; photo?: string };

export function HomeShowcaseVoices({ config }: { config: PublicConfig }) {
  // Seeded empty (0185) and drawn only once the owner has written a client's own words: see showcase-voices.tsx.
  const voices: ShowcaseVoice[] = settingJson<VoiceRow[]>(config, "home.voices_items", [])
    .filter((row) => row && typeof row.name === "string" && typeof row.text === "string" && row.name.trim() && row.text.trim())
    .map((row, index) => ({
      key: row.key || `voice-${index}`,
      name: String(row.name).trim(),
      role: typeof row.role === "string" ? row.role.trim() : "",
      text: String(row.text).trim(),
      stars: typeof row.stars === "number" ? row.stars : 5,
      photo: typeof row.photo === "string" ? row.photo.trim() : "",
    }));
  if (voices.length === 0) return null;

  return (
    <ShowcaseVoices
      badge={t(config, "home.voices_badge")}
      title={t(config, "home.voices_title")}
      starsLabel={(stars) => t(config, "home.voices_stars", { count: stars })}
      labels={railLabels(config)}
      voices={voices}
    />
  );
}
