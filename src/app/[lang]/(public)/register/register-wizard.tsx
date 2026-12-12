"use client";

/* eslint-disable @next/next/no-img-element -- small local pictures from public/auth, already sized and compressed */

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type CSSProperties, type ReactNode } from "react";

// The confirmation screen wears the sign-in door's clothes (.au, .au-done, the medal); its rules live in
// auth.css, which until now arrived only when /zitounti or /land had been opened first in the same visit.
import "@/app/auth.css";
import { AccountInvite } from "@/components/site/account-invite";
import { authArt } from "@/components/site/auth/auth-pictures";
import { DeckGrid, DeckNext, DeckStage, DeckTip, type DeckThreadRow } from "@/components/site/deck/deck";
import { FloatAlert } from "@/components/site/float-alert";
import { Icon, type IconName } from "@/components/site/icon";
import { PrefillNote, SignInHint } from "@/components/site/prefill-note";
import type { IntakePrefill } from "@/lib/intake-prefill";

import Link from "@/components/site/link";
import { forgetStory } from "@/components/site/resume-story";
import { readVisitSource } from "@/components/site/source-capture";
import { toWesternDigits } from "@/lib/digits";
import { useDir, useLocaleHref, useT } from "@/lib/i18n/client";

import type { CalculatorChoices, SummaryRowKey } from "../start/calculator-summary";
import { submitInterest } from "./actions";
import { PhoneField } from "@/components/site/phone-field";

/** An option row from the Back Office lists, its label already in the page's language. */
type Option = { id: string; code: string | null; label: string };

type Translate = ReturnType<typeof useT>;

/** One line of «اختياراتك في الحاسبة», formatted on the server in the page's language. */
export type RecapRow = { key: SummaryRowKey; label: string; value: string; notes: string[] };

/** The calculator answers, shown read-only above the form (P2-6). */
export type CalculatorRecap = {
  title: string;
  rows: RecapRow[];
  /** Why a figure is missing, e.g. no price set yet. */
  notice: string | null;
  /** PRN-01: set only when an amount is shown. */
  estimateNote: string | null;
  /** The calculator answer is incomplete; only /start can fix it. */
  error: string | null;
  editLabel: string;
  /** /start with every choice kept in the URL. */
  editHref: string;
};

export type RegisterWizardProps = {
  /**
   * The buyer's own details when he is signed in, null otherwise — which is most readers (0147). It only
   * ever fills fields in: every question is still asked, still editable, and still answerable by someone
   * with no account at all.
   */
  prefill: IntakePrefill | null;
  governorates: { id: number; name: string }[];
  goals: Option[];
  contactTimes: Option[];
  allowInternationalPhone: boolean;
  notice: string;
  consentText: string;
  /** What this screen is, for the phone's own bar and the badge on the picture side: the register word. */
  screenTitle: string;
  /** `visit=1` in the link pre-answers «تحب تزور الأرض؟» with yes. */
  initialWantsVisit: boolean;
  /** Sent with the request exactly as /start passed them. */
  choices: CalculatorChoices;
  recap: CalculatorRecap;
  /** Closing line of the success screen. */
  successNote: string;
  /** Owner 2026-09-16 «اعمل ترحيب و تحفيز»: the welcome, what happens next and one encouraging line. */
  successWelcomeTitle: string;
  successWelcomeText: string;
  successMotivation: string;
  successProgressLabel: string;
  /** Owner 2026-09-18: «in the end show the current offers after the send». Empty while the module is closed. */
  offers: SuccessOffer[];
  offersTitle: string;
  offersText: string;
};

/** One offer on the confirmation screen: everything already formatted on the server, in the page's language. */
export type SuccessOffer = {
  code: string;
  name: string;
  place: string;
  href: string;
  coverUrl: string | null;
  coverAlt: string | null;
  trees: string | null;
  areaPerTree: string | null;
  pricePerTree: string | null;
};

type ContactChannel = "phone" | "whatsapp" | "both";

type FormState = {
  fullName: string;
  phone: string;
  whatsappSame: boolean;
  whatsapp: string;
  email: string;
  governorateId: number | null;
  /** «من المواطنين بالخارج» (0121): changes what the governorate question is asking. */
  livesAbroad: boolean;
  investAnywhere: boolean;
  investGovernorateIds: number[];
  goalOptionId: string | null;
  wantsVisit: boolean | null;
  wantsBankFinancing: boolean | null;
  contactChannel: ContactChannel | null;
  contactTimeOptionId: string | null;
  consent: boolean;
};

type Errors = Partial<Record<keyof FormState, string>>;

type SubmitError = { message: string; /** Only /start can fix it. */ calculator: boolean };

const CHANNEL_LABELS: Record<ContactChannel, string> = {
  phone: "ui.register.channel_phone",
  whatsapp: "ui.register.channel_whatsapp",
  both: "ui.register.channel_both",
};

/** `label` is a settings key. */
type YesNoChoice = { value: boolean; label: string };
const VISIT_CHOICES: YesNoChoice[] = [
  { value: true, label: "ui.register.answer_yes" },
  { value: false, label: "ui.register.visit_no" },
];
const BANK_CHOICES: YesNoChoice[] = [
  { value: true, label: "ui.register.answer_yes" },
  { value: false, label: "ui.register.bank_no" },
];
const NO_ANSWER = "ui.register.no_answer";

/** What the success screen recaps, in this order. */
const SUCCESS_ROWS: SummaryRowKey[] = ["trees", "area_per_tree", "total_area", "payment", "total_price"];

/** Stands for the price inside its sentence while the sentence is cut around it (Success). */
const PRICE_SLOT = "\u0001";

// The calculator answers moved to the URL (P2-6); an older draft still gives back the identity and contact answers.
/** A saved draft: the answers, plus whose they are — see the restore below for why that second part. */
type Draft = Partial<FormState> & { personId?: string | null };

const DRAFT_KEY = "agrized:register-draft-v4";
const PREVIOUS_DRAFT_KEY = "agrized:register-draft-v3";
const OLD_DRAFT_KEYS = ["agrized:register-draft", PREVIOUS_DRAFT_KEY];

/**
 * The form a reader starts from — blank, or carrying what his account already told us (0147).
 *
 * Seeding HERE and not at the call site is what makes the prefill safe: everything this returns goes
 * through sanitize(), which drops any id that is no longer in the Back Office lists. A governorate the
 * owner has since removed is cleared by the same code that clears it out of a stale draft.
 *
 * whatsappSame stays true unless the account actually holds a DIFFERENT second number: the question is
 * «same number for WhatsApp?», and answering it «no» on a buyer's behalf would make him correct us.
 */
