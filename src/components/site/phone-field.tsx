"use client";

/* eslint-disable @next/next/no-img-element -- one small local picture from public/icons, already sized and compressed */

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ChangeEvent,
  type CSSProperties,
  type ReactNode,
} from "react";
import type { CountryCode } from "libphonenumber-js/min";

import { useLocale } from "@/lib/i18n/client";
import {
  HOME_COUNTRY,
  callingCode,
  carriesCode,
  countryOptions,
  formatNational,
  joinPhone,
  splitPhone,
  tidyNational,
} from "@/lib/phone-parts";
import { toWesternDigits } from "@/lib/digits";

import s from "./phone-field.module.css";

/**
 * A PHONE NUMBER, IN TWO BOXES THAT LOOK LIKE ONE (owner, 2026-12-11: «make the + separate from the phone
 * number so people don't mistake and type [anything], the same for any phone number field in the whole
 * website»).
 *
 * On the left, always, the country's code — «+216» — standing on its own; beside it the number, which takes
 * digits and nothing else. The «+» cannot be typed into the number, so it cannot be typed wrong, twice, or
 * forgotten. A whole number pasted or filled in by the browser («+33 6 12 34 56 78», «0021658415520») is
 * taken apart on arrival: the code goes to the code, the rest stays.
 *
 * WHAT THE FORM RECEIVES IS ONE VALUE, as before — under `name` (a hidden input) for the forms that post
 * themselves, through `onChange` for the forms that keep their own state. Its shape is what a careful
 * visitor used to type (src/lib/phone-parts.ts says why), so no action and no validator had to change.
 *
 * THE NUMBER BOX IS NOT CONTROLLED BY REACT, on purpose. A browser fills a saved number in before React has
 * woken up, and React resets a posted form to its inputs' `defaultValue` when the action answers; a
 * controlled input loses the first and fights the second. So the box is the browser's, its `defaultValue`
 * follows the seed, and this component writes to it only to tidy what was typed.
 *
 * THE COUNTRY CAN BE CHANGED where a foreign number may be given (`international`, the default). Where it
 * may not — lead.allow_international_phone is off — the code is a plain «+216»: offering a list whose every
 * other line the server refuses would be a trap.
 *
 * NO WORDS OF ITS OWN: the list is the phone library's countries, named by the browser in the page's
 * language; the picker announces itself with the chosen country's name and code.
 */
