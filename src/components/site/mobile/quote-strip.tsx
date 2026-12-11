/**
 * The strip that slides above the hero (owner, 2026-09-22: «another banner on top … nice quotes about
 * investment or Tunisian quotes, something clean, sliding infinitely»).
 *
 * WHY THESE ARE DRAWN AND NOT PICTURES. The ask was for images with the quotes written on them, sized so they
 * are not cropped. A quote card is type on a ground: made as a raster it has exactly one size, goes soft on a
 * dense screen, crops the moment the frame's ratio changes, cannot be translated, and has to be re-exported
 * to fix a comma. Drawn in the page it is sharp at every density, cannot crop because it has no fixed ratio,
 * and the words come from `site.quotes` in the Back Office — the owner rewrites a line without anyone opening
 * a design tool. The grounds below carry the site's own palette.
 *
 * A CARD IS THE SENTENCE AND NOTHING ELSE (owner, 2026-12-11, of the olive-branch mark in the corner and the
 * «— AgriZed» under each line: «remove this … and make a better padding and margin for the text»). The mark
 * sat under the last words and the by-line signed the site's own strip with the site's own name. Both are
 * gone; the line now stands in the middle of its card with room on every side, and a card grows with its
 * sentence instead of holding it to a fixed height. `by` stays in the row — it is the owner's data, and a
 * later design may want it back — but nothing prints it.
 *
 * It loops with the same .marquee primitive as everything else here: the list is rendered twice and the track
 * travels exactly -50%, so the seam lands on an identical copy and nothing counts anything. The second copy
 * is aria-hidden — it is the same sentences, and a reader told them twice is being told wrong.
 */

export type Quote = {
  /** The line itself. An item without one is dropped by the caller. */
  ar: string;
  /** Who said it — «مثل عربي», «AgriZed». Kept in the row, not printed (see above). */
  by?: string;
};

/** Four grounds, cycled. Enough that no two neighbours match, few enough that the strip stays one family. */
const GROUNDS = [
  { bg: "bg-forest-700", text: "text-paper" },
  { bg: "bg-gold-soft", text: "text-forest" },
  { bg: "bg-leaf-soft", text: "text-forest" },
  { bg: "bg-forest", text: "text-paper" },
] as const;

function Card({ quote, index, echo }: { quote: Quote; index: number; echo?: boolean }) {
  const ground = GROUNDS[index % GROUNDS.length];
  return (
    <figure
      aria-hidden={echo || undefined}
      className={`flex min-h-[5.5rem] w-[17.5rem] flex-none items-center justify-center rounded-[1.35rem] px-6 py-5 ${ground.bg}`}
    >
      <blockquote
        className={`text-balance text-center font-display text-[0.95rem] font-bold leading-[1.75] ${ground.text}`}
      >
        {quote.ar}
      </blockquote>
    </figure>
  );
}

export function QuoteStrip({ quotes }: { quotes: readonly Quote[] }) {
  const shown = quotes.filter((quote) => quote.ar?.trim());
  // One card cannot slide anywhere, and an empty setting means the owner turned the strip off.
  if (shown.length < 2) return null;

  return (
    <div
      className="marquee -mx-4 mt-1 mb-4"
      style={{ ["--marquee-duration" as string]: "40s", ["--marquee-gap" as string]: "0.75rem" }}
    >
      {/* Both copies are flat siblings of the track: a wrapper around the second one, or a gap on the
          track itself, makes half the track stop being exactly one copy — see the note on .marquee-track. */}
      <div className="marquee-track">
        {shown.map((quote, index) => (
          <Card key={`${quote.ar}-${index}`} quote={quote} index={index} />
        ))}
        {shown.map((quote, index) => (
          <Card key={`echo-${quote.ar}-${index}`} quote={quote} index={index} echo />
        ))}
      </div>
    </div>
  );
}