function emptyForm(props: RegisterWizardProps): FormState {
  const known = props.prefill;
  const apart = known?.whatsappApart ?? false;
  return {
    fullName: known?.fullName ?? "",
    phone: known?.phone ?? "",
    whatsappSame: !apart,
    whatsapp: apart ? (known?.whatsapp ?? "") : "",
    email: known?.email ?? "",
    governorateId: known?.governorateId ?? null,
    livesAbroad: known?.livesAbroad ?? false,
    investAnywhere: false,
    investGovernorateIds: [],
    goalOptionId: null,
    wantsVisit: props.initialWantsVisit ? true : null,
    wantsBankFinancing: null,
    contactChannel: channelOf(known?.contactChannel),
    contactTimeOptionId: known?.contactTimeOptionId ?? null,
    consent: false,
  };
}

/** The stored channel, only if it is still one of the three this form offers. */
function channelOf(value: string | null | undefined): ContactChannel | null {
  return value === "phone" || value === "whatsapp" || value === "both" ? value : null;
}

/**
 * Rebuilds the form field by field, so keys of questions the form no longer asks are dropped, and
 * clears values that no longer exist in the Back Office lists.
 */
function sanitize(form: FormState, props: RegisterWizardProps): FormState {
  const has = (list: { id: string }[], id: unknown) => (typeof id === "string" && list.some((o) => o.id === id) ? id : null);
  const text = (value: unknown) => (typeof value === "string" ? value : "");
  const yesNo = (value: unknown) => (typeof value === "boolean" ? value : null);
  const governorateIds = new Set(props.governorates.map((g) => g.id));
  return {
    fullName: text(form.fullName),
    phone: text(form.phone),
    whatsappSame: form.whatsappSame !== false,
    whatsapp: text(form.whatsapp),
    email: text(form.email),
    governorateId: form.governorateId && governorateIds.has(form.governorateId) ? form.governorateId : null,
    livesAbroad: form.livesAbroad === true,
    investAnywhere: form.investAnywhere === true,
    investGovernorateIds: Array.isArray(form.investGovernorateIds) ? form.investGovernorateIds.filter((id) => governorateIds.has(id)) : [],
    goalOptionId: has(props.goals, form.goalOptionId),
    wantsVisit: yesNo(form.wantsVisit),
    wantsBankFinancing: yesNo(form.wantsBankFinancing),
    contactChannel: form.contactChannel && form.contactChannel in CHANNEL_LABELS ? form.contactChannel : null,
    contactTimeOptionId: has(props.contactTimes, form.contactTimeOptionId),
    consent: false,
  };
}

function yesNoLabel(t: Translate, choices: YesNoChoice[], value: boolean | null): string {
  return t(choices.find((choice) => choice.value === value)?.label ?? NO_ANSWER);
}

/** The settings key of what is wrong with a phone number, or null. */
function phoneError(value: string, allowInternational: boolean): string | null {
  const compact = toWesternDigits(value).replace(/[\s.\-()]/g, "");
  if (!compact) return "ui.register.error_phone_required";
  const local = compact.replace(/^(\+216|00216)/, "");
  if (/^[2-9]\d{7}$/.test(local)) return null;
  const international = /^(\+|00)/.test(compact);
  if (international && !allowInternational) return "ui.register.error_phone_not_tunisian";
  if (international && /^(\+|00)[1-9]\d{6,14}$/.test(compact)) return null;
  return "ui.errors.invalid_phone";
}

function validateStep(step: number, form: FormState, props: RegisterWizardProps, t: Translate): Errors {
  const errors: Errors = {};
  if (step === 1) {
    if (form.fullName.trim().length < 3) errors.fullName = t("ui.errors.invalid_full_name");
    const phone = phoneError(form.phone, props.allowInternationalPhone);
    if (phone) errors.phone = t(phone);
    if (!form.whatsappSame) {
      const whatsapp = phoneError(form.whatsapp, true);
      if (whatsapp) errors.whatsapp = t(form.whatsapp.trim() ? whatsapp : "ui.register.error_whatsapp_required");
    }
    if (form.email.trim() && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email.trim())) {
      errors.email = t("ui.errors.invalid_email");
    }
    if (!form.governorateId) errors.governorateId = t("ui.register.error_governorate");
  }
  if (step === 2 && !form.investAnywhere && form.investGovernorateIds.length === 0) {
    errors.investGovernorateIds = t("ui.errors.invest_location_required");
  }
  if (step === 3 && !form.goalOptionId) errors.goalOptionId = t("ui.register.error_goal");
  if (step === 5 && !form.contactChannel) errors.contactChannel = t("ui.register.error_contact_channel");
  if (step === 6 && !form.consent) errors.consent = t("ui.errors.consent_required");
  return errors;
}

/**
 * THE REQUEST FORM, ONE SLIDE AT A TIME (owner, 2026-12-11: «every single slide fits on screen, no scrolling —
 * if necessary reduce the questions per slide and create new slides»; «the auto next removed, they hit next»).
 *
 * The six sections the checks and the database speak in (validateStep, actions.ts ERROR_STEP) are asked on
 * seven slides: «بياناتك» was a screen and a half on a phone, so who you are and where you live are now two
 * slides, and the optional e-mail moved beside the other ways of being reached. `fields` names the answers a
 * slide owns — a slide is checked on those alone, and a wrong one is shown ON it.
 */
type SlideKey = "who" | "home" | "where" | "goal" | "visit" | "contact" | "review";

const SLIDES: { key: SlideKey; title: string; art: string; fields: (keyof FormState)[] }[] = [
  { key: "who", title: "ui.register.step_identity", art: "/auth/i-profile.webp", fields: ["fullName", "phone", "whatsapp"] },
  { key: "home", title: "ui.register.review_residence", art: "/auth/i-map.webp", fields: ["governorateId"] },
  { key: "where", title: "ui.register.step_location", art: "/icons3d/pin.webp", fields: ["investGovernorateIds"] },
  { key: "goal", title: "ui.register.step_goal", art: "/auth/i-target.webp", fields: ["goalOptionId"] },
  { key: "visit", title: "ui.register.step_visit", art: "/auth/i-gate.webp", fields: [] },
  { key: "contact", title: "ui.register.step_contact", art: "/auth/i-contact.webp", fields: ["contactChannel", "email"] },
  { key: "review", title: "ui.register.step_review", art: "/auth/i-clipboard.webp", fields: ["consent"] },
];
const LAST = SLIDES.length - 1;
const slideIndex = (key: SlideKey) => SLIDES.findIndex((slide) => slide.key === key);

/** Where the server's «reopen section n» lands: the first slide of that section. */
const SECTION_SLIDE: Record<number, SlideKey> = { 1: "who", 2: "where", 3: "goal", 4: "visit", 5: "contact", 6: "review" };
const SECTIONS = 6;

