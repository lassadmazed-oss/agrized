"use client";

/* eslint-disable @next/next/no-img-element -- small local pictures from public/, already sized and compressed */

import "@/app/deck.css";

import { useLinkStatus } from "next/link";
import {
  useLayoutEffect,
  useRef,
  type CSSProperties,
  type FormHTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from "react";

import { Icon } from "@/components/site/icon";
import Link from "@/components/site/link";

/**
 * THE DECK: a form asked one slide at a time, each slide exactly one screen (app/deck.css tells the whole
 * story, and why). This file is its furniture — the stage, the grid the answers stand in, the way forward
 * and the bubble that points at what is missing. The calculator (/start) and the request form (/register)
 * bring their own questions; nothing here knows what is being asked.
 */

/** One line of «the project so far» on the picture side: a slide, its answer, and a way back to it. */
export type DeckThreadRow = {
  key: string;
  label: string;
  value?: string | null;
  state: "done" | "now" | "todo";
  onClick?: () => void;
};

type DeckStageProps = {
  /** Names the slide: change it and the slide is swapped with its entrance. */
  slideKey: string;
  /** Which side the slide comes from: 1 when walking forward, -1 when walking back. */
  direction: 1 | -1;
  step: number;
  total: number;
  /** «الخطوة 2 من 8», and the progress bar's spoken name. */
  stepText: string;
  progressLabel: string;
  /** The phone's own bar: what this screen is, and where its way out goes. */
  screenTitle: string;
  homeHref: string;
  homeLabel: string;
  /** The picture side (from 62rem): a badge, the object this slide is about, the thread, and a foot. */
  badge?: string | null;
  picture: string;
  thread?: DeckThreadRow[];
  threadLabel?: string;
  aside?: ReactNode;
  title: ReactNode;
  hint?: ReactNode;
  headingRef?: RefObject<HTMLHeadingElement | null>;
  /** The answers: the one elastic row of the stage. */
  children: ReactNode;
  /** One slim line above the bar, on a phone only. */
  tray?: ReactNode;
  back?: { label: string; onClick: () => void } | null;
  /** Small print beside the way forward (from 48rem). */
  note?: ReactNode;
  /** The way forward: a <DeckNext>. */
  next: ReactNode;
  /** Enter, anywhere in the slide that is not itself a button or a link. */
  onEnter?: () => void;
  /** Given, the slide side is a <form> with these attributes (the request form sends itself). */
  form?: FormHTMLAttributes<HTMLFormElement>;
  /** Drawn inside the slide side, outside the slide: hidden inputs, a honeypot. */
  extra?: ReactNode;
};

export function DeckStage({
  slideKey,
  direction,
  step,
  total,
  stepText,
  progressLabel,
  screenTitle,
  homeHref,
  homeLabel,
  badge,
  picture,
  thread,
  threadLabel,
  aside,
  title,
  hint,
  headingRef,
  children,
  tray,
  back,
  note,
  next,
  onEnter,
  form,
  extra,
}: DeckStageProps) {
  const root = useRef<HTMLDivElement>(null);
  useDeckTop(root);

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key !== "Enter" || event.defaultPrevented || !onEnter) return;
    const target = event.target as HTMLElement;
    // A button and a link have their own Enter; a textarea needs it for a new line.
    if (target.closest("button, a, textarea, select")) return;
    event.preventDefault();
    onEnter();
  };

  const inside = (
    <>
      <div className="dk-top">
        <Link href={homeHref} aria-label={homeLabel} className="dk-top__home">
          <Icon name="arrow" className="" />
        </Link>
        <span className="dk-top__title">{screenTitle}</span>
        <span className="dk-top__count">{stepText}</span>
        <span className="dk-top__count dk-top__count--short" aria-hidden="true">
          {step}/{total}
        </span>
        <div
          className="dk-rail"
          role="progressbar"
          aria-valuemin={1}
          aria-valuemax={total}
          aria-valuenow={step}
          aria-label={progressLabel}
        >
          {Array.from({ length: total }, (_, index) => (
            <i key={index} data-on={index < step ? "" : undefined} />
          ))}
        </div>
      </div>

      <div key={slideKey} className="dk-slide" data-dir={direction}>
        <div className="dk-head">
          <div className="dk-head__words">
            <h1 ref={headingRef} tabIndex={-1} className="dk-title">
              {title}
            </h1>
            {hint ? <p className="dk-hint">{hint}</p> : null}
          </div>
          {/* Lazy, and not drawn from 62rem (the picture side shows it large there): one fetch, never two. */}
          <img key={picture} className="dk-head__pic" src={picture} alt="" loading="lazy" decoding="async" />
        </div>
        <div className="dk-body">{children}</div>
      </div>

      {tray}

      <div className="dk-bar">
        {back ? (
          <button type="button" className="dk-back" onClick={back.onClick} aria-label={back.label}>
            <Icon name="arrow" className="" />
            <span>{back.label}</span>
          </button>
        ) : null}
        {note ? <p className="dk-note">{note}</p> : null}
        {next}
      </div>
      {extra}
    </>
  );

  return (
    <div ref={root} className="dk" data-deck="" data-phone-screen="">
      <div className="dk-panel">
        <aside className="dk-art">
          {badge ? <p className="dk-art__badge">{badge}</p> : null}
          <div className="dk-art__stage" aria-hidden="true">
            <span className="dk-art__halo" />
            {/* Lazy: on a phone this whole side is not drawn, and a lazy picture that is not drawn is not fetched. */}
            <img key={picture} className="dk-art__pic" src={picture} alt="" loading="lazy" decoding="async" />
          </div>
          {thread && thread.length > 0 ? (
            <ol className="dk-thread" aria-label={threadLabel}>
              {thread.map((row, index) => {
                const body = (
                  <>
                    <span className="dk-thread__dot" aria-hidden="true">
                      {row.state === "done" ? <Icon name="check" className="" /> : index + 1}
                    </span>
                    <span className="dk-thread__words">
                      <span className="dk-thread__name">{row.label}</span>
                      {row.value ? <span className="dk-thread__value">{row.value}</span> : null}
                    </span>
                  </>
                );
                return (
                  <li key={row.key}>
                    {row.onClick ? (
                      <button type="button" className="dk-thread__row" data-state={row.state} onClick={row.onClick}>
                        {body}
                      </button>
                    ) : (
                      <span className="dk-thread__row" data-state={row.state} aria-current={row.state === "now" ? "step" : undefined}>
                        {body}
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>
          ) : (
            <span style={{ flex: 1 }} />
          )}
          {aside}
        </aside>

        {form ? (
          <form {...form} className="dk-main" onKeyDown={onKeyDown}>
            {inside}
          </form>
        ) : (
          <div className="dk-main" onKeyDown={onKeyDown}>
            {inside}
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * How much of the window is left under whatever stands above the stage — the site's header, a preview
 * banner. Measured, not assumed: the header changes height with the screen and with the language.
 */
function useDeckTop(root: RefObject<HTMLDivElement | null>) {
  useLayoutEffect(() => {
    const element = root.current;
    if (!element) return;
    const measure = () => {
      const top = Math.max(0, Math.round(element.getBoundingClientRect().top + window.scrollY));
      element.style.setProperty("--dk-top", `${top}px`);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(document.body);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [root]);
}

/**
 * The stage while its page is on its way (a route's loading file): the same card in the same place, pale
 * bars where the words will be — so the press that leads here is answered at once and nothing jumps when
 * the real slide lands. It reads nothing.
 */
export function DeckSkeleton() {
  const root = useRef<HTMLDivElement>(null);
  useDeckTop(root);
  return (
    <div ref={root} className="dk" data-deck="" data-phone-screen="" role="status" aria-busy="true">
      <div className="dk-panel">
        <aside className="dk-art" />
        <div className="dk-main">
          <span className="dk-skel" data-as="rail" />
          <span className="dk-skel" data-as="title" />
          <span className="dk-skel" data-as="line" />
          <span className="dk-skel" data-as="field" />
          <span className="dk-skel" data-as="field" />
          <span className="dk-skel" data-as="field" />
          <span style={{ flex: 1 }} />
          <div className="dk-bar">
            <span className="dk-skel" data-as="next" />
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * The grid the answers stand in. `count` is how many there are; `cols` says how many stand abreast on a
 * phone / from 40rem / from 62rem — "p3 s5 l5" — and the grid works out its rows from that, so they can
 * share the height the slide has left. `extraRows` counts an answer that takes a whole row to itself.
 */
export function DeckGrid({
  count,
  cols = "",
  bad = false,
  row,
  children,
}: {
  count: number;
  cols?: string;
  /** A missing answer: the tiles wear the red ring and the grid shakes once. */
  bad?: boolean;
  /** The comfortable height of one row, when it is not the default (deck.css `--row`). */
  row?: string;
  children: ReactNode;
}) {
  const style = {
    "--r1": count,
    "--r2": Math.ceil(count / 2),
    "--r3": Math.ceil(count / 3),
    "--r4": Math.ceil(count / 4),
    "--r5": Math.ceil(count / 5),
    ...(row ? { "--row": row } : null),
  } as CSSProperties;
  return (
    <ul data-answers="" className="dk-grid" data-cols={cols} data-dk-bad={bad ? "" : undefined} style={style}>
      {children}
    </ul>
  );
}

/** «It is here»: the bubble that stands on a missing or wrong answer. Laid over the slide, it moves nothing. */
export function DeckTip({
  text,
  at = "above",
  end = false,
}: {
  text: string;
  at?: "above" | "below" | "answers" | "label" | "line";
  /** Stand at the far end of the line instead of where it begins. */
  end?: boolean;
}) {
  return (
    <p className="dk-tip" data-at={at} data-end={end ? "" : undefined} role="alert">
      {text}
    </p>
  );
}

/**
 * The one way forward. A button, a submit button, or — on the calculator's last slide — a link. `readyKey`
 * changes each time the slide gets its answer, and the button says so with one ring of light.
 */
export function DeckNext({
  children,
  tone = "forest",
  href,
  onClick,
  type = "button",
  pending = false,
  readyKey,
}: {
  children: ReactNode;
  tone?: "forest" | "gold";
  href?: string;
  onClick?: () => void;
  type?: "button" | "submit";
  pending?: boolean;
  readyKey?: string | number | null;
}) {
  const inner = (
    <>
      {readyKey !== undefined && readyKey !== null ? <i key={readyKey} className="dk-next__ring" aria-hidden="true" /> : null}
      <span>{children}</span>
      <Icon name="arrow" className="" />
    </>
  );
  if (href) {
    return (
      <Link href={href} className="dk-next" data-tone={tone} onClick={onClick}>
        {inner}
        <LinkBusy />
      </Link>
    );
  }
  return (
    <button type={type} className="dk-next" data-tone={tone} onClick={onClick} aria-busy={pending || undefined}>
      {inner}
      <i className="dk-next__busy" data-on={pending ? "" : undefined} aria-hidden="true" />
    </button>
  );
}

/**
 * The light that runs across a link from the press until its page arrives (node_modules/next/dist/docs/
 * 01-app/03-api-reference/04-functions/use-link-status.md: the hook is read by a descendant of the link).
 * Always rendered, only its opacity changes — so a press moves nothing.
 */
function LinkBusy() {
  const { pending } = useLinkStatus();
  return <i className="dk-next__busy" data-on={pending ? "" : undefined} aria-hidden="true" />;
}
