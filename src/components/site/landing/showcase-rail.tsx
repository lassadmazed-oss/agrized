"use client";

import { Children, useCallback, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";

/**
 * A row of cards that goes sideways: the browser's own scroller, with two arrows and a line of dots on it.
 *
 * WHY IT IS A SCROLLER AND NOT A SLIDER. The row scrolls natively — a thumb drags it, a trackpad swipes it,
 * a keyboard tabs through it, and `scroll-snap` parks every card on the rail's edge. The script here adds
 * only what a scroller has no control for: two buttons that move it a screenful, dots that say where it
 * is, a mouse that can grab it, and a card that leans toward the pointer. Take the script away and the
 * cards are all still there and still reachable, which is the property a page selling something has to keep.
 *
 * THE ARROWS GO ROUND. Past the last screenful «next» comes back to the first, and «previous» from the first
 * goes to the last: the reference draws both arrows alive at once, and a row of offers has no natural end
 * a visitor needs to be told about — the dots already say where they are.
 *
 * NOTHING MOVES ON ITS OWN. A price that slides away while it is being read is the one thing this page
 * cannot afford (home-phone.tsx says the same of the strip this replaces), so there is no timer.
 *
 * RIGHT TO LEFT. An RTL scroller reports its position as a NEGATIVE scrollLeft that grows more negative
 * toward the end. Every sum below is done on the absolute distance from the start edge, and the sign is
 * put back only when a position is written, so the same code serves the Arabic page and the four Latin ones.
 */

export type ShowcaseRailLabels = {
  previous: string;
  next: string;
  /** Carries {step} and {total}. */
  dot: string;
};

type ShowcaseRailProps = {
  children: ReactNode;
  labels: ShowcaseRailLabels;
  /** The two round buttons beside the row. The clients' words in the reference have dots only. */
  arrows?: boolean;
  /** How many cards a screenful is BEFORE the script has measured — what the server prints dots for. */
  perView?: number;
};

const fill = (template: string, step: number, total: number) =>
  template.replace("{step}", String(step)).replace("{total}", String(total));

export function ShowcaseRail({ children, labels, arrows = true, perView = 3 }: ShowcaseRailProps) {
  const slides = Children.toArray(children);
  const track = useRef<HTMLDivElement | null>(null);
  const [per, setPer] = useState(perView);
  const [page, setPage] = useState(0);
  const pages = Math.max(1, Math.ceil(slides.length / per));

  /** The distance, in pixels, from one card's start edge to the next one's. */
  const stride = useCallback(() => {
    const node = track.current;
    const first = node?.firstElementChild as HTMLElement | null;
    if (!node || !first) return 0;
    const gap = parseFloat(getComputedStyle(node).columnGap) || 0;
    return first.getBoundingClientRect().width + gap;
  }, []);

  const goTo = useCallback(
    (target: number) => {
      const node = track.current;
      if (!node) return;
      const clamped = Math.max(0, Math.min(pages - 1, target));
      const rtl = getComputedStyle(node).direction === "rtl";
      const distance = Math.min(clamped * per * stride(), node.scrollWidth - node.clientWidth);
      node.scrollTo({ left: rtl ? -distance : distance, behavior: "smooth" });
    },
    [pages, per, stride],
  );

  /**
   * One screenful forward or back, going round at either end. Two quick clicks mean two screenfuls: the
   * second starts from where the first is GOING, not from wherever the row happens to be on its way there —
   * `page` only follows the row, so on its own it would send both clicks to the same place.
   */
  const aim = useRef<{ page: number; at: number } | null>(null);
  const step = useCallback(
    (delta: number) => {
      const flying = aim.current && performance.now() - aim.current.at < 900 ? aim.current.page : page;
      const target = (flying + delta + pages) % pages;
      aim.current = { page: target, at: performance.now() };
      goTo(target);
    },
    [goTo, page, pages],
  );

  useEffect(() => {
    const node = track.current;
    if (!node) return;

    // How many cards a screenful holds is the stylesheet's decision (--per: three on a desk, one on a phone).
    const measure = () => {
      const value = parseInt(getComputedStyle(node.parentElement ?? node).getPropertyValue("--per"), 10);
      if (value > 0) setPer(value);
    };
    measure();

    let frame = 0;
    const read = () => {
      frame = 0;
      const step = stride() * Math.max(1, parseInt(getComputedStyle(node.parentElement ?? node).getPropertyValue("--per"), 10) || 1);
      if (step <= 0) return;
      const travelled = Math.abs(node.scrollLeft);
      // The last screenful is often a short one; once the row is at its end, the last dot is the lit one.
      const atEnd = travelled >= node.scrollWidth - node.clientWidth - 2;
      const count = Math.max(1, Math.ceil(node.children.length / Math.max(1, Math.round(step / stride()))));
      setPage(atEnd ? count - 1 : Math.min(count - 1, Math.round(travelled / step)));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };

    // A mouse can take hold of the row. Touch is left alone: the browser's own swipe is better than any copy.
    let grab: { x: number; start: number; moved: boolean } | null = null;
    const onDown = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || event.button !== 0) return;
      grab = { x: event.clientX, start: node.scrollLeft, moved: false };
    };
    const onDrag = (event: PointerEvent) => {
      if (!grab) return;
      const dx = event.clientX - grab.x;
      if (!grab.moved && Math.abs(dx) < 6) return;
      if (!grab.moved) {
        grab.moved = true;
        node.setAttribute("data-dragging", "");
      }
      node.scrollLeft = grab.start - dx;
    };
    const onUp = () => {
      if (!grab) return;
      const dragged = grab.moved;
      grab = null;
      if (!dragged) return;
      node.removeAttribute("data-dragging");
      // Snapping was off while the hand held the row; settle on the nearest card now that it has let go.
      const step = stride();
      if (step > 0) {
        const rtl = getComputedStyle(node).direction === "rtl";
        const distance = Math.round(Math.abs(node.scrollLeft) / step) * step;
        node.scrollTo({ left: rtl ? -distance : distance, behavior: "smooth" });
      }
    };
    // A card is a link with a photograph in it, and a browser's own answer to a mouse dragging either is to
    // lift a ghost of it off the page. The row is what the hand has hold of, not the picture.
    const onNativeDrag = (event: DragEvent) => event.preventDefault();
    // A drag that ends on a card must not open the card.
    const onClickCapture = (event: MouseEvent) => {
      if (node.hasAttribute("data-dragging")) {
        event.preventDefault();
        event.stopPropagation();
      }
    };

    // The lean. One card at a time, the one under the pointer, by where the pointer is across it.
    let tilted: HTMLElement | null = null;
    let tiltFrame = 0;
    let tilt = { x: 0, y: 0 };
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches || !window.matchMedia("(hover: hover)").matches;
    const writeTilt = () => {
      tiltFrame = 0;
      tilted?.style.setProperty("--tx", tilt.x.toFixed(3));
      tilted?.style.setProperty("--ty", tilt.y.toFixed(3));
    };
    const release = () => {
      if (!tilted) return;
      tilted.style.setProperty("--tx", "0");
      tilted.style.setProperty("--ty", "0");
      tilted = null;
    };
    const onHover = (event: PointerEvent) => {
      if (still || grab?.moved) return;
      const card = (event.target as HTMLElement).closest<HTMLElement>(".showcase-card");
      if (card !== tilted) release();
      if (!card) return;
      tilted = card;
      const box = card.getBoundingClientRect();
      tilt = {
        x: Math.max(-1, Math.min(1, ((event.clientX - box.left) / box.width) * 2 - 1)),
        y: Math.max(-1, Math.min(1, ((event.clientY - box.top) / box.height) * 2 - 1)),
      };
      if (!tiltFrame) tiltFrame = requestAnimationFrame(writeTilt);
    };

    read();
    node.addEventListener("scroll", onScroll, { passive: true });
    node.addEventListener("pointerdown", onDown);
    node.addEventListener("pointermove", onHover, { passive: true });
    node.addEventListener("pointerleave", release, { passive: true });
    node.addEventListener("click", onClickCapture, true);
    node.addEventListener("dragstart", onNativeDrag);
    window.addEventListener("pointermove", onDrag, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    window.addEventListener("resize", measure, { passive: true });
    return () => {
      if (frame) cancelAnimationFrame(frame);
      if (tiltFrame) cancelAnimationFrame(tiltFrame);
      node.removeEventListener("scroll", onScroll);
      node.removeEventListener("pointerdown", onDown);
      node.removeEventListener("pointermove", onHover);
      node.removeEventListener("pointerleave", release);
      node.removeEventListener("click", onClickCapture, true);
      node.removeEventListener("dragstart", onNativeDrag);
      window.removeEventListener("pointermove", onDrag);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("resize", measure);
    };
  }, [stride]);

  return (
    <>
      <div className="showcase-rail">
        <div ref={track} className="showcase-rail__track" tabIndex={-1}>
          {slides.map((slide, index) => (
            <div
              key={index}
              className="showcase-rail__slide showcase-rise showcase-rise--card"
              // Three cards arrive one after the other; the fourth and later are off-screen and need no turn.
              style={{ "--d": Math.min(index, per - 1) } as CSSProperties}
            >
              {slide}
            </div>
          ))}
        </div>

        {/* Named by SIDE, as the reference draws them; which one is «next» depends on the reading direction,
            so the handlers ask the page rather than assume. With one screenful there is nowhere to go. */}
        {arrows && pages > 1 ? (
          <>
            <RailArrow side="left" labels={labels} step={step} />
            <RailArrow side="right" labels={labels} step={step} />
          </>
        ) : null}
      </div>

      {pages > 1 ? (
        <div className="showcase-dots showcase-rise" style={{ "--d": 4 } as CSSProperties}>
          {Array.from({ length: pages }, (_, index) => (
            <button
              key={index}
              type="button"
              className="showcase-dot"
              aria-label={fill(labels.dot, index + 1, pages)}
              aria-current={index === page ? "true" : undefined}
              onClick={() => goTo(index)}
            />
          ))}
        </div>
      ) : null}
    </>
  );
}

/** The page's reading direction never changes while it is open: there is nothing to subscribe to. */
const never = () => () => {};
const pageIsRtl = () => getComputedStyle(document.documentElement).direction === "rtl";
/** The server cannot ask; Arabic is the site's first language, so it answers as the Arabic page would. */
const assumeRtl = () => true;

function RailArrow({
  side,
  labels,
  step,
}: {
  side: "left" | "right";
  labels: ShowcaseRailLabels;
  step: (delta: number) => void;
}) {
  // In a right-to-left row the cards still to come are on the LEFT, so the left arrow is «next» there.
  const rtl = useSyncExternalStore(never, pageIsRtl, assumeRtl);
  const forward = rtl ? side === "left" : side === "right";

  return (
    <button
      type="button"
      className={`showcase-rail__arrow showcase-rail__arrow--${side}`}
      aria-label={forward ? labels.next : labels.previous}
      onClick={() => step(forward ? 1 : -1)}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path
          d={side === "left" ? "M15 4.5 7.5 12l7.5 7.5" : "M9 4.5 16.5 12 9 19.5"}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}