/** What is wrong on one slide: every section's check, kept only for the answers this slide owns. */
function slideErrors(slide: SlideKey, form: FormState, props: RegisterWizardProps, t: Translate): Errors {
  const all: Errors = {};
  for (let section = 1; section <= SECTIONS; section += 1) Object.assign(all, validateStep(section, form, props, t));
  const mine: Errors = {};
  for (const field of SLIDES[slideIndex(slide)].fields) {
    if (all[field]) mine[field] = all[field];
  }
  return mine;
}

export function RegisterWizard(props: RegisterWizardProps) {
  const { recap, choices } = props;
  const t = useT();
  const router = useRouter();
  const localHref = useLocaleHref();
  const separator = useDir() === "rtl" ? "، " : ", ";
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  /** Set while the visitor fixes one answer from the review slide, so «التالي» returns there. */
  const [backToReview, setBackToReview] = useState(false);
  const [form, setForm] = useState<FormState>(() => emptyForm(props));
  const [errors, setErrors] = useState<Errors>({});
  /** Goes up with every refused «التالي»: the wrong answer shakes again and takes the focus again. */
  const [round, setRound] = useState(0);
  const [submitError, setSubmitError] = useState<SubmitError | null>(null);
  const [requestNo, setRequestNo] = useState<string | null>(null);
  const [honeypot, setHoneypot] = useState("");
  const [pending, startTransition] = useTransition();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const draftLoaded = useRef(false);
  const firstRender = useRef(true);

  // LEAD-07: keep answers in this browser so a reload does not lose them. Nothing is sent before submit.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY) ?? localStorage.getItem(PREVIOUS_DRAFT_KEY);
      for (const key of OLD_DRAFT_KEYS) localStorage.removeItem(key);
      if (raw) {
        const draft = JSON.parse(raw) as Draft;
        // A DRAFT LEFT BY SOMEBODY ELSE IS DROPPED, NOT MERGED (0147). This is one browser on one phone,
        // and families share phones: restoring an abandoned draft over a signed-in buyer's own details
        // would put another person's name and number on his request. The draft carries whose it is, and a
        // draft from before this was recorded has no owner at all — which, once someone is signed in, is
        // exactly the case that cannot be trusted. Only the person's own draft, or any draft at all when
        // nobody is signed in, survives.
        const mine = props.prefill ? draft.personId === props.prefill.personId : true;
        if (mine) {
          // `visit=1` in the link wins over an older draft.
          const fromLink: Partial<FormState> = props.initialWantsVisit ? { wantsVisit: true } : {};
          // eslint-disable-next-line react-hooks/set-state-in-effect -- restoring browser-only state after hydration
          setForm((current) => sanitize({ ...current, ...draft, ...fromLink }, props));
        } else {
          localStorage.removeItem(DRAFT_KEY);
        }
      }
    } catch {
      // Ignore unreadable drafts.
    }
    draftLoaded.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once on mount
  }, []);

  useEffect(() => {
    if (!draftLoaded.current || requestNo) return;
    try {
      const draft: Draft = { ...form, personId: props.prefill?.personId ?? null };
      delete draft.consent;
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch {
      // Storage full or blocked: the form still works.
    }
  }, [form, requestNo, props.prefill]);

  // A new slide: its question takes the focus, so a screen reader hears it. Nothing scrolls — a slide is
  // one screen — except on the way out, to the top of the page that says «تمّ».
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    headingRef.current?.focus({ preventScroll: true });
    if (requestNo) window.scrollTo({ top: 0 });
  }, [index, requestNo]);

  // «It is here»: after a refused «التالي» the first wrong answer takes the focus. Declared after the effect
  // above on purpose — when the refusal also changes the slide, this one runs second and keeps the focus.
  useEffect(() => {
    if (round === 0) return;
    document.querySelector<HTMLElement>('[data-deck] [aria-invalid="true"], [data-deck] [data-error-anchor]')?.focus({ preventScroll: true });
  }, [round]);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  }

  function go(to: number) {
    if (to === index) return;
    setDirection(to > index ? 1 : -1);
    setIndex(to);
  }

  /** Refuse, and show where: on this slide, or on the one that holds the wrong answer. */
  function refuse(slide: SlideKey, found: Errors) {
    setErrors(found);
    setRound((n) => n + 1);
    go(slideIndex(slide));
  }

  function goNext() {
    const key = SLIDES[index].key;
    const found = slideErrors(key, form, props, t);
    if (Object.keys(found).length > 0) {
      refuse(key, found);
      return;
    }
    setErrors({});
    if (backToReview) {
      setBackToReview(false);
      go(LAST);
      return;
    }
    go(Math.min(index + 1, LAST));
  }

  function goBack() {
    setErrors({});
    setBackToReview(false);
    // Before the first question there is only the calculator, with every choice still in its address.
    if (index === 0) router.push(localHref(recap.editHref));
    else go(index - 1);
  }

  function submit() {
    if (pending) return;
    for (const slide of SLIDES) {
      const found = slideErrors(slide.key, form, props, t);
      if (Object.keys(found).length > 0) {
        refuse(slide.key, found);
        return;
      }
    }
    if (recap.error) {
      setSubmitError({ message: recap.error, calculator: true });
      return;
    }

    setSubmitError(null);
    const installments = choices.paymentMode === "installments";
    startTransition(async () => {
      try {
        const result = await submitInterest({
          fullName: form.fullName,
          phone: form.phone,
          whatsappSame: form.whatsappSame,
          whatsapp: form.whatsapp,
          email: form.email,
          governorateId: form.governorateId ?? 0,
          livesAbroad: form.livesAbroad,
          investAnywhere: form.investAnywhere,
          investGovernorateIds: form.investGovernorateIds,
          treeCountOptionId: choices.treeId,
          treeCountCustom: choices.treeId ? null : choices.treesCustom,
          scenarioId: choices.scenarioId,
          spacingClassId: choices.spacingId,
          paymentMode: choices.paymentMode,
          downPercentOptionId: installments ? choices.downPercentId : null,
          durationOptionId: installments ? choices.durationId : null,
          // 0164: whose tree it is and the name it was given on /start, both optional.
          treeForOptionId: choices.forId,
          treeName: choices.treeName,
          goalOptionId: form.goalOptionId ?? "",
          wantsVisit: form.wantsVisit,
          wantsBankFinancing: form.wantsBankFinancing,
          contactChannel: form.contactChannel ?? "phone",
          contactTimeOptionId: form.contactTimeOptionId,
          consent: true,
          website: honeypot,
          source: readVisitSource() as Record<string, string>,
        });
        if (result.ok) {
          setRequestNo(result.requestNo);
          // 0166: the simulation is sent; the home page stops offering to resume it.
          forgetStory();
          try {
            localStorage.removeItem(DRAFT_KEY);
          } catch {
            // Nothing to clean.
          }
        } else {
          setSubmitError({ message: result.message, calculator: result.calculator === true });
          const slide = result.step ? SECTION_SLIDE[result.step] : undefined;
          if (slide) go(slideIndex(slide));
        }
      } catch {
        setSubmitError({ message: t("ui.register.error_network"), calculator: false });
      }
    });
  }

  if (requestNo) {
    return (
      <Success
        requestNo={requestNo}
        // The account is offered only to someone who does not already have one (0149, the owner's answer «2»).
        invite={!props.prefill}
        form={form}
        contactTimes={props.contactTimes}
        rows={recap.rows}
        note={props.successNote}
        welcomeTitle={props.successWelcomeTitle}
        welcomeText={props.successWelcomeText}
        motivation={props.successMotivation}
        progressLabel={props.successProgressLabel}
        offers={props.offers}
        offersTitle={props.offersTitle}
        offersText={props.offersText}
        headingRef={headingRef}
      />
    );
  }

  const slide = SLIDES[index];
  const isLast = index === LAST;
  const governorateName = (id: number | null) => props.governorates.find((g) => g.id === id)?.name ?? null;
  const investPlaces = form.investAnywhere
    ? t("ui.register.anywhere")
    : props.governorates
        .filter((g) => form.investGovernorateIds.includes(g.id))
        .map((g) => g.name)
        .join(separator);
  const optionLabel = (list: Option[], id: string | null) => list.find((o) => o.id === id)?.label ?? null;
  const residenceTitle = t(form.livesAbroad ? "ui.register.abroad_governorate_label" : "ui.register.review_residence");
  const titleOf = (key: SlideKey) => (key === "home" ? residenceTitle : t(SLIDES[slideIndex(key)].title));

  // THE WRONG ANSWER. Every wrong field of the slide wears the red ring; the first of them — the one that
  // took the focus — carries the bubble that says what to do. Correct it and the bubble moves to the next.
  const firstWrong = slide.fields.find((field) => errors[field]);
  const shake = round % 2 === 0 ? "a" : "b";
  const bad = (field: keyof FormState) => (errors[field] ? shake : undefined);
  const tip = (field: keyof FormState, at: "label" | "answers" | "line" | "below") =>
    firstWrong === field && errors[field] ? <DeckTip key={round} text={errors[field]} at={at} end={at !== "label"} /> : null;

  // The picture side: the seven questions as a thread, each walked one with its answer and a way back.
  const answers: Record<SlideKey, string | null> = {
    who: form.fullName.trim() || null,
    home: governorateName(form.governorateId),
    where: investPlaces || null,
    goal: optionLabel(props.goals, form.goalOptionId),
    visit: form.wantsVisit === null ? null : yesNoLabel(t, VISIT_CHOICES, form.wantsVisit),
    contact: form.contactChannel ? t(CHANNEL_LABELS[form.contactChannel]) : null,
    review: null,
  };
  const thread: DeckThreadRow[] = SLIDES.map((item, position) => ({
    key: item.key,
    label: titleOf(item.key),
    value: position < index ? answers[item.key] : null,
    state: position < index ? "done" : position === index ? "now" : "todo",
    onClick:
      position < index
        ? () => {
            setErrors({});
            go(position);
          }
        : undefined,
  }));

  // What was chosen on the calculator, at the foot of the picture side, with the way back to change it.
  const figure = recap.rows.find((row) => row.key === "monthly") ?? recap.rows.find((row) => row.key === "total_price") ?? null;
  const trees = recap.rows.find((row) => row.key === "trees") ?? null;
  const aside = (
    <div className="dk-quote">
      <span className="dk-quote__label">{figure ? figure.label : recap.title}</span>
      <span className="dk-quote__figure">{(figure ?? trees)?.value}</span>
      {figure && trees ? <span className="dk-quote__day">{trees.value}</span> : null}
      <br />
      <Link href={recap.editHref} className="dk-quote__edit">
        <Icon name="pencil" className="" />
        {recap.editLabel}
      </Link>
    </div>
  );

  const showNotice = (index === 0 || isLast) && Boolean(props.notice);
  // A calculator answer is missing: nothing asked here can mend it, so the one way forward is the way back.
  const blocked = Boolean(recap.error);
  const alert = submitError ?? (recap.error ? { message: recap.error, calculator: true } : null);

  return (
    <>
      <FloatAlert
        text={alert?.message}
        pending={pending}
        action={alert?.calculator ? { href: recap.editHref, label: recap.editLabel } : undefined}
      />
      <DeckStage
        slideKey={slide.key}
        direction={direction}
        step={index + 1}
        total={SLIDES.length}
        stepText={t("ui.register.progress", { step: index + 1, total: SLIDES.length })}
        progressLabel={t("ui.register.progress_label")}
        screenTitle={props.screenTitle}
        homeHref={recap.editHref}
        homeLabel={recap.editLabel}
        badge={props.screenTitle}
        picture={slide.art}
        thread={thread}
        threadLabel={t("ui.register.progress_label")}
        aside={aside}
        title={titleOf(slide.key)}
        hint={slide.key === "visit" ? t("ui.register.visit_intro") : null}
        headingRef={headingRef}
        tray={
          showNotice ? (
            <div className="dk-tray dk-tray--note">
              <Icon name="shield" className="" />
              <span className="dk-tray__label">{props.notice}</span>
            </div>
          ) : null
        }
        back={{ label: index === 0 ? recap.editLabel : t("ui.register.back"), onClick: goBack }}
        note={
          showNotice ? (
            <>
              <Icon name="shield" className="" />
              {props.notice}
            </>
          ) : null
        }
        next={
          blocked ? (
            <DeckNext tone="gold" href={recap.editHref}>
              {recap.editLabel}
            </DeckNext>
          ) : (
            <DeckNext type="submit" tone={isLast ? "gold" : "forest"} pending={pending}>
              {t(isLast ? (pending ? "ui.register.sending" : "ui.register.submit") : "ui.register.next")}
            </DeckNext>
          )
        }
        form={{
          noValidate: true,
          onSubmit: (event) => {
            event.preventDefault();
            if (blocked) return;
            if (isLast) submit();
            else goNext();
          },
        }}
        extra={
          // Honeypot for bots; hidden from people and assistive technology
          <div aria-hidden="true" style={{ position: "absolute", width: 1, height: 1, padding: 0, margin: -1, overflow: "hidden", clipPath: "inset(50%)", whiteSpace: "nowrap", border: 0 }}>
            <label>
              Website
              <input tabIndex={-1} autoComplete="off" value={honeypot} onChange={(event) => setHoneypot(event.target.value)} />
            </label>
          </div>
        }
      >
        {slide.key === "who" ? (
          <>
            <div className="dk-form" data-two="">
              <Field id="fullName" label={t("ui.register.full_name_label")} icon="person" bad={bad("fullName")} tip={tip("fullName", "label")}>
                <input
                  id="fullName"
                  className="dk-input"
                  autoComplete="name"
                  value={form.fullName}
                  onChange={(event) => update("fullName", event.target.value)}
                  aria-invalid={Boolean(errors.fullName)}
                />
              </Field>
              <Field
                id="phone"
                label={t("ui.register.phone_label")}
                aside={t("ui.register.phone_hint")}
                bad={bad("phone")}
                tip={tip("phone", "label")}
                bare
              >
                {/* The code apart from the number (phone-field.tsx). It can be changed only where a foreign
                    number is accepted — the same setting the check above and the action read. */}
                <PhoneField
                  id="phone"
                  className="dk-input"
                  wrapperClassName="dk-f__box"
                  icon={<Icon name="phone" className="" />}
                  placeholder="98 123 456"
                  international={props.allowInternationalPhone}
                  value={form.phone}
                  onChange={(value) => update("phone", value)}
                  aria-invalid={Boolean(errors.phone)}
                />
              </Field>
              <Switch
                wide={form.whatsappSame}
                icon="whatsapp"
                label={t("ui.register.whatsapp_same")}
                checked={form.whatsappSame}
                onChange={(on) => update("whatsappSame", on)}
              />
              {!form.whatsappSame ? (
                <Field id="whatsapp" label={t("ui.register.whatsapp_label")} bad={bad("whatsapp")} tip={tip("whatsapp", "label")} bare>
                  <PhoneField
                    id="whatsapp"
                    className="dk-input"
                    wrapperClassName="dk-f__box"
                    icon={<Icon name="chat" className="" />}
                    placeholder="98 123 456"
                    value={form.whatsapp}
                    onChange={(value) => update("whatsapp", value)}
                    aria-invalid={Boolean(errors.whatsapp)}
                  />
                </Field>
              ) : null}
            </div>
            {/* Said once, on the slide that asks who the reader is, and at its foot: never in the way. */}
            <div className="dk-known">
              {props.prefill ? <PrefillNote name={props.prefill.fullName} returning={props.prefill.requests > 0} /> : <SignInHint />}
            </div>
          </>
        ) : null}

        {slide.key === "home" ? (
          <fieldset>
            <legend className="sr-only">{residenceTitle}</legend>
            <div className="dk-stack">
              {/* Asked BEFORE the governorate, because it changes what that question means: a Tunisian in Lyon
                  has no governorate of residence, he has one he is from. The switch rewrites the question
                  rather than hiding it — the matching and the CRM both read that column. */}
              <Switch
                icon="plane"
                label={t("ui.register.abroad_label")}
                line={t("ui.register.abroad_hint")}
                checked={form.livesAbroad}
                onChange={(on) => update("livesAbroad", on)}
              />
              <div className="dk-pick">
                <Chips
                  type="radio"
                  name="governorate"
                  options={props.governorates}
                  isOn={(id) => form.governorateId === id}
                  onToggle={(id) => update("governorateId", id)}
                  bad={bad("governorateId")}
                />
                {tip("governorateId", "answers")}
              </div>
            </div>
          </fieldset>
        ) : null}

        {slide.key === "where" ? (
          <fieldset>
            <legend className="sr-only">{t(slide.title)}</legend>
            <div className="dk-stack">
              <Switch
                icon="globe"
                label={t("ui.register.anywhere")}
                checked={form.investAnywhere}
                onChange={(on) => {
                  setForm((current) => ({ ...current, investAnywhere: on, investGovernorateIds: on ? [] : current.investGovernorateIds }));
                  setErrors((current) => ({ ...current, investGovernorateIds: undefined }));
                }}
              />
              <p className="dk-legend">{t("ui.register.or_pick_governorates")}</p>
              <div className="dk-pick">
                <Chips
                  type="checkbox"
                  name="investGovernorate"
                  options={props.governorates}
                  dim={form.investAnywhere}
                  isOn={(id) => form.investGovernorateIds.includes(id)}
                  onToggle={(id, on) => {
                    setForm((current) => ({
                      ...current,
                      investAnywhere: on ? false : current.investAnywhere,
                      investGovernorateIds: on
                        ? [...current.investGovernorateIds, id]
                        : current.investGovernorateIds.filter((other) => other !== id),
                    }));
                    setErrors((current) => ({ ...current, investGovernorateIds: undefined }));
                  }}
                  bad={bad("investGovernorateIds")}
                />
                {tip("investGovernorateIds", "answers")}
              </div>
            </div>
          </fieldset>
        ) : null}

        {slide.key === "goal" ? (
          <fieldset>
            <legend className="sr-only">{t(slide.title)}</legend>
            <DeckGrid count={props.goals.length} cols={props.goals.length > 4 ? "s2 l2" : ""} bad={Boolean(errors.goalOptionId)}>
              {props.goals.map((option, position) => (
                <li key={option.id}>
                  <label className="dk-opt">
                    <input
                      type="radio"
                      name="goal"
                      checked={form.goalOptionId === option.id}
                      onChange={() => update("goalOptionId", option.id)}
                      data-error-anchor={errors.goalOptionId && position === 0 ? "" : undefined}
                    />
                    <span className="dk-opt__words">
                      <span className="dk-opt__name">{option.label}</span>
                    </span>
                    <span className="dk-opt__tick">
                      <Icon name="check" className="" />
                    </span>
                  </label>
                </li>
              ))}
            </DeckGrid>
            {tip("goalOptionId", "answers")}
          </fieldset>
        ) : null}

        {/* Report v3 §40 asks whether the client wants a visit; §14 (decision N-9) records the wish for bank
            financing. Both optional: «التالي» walks on with neither answered. */}
        {slide.key === "visit" ? (
          <div className="dk-asks">
            <Ask
              name="wantsVisit"
              icon="pin"
              question={t("ui.register.visit_question")}
              hint={t("ui.register.visit_hint")}
              choices={VISIT_CHOICES}
              value={form.wantsVisit}
              onChange={(value) => update("wantsVisit", value)}
            />
            <Ask
              name="wantsBankFinancing"
              icon="banknote"
              question={t("ui.register.bank_question")}
              hint={t("ui.register.bank_hint")}
              choices={BANK_CHOICES}
              value={form.wantsBankFinancing}
              onChange={(value) => update("wantsBankFinancing", value)}
            />
          </div>
        ) : null}

        {slide.key === "contact" ? (
          <div className="dk-stack">
            <div className="dk-pick" data-fixed="" role="radiogroup" aria-labelledby="contact-channel-legend">
              <p id="contact-channel-legend" className="dk-legend">
                {t("ui.register.contact_channel_legend")}
              </p>
              <div className="dk-near">
              <div className="dk-seg" data-tiles="" data-dk-bad={bad("contactChannel")} style={{ "--n": 3 } as CSSProperties}>
                {(Object.keys(CHANNEL_LABELS) as ContactChannel[]).map((channel, position) => (
                  <label key={channel}>
                    <input
                      type="radio"
                      name="contactChannel"
                      checked={form.contactChannel === channel}
                      onChange={() => update("contactChannel", channel)}
                      data-error-anchor={errors.contactChannel && position === 0 ? "" : undefined}
                    />
                    <span className="dk-seg__marks" aria-hidden="true">
                      {CHANNEL_ICONS[channel].map((name) => (
                        <Icon key={name} name={name} className="" />
                      ))}
                    </span>
                    <span>{t(CHANNEL_LABELS[channel])}</span>
                  </label>
                ))}
              </div>
              {tip("contactChannel", "line")}
              </div>
            </div>

            {props.contactTimes.length > 0 ? (
              <div className="dk-pick" data-fixed="" role="radiogroup" aria-labelledby="contact-time-legend">
                <p id="contact-time-legend" className="dk-legend">
                  {t("ui.register.contact_time_legend")}
                </p>
                <div className="dk-seg" data-phone-two="" style={{ "--n": props.contactTimes.length + 1 } as CSSProperties}>
                  {props.contactTimes.map((time) => (
                    <label key={time.id}>
                      <input
                        type="radio"
                        name="contactTime"
                        checked={form.contactTimeOptionId === time.id}
                        onChange={() => update("contactTimeOptionId", time.id)}
                      />
                      <span>{time.label}</span>
                    </label>
                  ))}
                  <label>
                    <input
                      type="radio"
                      name="contactTime"
                      checked={form.contactTimeOptionId === null}
                      onChange={() => update("contactTimeOptionId", null)}
                    />
                    <span>{t("ui.register.contact_time_any")}</span>
                  </label>
                </div>
              </div>
            ) : null}

            <div className="dk-form">
              <Field id="email" label={t("ui.register.email_label")} icon="mail" bad={bad("email")} tip={tip("email", "label")}>
                <input
                  id="email"
                  type="email"
                  inputMode="email"
                  dir="ltr"
                  className="dk-input"
                  autoComplete="email"
                  value={form.email}
                  onChange={(event) => update("email", event.target.value)}
                  aria-invalid={Boolean(errors.email)}
                />
              </Field>
            </div>
          </div>
        ) : null}

        {slide.key === "review" ? (
          <Review
            rows={[
              { slide: "who", label: t("ui.register.review_name"), value: form.fullName },
              { slide: "who", label: t("ui.register.review_phone"), value: form.phone, ltr: true },
              ...(!form.whatsappSame
                ? [{ slide: "who" as const, label: t("ui.register.review_whatsapp"), value: form.whatsapp, ltr: true }]
                : []),
              { slide: "home", label: residenceTitle, value: governorateName(form.governorateId) ?? "—" },
              { slide: "where", label: t("ui.register.review_invest_place"), value: investPlaces || "—" },
              { slide: "goal", label: t("ui.register.review_goal"), value: optionLabel(props.goals, form.goalOptionId) ?? "—" },
              { slide: "visit", label: t("ui.register.review_visit"), value: yesNoLabel(t, VISIT_CHOICES, form.wantsVisit) },
              { slide: "visit", label: t("ui.register.review_bank"), value: yesNoLabel(t, BANK_CHOICES, form.wantsBankFinancing) },
              {
                slide: "contact",
                label: t("ui.register.review_contact"),
                value: [
                  form.contactChannel ? t(CHANNEL_LABELS[form.contactChannel]) : null,
                  form.contactTimeOptionId
                    ? optionLabel(props.contactTimes, form.contactTimeOptionId)
                    : t("ui.register.contact_time_any"),
                ]
                  .filter(Boolean)
                  .join(" · "),
              },
              ...(form.email.trim()
                ? [{ slide: "contact" as const, label: t("ui.register.review_email"), value: form.email, ltr: true }]
                : []),
            ]}
            editLabel={t("ui.register.review_edit")}
            onEdit={(key) => {
              setErrors({});
              setBackToReview(true);
              go(slideIndex(key));
            }}
            consentText={props.consentText}
            consent={form.consent}
            onConsent={(on) => update("consent", on)}
            bad={bad("consent")}
            tip={tip("consent", "below")}
          />
        ) : null}
      </DeckStage>
    </>
  );
}

