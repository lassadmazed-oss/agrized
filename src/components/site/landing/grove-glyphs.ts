/**
 * The grove sections' pictures, named by what they stand for (owner, 2026-12-11: «create the icons and the
 * images … deal with everything as images»). Every file is in public/grove/, cut from sheets generated
 * against his reference: flat forest-ink glyphs (`g-*`), the five «لمن الزيتونة؟» illustrations (`for-*`)
 * and the twelve service icons (`svc-*`).
 *
 * NOTHING HERE IS A WORD. The keys are the codes the owner's lists already carry — `key` in
 * site.journey_steps / site.journey_example, `code` in the lists tree_for and agrized_service, the tile
 * names of million_progress() — and the migrations forbid a translation from changing them. A row he adds
 * with a code no picture was drawn for gets the list's fallback, never a broken image.
 */
const glyph = (name: string) => `/grove/g-${name}.webp`;

/** site.journey_steps — «كيفاش تخدم AgriZed؟». */
const STEP: Record<string, string> = {
  "pick-offer": "tag",
  "pick-trees": "select",
  visit: "tree",
  confirm: "shield",
  contract: "doc",
  follow: "chart",
  oil: "bottle",
};

/** site.journey_example — one person, all the way through. */
const EXAMPLE: Record<string, string> = {
  offer: "tag",
  count: "tree",
  book: "calendar",
  visited: "pin",
  deposit: "wallet",
  contract: "pen",
  follow: "chart",
  harvest: "basket",
  oil: "bottle",
};

/** The counter's tiles (million_progress()). */
const TILE: Record<string, string> = {
  requested: "tree",
  reserved: "bookmark",
  contracted: "pen",
  planted: "sprout",
  participants: "people",
  projects: "doc",
};

export const stepGlyph = (key: string) => glyph(STEP[key] ?? "shield");
export const exampleGlyph = (key: string) => glyph(EXAMPLE[key] ?? "shield");
export const tileGlyph = (key: string) => glyph(TILE[key] ?? "tree");
export const groveGlyph = glyph;

const STORIES = new Set(["self", "child", "parent", "gift", "abroad"]);
/** The list `tree_for`: whose tree it is. An answer added later is drawn as the first one, a person. */
export const storyPicture = (code: string | null) => `/grove/for-${code && STORIES.has(code) ? code : "self"}.webp`;

const SERVICES = new Set([
  "plowing",
  "irrigation",
  "monitoring",
  "pruning",
  "guarding",
  "harvest",
  "transport",
  "pressing",
  "tree_follow_up",
  "production_reports",
  "fertilising",
  "treatment",
]);
/** The list `agrized_service`. A service added later is drawn as the tree it is done for. */
export const servicePicture = (code: string | null) =>
  `/grove/svc-${code && SERVICES.has(code) ? code : "tree_follow_up"}.webp`;
