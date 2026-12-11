"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import type { DemoCopy, Scene, Step } from "@/components/site/journey/copy";
import { SCENE_VIEWS } from "@/components/site/journey/scenes";
import { formatMessage } from "@/lib/i18n/message";
import type { Locale } from "@/lib/i18n/locales";

import { stepGlyph } from "./grove-glyphs";
import { Icon } from "@/components/site/icon";

/**
 * The journey panel's moving parts: the phone that plays the scenes, the caption that names the one on
 * show, and the line of steps that fills as the journey advances.
 *
 * HOW IT BEHAVES is what journey-demo.tsx established, and none of it is relaxed here:
 * · it plays by itself, but only while it is on screen and the tab is in front;
 * · it never takes the scroll;
 * · it can be swiped, has buttons for everyone else, and stops for good the moment anybody takes a control;
 * · `prefers-reduced-motion` means it never autoplays — the controls still reach every scene.
 *
 * THE STEPS AND THE SCENES ARE TWO LISTS of the owner's, of different lengths (seven and eleven today), and
 * neither names the other. So the line is drawn as PROGRESS: with the journey a fraction of the way through
 * its scenes, the same fraction of the steps is lit, and a step that is pressed opens the scene at its own
 * fraction. Nothing here knows a key of either list.
 */

/** Each scene's time on screen. */
const SCENE_MS = 2600;

/** The scene that shows each step of «كيفاش تخدم AgriZed؟» — step key → scene key (journey/copy.ts). */
const STEP_SCENE: Record<string, string> = {
  "pick-offer": "offers",
  "pick-trees": "trees",
  visit: "visit",
  confirm: "deposit",
  contract: "contract",
  follow: "follow",
  oil: "oil",
};