// ---------------------------------------------------------------------------
// The pieces a slide is made of (their look: app/deck.css, «the request form's own pieces»)
// ---------------------------------------------------------------------------

/** The picture of each way of being reached — «both» is the two of them, side by side. */
const CHANNEL_ICONS: Record<ContactChannel, IconName[]> = { phone: ["phone"], whatsapp: ["whatsapp"], both: ["phone", "whatsapp"] };

/**
 * One typed answer: its name, then its box with the field's picture in it. `bare` is for a field that brings
 * its own box (the phone field). The bubble of a wrong answer stands on the label's line — the far end of it,
 * where the example was — so nothing on the slide moves to make room.
 */
function Field({
  id,
  label,
  aside,
  icon,
  bad,
  tip,
  bare = false,
  children,
}: {
  id: string;
  label: string;
  /** A short example at the end of the label's line. */
  aside?: string;
  icon?: IconName;
  bad?: string;
  tip?: ReactNode;
  bare?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="dk-f" data-dk-bad={bad}>
      <label className="dk-f__label" htmlFor={id}>
        <span>{label}</span>
        {aside && !tip ? <small>{aside}</small> : null}
      </label>
      {bare ? (
        children
      ) : (
        <span className="dk-f__box">
          {icon ? <Icon name={icon} className="" /> : null}
          {children}
        </span>
      )}
      {tip}
    </div>
  );
}

