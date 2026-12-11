import { Icon, type IconName } from "@/components/site/icon";

/**
 * The four tiles under the hero card on a phone (owner, 2026-09-21, from an AgriZed app mock-up): the trees,
 * the people, the land and the reach.
 *
 * THE MOCK-UP'S FIGURES ARE NOT OURS AND ARE NOT USED. It reads «+317,800 زيتونة», «+12,450 مستثمر»,
 * «+18,250 هكتار». The real ones, read from the database at render time, are 8,600 trees across the published
 * offers, 20 people, 28 hectares. Only «24 ولاية» was already true. A mock-up invents numbers to show a shape,
 * which is what a mock-up is for; a page that prints them is telling a visitor something untrue on the screen
 * where they decide whether this is real — and this product answers that question with «بلا وعود».
 *
 * So the shape is the mock-up's and every figure is the database's. A tile whose figure has no honest source is
 * not rendered at all rather than shown as a zero, because «0 مستثمر» and «we do not count that» are different
 * statements and only one of them is true.
 */
export type AppStat = {
  /** What it counts, e.g. «زيتونة», worded by the page for the figure it stands under. */
  label: string;
  /** The figure itself, or null when nothing honest answers it — the tile is then dropped. */
  value: number | null;
  /** The same figure as the page's language writes it («1,234», «1 234»), formatted by the page. */
  figure: string;
  /** «+» before the figure, for a count that keeps growing. Never on a fixed one like the governorates. */
  growing?: boolean;
  icon: "tree" | "people" | "land" | "place";
};

const ICONS: Record<AppStat["icon"], IconName> = { tree: "tree", people: "people", land: "area", place: "pin" };

export function AppStats({ stats }: { stats: readonly AppStat[] }) {
  const shown = stats.filter((stat) => stat.value !== null);
  if (shown.length === 0) return null;

  return (
    /* ONE ROW, NOT A 2×2 (owner, 2026-09-21). Four figures stacked two-by-two took a third of the first
       screen to say four short things, and pushed everything real below the fold. Four columns on one line
       is 24px of figure at 375px — measured, it fits — and the whole set is read in a glance instead of a
       scan. The tiles keep their card ground so they still read as facts and not as a caption. */
    <section className="grid grid-cols-4 gap-1.5 px-4 pt-cozy md:hidden">
      {shown.map((stat, index) => (
        <div
          key={stat.label}
          /* Each tile arrives a beat after the one before it, so the row assembles instead of appearing.
             `.rise` carries its own reduced-motion rule — see globals.css. */
          className="card rise flex flex-col items-center gap-0.5 px-1 py-3 text-center"
          style={{ animationDelay: `${index * 90}ms` }}
        >
          <Icon name={ICONS[stat.icon]} className="float size-5 text-forest" />
          <p className="font-display text-[1.375rem] font-bold leading-none text-forest tabular-nums">
            {stat.growing ? "+" : ""}
            {stat.figure}
          </p>
          <p className="text-[0.6875rem] leading-tight text-muted">{stat.label}</p>
        </div>
      ))}
    </section>
  );
}
