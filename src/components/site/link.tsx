"use client";

import NextLink from "next/link";
import type { ComponentProps } from "react";

import { useLocale } from "@/lib/i18n/client";
import { localePath } from "@/lib/i18n/locales";

/**
 * next/link that stays in the visitor's language: `href="/projects"` is «/fr/projects» on the French site.
 * The public site imports this one instead of next/link, so a link written in Arabic-site terms needs no
 * thought about languages. Absolute URLs, `tel:`, `#anchors` and the Back Office pass through untouched.
 *
 * THE SCREENS FETCHED WHOLE BEFORE THE TAP (owner, 2026-12-11: «make sure routing is super fast»). A page
 * rendered on request is not prefetched at all by default — the docs' own table: «Dynamic page: prefetched —
 * No» (node_modules/next/dist/docs/01-app/02-guides/prefetching.md) — so the tap on «ابدأ الآن», the button
 * the whole site points at, was always answered by a round trip to the server. `prefetch={true}` fetches the
 * route in full as soon as its link is on screen, and the tap then opens it from memory.
 *
 * WHY ONLY THESE. A whole-page prefetch is kept for five minutes (next.config.ts, staleTimes.static). The
 * calculator and the landowner's form are texts and choices from the settings: five minutes old is the same
 * page. The offers are not on this list on purpose — they show how many trees are left, and PRJ-02 wants
 * that number read fresh. Only the bare address is matched: `/start?for=…` is a different page per answer,
 * and the home page carries a dozen of those links.
 */
const WHOLE = new Set(["/start", "/land"]);

export default function Link({ href, prefetch, ...props }: ComponentProps<typeof NextLink>) {
  const locale = useLocale();
  const localized =
    typeof href === "string"
      ? localePath(locale, href)
      : { ...href, pathname: href.pathname ? localePath(locale, href.pathname) : href.pathname };
  const ahead = prefetch === undefined && typeof href === "string" && WHOLE.has(href) ? true : prefetch;
  return <NextLink href={localized} prefetch={ahead} {...props} />;
}