/** A yes-or-no asked as a switch. The whole line is the control: a real checkbox lies over it. */
function Switch({
  icon,
  label,
  line,
  checked,
  onChange,
  wide = true,
}: {
  icon: IconName;
  label: string;
  line?: string;
  checked: boolean;
  onChange: (on: boolean) => void;
  wide?: boolean;
}) {
  return (
    <label className="dk-switch" data-wide={wide ? "" : undefined}>
      <input type="checkbox" role="switch" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      <Icon name={icon} className="" />
      <span className="dk-switch__words">
        <b>{label}</b>
        {line ? <small>{line}</small> : null}
      </span>
      <i className="dk-switch__track" aria-hidden="true" />
    </label>
  );
}

/**
 * The governorates, all on the screen at once (owner, 2026-09-18, of the same list as full rows: «takes too
 * much space»): four abreast on a phone, six from there, sharing the height the slide has left. One of them
 * (where you live) or several (where you would invest) — the same chips, a radio or a checkbox underneath.
 */
function Chips({
  type,
  name,
  options,
  isOn,
  onToggle,
  bad,
  dim = false,
}: {
  type: "radio" | "checkbox";
  name: string;
  options: { id: number; name: string }[];
  isOn: (id: number) => boolean;
  onToggle: (id: number, on: boolean) => void;
  bad?: string;
  /** The list is set aside by an answer above it («anywhere»), and still answers a tap. */
  dim?: boolean;
}) {
  const style = { "--r4": Math.ceil(options.length / 4), "--r6": Math.ceil(options.length / 6) } as CSSProperties;
  return (
    <ul className="dk-chips" data-dk-bad={bad} data-dim={dim ? "" : undefined} style={style}>
      {options.map((option, position) => (
        <li key={option.id} style={{ "--i": position } as CSSProperties}>
          <label className="dk-chip">
            <input
              type={type}
              name={name}
              checked={isOn(option.id)}
              onChange={(event) => onToggle(option.id, event.target.checked)}
              data-error-anchor={bad && position === 0 ? "" : undefined}
            />
            <span>{option.name}</span>
          </label>
        </li>
      ))}
    </ul>
  );
}

