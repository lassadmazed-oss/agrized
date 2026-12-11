import { Alexandria, IBM_Plex_Sans_Arabic, Markazi_Text, Plus_Jakarta_Sans } from "next/font/google";

/**
 * FACES, NOT ROLES. Each call below loads one typeface and publishes it as `--face-…`. Which face plays which
 * part — body text (`--font-plex-arabic`), section titles (`--font-markazi`), the stage's headlines
 * (`--font-stage`) — is decided once, in globals.css («THE THREE ROLES»), by the page's language. Every
 * stylesheet keeps reading the three role names it always read; nothing but that block knows a face.
 *
 * It was one family across the five languages until 2026-12-11, on the reasoning that switching language
 * should change the words and not the look. The owner saw the Latin words that reasoning produced — a kufi's
 * Latin companion, wide and heavy — and refused them: «i dont like the fonts of the other languages, they
 * should have something different that looks good». So Arabic keeps its three faces, and French, German,
 * Italian and English have one of their own, further down.
 *
 * The Arabic faces, shared by the two root layouts (the site under `[lang]`, the Back Office under `admin`).
 * Their Latin subset still matters: it draws the digits and «AgriZed» on an Arabic page.
 *
 * WHAT IS PRELOADED, AND WHY SO LITTLE (owner, 2026-12-11: «super fast»). `subsets` does not choose what a
 * face CAN draw — every subset the family has is declared in the stylesheet either way, each with its
 * unicode-range, and the browser fetches one the moment a page sets a letter in it. `subsets` only chooses
 * what is PRELOADED: fetched at the top of every page, used or not. Until today that was twelve files,
 * 318 KB, on every first visit — measured on the French home page, which draws its whole text in ONE other
 * file and used none of the twelve. Now three are preloaded, the ones an Arabic first screen is actually set
 * in: Plex regular and bold, and Alexandria (the header and the stage's headline). Everything else arrives
 * when a text asks for it, which for a French, German, Italian or English page is never.
 *
 * WHY PLEX IS TWO CALLS. Preloading is all-or-nothing per call, and Plex is not a variable font: each weight
 * is a file of its own. Both calls declare the SAME family name, so the browser sees one family with four
 * weights, exactly as before; only the first call's two files are fetched ahead of need. The medium and the
 * semibold (a few labels, mostly below the first screen) come on demand.
 */
const plexArabicFirst = IBM_Plex_Sans_Arabic({
  variable: "--face-plex-arabic",
  subsets: ["arabic"],
  weight: ["400", "700"],
  display: "swap",
});

const plexArabicRest = IBM_Plex_Sans_Arabic({
  // Never read: the family is reached through `--face-plex-arabic`. The class is still put on <html>, so
  // that this call's @font-face rules are certain to be in the page's stylesheet.
  variable: "--face-plex-arabic-rest",
  weight: ["500", "600"],
  display: "swap",
  preload: false,
});

export const plexArabic = {
  ...plexArabicFirst,
  variable: `${plexArabicFirst.variable} ${plexArabicRest.variable}`,
};

/**
 * NOT PRELOADED. On the home page Markazi draws seven letters (the wordmark's «Agri»); the 40 KB Arabic file
 * it used to preload was fetched by every visitor and drawn by none of them there.
 */
export const markazi = Markazi_Text({
  variable: "--face-markazi",
  display: "swap",
  preload: false,
});

/**
 * The home stage's own face (owner, 2026-12-11): his reference sets the headline in a heavy geometric
 * kufi, which Plex — whose heaviest cut here is 700 — cannot be. Alexandria is a variable family with
 * Arabic and Latin, so the stage keeps one face across the five languages too. Only the public site
 * loads it, and only `.hs` (globals.css) uses it.
 */
export const alexandria = Alexandria({
  variable: "--face-alexandria",
  // The Arabic file only: its Latin one draws «AR» in the header and little else, and comes when asked for.
  subsets: ["arabic"],
  display: "swap",
});

/**
 * THE LATIN FACE (owner, 2026-12-11) — what French, German, Italian and English are set in, and what the
 * language names of the menu are set in on an Arabic page (which is where he saw the old ones).
 *
 * ONE family for the three roles: Plus Jakarta Sans is the body text, the section titles and, at 800, the
 * stage's headlines. It is a little narrower than Alexandria's Latin, which matters as much as how it looks:
 * a German label is half as long again as its Arabic one, and the wide face was what pushed them out of
 * their boxes.
 *
 * A SERIF FOR THE TITLES WAS TRIED AND TAKEN OUT the same evening (Fraunces, in the part Markazi plays in
 * Arabic). At the sizes the site sets its card titles in — 17px, bold — its text cut is heavy and a little
 * retro, beside a sans page title on the same screen; and it was a second 66 KB file. The owner asks for
 * modern, clean and light, and one face is all three. Do not add a second Latin family for the look of it.
 *
 * NOT PRELOADED, on purpose. A font called in a root layout is preloaded on every route it wraps
 * (node_modules/next/dist/docs/01-app/03-api-reference/02-components/font.md, «Preloading»), and the layout
 * cannot know the language at build time — so `preload: true` would make every Arabic visitor download a
 * face his page never draws. Without it the file is fetched only by a page that sets text in it; the price
 * is a first paint in the fallback, which next/font size-adjusts so nothing moves when the face lands.
 */
export const latinSans = Plus_Jakarta_Sans({
  variable: "--face-latin-sans",
  subsets: ["latin"],
  display: "swap",
  preload: false,
});
