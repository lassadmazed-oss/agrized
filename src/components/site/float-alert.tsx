"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

import { Icon } from "@/components/site/icon";
import Link from "@/components/site/link";
import { useT } from "@/lib/i18n/client";

import s from "./float-alert.module.css";

/**
 * AN ANSWER THAT FLOATS (owner, 2026-12-11, on the sign-in screen: «even alert should not change the design,
 * could be a popup, a floating popup, something modern and clean»).
 *
 * A form's answer — the red sentence of a refusal, the green one of good news — used to be a paragraph in
 * the form, which pushed every field below it down the page the moment it appeared. Here it is a small
 * card in the colour of what it says, that drops in from the top of the window, over the header, and moves
 * nothing (the look, and why it is a solid colour: float-alert.module.css).
 *
 * WHEN IT LEAVES. A refusal says what to fix, so it stays until the visitor has it: until they close it,
 * until they start typing (they are fixing it), or until the form is sent again. Good news and a word of
 * caution leave by themselves after a few seconds, and a thin line shows how long they have.
 *
 * WHY IT WATCHES `pending`. Send the same wrong code twice and the server answers the same sentence twice;
 * a card that only looked at the text would not come back the second time. `pending` falls true → false on
 * every answer, so each answer is a new card — keyed, so it drops in again and a screen reader reads it
 * again (`role="alert"` for a refusal, `role="status"` for the rest).
 *
 * IN A PORTAL, at the end of <body>: a `position: fixed` card inside a panel that is animated, clipped or
 * blurred is positioned by that panel, not by the window. Before React has woken — the rare answer a page
 * is born with — it is drawn where it stands, with the same look.
 */
export function FloatAlert({
  text,
  tone = "danger",
  pending = false,
  stays = tone === "danger",
  action,
}: {
  text: string | null | undefined;
  /** One way out, said inside the card: «بدّل اختياراتك» when only another page can mend what was refused. */
  action?: { href: string; label: string };
  /** A refusal, good news, or a word of caution that is neither. */
  tone?: "danger" | "ok" | "note";
  /** The form's own `pending`: each time it falls, the answer is a new one. */
  pending?: boolean;
  /** Stays until closed or answered, instead of leaving by itself. A refusal always does. */
  stays?: boolean;
}) {
  const t = useT();
  const hydrated = useSyncExternalStore(
    subscribeNever,
    () => true,
    () => false,
  );

  // One number per answer: it goes up each time `pending` falls.
  const [wasPending, setWasPending] = useState(pending);
  const [round, setRound] = useState(0);
  if (pending !== wasPending) {
    setWasPending(pending);
    if (!pending) setRound((n) => n + 1);
  }
  const card = `${round}:${text ?? ""}`;
  const [closed, setClosed] = useState<string | null>(null);
  const open = Boolean(text) && !pending && closed !== card;

  useEffect(() => {
    if (!open) return;
    const close = () => setClosed(card);
    if (!stays) {
      const timer = window.setTimeout(close, OK_MS);
      return () => window.clearTimeout(timer);
    }
    // A refusal leaves when the visitor starts to answer it. Not on the very keystroke that sent the form:
    // the listener is put up one beat after the card.
    let listening = false;
    const arm = window.setTimeout(() => {
      listening = true;
      document.addEventListener("input", close, { once: true });
    }, 400);
    return () => {
      window.clearTimeout(arm);
      if (listening) document.removeEventListener("input", close);
    };
  }, [open, card, stays]);

  if (!text) return null;

  const node = (
    <div
      key={card}
      className={s.card}
      data-tone={tone}
      data-open={open ? "" : undefined}
      role={tone === "danger" ? "alert" : "status"}
      style={stays ? undefined : { ["--fa-ms" as string]: `${OK_MS}ms` }}
    >
      <span className={s.mark} aria-hidden="true">
        {tone === "ok" ? <Icon name="check" className="" /> : "!"}
      </span>
      <p className={s.text}>
        {text}
        {action ? (
          <>
            {" "}
            <Link href={action.href} className={s.action}>
              {action.label}
            </Link>
          </>
        ) : null}
      </p>
      <button type="button" className={s.close} onClick={() => setClosed(card)} aria-label={t("ui.common.close")}>
        <Icon name="close" className="" />
      </button>
      {stays ? null : <i className={s.timer} aria-hidden="true" />}
    </div>
  );

  return hydrated ? createPortal(node, document.body) : node;
}

/** How long good news stays. */
const OK_MS = 6500;

function subscribeNever() {
  return () => {};
}
