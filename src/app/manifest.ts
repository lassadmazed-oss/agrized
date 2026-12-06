import type { MetadataRoute } from "next";

import { getPublicConfig, settingText } from "@/lib/config";

/**
 * /manifest.webmanifest — what a phone saves when «أضف إلى الشاشة الرئيسية» is tapped.
 *
 * THE NAME AND THE SENTENCE ARE THE OWNER'S, not the code's: they are the same `site.meta_*` settings the page
 * title and the share card already read, so renaming the site in the Back Office renames the installed app too.
 * The fallbacks are there for one reason only — a manifest must never fail to render, or the install prompt
 * disappears on a configuration outage.
 *
 * ARABIC AT THE ROOT. `lang: "ar"` and `dir: "rtl"` describe the app the way it opens: `/` is Arabic (the proxy
 * rewrites it to /ar), and that is the address `start_url` points at. The four other languages are the same
 * app, reached from inside it; a manifest describes one entry point, not five.
 *
 * `theme_color` matches the `themeColor` in the layout's viewport, so the status bar on an installed Android app
 * is the same green as the bar at the top of the site.
 */
export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const config = await getPublicConfig("ar").catch(() => null);
  const text = (key: string, fallback: string) =>
    (config ? settingText(config, key, fallback) : fallback) || fallback;

  return {
    name: text("site.meta_title", "AgriZed"),
    short_name: "AgriZed",
    description: text("site.meta_description", ""),
    lang: "ar",
    dir: "rtl",
    start_url: "/",
    scope: "/",
    display: "standalone",
    /*
     * NO `orientation`, AND THAT IS THE WHOLE FIX for «في التابلت يخرج كيما التيليفون وفمّا زوز جوانب كحل»
     * (owner, 2026-12-06).
     *
     * `orientation: "portrait"` was never a preference — it was a lock. Chrome bakes the value into the
     * installed app (a WebAPK) as `android:screenOrientation`, so Android was being told this app cannot be
     * shown sideways. Hold a tablet in landscape and the system obeys the only way it can: it pins the window
     * to a portrait shape in the middle, paints the two sides black, and — because a fixed-orientation window
     * cannot be resized — scales that surface up to fill the height. The scaling IS the «zoom»: the layout was
     * never bigger, it was a phone-sized picture stretched over a tablet screen.
     *
     * ABSENT IS BETTER THAN `"any"`, which maps to a sensor orientation and would spin the app for somebody
     * who has deliberately locked their screen. Left out, the installed app does what the site does in a
     * browser tab: follows the device and respects the rotation lock.
     *
     * The site needs no help filling the extra width — it is already responsive (the bottom tab bar is
     * `md:hidden`, the header's full nav arrives at `lg`), so a real tablet window lands on the wide layout
     * by itself.
     */
    // The cream the page actually is, so the splash does not flash a near-white and then settle on something
    // else half a second later (`--color-paper`, globals.css).
    background_color: "#f7f5ee",
    theme_color: "#1f4a2c",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      // Cropped to the launcher's own shape; its emblem sits inside the safe circle (scripts/brand-icons.mjs).
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
