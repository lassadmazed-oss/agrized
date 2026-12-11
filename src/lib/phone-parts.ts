import {
  AsYouType,
  Metadata,
  getCountries,
  getCountryCallingCode,
  parsePhoneNumberFromString,
  type CountryCode,
} from "libphonenumber-js/min";

import { toWesternDigits } from "@/lib/digits";

/*
 * A phone number in TWO PARTS — the country's code and the number itself (owner, 2026-12-11, with a field
 * reading «+21658415520»: «make the + separate from the phone number so people don't mistake and type
 * [anything], the same for any phone number field in the whole website»).
 *
 * This module is the arithmetic of that split, with no React in it: what a stored or typed number breaks
 * into, and what the two parts say together when the form is sent. The field that draws them is
 * src/components/site/phone-field.tsx.
 *
 * WHAT THE FIELD HANDS BACK IS WHAT A CAREFUL VISITOR USED TO TYPE, so no action and no validator changes:
 * a Tunisian number in its national form («58 415 520» — every normaliser here reads eight digits as
 * Tunisian, and the request form's own check refuses a «+216…» when foreign numbers are switched off), a
 * foreign one in the international form («+33 6 12 34 56 78»).
 */

/** The country a number without a code belongs to — the same one normalizePhone() assumes. */
export const HOME_COUNTRY: CountryCode = "TN";

export type PhoneParts = { country: CountryCode; national: string };

/**
 * The library's own table of which countries share a calling code, its main one first. The method is part of
 * the class and documented in the library's README; its type declarations simply leave it out.
 */
const METADATA = new Metadata() as unknown as {
  getCountryCodesForCallingCode(callingCode: string): string[] | undefined;
};

/** The country a calling code means when the number alone cannot say (+1 is twenty-five countries). */
function mainCountry(callingCode: string): CountryCode | null {
  try {
    return (METADATA.getCountryCodesForCallingCode(callingCode)?.[0] as CountryCode | undefined) ?? null;
  } catch {
    return null;
  }
}

export function callingCode(country: CountryCode): string {
  try {
    return getCountryCallingCode(country);
  } catch {
    return getCountryCallingCode(HOME_COUNTRY);
  }
}

/**
 * Digits as that country writes them — «58415520» → «58 415 520» — including a number still being typed.
 *
 * Two ways of writing are tried. The country's own, which knows a number typed with its trunk digit
 * («06 12 34 56 78» in France); and, when that leaves the digits in one block — the same French number
 * typed WITHOUT its zero, which is how it reads beside «+33» — the international one, less its code
 * («6 12 34 56 78»).
 */
export function formatNational(country: CountryCode, text: string): string {
  const digits = toWesternDigits(text).replace(/\D/g, "").slice(0, 15);
  if (!digits) return "";
  const own = spaced(new AsYouType(country).input(digits));
  if (own.includes(" ") || digits.length < 4) return own;
  const code = callingCode(country);
  const abroad = spaced(new AsYouType().input(`+${code}${digits}`));
  const rest = abroad.startsWith(`${code} `) ? abroad.slice(code.length + 1) : "";
  return rest.replace(/ /g, "") === digits ? rest : own;
}

/** Whatever a country puts between its groups — brackets, dashes, dots — as single spaces. */
function spaced(text: string): string {
  return text.replace(/[^\d ]/g, " ").replace(/ {2,}/g, " ").trim();
}

/** True when the text carries its own country code — «+216…» or «00216…». */
export function carriesCode(text: string): boolean {
  return /^\s*(\+|00)/.test(toWesternDigits(text));
}

/** A stored, prefilled, pasted or browser-filled number, broken into the two parts the field draws. */
export function splitPhone(seed: string | null | undefined): PhoneParts {
  const text = toWesternDigits(seed ?? "").trim();
  if (!text) return { country: HOME_COUNTRY, national: "" };

  if (carriesCode(text)) {
    const digits = text.replace(/^\s*(\+|00)/, "").replace(/\D/g, "");
    const typed = new AsYouType();
    typed.input(`+${digits}`);
    const code = typed.getCallingCode();
    const country = code ? (typed.getCountry() ?? mainCountry(code)) : null;
    if (code && country) {
      // What follows the code — the library's own reading where it has one, the plain remainder otherwise.
      const rest = typed.getNumber()?.nationalNumber ?? digits.slice(code.length);
      return { country, national: formatNational(country, rest) };
    }
    // A code no country has: the digits are kept, for the visitor to see and correct.
    return { country: HOME_COUNTRY, national: digits };
  }

  // No code: the home country's. If the code was typed without its «+» («216 58 415 520») the library says so.
  const parsed = parsePhoneNumberFromString(text.replace(/\D/g, ""), HOME_COUNTRY);
  if (parsed?.isValid()) return { country: HOME_COUNTRY, national: formatNational(HOME_COUNTRY, parsed.nationalNumber) };
  return { country: HOME_COUNTRY, national: formatNational(HOME_COUNTRY, text) };
}

/** The two parts as ONE value, the way the forms and their actions have always read a number. */
export function joinPhone(country: CountryCode, national: string): string {
  const digits = toWesternDigits(national).replace(/\D/g, "");
  if (!digits) return "";
  const parsed = parsePhoneNumberFromString(digits, country);
  if (country === HOME_COUNTRY) {
    return parsed?.isValid() ? formatNational(country, parsed.nationalNumber) : formatNational(country, digits);
  }
  return parsed ? parsed.formatInternational() : `+${callingCode(country)} ${digits}`;
}

/** The number as its country writes it once it is whole — a typed trunk «0» or a repeated code falls away. */
export function tidyNational(country: CountryCode, national: string): string {
  const digits = toWesternDigits(national).replace(/\D/g, "");
  const parsed = digits ? parsePhoneNumberFromString(digits, country) : undefined;
  return parsed?.isValid() ? formatNational(country, parsed.nationalNumber) : national.trim();
}

export type CountryOption = { country: CountryCode; code: string; name: string };

const OPTIONS = new Map<string, CountryOption[]>();

/**
 * Every country, named in the page's language by the browser itself (Intl.DisplayNames) and in that
 * language's alphabetical order, the home country first. Nothing here is a list kept by hand: the countries
 * and their codes are the phone library's, the names are the platform's.
 */
export function countryOptions(locale: string): CountryOption[] {
  const known = OPTIONS.get(locale);
  if (known) return known;

  let names: Intl.DisplayNames | null = null;
  try {
    names = new Intl.DisplayNames([locale], { type: "region" });
  } catch {
    names = null;
  }
  const collator = new Intl.Collator(locale);
  const all: CountryOption[] = [];
  for (const country of getCountries()) {
    let name: string | undefined;
    try {
      name = names?.of(country);
    } catch {
      name = undefined;
    }
    // A territory the platform has no name for is answered with its own two letters: left out.
    if (!name || name === country) continue;
    all.push({ country, code: callingCode(country), name });
  }
  all.sort((a, b) => collator.compare(a.name, b.name));
  const home = all.findIndex((option) => option.country === HOME_COUNTRY);
  if (home > 0) all.unshift(...all.splice(home, 1));
  OPTIONS.set(locale, all);
  return all;
}
