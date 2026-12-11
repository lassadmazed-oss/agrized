"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { Icon } from "@/components/site/icon";
import Link from "@/components/site/link";
import { useLocale } from "@/lib/i18n/client";
import type { SiteNotice } from "@/lib/site-notices";

import { isRead, loadNotices, markNotices, useNotices } from "./notices-store";

import "@/app/popups.css";

/**
 * «إشعارات الموقع» (0174, owner 2026-11-18: «notifications يخرجولو وقت اللي يحل الانترفاس نتاع السيت»).
 *
 * Two pieces over one shared list (notices-store.ts), fetched after the page has loaded so every page keeps its
 * cache and only /api/notices is personal:
 *   · the bell in the site header, from md up;
 *   · on a phone — where most screens carry their own top bar and the site header steps aside — a small bell
 *     above the tab bar, drawn only while there is something to read.
 * Nothing is pushed anywhere: the visitor sees what waits for them when they come of their own accord.
 *
 * NOTHING POPS UP (owner, 2026-12-11: «remove any of these popups, we have only notification to do this»).
 * There was a third piece — a card that arrived at the top of the screen once a visit for a notice marked
 * «pop» — and it is gone: it landed on whatever the visitor was doing (the sign-in, most visibly). A notice
 * now says it is there with the gold count on the bell, and is read when the bell is opened.
 *
 * THE HEADER'S PANEL IS DRAWN ON <body>, NOT UNDER ITS BELL (owner, 2026-12-11: «the popup dont work»). It used
 * to hang from the bell as an absolute box — inside the site bar, which clips its overflow to keep its rounded
 * shape, so the panel opened and all but its first few pixels were cut off. The language and share menus never
 * had the problem because they are portals (choice-panel.tsx says why, in the same words); this one now does
 * the same: a fixed box on <body>, placed from where the bell is on screen and kept under it while it is open. Do not move it back inside the bar, and do not «fix» it by letting the bar overflow — the bar
 * is glass now (backdrop-filter), which also makes it the containing block of anything fixed inside it.
 */

export type NoticeBellCopy = { title: string; open: string; empty: string; close: string; dismiss: string; fresh: string };

/** Where the header's panel hangs: just under the bell, its end edge on the bell's own. Window coordinates. */
type Anchor = { top: number; inlineEnd: number };

function anchorUnder(bell: HTMLElement): Anchor {
  const rect = bell.getBoundingClientRect();
  const rtl = document.documentElement.dir === "rtl";
  // clientWidth, not innerWidth: the latter counts the scrollbar and would push the panel off the bell's edge.
  return { top: rect.bottom + 8, inlineEnd: rtl ? rect.left : document.documentElement.clientWidth - rect.right };
}

