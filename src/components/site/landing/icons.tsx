/**
 * The landing module's glyphs, and nothing else.
 *
 * They were written inside `hero.tsx`, whose own comment asked for this file the moment someone was
 * allowed to make one. The hero stage forced the issue: it is a client component, and importing a glyph
 * out of `hero.tsx` dragged `@/lib/config` — and with it `next/headers` — into the browser bundle, which
 * is a build error, not a weight problem. Glyphs have no business knowing about settings, so they live
 * here, server and client alike import them, and `hero.tsx` re-exports them so nothing else had to move.
 */

export type LandingIconName =
  | "leaf"
  | "chart"
  | "people"
  | "hand"
  | "tree"
  | "pin"
  | "globe"
  | "gear"
  | "document"
  | "calculator"
  | "map"
  | "arrow";

/** The icon codes the Back Office already writes in `start.values`, and anything unknown, land on a leaf. */
export function landingIconName(code: unknown): LandingIconName {
  const known: LandingIconName[] = [
    "leaf",
    "chart",
    "people",
    "hand",
    "tree",
    "pin",
    "globe",
    "gear",
    "document",
    "calculator",
    "map",
    "arrow",
  ];
  return typeof code === "string" && (known as string[]).includes(code) ? (code as LandingIconName) : "leaf";
}

type IconProps = { name: LandingIconName; className?: string };

/**
 * One decorative glyph. Always `aria-hidden`: every icon on this page sits beside the words that carry
 * its meaning, so a reader who cannot see it has lost nothing.
 *
 * The promise glyphs are drawn FILLED and the rest OUTLINED, which is how the reference tells the two
 * families apart — the promises card is the one solid, close-up object in the picture.
 */
export function LandingIcon({ name, className = "size-5" }: IconProps) {
  const common = { viewBox: "0 0 24 24", className, "aria-hidden": true as const, focusable: "false" as const };
  const outline = { ...common, fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

  switch (name) {
    case "chart":
      return (
        <svg {...common} fill="currentColor">
          <rect x="3.5" y="13" width="4" height="7.5" rx="1.2" />
          <rect x="10" y="8.5" width="4" height="12" rx="1.2" />
          <rect x="16.5" y="4" width="4" height="16.5" rx="1.2" />
        </svg>
      );
    case "people":
      return (
        <svg {...common} fill="currentColor">
          <circle cx="8.8" cy="8.2" r="3.1" />
          <circle cx="16.8" cy="9.4" r="2.4" />
          <path d="M2.6 19.4a6.2 6.2 0 0 1 12.4 0v1.2H2.6v-1.2Z" />
          <path d="M15.6 14.4a5.6 5.6 0 0 1 5.8 5.3v.9h-4.2v-1.2c0-1.8-.6-3.5-1.6-5Z" />
        </svg>
      );
    case "hand":
      return (
        <svg {...common} fill="currentColor">
          <circle cx="12" cy="6.2" r="3.2" />
          <path d="M3.4 12.6c0-1.1.9-2 2-2h2.3l3.3 3.2v7.1H8.4a5 5 0 0 1-5-5v-3.3Z" />
          <path d="M20.6 12.6c0-1.1-.9-2-2-2h-2.3L13 13.8v7.1h2.6a5 5 0 0 0 5-5v-3.3Z" />
        </svg>
      );
    case "tree":
      // The project's own olive mark (tree-card.tsx), drawn at a single size for a figure column.
      return (
        <svg {...outline}>
          <path d="M12 21v-6.5" />
          <path d="M12 16.5 9 14.5M12 14.5l3-2.2" />
          <circle cx="12" cy="8" r="4.4" />
          <circle cx="7.2" cy="11" r="2.7" />
          <circle cx="16.8" cy="11" r="2.4" />
        </svg>
      );
    case "pin":
      return (
        <svg {...common} fill="currentColor">
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M12 22c.35 0 7-6.4 7-11.2A7 7 0 1 0 5 10.8C5 15.6 11.65 22 12 22Zm0-8.6a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2Z"
          />
        </svg>
      );
    case "globe":
      return (
        <svg {...outline}>
          <circle cx="12" cy="12" r="8.6" />
          <path d="M3.4 12h17.2" />
          <path d="M12 3.4c2.2 2.3 3.4 5.3 3.4 8.6S14.2 18.3 12 20.6c-2.2-2.3-3.4-5.3-3.4-8.6S9.8 5.7 12 3.4Z" />
        </svg>
      );
    case "gear":
      return (
        <svg {...outline}>
          <circle cx="12" cy="12" r="3.1" />
          <path d="M12 2.8v2.6M12 18.6v2.6M21.2 12h-2.6M5.4 12H2.8M18.5 5.5l-1.8 1.8M7.3 16.7l-1.8 1.8M18.5 18.5l-1.8-1.8M7.3 7.3 5.5 5.5" />
        </svg>
      );
    case "document":
      return (
        <svg {...outline}>
          <path d="M13.5 2.9H7.4a1.6 1.6 0 0 0-1.6 1.6v15a1.6 1.6 0 0 0 1.6 1.6h9.2a1.6 1.6 0 0 0 1.6-1.6V7.6l-4.7-4.7Z" />
          <path d="M13.3 3v4.4h4.7" />
          <path d="M9 12.6h6M9 16h4.4" />
        </svg>
      );
    case "calculator":
      return (
        <svg {...outline}>
          <rect x="4.6" y="2.9" width="14.8" height="18.2" rx="2.4" />
          <path d="M8 6.8h8v3.1H8z" />
          <path d="M8.4 13.6h.02M12 13.6h.02M15.6 13.6h.02M8.4 17.2h.02M12 17.2h.02M15.6 17.2h.02" strokeWidth={2.2} />
        </svg>
      );
    case "map":
      // The land mark the two doors already use (home-paths.tsx): a folded map, not a pin.
      return (
        <svg {...outline}>
          <path d="M3.5 7.5 9.75 4.5l4.5 2.25L20.5 4v12.5l-6.25 2.75-4.5-2.25L3.5 20z" />
          <path d="M9.75 4.5v12.5M14.25 6.75v12.5" />
        </svg>
      );
    case "arrow":
      // Forward. On the Arabic site (`<html dir="rtl">`) forward is the physical left and an SVG path cannot
      // follow `direction` on its own — it is drawn pointing there, and turned on a left-to-right page.
      return (
        <svg {...outline} className={`${className} ltr:-scale-x-100`} strokeWidth={2.2}>
          <path d="M19.5 12H4.5" />
          <path d="M10.5 5.5 4 12l6.5 6.5" />
        </svg>
      );
    case "leaf":
    default:
      return (
        <svg {...common} fill="currentColor">
          <path d="M21 2.9c-8.6-.5-14.7 2-17.1 6.9-1.9 3.9-.5 8.4 3.1 10.2 3.7 1.9 8.3.2 10.7-3.9C20 12.5 21 8.2 21 2.9Z" opacity="0.92" />
          <path d="M3.6 21.4a.9.9 0 0 1-.5-1.6c2.8-2 5-4.7 6.7-8a.9.9 0 1 1 1.6.8c-1.8 3.6-4.2 6.5-7.3 8.7a.9.9 0 0 1-.5.1Z" />
        </svg>
      );
  }
}