/** A question with its two answers beside it (under it on a phone). */
function Ask({
  name,
  icon,
  question,
  hint,
  choices,
  value,
  onChange,
}: {
  name: string;
  icon: IconName;
  question: string;
  hint: string;
  choices: YesNoChoice[];
  value: boolean | null;
  onChange: (value: boolean) => void;
}) {
  const t = useT();
  return (
    <div className="dk-ask" role="radiogroup" aria-labelledby={`${name}-q`}>
      <span className="dk-ask__mark" aria-hidden="true">
        <Icon name={icon} className="" />
      </span>
      <span className="dk-ask__words">
        <span id={`${name}-q`} className="dk-ask__q">
          {question}
        </span>
        <span className="dk-ask__hint">{hint}</span>
      </span>
      <div className="dk-seg">
        {choices.map((choice) => (
          <label key={String(choice.value)}>
            <input type="radio" name={name} checked={value === choice.value} onChange={() => onChange(choice.value)} />
            <span>{t(choice.label)}</span>
          </label>
        ))}
      </div>
    </div>
  );
}

/**
 * «راجع طلبك»: every answer in a cell that opens its slide again (the whole cell is the button), then the
 * agreement. The same cells as the calculator's last slide, so the two reviews read as one.
 */
function Review({
  rows,
  editLabel,
  onEdit,
  consentText,
  consent,
  onConsent,
  bad,
  tip,
}: {
  rows: { slide: SlideKey; label: string; value: string; ltr?: boolean }[];
  editLabel: string;
  onEdit: (slide: SlideKey) => void;
  consentText: string;
  consent: boolean;
  onConsent: (on: boolean) => void;
  bad?: string;
  tip: ReactNode;
}) {
  const style = { "--r2": Math.ceil(rows.length / 2), "--r3": Math.ceil(rows.length / 3) } as CSSProperties;
  return (
    <div className="dk-sum">
      <dl className="dk-sum__grid" data-wrap="" style={style}>
        {rows.map((row) => (
          <div key={row.label} className="dk-sum__cell">
            <dt>{row.label}</dt>
            <dd>
              <span dir={row.ltr ? "ltr" : undefined} style={row.ltr ? { textAlign: "end" } : undefined}>
                {row.value}
              </span>
            </dd>
            <button type="button" onClick={() => onEdit(row.slide)} aria-label={`${editLabel}: ${row.label}`}>
              <Icon name="pencil" className="" />
            </button>
          </div>
        ))}
      </dl>
      <div className="dk-pick" data-fixed="">
        <label className="dk-consent" data-dk-bad={bad}>
          <input type="checkbox" checked={consent} onChange={(event) => onConsent(event.target.checked)} aria-invalid={Boolean(bad)} />
          <i className="dk-consent__box" aria-hidden="true">
            <Icon name="check" className="" />
          </i>
          <span>{consentText}</span>
        </label>
        {tip}
      </div>
    </div>
  );
}

