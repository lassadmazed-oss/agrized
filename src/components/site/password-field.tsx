"use client";

/* eslint-disable @next/next/no-img-element -- two small local pictures from public/auth, already sized and compressed */

import { useState, type ReactNode } from "react";

import { useT } from "@/lib/i18n/client";

import s from "./password-field.module.css";

/**
 * A PASSWORD FIELD WITH AN EYE (owner, 2026-12-11, on the sign-in screen: «add unhide button to see password»).
 *
 * The box is the form's own `.field`; at its far end — the left on an Arabic page, the right on a French one —
 * a round button shows what was typed, and hides it again. A password is typed blind on a phone keyboard,
 * and «النمرة ولا كلمة السرّ غالطة» is far more often a slipped key than a forgotten word.
 *
 * WHAT IT DOES NOT TOUCH. The input keeps its `autoComplete`, so the browser's password manager offers and
 * saves exactly as before; only its `type` goes between `password` and `text`, and it starts hidden every
 * time the field is drawn. The button is a `type="button"`: it never sends the form.
 *
 * Edge draws an eye of its own inside password boxes; it is switched off in the stylesheet, or there would
 * be two.
 *
 * The button's two names are the owner's words (ui.common.show_password / hide_password, 0190), which every
 * public page carries. The Back Office has no such provider and writes its Arabic in place, so there the two
 * names are passed in.
 */
export function PasswordField({
  id,
  name,
  autoComplete,
  required,
  minLength,
  autoFocus,
  disabled,
  className = "field text-left",
  wrapperClassName = "",
  icon,
  showLabel,
  hideLabel,
  "aria-describedby": ariaDescribedBy,
  "aria-invalid": ariaInvalid,
}: {
  id?: string;
  name: string;
  autoComplete: "current-password" | "new-password";
  required?: boolean;
  minLength?: number;
  autoFocus?: boolean;
  disabled?: boolean;
  /** The box's own classes — the form's `.field`. */
  className?: string;
  /** For a form that wraps its fields (the two doors' `au-field`): the wrapper IS this component's root. */
  wrapperClassName?: string;
  /** The field's picture, drawn where the reader's line begins. */
  icon?: ReactNode;
  /** The eye's names, where the page's own words are not available (the Back Office). */
  showLabel?: string;
  hideLabel?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean | "true" | "false";
}) {
  const t = useT();
  const [shown, setShown] = useState(false);
  const label = shown ? (hideLabel ?? t("ui.common.hide_password")) : (showLabel ?? t("ui.common.show_password"));

  return (
    <span className={`${s.wrap} ${wrapperClassName}`.trim()}>
      {icon}
      <input
        id={id}
        name={name}
        type={shown ? "text" : "password"}
        dir="ltr"
        autoComplete={autoComplete}
        // Shown, it is a plain text box to the browser: keep its keyboard from "correcting" a password.
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        required={required}
        minLength={minLength}
        autoFocus={autoFocus}
        disabled={disabled}
        aria-describedby={ariaDescribedBy}
        aria-invalid={ariaInvalid}
        className={`${className} ${s.input}`}
      />
      <button
        type="button"
        className={s.eye}
        onClick={() => setShown((now) => !now)}
        aria-pressed={shown}
        aria-label={label}
        title={label}
        disabled={disabled}
      >
        <img src={shown ? "/auth/g-eye-off.webp" : "/auth/g-eye.webp"} alt="" />
      </button>
    </span>
  );
}