export function NoticeBell({ copy, placement }: { copy: NoticeBellCopy; placement: "header" | "floating" }) {
  const locale = useLocale();
  const { notices } = useNotices();
  const [open, setOpen] = useState(false);
  const [anchor, setAnchor] = useState<Anchor | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => loadNotices(locale), [locale]);

  // Close on Escape and on a click outside the bell and its panel — the header's panel is not inside the
  // bell's box any more (see the note above), so both are asked.
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    const onClick = (event: MouseEvent) => {
      const target = event.target as Node;
      if (box.current?.contains(target) || panel.current?.contains(target)) return;
      setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open]);

  // The header's panel is pinned to the window; its bell is not. The bar tightens as the page scrolls (and
  // eases there over a few frames), and re-lays itself out when the window is resized — a scroll or resize
  // listener reads the bell mid-move and leaves the panel a few pixels off. So for as long as the panel is
  // open the bell is asked where it is once a frame, and the panel moves only when the answer changed.
  useEffect(() => {
    if (!open || placement !== "header") return;
    let frame = 0;
    const follow = () => {
      if (box.current) {
        const next = anchorUnder(box.current);
        setAnchor((now) =>
          now && Math.abs(now.top - next.top) < 0.5 && Math.abs(now.inlineEnd - next.inlineEnd) < 0.5 ? now : next,
        );
      }
      frame = requestAnimationFrame(follow);
    };
    frame = requestAnimationFrame(follow);
    return () => cancelAnimationFrame(frame);
  }, [open, placement]);

  const unread = notices.filter((notice) => !isRead(notice));
  // The phone's bell is a floating control: it earns its place only while there is something in it.
  if (placement === "floating" && notices.length === 0) return null;

  const toggle = () => {
    const next = !open;
    if (next && placement === "header" && box.current) setAnchor(anchorUnder(box.current));
    setOpen(next);
    if (next) markNotices(unread.map((notice) => notice.id), "read");
  };

  const floating = placement === "floating";

  // The list, in the popups' shell (popups.css): the bell's own picture and name at its head, one paper
  // card per notice, and a picture rather than a bare sentence when there is nothing to read.
  const list = (
    <>
      <div className="pp-head">
        <span className="pp-head__pic">
          {/* eslint-disable-next-line @next/next/no-img-element -- a small local picture, already sized */}
          <img src="/icons/i-bell.webp" alt="" />
        </span>
        <p className="pp-title">{copy.title}</p>
        <button type="button" onClick={() => setOpen(false)} aria-label={copy.close} title={copy.close} className="pp-close">
          <Icon name="close" />
        </button>
      </div>
      {notices.length === 0 ? (
        <div className="pp-empty">
          {/* eslint-disable-next-line @next/next/no-img-element -- a small local picture, already sized */}
          <img src="/icons/i-mailbox.webp" alt="" />
          <p>{copy.empty}</p>
        </div>
      ) : (
        <div className="pp-scroll">
          <ul>
            {notices.map((notice) => (
              <li key={notice.id}>
                <NoticeItem
                  notice={notice}
                  fresh={unread.some((item) => item.id === notice.id)}
                  copy={copy}
                  onDismiss={() => markNotices([notice.id], "dismiss")}
                  onFollow={() => setOpen(false)}
                />
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );

  return (
    <div
      ref={box}
      // A one-screen form (app/deck.css) hides the floating circles on a phone: they stand on its bar.
      data-floater={floating ? "" : undefined}
      className={
        floating
          ? // The assistant's leaf holds the end edge (assistant-bubble.tsx); the bell takes the start one, same height.
          "fixed bottom-[calc(var(--tabbar-h)+var(--floating-cta-h)+1rem)] start-3 z-40 md:hidden"
          : "relative hidden shrink-0 md:block"
      }
    >
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-label={unread.length > 0 ? `${copy.open} (${unread.length})` : copy.open}
        title={copy.open}
        className={
          floating
            ? "relative inline-flex size-12 items-center justify-center rounded-full border border-line bg-surface text-forest shadow-[var(--shadow-raise)]"
            : "relative inline-flex size-12 items-center justify-center rounded-[1.25rem] border border-line bg-surface text-forest transition-colors hover:border-forest/30 hover:bg-leaf-soft lg:size-14"
        }
      >
        <Icon name="bell" className="size-5 lg:size-6" />
        {unread.length > 0 ? (
          <span className="absolute -end-1 -top-1 grid min-w-5 place-items-center rounded-full bg-gold-bright px-1 text-[0.6875rem] font-bold leading-5 text-forest-700 ring-2 ring-surface">
            {unread.length > 9 ? "9+" : unread.length}
          </span>
        ) : null}
      </button>

      {open && floating ? (
        <div
          role="dialog"
          aria-label={copy.title}
          className="pp pp-notices pp-float inset-x-3 bottom-[calc(var(--tabbar-h)+var(--floating-cta-h)+4.75rem)]"
        >
          {list}
        </div>
      ) : null}
      {open && !floating && anchor
        ? createPortal(
            <div
              ref={panel}
              role="dialog"
              aria-label={copy.title}
              data-notice-panel=""
              style={{ top: anchor.top, insetInlineEnd: anchor.inlineEnd }}
              // `lang-pop`: the same short arrival as the language and share menus beside it (globals.css).
              // z 100: above everything the site floats, like those menus.
              // `overscroll-contain`: reaching the end of the list must not start scrolling the page under it.
              className="pp pp-notices"
            >
              {list}
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}

function NoticeItem({
  notice,
  fresh,
  copy,
  onDismiss,
  onFollow,
}: {
  notice: SiteNotice;
  fresh: boolean;
  copy: NoticeBellCopy;
  onDismiss: () => void;
  onFollow: () => void;
}) {
  return (
    <div className="flex gap-3 px-4 py-3">
      {notice.image ? (
        <div className="relative size-16 flex-none overflow-hidden rounded-xl bg-leaf-soft">
          <Image src={notice.image} alt="" fill sizes="4rem" className="object-cover" />
        </div>
      ) : null}
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 text-sm font-bold leading-6 text-forest">
          {fresh ? <span className="rounded-full bg-gold-soft px-2 text-[0.625rem] font-bold text-forest">{copy.fresh}</span> : null}
          <span className="min-w-0">{notice.title}</span>
        </p>
        {notice.body ? <p className="mt-0.5 text-caption leading-6 text-ink/80">{notice.body}</p> : null}
        <div className="mt-2 flex flex-wrap items-center gap-3">
          {notice.link && notice.cta ? (
            <Link href={notice.link} onClick={onFollow} className="btn btn-primary btn-sm">
              {notice.cta}
            </Link>
          ) : null}
          <button type="button" onClick={onDismiss} className="text-[0.75rem] text-muted underline-offset-4 hover:text-forest hover:underline">
            {copy.dismiss}
          </button>
        </div>
      </div>
    </div>
  );
}