export function PhoneField({
  id,
  name,
  value,
  defaultValue,
  onChange,
  international = true,
  className = "field text-left",
  wrapperClassName = "",
  icon,
  placeholder,
  required,
  autoFocus,
  maxLength = 22,
  "aria-invalid": ariaInvalid,
  "aria-describedby": ariaDescribedBy,
}: {
  id: string;
  /** Posted under this name. Leave it out for a form that sends its own state. */
  name?: string;
  /** The number as the form holds it — any shape: «58 415 520», «+21658415520», «+33 6 12 34 56 78». */
  value?: string;
  defaultValue?: string | null;
  onChange?: (value: string) => void;
  /** False where only a home number is accepted: the code is then shown, not chosen. */
  international?: boolean;
  /** The number box's own classes — the form's `.field`. */
  className?: string;
  /** For a form that wraps its fields (the two doors' `au-field`): the wrapper IS this component's root. */
  wrapperClassName?: string;
  /** The field's picture, drawn where the reader's line begins. */
  icon?: ReactNode;
  /** An example in the HOME country's writing; it is shown only while the home country is chosen. */
  placeholder?: string;
  required?: boolean;
  autoFocus?: boolean;
  maxLength?: number;
  "aria-invalid"?: boolean | "true" | "false";
  "aria-describedby"?: string;
}) {
  const locale = useLocale();
  const seed = value ?? defaultValue ?? "";
  const parts = splitPhone(seed);

  // What the form was last told. A seed that differs from it was changed from OUTSIDE — a prefill, a draft
  // put back, the action answering with the number it kept — and the two boxes follow it.
  const [echo, setEcho] = useState(seed);
  const [seen, setSeen] = useState(seed);
  const [country, setCountry] = useState<CountryCode>(parts.country);
  const [refill, setRefill] = useState(0);
  if (seed !== seen) {
    setSeen(seed);
    if (seed !== echo) {
      setEcho(seed);
      setCountry(parts.country);
      setRefill((n) => n + 1);
    }
  }

  const box = useRef<HTMLInputElement>(null);

  // An outside change, written into the number box (its `defaultValue` already follows the seed; this is for
  // a box the visitor has typed in, which no longer listens to its default).
  useEffect(() => {
    if (refill === 0) return;
    if (box.current) box.current.value = splitPhone(seed).national;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `seed` is read as of the refill that asked for it
  }, [refill]);

  // React empties a posted form back to its defaults when the action answers. The number box follows by
  // itself — it is the browser's — and what this component remembers has to follow too, or the form would
  // go on posting a number the box no longer shows.
  useEffect(() => {
    const form = box.current?.form;
    if (!form) return;
    const onReset = () => {
      const back = splitPhone(seed);
      setEcho(seed);
      setCountry(back.country);
    };
    form.addEventListener("reset", onReset);
    return () => form.removeEventListener("reset", onReset);
  }, [seed]);

  /** One change, from wherever it came: tidy the box, settle the code, tell the form. */
  function take(input: HTMLInputElement, chosen: CountryCode) {
    const typed = toWesternDigits(input.value);
    let nextCountry = chosen;
    let text: string;
    if (carriesCode(typed)) {
      // A whole number arrived at once — pasted, or filled in by the browser: the code goes to the code.
      const whole = splitPhone(typed);
      nextCountry = whole.country;
      text = whole.national;
    } else {
      text = typed.replace(/[^\d ]/g, "").replace(/ {2,}/g, " ").replace(/^ /, "");
      // Grouped as it is typed — but only while typing at the END: rewriting the text under a caret that is
      // in the middle of it throws the caret to the end, and correcting one digit becomes impossible.
      const atEnd = input.selectionStart === null || input.selectionStart >= input.value.length;
      if (atEnd) text = formatNational(nextCountry, text);
    }
    if (text !== input.value) input.value = text;
    if (nextCountry !== country) setCountry(nextCountry);

    const joined = joinPhone(nextCountry, text);
    setEcho(joined);
    onChange?.(joined);
  }

  // A number the browser put in before this component woke (a saved sign-in, a restored tab) made no event.
  // It is taken one frame later — after the browser's own restore — exactly as if it had just been typed.
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const input = box.current;
      if (input && input.value !== input.defaultValue) take(input, country);
    });
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on arrival
  }, []);

  const hydrated = useSyncExternalStore(
    subscribeNever,
    () => true,
    () => false,
  );
  const code = callingCode(country);
  // `echo` is either the seed, in whatever shape it came, or what was last typed: both read the same way.
  const told = splitPhone(echo);
  const posted = joinPhone(told.country, told.national);
  const locked = !international && country === HOME_COUNTRY;
  // The full list only in the browser: it is 240 lines no server page needs to carry, and its names are the
  // browser's own, which a server's copy of the same data may spell differently.
  const options = hydrated && !locked ? countryOptions(locale) : [];
  const chosen = options.find((option) => option.country === country);

  return (
    <span
      className={`${s.box} ${wrapperClassName}`.trim()}
      data-icon={icon ? "" : undefined}
      data-locked={locked ? "" : undefined}
      style={{ "--ph-n": code.length + 1 } as CSSProperties}
    >
      {icon}
      <span className={s.code} dir="ltr">
        <span>+{code}</span>
        {locked ? null : (
          <>
            <img className={s.chevron} src="/icons/chevron.webp" alt="" />
            <select
              className={s.pick}
              value={country}
              aria-label={chosen ? `${chosen.name} +${chosen.code}` : `+${code}`}
              autoComplete="off"
              onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                const next = event.target.value as CountryCode;
                setCountry(next);
                const input = box.current;
                if (!input) return;
                // The same digits, written the new country's way.
                input.value = formatNational(next, input.value);
                take(input, next);
                input.focus();
              }}
            >
              {options.length > 0 ? (
                options.map((option) => (
                  <option key={option.country} value={option.country}>
                    {option.name} (+{option.code})
                  </option>
                ))
              ) : (
                <option value={country}>+{code}</option>
              )}
            </select>
          </>
        )}
      </span>
      <input
        ref={box}
        id={id}
        type="tel"
        dir="ltr"
        inputMode="numeric"
        autoComplete="tel-national"
        className={`${className} ${s.number}`}
        defaultValue={parts.national}
        placeholder={country === HOME_COUNTRY ? placeholder : undefined}
        required={required}
        autoFocus={autoFocus}
        maxLength={maxLength}
        aria-invalid={ariaInvalid}
        aria-describedby={ariaDescribedBy}
        onChange={(event) => take(event.currentTarget, country)}
        onBlur={(event) => {
          // Left whole: written the way its country writes it — a typed «0» or a repeated code falls away.
          const tidy = tidyNational(country, event.currentTarget.value);
          if (tidy !== event.currentTarget.value) {
            event.currentTarget.value = tidy;
            take(event.currentTarget, country);
          }
        }}
      />
      {/* What is posted. CONTROLLED, unlike the box: a hidden input's value IS its `value` attribute, and
          React writes an uncontrolled input's default back to that attribute on every render — which would
          empty this one each time a digit is typed. */}
      {name ? <input type="hidden" name={name} value={posted} /> : null}
    </span>
  );
}

function subscribeNever() {
  return () => {};
}