export function GroveJourneyPlayer({
  scenes,
  steps,
  copy,
  stepsLabel,
  locale,
  offersHref,
  interestHref,
  aside,
}: {
  scenes: readonly Scene[];
  steps: readonly Step[];
  copy: DemoCopy;
  /** «كيفاش تخدم AgriZed؟» — the name of the list of steps, for a reader who cannot see the line. */
  stepsLabel: string;
  locale: Locale;
  offersHref: string;
  interestHref: string;
  /** The abroad column, rendered on the server; null while that module is closed. */
  aside: ReactNode;
}) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  /** Set once the visitor uses a control: after that the demo is theirs and never restarts itself. */
  const [taken, setTaken] = useState(false);
  const [still, setStill] = useState(false);
  const [awake, setAwake] = useState(true);

  const frameRef = useRef<HTMLDivElement>(null);
  const total = scenes.length;

  useEffect(() => {
    const query = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!query) return;
    const read = () => setStill(query.matches);
    read();
    query.addEventListener("change", read);
    return () => query.removeEventListener("change", read);
  }, []);

  // A hidden document is delivered no IntersectionObserver callbacks, so the tab going to the background
  // has to be heard separately or the demo would keep stepping for as long as the tab lived.
  useEffect(() => {
    const read = () => setAwake(!document.hidden);
    read();
    document.addEventListener("visibilitychange", read);
    return () => document.removeEventListener("visibilitychange", read);
  }, []);

  useEffect(() => {
    const node = frameRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => setPlaying(entry.isIntersecting && !taken && !still),
      { threshold: 0.4 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [taken, still]);

  useEffect(() => {
    if (!playing || !awake || total < 2) return;
    const timer = setTimeout(() => setIndex((current) => (current + 1) % total), SCENE_MS);
    return () => clearTimeout(timer);
  }, [playing, awake, index, total]);

  /** Any deliberate move: it stops the timer for good and leaves the visitor in charge. */
  const take = useCallback(
    (next: number) => {
      setTaken(true);
      setPlaying(false);
      setIndex(((next % scenes.length) + scenes.length) % scenes.length);
    },
    [scenes.length],
  );

  const touch = useRef<{ x: number; y: number } | null>(null);
  const onTouchStart = (event: React.TouchEvent) => {
    const point = event.touches[0];
    touch.current = { x: point.clientX, y: point.clientY };
  };
  const onTouchEnd = (event: React.TouchEvent) => {
    const start = touch.current;
    touch.current = null;
    if (!start) return;
    const point = event.changedTouches[0];
    const dx = point.clientX - start.x;
    if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(point.clientY - start.y)) return;
    const forward = document.dir === "rtl" ? dx > 0 : dx < 0;
    take(index + (forward ? 1 : -1));
  };

  const scene = scenes[index];
  const stepText = useMemo(
    () => formatMessage(locale, copy.stepOf, { step: index + 1, total }),
    [locale, copy.stepOf, index, total],
  );

  if (!scene) return null;

  // WHICH SCENE A STEP OPENS. The seven steps and the eleven scenes are two lists the owner edits apart
  // (site.journey_steps, site.journey_scenes), so a step is matched to the scene that shows it by KEY —
  // «اعمل العقد» opens the contract, not whatever sits at the same fraction of the film. A step with no
  // scene of its own (one he added, or a scene he removed) falls back to its share of the way through.
  const sceneOfStep = (step: number) => {
    const wanted = STEP_SCENE[steps[step]?.key ?? ""];
    const at = wanted ? scenes.findIndex((item) => item.key === wanted) : -1;
    if (at >= 0) return at;
    return steps.length > 1 ? Math.round((step / (steps.length - 1)) * (total - 1)) : 0;
  };
  // The lit step is the last one whose scene the film has reached.
  let lit = 0;
  for (let i = 0; i < steps.length; i += 1) if (sceneOfStep(i) <= index) lit = i;

  return (
    <div className="gv-jpanel" data-aside={aside ? "" : undefined}>
      {aside}

      <div className="gv-jmain">
        <header className="gv-jhead gv-reveal">
          <h2 id="grove-journey-title" className="gv-jtitle">
            <span className="gv-jtitle__big">{copy.eyebrow}</span>
            <svg className="gv-jtitle__stroke" viewBox="0 0 220 12" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
              <path pathLength={1} d="M4 8c48-6 150-7 212-2" />
            </svg>
            <span className="gv-jtitle__sub">{copy.title}</span>
          </h2>
          {copy.lead ? <p className="gv-jlead">{copy.lead}</p> : null}
        </header>

        {steps.length > 0 ? (
          <ol className="gv-steps gv-reveal" aria-label={stepsLabel} style={{ "--n": steps.length } as React.CSSProperties}>
            {steps.map((step, i) => (
              <li key={step.key} className="gv-step" data-done={i <= lit ? "" : undefined} data-now={i === lit ? "" : undefined} style={{ "--i": i } as React.CSSProperties}>
                <button type="button" onClick={() => take(sceneOfStep(i))} className="gv-step__hit">
                  <span className="gv-step__n" aria-hidden="true">
                    {i + 1}
                  </span>
                  <span className="gv-step__dot">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={stepGlyph(step.key)} alt="" />
                  </span>
                  <span className="gv-step__label">{step.label}</span>
                </button>
              </li>
            ))}
          </ol>
        ) : null}

        {/* What is on the phone, in words. `aria-live` so the step is spoken as it changes, politely. */}
        <div className="gv-now gv-reveal">
          <div className="gv-now__words" aria-live="polite">
            <p className="gv-now__count">
              {String(index + 1).padStart(2, "0")} · {stepText}
            </p>
            <p className="gv-now__title">{scene.title}</p>
            <p className="gv-now__line">{scene.line}</p>
          </div>
          <div className="gv-now__controls">
            <Control label={copy.previous} onClick={() => take(index - 1)}>
              <Arrow />
            </Control>
            <Control
              label={playing ? copy.pause : copy.play}
              strong
              onClick={() => {
                if (playing) {
                  setTaken(true);
                  setPlaying(false);
                } else {
                  setTaken(false);
                  setPlaying(true);
                }
              }}
            >
              {playing ? (
                <Icon name="pause" className="" />
              ) : (
                <Icon name="play" className="gv-flip" />
              )}
            </Control>
            <Control label={copy.next} onClick={() => take(index + 1)}>
              <Arrow forward />
            </Control>
          </div>
        </div>

        <div className="gv-dots gv-reveal" role="group" aria-label={copy.progressLabel}>
          {scenes.map((item, i) => (
            <button key={item.key} type="button" onClick={() => take(i)} aria-label={item.title} aria-current={i === index} />
          ))}
        </div>

        <div className="gv-jactions gv-reveal">
          <Link href={interestHref} className="gv-btn gv-btn--solid">
            {copy.ctaPrimary}
          </Link>
          <Link href={offersHref} className="gv-btn gv-btn--line">
            {copy.ctaOffers}
          </Link>
        </div>
      </div>

      {/* The phone. Its picture is the first screen's own device (public/hero/phone.webp) with the glass
          cut out; the scenes are live markup carried onto that glass by the same measured matrix. */}
      <div className="gv-jphone">
        <div className="gv-jphone__hill" aria-hidden="true" />
        <div className="gv-jphone__leaves" aria-hidden="true" />
        <div ref={frameRef} className="gv-phone" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
          <div className="gv-phone__body">
            <div className="gv-screen">
              <div className="gv-screen__stage">
                {scenes.map((item, i) => {
                  const View = SCENE_VIEWS[item.key];
                  return (
                    <div key={item.key} aria-hidden={i !== index} inert={i !== index} className="gv-screen__scene" data-on={i === index ? "" : undefined}>
                      {View ? <View title={item.title} /> : null}
                    </div>
                  );
                })}
              </div>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="gv-phone__frame" src="/hero/phone.webp" alt="" />
          </div>
        </div>

      </div>
    </div>
  );
}

function Control({ label, onClick, strong, children }: { label: string; onClick: () => void; strong?: boolean; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label} className="gv-ctl" data-strong={strong ? "" : undefined}>
      {children}
    </button>
  );
}

/** Points back along the line the language reads; `forward` turns it. */
function Arrow({ forward }: { forward?: boolean }) {
  return <Icon name="arrow" className={forward ? "gv-arrow gv-arrow--fwd" : "gv-arrow"} />;
}