function Success({
  requestNo,
  invite,
  form,
  contactTimes,
  rows,
  note,
  welcomeTitle,
  welcomeText,
  motivation,
  progressLabel,
  offers,
  offersTitle,
  offersText,
  headingRef,
}: {
  requestNo: string;
  /** Offer the reader an account: true only when nobody is signed in. */
  invite: boolean;
  form: FormState;
  contactTimes: Option[];
  rows: RecapRow[];
  note: string;
  welcomeTitle: string;
  welcomeText: string;
  motivation: string;
  progressLabel: string;
  offers: SuccessOffer[];
  offersTitle: string;
  offersText: string;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
}) {
  const t = useT();
  const [copied, setCopied] = useState(false);
  /** The confirmation is a popup over this page; closing it leaves the page standing. */
  const [open, setOpen] = useState(true);
  const dialogRef = useRef<HTMLDialogElement>(null);
  // The channel the request was sent with (submit() falls back to the phone, and step 5 requires one anyway).
  const channel: ContactChannel = form.contactChannel ?? "phone";
  const time = contactTimes.find((option) => option.id === form.contactTimeOptionId)?.label;
  /** «ابتداءً من {price} للزيتونة»: the words around the figure, so the figure keeps its own size. */
  const [priceBefore, priceAfter] = t("ui.register.offer_price_per_tree", { price: PRICE_SLOT }).split(PRICE_SLOT);
  // The total price appears only when it was shown in the recap, i.e. while prices were open to this visitor.
  const recap = SUCCESS_ROWS.flatMap((key) => rows.filter((row) => row.key === key));
  const contactLine = time
    ? t("ui.register.success_contact_at_time", { channel, time })
    : t("ui.register.success_contact", { channel });

  /*
   * OPEN IS STATE AND THE DIALOG FOLLOWS IT — admin/v2/popup.tsx's rule, for its reasons: nothing reads
   * `ref.current` while rendering, and `onClose` keeps the boolean honest when the browser shuts the dialog
   * itself, which Esc does.
   *
   * THE HEADING TAKES THE FOCUS IN THE SAME BREATH AS THE CLOSE, and it belongs here rather than in the
   * button's handler. Everything behind a modal dialog is inert, so a focus() that runs before close() has
   * is a no-op and the reader is dropped on <body> — which is exactly what the first version did, measured
   * in the browser. One line after close() the page is live again and the heading can take it.
   */
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) {
      dialog.close();
      headingRef.current?.focus();
    }
  }, [open, headingRef]);

  const close = () => setOpen(false);

  async function copyNumber() {
    try {
      await navigator.clipboard.writeText(requestNo);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  /** The same button in the popup and on the page, because the number must be copyable from either. */
  const copyButton = (
    <button type="button" className="btn btn-ghost min-h-10 shrink-0 text-sm" onClick={() => void copyNumber()}>
      {t(copied ? "ui.register.number_copied" : "ui.register.copy_number")}
    </button>
  );

  // The medal, not a drawn tick (owner, 2026-12-11: only the icons made for the site).
  const tick = <img className="au-done__medal" src={authArt("medal")} alt="" />;

  return (
    <>
      {/*
        WHAT IS LEFT WHEN THE POPUP GOES, and it is deliberately not the celebration.

        The owner: «after submitting a form I don't like the page of ‹we got your thing›, make it a simple
        popup with an X». The page under it is not a second confirmation — it is the request number, kept
        where closing a dialog cannot lose it, his own words of welcome, and the offers he asked to appear
        after the send (2026-09-18). The interruption is the popup; this is the record.
      */}
      <div className="au">
      <div className="au-done">
        <div className="panel flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
          {tick}
          <div className="min-w-0 flex-1">
            <h1 ref={headingRef} tabIndex={-1} className="font-display text-lg font-bold text-forest outline-none">
              {t("ui.register.success_title")}
            </h1>
            <p className="mt-0.5 text-sm text-muted">
              {t("ui.register.request_number_label")}{" "}
              {/* AGZ-2026-000045 is Latin letters and digits: read left to right on an Arabic page too. */}
              <span dir="ltr" className="font-semibold text-ink tabular-nums">
                {requestNo}
              </span>
            </p>
          </div>
          {copyButton}
        </div>

        {welcomeText ? <p className="mt-6 leading-7 text-ink/80">{welcomeText}</p> : null}

        {recap.length > 0 ? (
          <dl className="panel mt-6 divide-y divide-line px-4">
            {recap.map((row) => (
              <div key={row.key} className="flex items-start justify-between gap-4 py-2.5">
                <dt className="text-sm text-muted">{row.label}</dt>
                <dd className="text-end font-semibold text-ink tabular-nums">{row.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}

        {motivation ? (
          <p className="mt-6 rounded-2xl bg-leaf-soft/70 px-5 py-4 font-medium leading-7 text-forest">{motivation}</p>
        ) : null}

        {/* After the request is in, never before it: the offer must not stand between the reader and sending. */}
        {invite ? <AccountInvite phone={form.phone} /> : null}

        <div className="mt-8 flex flex-wrap gap-3">
          {progressLabel ? (
            <Link href="/#million" className="btn btn-primary">
              {progressLabel}
            </Link>
          ) : null}
          <Link href="/" className="btn btn-secondary">
            {t("ui.register.home_link")}
          </Link>
        </div>

        {/* Owner 2026-09-18: «in the end show the current offers after the send». Each one opens its own page,
            where it has its own form; this screen never mixes the two flows. */}
        {offers.length > 0 && offersTitle ? (
          <section className="mt-12">
            <h2 className="text-center font-display text-2xl font-bold text-forest">{offersTitle}</h2>
            {offersText ? <p className="mx-auto mt-2 max-w-md text-center leading-7 text-muted">{offersText}</p> : null}
            <ul className="mt-6 grid gap-4 sm:grid-cols-2">
              {offers.map((offer) => (
                <li key={offer.code} className="card overflow-hidden">
                  <Link href={offer.href} className="block h-full focus-visible:outline-offset-[-2px]">
                    {offer.coverUrl ? (
                      // a remote cover, sized by its box
                      <img src={offer.coverUrl} alt={offer.coverAlt ?? ""} className="aspect-3/2 w-full object-cover" />
                    ) : null}
                    <div className="p-4">
                      <h3 className="font-semibold text-ink">{offer.name}</h3>
                      <p className="mt-0.5 text-sm text-muted">{offer.place}</p>
                      <dl className="mt-3 space-y-1.5 text-sm">
                        {offer.trees ? (
                          <div className="flex justify-between gap-3">
                            <dt className="text-muted">{t("ui.register.offer_trees")}</dt>
                            <dd className="font-semibold text-ink tabular-nums">{offer.trees}</dd>
                          </div>
                        ) : null}
                        {offer.areaPerTree ? (
                          <div className="flex justify-between gap-3">
                            <dt className="text-muted">{t("ui.register.offer_area_per_tree")}</dt>
                            <dd className="font-semibold text-ink tabular-nums">{offer.areaPerTree}</dd>
                          </div>
                        ) : null}
                      </dl>
                      {offer.pricePerTree ? (
                        <p className="mt-3 border-t border-line pt-3 text-sm">
                          {priceBefore ? <span className="text-muted">{priceBefore}</span> : null}
                          <span className="font-display text-xl font-bold text-forest tabular-nums">{offer.pricePerTree}</span>
                          {priceAfter ? <span className="text-muted">{priceAfter}</span> : null}
                        </p>
                      ) : null}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
      </div>

      {/*
        THE CONFIRMATION, AS A NATIVE <dialog>. showModal() gives the top layer, a real backdrop, Esc, focus
        trapping and inertness on everything behind — every one of which a div with a z-index has to
        reimplement, and the version everyone writes forgets the last three. It holds only what a visitor
        needs in the first ten seconds: that it arrived, the number, and who rings them. Everything longer
        is on the page behind, which is still there when this closes.
      */}
      <dialog
        ref={dialogRef}
        className="popup"
        aria-labelledby="register-success-title"
        onClose={close}
        onClick={(event) => {
          // The panel is a child, so a press that landed on it is not a press on the backdrop.
          if (event.target === dialogRef.current) close();
        }}
      >
        <div className="popup-panel">
          <div className="flex items-start gap-3 px-4 pt-4">
            {tick}
            <div className="min-w-0 flex-1">
              <h2 id="register-success-title" className="font-display text-xl font-bold text-forest">
                {t("ui.register.success_title")}
              </h2>
              {welcomeTitle ? <p className="mt-0.5 font-semibold text-gold">{welcomeTitle}</p> : null}
            </div>
            <button
              type="button"
              onClick={close}
              aria-label={t("ui.common.close")}
              className="grid size-8 shrink-0 place-items-center rounded-lg text-muted transition-colors hover:bg-paper hover:text-forest"
            >
              ✕
            </button>
          </div>

          <div className="px-4 pb-5 pt-4">
            <p className="text-sm text-muted">{t("ui.register.request_number_label")}</p>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
              <p dir="ltr" className="font-display text-3xl font-bold tracking-wide text-ink tabular-nums">
                {requestNo}
              </p>
              {copyButton}
            </div>
            <p className="mt-3 leading-7 text-muted">{contactLine}</p>
            {note ? <p className="mt-2 text-sm font-medium text-leaf">{note}</p> : null}
          </div>
        </div>
      </dialog>
    </>
  );
}
