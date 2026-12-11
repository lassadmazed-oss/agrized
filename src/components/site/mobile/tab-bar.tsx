"use client";

import { usePathname } from "next/navigation";

import type { CSSProperties } from "react";

import Link from "@/components/site/link";
import { splitLocale } from "@/lib/i18n/locales";

import s from "./tab-bar.module.css";

/**
 * The bottom bar on a phone (owner, 2026-09-21, from two AgriZed app mock-ups — the home screen and the offers
 * list). It replaces StickyCta: a fixed call to action and a tab bar cannot both own the bottom of a phone
 * screen, and of the two, the one that says where you are and where else you can go is worth more than the one
 * that repeats a button already on the page.
 *
 * WHICH TABS EXIST, AND WHY THIS IS NOT THE MOCK-UP'S LIST. The mock-ups disagree with each other — one draws
 * five tabs (حسابي · المشاريع · محاكاة · محتوانا · الرئيسية), another four — and «محتوانا» is not a route at
 * all. A tab that opens nothing is worse than a tab that is missing: the reader taps it, and learns the app is
 * a picture of an app. So the bar carries only what resolves.
 *
 * WHICH ONES THOSE ARE IS NOT DECIDED HERE. This component draws the tabs it is handed; the layout decides,
 * because it is the thing that already knows the flags. Read ../../app/(public)/layout.tsx for the rule: a tab
 * exists while its module does. «أرضك» appears with the landowner intake, «حسابي» with زيتونتي — that screen
 * was built on 2026-09-21 and is real, but no buyer can sign in yet, so today its tab reaches a staff member
 * previewing the module and nobody else.
 *
 * THE BAR IS FLAT (owner, 2026-09-22). The simulator used to be drawn as a tile lifted above the bar. With
 * every module open that is a five-tab bar with a centred action; with the modules that are actually open it
 * is a three-tab bar whose middle tab floats for no reason anyone can see, overlapping the page above it. A
 * bar whose shape depends on how many flags happen to be on is a bar that looks broken half the time, so
 * every tab is drawn the same way and the current one is marked by ground, not by height.
 *
 * THAT GROUND IS A PILL BEHIND THE PICTURE (2026-12-11, with the new pictures — see below and
 * tab-bar.module.css): the picture fills in and takes a detail in gold, the word goes bold. The bar's own
 * height did not change (`--tabbar-h`), so nothing that sits above it moved.
 */

export type Tab = {
  href: string;
  label: string;
  icon: "home" | "offers" | "calculator" | "land" | "account";
};

/**
 * THE TABS' PICTURES (owner, 2026-12-11: «change the icons of the bottom bar, something much better»).
 *
 * The bar has its own five, made for it with ChatGPT as one sheet and cut into public/tabs/: for each tab an
 * outline (`home.webp`) and a filled one in forest with a detail in gold (`home-on.webp`). The outline is a
 * mask and takes the bar's muted ink; the filled one is drawn only for the tab one is on. The file names ARE
 * the `icon` names above, so a sixth tab needs its two files before it needs anything here.
 *
 * «عروضنا» is an olive tree now, not four squares: what is on offer is trees, and a grid says «menu».
 *
 * They are not in components/site/icon.tsx on purpose: those are one-ink glyphs for text, these are a pair
 * with two states that only this bar draws.
 */
const outline = (icon: Tab["icon"]) => `/tabs/${icon}.webp`;
const filled = (icon: Tab["icon"]) => `/tabs/${icon}-on.webp`;

/**
 * Only the lit tab's filled picture is on the page (the other four would be 25 KB nobody is looking at). A
 * finger landing on another tab fetches that one's before the page has changed, so it is there on arrival.
 */
function warm(icon: Tab["icon"]) {
  new Image().src = filled(icon);
}

/** A tab owns the page it points at and everything under it, so /projects/OFF-X keeps «عروضنا» lit. */
function isCurrent(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function TabBar({ tabs, label }: { tabs: readonly Tab[]; /** The bar's accessible name. */ label: string }) {
  // The tab's own path is the Arabic-site one («/projects»); the address may carry a language («/fr/projects»).
  const pathname = splitLocale(usePathname() ?? "/").path;
  if (tabs.length === 0) return null;

  return (
    <>
      {/* Room for the bar, so it never covers the end of the footer. Sized with it, and it keeps the
          data-sticky-cta hook the confirmation screens already use to hide the bottom furniture. */}
      <div aria-hidden="true" data-sticky-cta="" className="h-[var(--tabbar-h)] md:hidden" />

      <nav
        aria-label={label}
        data-sticky-cta=""
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1.5 shadow-[0_-6px_18px_-12px_rgb(27_42_31_/_0.35)] md:hidden"
      >
        <ul className="mx-auto flex max-w-lg items-stretch">
          {tabs.map((tab) => {
            const current = isCurrent(pathname, tab.href);

            return (
              <li key={tab.href} className="flex-1">
                <Link
                  href={tab.href}
                  aria-current={current ? "page" : undefined}
                  className={s.tab}
                  onPointerDown={current ? undefined : () => warm(tab.icon)}
                >
                  <span className={s.mark} aria-hidden="true">
                    {current ? (
                      // eslint-disable-next-line @next/next/no-img-element -- a 6 KB local picture, already sized
                      <img className={s.fill} src={filled(tab.icon)} alt="" width={26} height={26} />
                    ) : (
                      <span className={s.line} style={{ "--pic": `url(${outline(tab.icon)})` } as CSSProperties} />
                    )}
                  </span>
                  <span className={s.label}>{tab.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
