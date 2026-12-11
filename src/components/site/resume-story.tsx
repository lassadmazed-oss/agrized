"use client";

import { useEffect, useId, useState, type ReactNode } from "react";

import { Icon } from "@/components/site/icon";
import Link from "@/components/site/link";
import { formatMessage } from "@/lib/i18n/message";
import { useLocale } from "@/lib/i18n/client";
import type { Locale } from "@/lib/i18n/locales";

import styles from "./resume-story.module.css";

/**
 * Where /start keeps the visitor's unfinished simulation (0166): the query that rebuilds it, the tree's name and
 * when. In this browser only — no account, no tracker — and dropped once the request is sent.
 */
export const STORY_STORAGE_KEY = "agrized:story";

export type SavedStory = { query: string; name: string | null; at: number };

/** Keeps the simulation as it stands now; the moment is stamped here, so callers stay pure. */
export function saveStory(story: Omit<SavedStory, "at">): void {
  try {
    localStorage.setItem(STORY_STORAGE_KEY, JSON.stringify({ ...story, at: Date.now() }));
  } catch {
    // Storage refused (private mode): the reminder simply never shows.
  }
}

export function forgetStory(): void {
  try {
    localStorage.removeItem(STORY_STORAGE_KEY);
  } catch {
    // Nothing to forget.
  }
}

function readStory(days: number): SavedStory | null {
  try {
    const raw = localStorage.getItem(STORY_STORAGE_KEY);
    if (!raw) return null;
    const value = JSON.parse(raw) as Partial<SavedStory>;
    if (typeof value.query !== "string" || !value.query || typeof value.at !== "number") return null;
    if (Date.now() - value.at > days * 24 * 60 * 60 * 1000) return null;
    return { query: value.query, name: typeof value.name === "string" ? value.name : null, at: value.at };
  } catch {
    return null;
  }
}

/**
 * The sentence with the tree's name set as a tag. The owner's text carries the name in quotation marks
 * («زيتونتك «{name}» مازالت تستنّى»); the tag replaces them. A mark no text contains stands in for the name
 * while the sentence is formatted, so the words around it come from the settings exactly as written.
 */
function titleWithName(locale: Locale, template: string, name: string, tag: string): ReactNode {
  const MARK = "⁣";
  const parts = formatMessage(locale, template, { name: MARK }).split(MARK);
  if (parts.length !== 2) return formatMessage(locale, template, { name });
  const [before, after] = parts;
  const open = /[«"“]\s*$/.exec(before);
  const close = /^\s*[»"”]/.exec(after);
  return (
    <>
      {open && close ? before.slice(0, open.index) : before}
      <span className={tag}>{name}</span>
      {open && close ? after.slice(close[0].length) : after}
    </>
  );
}

/**
 * «زيتونتك مازالت تستنّى» (owner, 2026-11-17, idea 4): a visitor who started the calculator and left finds, on
 * the home page and on a story page, a card that brings them back to exactly where they were — with the name
 * they gave the tree, when they gave one. It is the site reminding its own visitor, from their own browser; it
 * shows nothing to anyone else and asks nothing of them. «موش توّا» puts it away for good. Its look is in
 * resume-story.module.css (redrawn 2026-12-11).
 */
export function ResumeStory({
  copy,
}: {
  copy: { title: string; named: string; line: string; cta: string; dismiss: string; days: number };
}) {
  const locale = useLocale();
  const headingId = useId();
  const [story, setStory] = useState<SavedStory | null>(null);

  // Read after the first paint: the server never knows what this browser kept.
  useEffect(() => {
    if (copy.days <= 0) return;
    const saved = readStory(copy.days);
    const timer = setTimeout(() => setStory(saved), 0);
    return () => clearTimeout(timer);
  }, [copy.days]);

  if (!story) return null;
  const title = story.name ? titleWithName(locale, copy.named, story.name, styles.name) : copy.title;

  return (
    <section className={styles.card} aria-labelledby={headingId}>
      <span className={styles.art} aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icons3d/tree.webp" alt="" width={295} height={300} decoding="async" />
      </span>
      <div className={styles.text}>
        <p id={headingId} className={`${styles.title} font-display`}>
          {title}
        </p>
        {copy.line ? <p className={styles.line}>{copy.line}</p> : null}
      </div>
      <div className={styles.actions}>
        <Link href={`/start?${story.query}`} className={`btn btn-primary ${styles.go}`}>
          {copy.cta}
          <Icon name="arrow" className="size-5 ltr:-scale-x-100" />
        </Link>
        <button
          type="button"
          onClick={() => {
            forgetStory();
            setStory(null);
          }}
          className={styles.later}
        >
          {copy.dismiss}
        </button>
      </div>
    </section>
  );
}
