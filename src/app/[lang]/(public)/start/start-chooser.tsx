"use client";

import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";

import { Bi, useShowsTwin } from "@/components/site/bilingual";
import { DeckGrid, DeckNext, DeckStage, DeckTip, type DeckThreadRow } from "@/components/site/deck/deck";
import { GrowthIcon } from "@/components/site/growth-icon";
import { Icon } from "@/components/site/icon";
import { saveStory } from "@/components/site/resume-story";
import { StoryIcon } from "@/components/site/story-icon";
import { OliveMark } from "@/components/site/tree-card";
import { toWesternDigits } from "@/lib/digits";
import { useFormat, useLocale, useLocaleHref } from "@/lib/i18n/client";
import { formatMessage } from "@/lib/i18n/message";
import type { PaymentMode, SpacingClass, TreeQuote } from "@/lib/tree-pricing";

import { quoteStart } from "./actions";
import {
  calculatorGap,
  calculatorQuery,
  calculatorSummary,
  normalizeTreeName,
  TREE_NAME_MAX,
  type CalculatorChoices,
  type Line,
  type SummaryCopy,
  type SummaryRowKey,
} from "./calculator-summary";

// Every `label`, `description` and `image_alt` below is in the page's language (config); every `…_fr` is the
// owner's French twin, which only the Arabic site prints (src/components/site/bilingual.tsx).
type TreeOption = {
  id: string;
  code: string | null;
  label: string;
  label_fr: string | null;
  min_number: number | null;
  max_number: number | null;
};
type Scenario = {
  id: string;
  code: string;
  label: string;
  label_fr: string | null;
  description: string | null;
  description_fr: string | null;
  is_any: boolean;
  icon_code: string | null;
  image_url: string | null;
  image_alt: string | null;
  image_alt_fr: string | null;
};
type ChoiceOption = { id: string; label: string; label_fr: string | null };
/** A spacing class with its name in the page's language (getCalculatorLists). */
type SpacingOption = SpacingClass & { label: string };

/** `start.tier_taglines`, one line per tree_count code plus "custom" for the free-number card (startTaglines). */
export type Taglines = Record<string, Line>;
/** `start.timeline` (0165): a stage of a young tree's life, `years` after the start (startTimeline). */
export type TimelineMilestone = { years: number; title: Line; line: Line | null };
/** `start.values`: the reassurance strip under the chooser. */
export type ValueIconKey = "people" | "leaf" | "hand" | "chart";
export type ValueItem = { icon: ValueIconKey; ar: string; fr?: string };

/** Every text on the page, resolved from `settings` on the server (MIL-02, PRN-02). */
export type StartCopy = SummaryCopy & {
  /** The phone bar: what this screen is, and where its way back goes. */
  screenTitle: string;
  homeLabel: string;
  /** What this page is, said on the page: «حاسبة تقديرية». Emptying `start.eyebrow` removes the badge. */
  eyebrow: string;
  title: string;
  titleFr: string;
  subtitle: string;
  subtitleFr: string;
  styleQuestion: string;
  styleQuestionFr: string;
  summaryTitle: string;
  summaryTitleFr: string;
  continue: string;
  continueFr: string;
  continueHint: string;
  continueHintFr: string;
  continueHintPayment: string;
  continueHintPaymentFr: string;
  continueHintInstallments: string;
  continueHintInstallmentsFr: string;
  /** The bubble on an installment question left without an answer (ui.errors.invalid_down_payment, …_duration). */
  pickDown: string;
  pickDuration: string;
  secureNote: string;
  secureNoteFr: string;
  customLabel: string;
  customLabelFr: string;
  customPlaceholder: string;
  customPlaceholderFr: string;
  /** Contains `{min}` and `{max}`. */
  customHint: string;
  customHintFr: string;
  spacingTitle: string;
  spacingTitleFr: string;
  spacingHint: string;
  spacingHintFr: string;
  spacingAny: string;
  spacingAnyFr: string;
  paymentTitle: string;
  paymentTitleFr: string;
  paymentHint: string;
  paymentHintFr: string;
  downPercentTitle: string;
  downPercentTitleFr: string;
  downPercentHint: string;
  downPercentHintFr: string;
  estimateNote: string;
  estimateNoteFr: string;
  /** 0164: «لمن الزيتونة؟» and the certificate preview. Each `…Fr` is the bilingual page's twin. */
  forTitle: string;
  forTitleFr: string;
  forSubtitle: string;
  forSubtitleFr: string;
  certTitle: string;
  certTitleFr: string;
  certBadge: string;
  certBadgeFr: string;
  certNameLabel: string;
  certNameLabelFr: string;
  certNamePlaceholder: string;
  certNamePlaceholderFr: string;
  certNameHint: string;
  certNameHintFr: string;
  certDefaultName: string;
  certDefaultNameFr: string;
  /** Contains `{for}`. */
  certFor: string;
  certForFr: string;
  certPending: string;
  certPendingFr: string;
  /** 0165: «زيتونتك عبر السنين». `timelineAgeThen` is ICU with `{age}`. */
  timelineTitle: string;
  timelineTitleFr: string;
  timelineNote: string;
  timelineNoteFr: string;
  timelineAgeLabel: string;
  timelineAgeLabelFr: string;
  timelineAgeThen: string;
  timelineAgeThenFr: string;
  /** The way back and forward between the questions. */
  back: string;
  next: string;
  /** Contains `{step}` and `{total}`. */
  stepOf: string;
  /** The progress bar's spoken name. */
  progressLabel: string;
  /** «تبديل» on a row of the figures. */
  edit: string;
  /** The summary read out to a screen reader: `{label}` `{value}` per row, rows joined, `{title}` `{rows}`. */
  announceRow: string;
  announceJoiner: string;
  announceSummary: string;
};

export type StartChooserProps = {
  /** 0164 «لمن الزيتونة؟»: the list `tree_for`, asked first; an empty list removes the question. */
  treeFor: TreeOption[];
  /** `start.for_lines`: the story line under each of those answers, by code. */
  forLines: Taglines;
  /** 0165 «زيتونتك عبر السنين»: the milestones, and the year they count from (this year, in Tunis). */
  timeline: TimelineMilestone[];
  startYear: number;
  treeCounts: TreeOption[];
  /** Offer types (ownership scenarios): one optional question (Q-6). */
  scenarios: Scenario[];
  /** Back Office spacing classes (docs/tree-area-and-cost.md); the question hides while there are none. */
  spacingClasses: SpacingOption[];
  /** Q-1: the down payment as a percentage of the cash total. */
  downPercents: ChoiceOption[];
  /** Report v3 §8: payment durations; the visitor never picks a monthly amount (§6). */
  durations: ChoiceOption[];
  copy: StartCopy;
  taglines: Taglines;
  customMin: number;
  customMax: number;
  /** Answers already in the URL: a home card, or «بدّل اختياراتك» on /register. */
  initial: CalculatorChoices;
  /** `visit=1` travels on to /register. */
  wantsVisit: boolean;
};

const QUOTE_DEBOUNCE_MS = 250;

/**
 * One question per slide, in this order; the ones without data or without installments drop out. The last
 * three used to be ONE screen three windows tall (owner, 2026-12-11: «every single slide fit on screen … if
 * necessary reduce questions per slide and create new slides»): naming the tree, its years ahead, and the
 * figures with the way to the request.
 */
type StepKey = "for" | "trees" | "spacing" | "type" | "payment" | "down" | "duration" | "name" | "years" | "summary";

/**
 * What each slide is about, as an object on the picture side: the site's own 3D pictures (public/icons3d,
 * public/auth). They stand on DARK green there — which they could not do while their soft shadow and rim were
 * the near-white of the sheet they were cut from (owner, 2026-12-11: «see how images look that bad?»); the
 * files were rebuilt that day with a real translucent shadow, and are the same picture on paper.
 */
const STEP_ART: Record<StepKey, string> = {
  for: "/icons3d/people.webp",
  trees: "/icons3d/tree.webp",
  spacing: "/icons3d/land.webp",
  type: "/auth/i-seedling.webp",
  payment: "/icons3d/coins.webp",
  down: "/icons3d/chart.webp",
  duration: "/icons3d/calendar.webp",
  name: "/icons3d/doc.webp",
  years: "/icons3d/sun.webp",
  summary: "/auth/i-clipboard.webp",
};

/** Rows read out in the status announcement; the rest stay visual so it remains short. */
const ANNOUNCED: Partial<Record<SummaryRowKey, "value" | "labelled">> = {
  trees: "value",
  area_per_tree: "labelled",
  type: "value",
  total_price: "labelled",
  payment: "value",
  down: "value",
  duration: "value",
  monthly: "labelled",
};

/** Where a bubble stands: on the answers of a slide, or on the box a number is typed in. */
type Tip = { step: StepKey; target: "answers" | "custom"; text: string; round: number };

/**
 * The calculator (MIL-01, P2-6): whose tree, how many, the area per tree, the offer type, then cash or
 * installments with a down payment percentage and a duration — then the tree's name, its years ahead and
 * the figures. Choices come from the Back Office lists (LEAD-01); areas and prices come from the database
 * quote. The answers continue to /register in the URL, so nothing is asked twice.
 *
 * ONE SLIDE, ONE SCREEN, AND THE VISITOR TURNS THE PAGE (owner, 2026-12-11: «every single slide fit on
 * screen, no scrolling … the auto next removed, they need to hit next simply»). An answer used to carry the
 * visitor on by itself (2026-09-16); it no longer does: choosing only chooses, and «التالي» is the one way
 * forward on every slide — which also means a wrong tap costs nothing. The stage, the grid that makes the
 * answers fit and the bubble that points at a missing one are the deck's (components/site/deck, app/deck.css).
 *
 * Owner, 2026-09-18: «الـMain Form موش عرض … هذا مثال تقديري لمشروع يناسب اختياراتك، موش عرض عقاري نهائي».
 * What keeps that true on screen: the page names itself a calculator in a badge on its picture side
 * (`start.eyebrow`), the figure that follows the answers stands on a dashed surface with the disclaimer
 * (`start.estimate_note`) under it, every price is prefixed «ابتداءً من», and the last slide carries the
 * disclaimer as its own second line.
 *
 * The figures follow every answer (owner, 2026-09-18: «التسعيرة في نفس الصفحة»): on the picture side from
 * 62rem, on one line above the bar on a phone.
 */
export function StartChooser({
  treeFor,
  forLines,
  timeline,
  startYear,
  treeCounts,
  scenarios,
  spacingClasses,
  downPercents,
  durations,
  copy,
  taglines,
  customMin,
  customMax,
  initial,
  wantsVisit,
}: StartChooserProps) {
  const locale = useLocale();
  const fmt = useFormat();
  const localeHref = useLocaleHref();
  const showsTwin = useShowsTwin();
  const [forId, setForId] = useState<string | null>(initial.forId);
  const [treeName, setTreeName] = useState(initial.treeName ?? "");
  const [treeId, setTreeId] = useState<string | null>(initial.treeId);
  const [custom, setCustom] = useState(initial.treesCustom !== null ? String(initial.treesCustom) : "");
  const [spacingId, setSpacingId] = useState<string | null>(initial.spacingId);
  const [spacingAnswered, setSpacingAnswered] = useState(initial.spacingId !== null);
  const [scenarioId, setScenarioId] = useState<string | null>(initial.scenarioId);
  const [paymentMode, setPaymentMode] = useState<PaymentMode | null>(initial.paymentMode);
  const [downId, setDownId] = useState<string | null>(initial.downPercentId);
  const [durationId, setDurationId] = useState<string | null>(initial.durationId);
  const [ageText, setAgeText] = useState("");
  const [quote, setQuote] = useState<TreeQuote | null>(null);
  const [quoting, setQuoting] = useState(false);
  const quoteSeq = useRef(0);
  const [announcement, setAnnouncement] = useState("");
  const [direction, setDirection] = useState<1 | -1>(1);
  const [tip, setTip] = useState<Tip | null>(null);
  /** Goes up with every answer: the way forward lights once for each. */
  const [answered, setAnswered] = useState(0);
  const groupId = useId();
  const customInputId = `${groupId}-custom`;
  const nameInputId = `${groupId}-tree-name`;
  const ageInputId = `${groupId}-child-age`;
  const headingRef = useRef<HTMLHeadingElement>(null);
  const customRef = useRef<HTMLInputElement>(null);
  /** True while the visitor changes one answer from «مشروعك المبدئي», so «التالي» returns there. */
  const [editing, setEditing] = useState(false);

  const customNumber = custom === "" ? null : Number(custom);
  const customValid =
    customNumber !== null && Number.isInteger(customNumber) && customNumber >= customMin && customNumber <= customMax;
  const customSelected = treeId === null && customValid;
  const customInvalid = custom !== "" && !customValid;

  const chosenFor = forId ? treeFor.find((option) => option.id === forId) : undefined;
  const chosenTree = treeId ? treeCounts.find((option) => option.id === treeId) : undefined;
  const chosenScenario = scenarioId ? scenarios.find((option) => option.id === scenarioId) : undefined;
  const chosenSpacing = spacingId ? spacingClasses.find((option) => option.id === spacingId) : undefined;
  const chosenDown = downId ? downPercents.find((option) => option.id === downId) : undefined;
  const chosenDuration = durationId ? durations.find((option) => option.id === durationId) : undefined;
  const hasTrees = Boolean(chosenTree) || customSelected;
  const installments = paymentMode === "installments";

  // Only the questions this site actually asks: an empty Back Office list removes its slide.
  const steps = useMemo<StepKey[]>(() => {
    // 0164: the story comes before any number — whose tree this is.
    const list: StepKey[] = treeFor.length > 0 ? ["for", "trees"] : ["trees"];
    if (spacingClasses.length > 0) list.push("spacing");
    if (scenarios.length > 0) list.push("type");
    list.push("payment");
    if (installments && downPercents.length > 0) list.push("down");
    if (installments && durations.length > 0) list.push("duration");
    // 0164 and 0165, each on a slide of its own now: the tree's name, then the years ahead of it.
    list.push("name");
    if (timeline.length > 0) list.push("years");
    list.push("summary");
    return list;
  }, [treeFor.length, spacingClasses.length, scenarios.length, installments, downPercents.length, durations.length, timeline.length]);

  // Coming back from /register with every answer in the URL lands on the figures, not on question one.
  const [step, setStep] = useState<StepKey>(() => {
    const missing = calculatorGap(
      {
        treeId: initial.treeId,
        treesCustom: initial.treesCustom,
        scenarioId: initial.scenarioId,
        spacingId: initial.spacingId,
        paymentMode: initial.paymentMode,
        downPercentId: initial.downPercentId,
        durationId: initial.durationId,
        forId: initial.forId,
        treeName: initial.treeName,
      },
      { downPercents: downPercents.length, durations: durations.length },
    );
    if (missing === null) return "summary";
    // A home card «لمن الزيتونة؟» arrives with its answer and opens on the tree count; anyone else starts with it.
    if (initial.treeId === null && initial.treesCustom === null) {
      return treeFor.length > 0 && initial.forId === null ? "for" : "trees";
    }
    if (initial.paymentMode === null) return spacingClasses.length > 0 && initial.spacingId === null ? "spacing" : "payment";
    return missing === "duration_required" ? "duration" : "down";
  });

  // Switching back to cash removes the two installment slides, so a slide that no longer exists reads as the summary.
  const activeStep: StepKey = steps.includes(step) ? step : "summary";
  const index = Math.max(steps.indexOf(activeStep), 0);
  const isSummary = activeStep === "summary";

  /** Go to a slide. `forEdit` marks a visit made from the figures, which «التالي» ends by returning there. */
  const move = (next: StepKey, forEdit = false) => {
    setEditing(forEdit);
    setTip(null);
    setDirection(steps.indexOf(next) >= index ? 1 : -1);
    setStep(next);
  };

  /** «It is here»: the bubble on what is missing. A second press says it again, so it counts its rounds. */
  const fail = (target: Tip["target"], text: string) => {
    setTip((current) => ({ step: activeStep, target, text, round: (current?.round ?? 0) + 1 }));
    if (target === "custom") customRef.current?.focus();
  };

  /** An answer was given: whatever the bubble said is settled, and the way forward lights once. */
  const settle = () => {
    setTip(null);
    setAnswered((n) => n + 1);
  };

  const pickFor = (id: string) => {
    setForId(id);
    settle();
  };

  const pickTier = (id: string) => {
    setTreeId(id);
    setCustom("");
    settle();
  };

  const typeCustom = (raw: string) => {
    const digits = toWesternDigits(raw).replace(/\D/g, "");
    setCustom(digits);
    if (digits !== "") setTreeId(null);
    setTip(null);
  };

  const pickSpacing = (id: string | null) => {
    setSpacingId(id);
    setSpacingAnswered(true);
    if (id === null) setQuote(null);
    settle();
  };

  const pickPayment = (mode: PaymentMode) => {
    // Cash has no installment questions: the step list above rebuilds before «التالي» is pressed.
    setPaymentMode(mode);
    settle();
  };

  // «اقترحولي» has no lower bound, so the quote then carries per-tree figures only.
  const quoteTrees = chosenTree ? chosenTree.min_number : customSelected ? customNumber : null;
  const quoteDown = installments ? downId : null;
  const quoteDuration = installments ? durationId : null;

  useEffect(() => {
    const seq = ++quoteSeq.current;
    if (!spacingId) return;
    const timer = setTimeout(() => {
      setQuoting(true);
      quoteStart({
        spacingClassId: spacingId,
        trees: quoteTrees,
        paymentMode,
        downPercentOptionId: quoteDown,
        durationOptionId: quoteDuration,
      })
        .catch(() => null)
        .then((result) => {
          // Server Actions run one after another; only the answer to the latest choice may land.
          if (seq !== quoteSeq.current) return;
          setQuote(result);
          setQuoting(false);
        });
    }, QUOTE_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [spacingId, quoteTrees, paymentMode, quoteDown, quoteDuration]);

  // Only what was actually chosen travels; /register checks each id against the same lists.
  const choices: CalculatorChoices = {
    treeId: chosenTree?.id ?? null,
    treesCustom: customSelected ? customNumber : null,
    scenarioId: chosenScenario?.id ?? null,
    spacingId: chosenSpacing?.id ?? null,
    paymentMode,
    downPercentId: chosenDown?.id ?? null,
    durationId: chosenDuration?.id ?? null,
    forId: chosenFor?.id ?? null,
    treeName: normalizeTreeName(treeName),
  };
  // /register cannot ask these again, so the last slide opens it only once the database would accept the answers.
  const gap = calculatorGap(choices, { downPercents: downPercents.length, durations: durations.length });
  const query = calculatorQuery(choices, wantsVisit);
  // The query is the /start ⇄ /register contract and never changes with the language; the path does (Link).
  const href = `/register?${query}`;

  // A reload, a shared link or the browser's back button keep the answers: they live in the address. The router's own
  // history state travels along: replacing it with null loses what the App Router keeps there, and the next click on a
  // link («سجّل اهتمامك») lands on a blank screen.
  useEffect(() => {
    window.history.replaceState(window.history.state, "", localeHref(query ? `/start?${query}` : "/start"));
  }, [query, activeStep, localeHref]);

  // 0166 «زيتونتك مازالت تستنّى»: once a tree count is chosen, the simulation is kept in this browser so the home
  // page and the story pages can bring the visitor back to it. Sending the request forgets it (register-wizard).
  useEffect(() => {
    if (!hasTrees || !query) return;
    saveStory({ query, name: normalizeTreeName(treeName) });
  }, [query, hasTrees, treeName]);

  // Each slide is a new question: a reader hears its title. Nothing scrolls — a slide is one screen.
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    headingRef.current?.focus({ preventScroll: true });
  }, [activeStep]);

  const customHintAr = formatMessage(locale, copy.customHint, { min: customMin, max: customMax });

  // The figures leave the screen while a newer quote loads: a placeholder stands in for them, because a
  // dimmed old price is still an old price. They are only ever the quote for the spacing class that was asked.
  const shownQuote = spacingId ? quote : null;
  const busy = quoting && spacingId !== null;
  const summary = calculatorSummary({
    copy,
    tree: chosenTree ?? null,
    treesCustom: choices.treesCustom,
    scenario: chosenScenario ?? null,
    withSpacing: spacingClasses.length > 0,
    areaPerTreeM2: chosenSpacing?.area_m2 ?? null,
    paymentMode,
    downPercent: chosenDown ?? null,
    duration: chosenDuration ?? null,
    quote: shownQuote,
  });
  const rowValue = (key: SummaryRowKey) => summary.rows.find((row) => row.key === key)?.value ?? null;

  // Read the summary out once the visitor reaches it, not on every question.
  // One language, the page's: the twin is for the eye.
  const summaryText = [
    ...summary.rows.map((row) => {
      const mode = ANNOUNCED[row.key];
      if (!mode || !row.value) return null;
      return mode === "labelled" ? formatMessage(locale, copy.announceRow, { label: row.label.ar, value: row.value.ar }) : row.value.ar;
    }),
    summary.notice?.ar,
  ]
    .filter(Boolean)
    .join(`${copy.announceJoiner} `);
  const summaryAnnouncement = summaryText
    ? formatMessage(locale, copy.announceSummary, { title: copy.summaryTitle, rows: summaryText })
    : "";
  useEffect(() => {
    if (!isSummary) return;
    const timer = setTimeout(() => setAnnouncement(summaryAnnouncement), 900);
    return () => clearTimeout(timer);
  }, [summaryAnnouncement, isSummary]);

  /**
   * The figure everything leads with, because a number is read before its name: the monthly instalment once the
   * visitor picked instalments, the total of the request otherwise. It is the quote's own row, moved to the head
   * — and taken out of the list underneath, so the same amount is never printed twice.
   */
  const leadKey: SummaryRowKey | null = summary.rows.some((row) => row.key === "monthly" && row.value)
    ? "monthly"
    : summary.rows.some((row) => row.key === "total_price" && row.value)
      ? "total_price"
      : null;
  const leadRow = leadKey ? (summary.rows.find((row) => row.key === leadKey) ?? null) : null;
  // 0168 «التقسيط بلغة النهار»: under the monthly only, the figure it restates.
  const perDay = leadKey === "monthly" ? summary.perDay : null;
  const listRows = summary.rows.filter((row) => row.key !== leadKey && row.value !== null);

  const questionTitle: Record<StepKey, Line> = {
    for: { ar: copy.forTitle, fr: copy.forTitleFr || null },
    trees: { ar: copy.title, fr: copy.titleFr || null },
    spacing: { ar: copy.spacingTitle, fr: copy.spacingTitleFr || null },
    type: { ar: copy.styleQuestion, fr: copy.styleQuestionFr || null },
    payment: { ar: copy.paymentTitle, fr: copy.paymentTitleFr || null },
    down: { ar: copy.downPercentTitle, fr: copy.downPercentTitleFr || null },
    duration: { ar: copy.rowDuration, fr: copy.rowDurationFr || null },
    name: { ar: copy.certNameLabel, fr: copy.certNameLabelFr || null },
    years: { ar: copy.timelineTitle, fr: copy.timelineTitleFr || null },
    summary: { ar: copy.summaryTitle, fr: copy.summaryTitleFr || null },
  };
  const questionHint: Partial<Record<StepKey, string>> = {
    for: copy.forSubtitle,
    trees: copy.subtitle,
    spacing: copy.spacingHint,
    payment: copy.paymentHint,
    down: copy.downPercentHint,
    name: copy.certNameHint,
    years: copy.timelineNote,
    summary: copy.estimateNote,
  };
  const hint = questionHint[activeStep];

  /** The slide a gap in the answers belongs to, and what its bubble says. */
  const gapTarget = (): { step: StepKey; text: string } | null =>
    gap === "invalid_tree_choice"
      ? { step: "trees", text: copy.continueHint }
      : gap === "invalid_payment_mode"
        ? { step: "payment", text: copy.continueHintPayment }
        : gap === "down_payment_percent_required"
          ? { step: "down", text: copy.pickDown }
          : gap === "duration_required"
            ? { step: "duration", text: copy.pickDuration }
            : null;

  /** «التالي»: the one way forward. A slide that needs an answer and has none says where it is missing. */
  const goNext = () => {
    if (activeStep === "trees" && !hasTrees) {
      return fail(customInvalid ? "custom" : "answers", customInvalid ? customHintAr : copy.continueHint);
    }
    if (activeStep === "payment" && !paymentMode) return fail("answers", copy.continueHintPayment);
    if (activeStep === "down" && !chosenDown) return fail("answers", copy.pickDown);
    if (activeStep === "duration" && !chosenDuration) return fail("answers", copy.pickDuration);
    if (isSummary) {
      // The link carries a complete request; this is only reached when an answer is still missing.
      const target = gapTarget();
      if (!target || !steps.includes(target.step)) return;
      move(target.step, true);
      setTip({ step: target.step, target: "answers", text: target.text, round: 1 });
      return;
    }
    // A change made from the figures returns to them — once it leaves nothing unanswered (installments
    // bring two questions of their own, and those are asked on the way back).
    if (editing && gap === null) return move("summary");
    const nextStep = steps[index + 1];
    if (nextStep) move(nextStep, editing);
  };
  const goBack = () => move(steps[Math.max(index - 1, 0)]);

  const tipHere = tip && tip.step === activeStep ? tip : null;
  const answersBad = tipHere?.target === "answers";
  const answersTip = answersBad ? <DeckTip key={tipHere.round} text={tipHere.text} at="answers" /> : null;

  // «The project so far», on the picture side: every slide, its answer once it has one, and the way back to it.
  const threadValue: Record<StepKey, string | null> = {
    for: chosenFor?.label ?? null,
    trees: rowValue("trees")?.ar ?? null,
    spacing: chosenSpacing ? fmt.formatArea(chosenSpacing.area_m2) : spacingAnswered ? copy.spacingAny : null,
    type: chosenScenario?.label ?? null,
    payment: paymentMode ? (rowValue("payment")?.ar ?? null) : null,
    down: chosenDown?.label ?? null,
    duration: chosenDuration?.label ?? null,
    name: normalizeTreeName(treeName),
    years: null,
    summary: null,
  };
  const threadName: Record<StepKey, string> = {
    for: copy.forTitle,
    trees: copy.rowTrees,
    spacing: copy.rowAreaPerTree,
    type: copy.rowType,
    payment: copy.rowPayment,
    down: copy.rowDown,
    duration: copy.rowDuration,
    name: copy.certTitle,
    years: copy.timelineTitle,
    summary: copy.summaryTitle,
  };
  const thread: DeckThreadRow[] = steps.map((key, position) => ({
    key,
    label: threadName[key],
    value: threadValue[key],
    state: position === index ? "now" : position < index ? "done" : "todo",
    // A slide already walked can be opened from here; one not reached yet cannot.
    onClick: position < index ? () => move(key, isSummary || editing) : undefined,
  }));

  // On the picture side: the figure that follows every answer, on its dashed «this is an estimate» surface.
  const quoteCard = isSummary ? null : leadRow?.value ? (
    <div className="dk-quote" data-busy={busy ? "" : undefined}>
      <span className="dk-quote__label">{leadRow.label.ar}</span>
      <span key={leadRow.value.ar} className="dk-quote__figure" data-fresh="">
        {leadRow.value.ar}
      </span>
      {perDay ? <span className="dk-quote__day">{perDay.ar}</span> : null}
      {copy.estimateNote ? <p className="dk-quote__note">{copy.estimateNote}</p> : null}
    </div>
  ) : copy.estimateNote ? (
    <div className="dk-quote">
      <p className="dk-quote__note">{copy.estimateNote}</p>
    </div>
  ) : null;

  // On a phone the same figure is one line above the bar. The last slide prints it in full instead.
  const tray =
    !isSummary && leadRow?.value ? (
      <div className="dk-tray" data-busy={busy ? "" : undefined}>
        <span className="dk-tray__label">
          {leadRow.label.ar}
          {perDay ? (
            <>
              {" · "}
              <b>{perDay.ar}</b>
            </>
          ) : null}
        </span>
        <span className="dk-tray__figure">{leadRow.value.ar}</span>
      </div>
    ) : null;

  const continueLabel = <Bi ar={copy.continue} fr={copy.continueFr} frClassName="" />;
  const next = isSummary ? (
    gap === null ? (
      <DeckNext tone="gold" href={href}>
        {continueLabel}
      </DeckNext>
    ) : (
      <DeckNext tone="gold" onClick={goNext}>
        {continueLabel}
      </DeckNext>
    )
  ) : (
    <DeckNext onClick={goNext} readyKey={answered > 0 ? answered : null}>
      {copy.next}
    </DeckNext>
  );

  return (
    <DeckStage
      slideKey={activeStep}
      direction={direction}
      step={index + 1}
      total={steps.length}
      stepText={formatMessage(locale, copy.stepOf, { step: index + 1, total: steps.length })}
      progressLabel={copy.progressLabel}
      screenTitle={copy.screenTitle}
      homeHref="/"
      homeLabel={copy.homeLabel}
      badge={copy.eyebrow || null}
      picture={STEP_ART[activeStep]}
      thread={thread}
      threadLabel={copy.summaryTitle}
      aside={quoteCard}
      title={<Bi ar={questionTitle[activeStep].ar} fr={questionTitle[activeStep].fr} frClassName="" />}
      hint={hint || null}
      headingRef={headingRef}
      tray={tray}
      back={index > 0 ? { label: copy.back, onClick: goBack } : null}
      note={
        isSummary && copy.secureNote ? (
          <>
            <Icon name="lock" className="" />
            <span>{copy.secureNote}</span>
          </>
        ) : null
      }
      next={next}
      onEnter={isSummary ? undefined : goNext}
    >
      {/* 0 · Whose tree it is (0164): the story before the numbers. Each answer is a list item of the Back
          Office (tree_for) with its own line (start.for_lines). A story, not a requirement: «التالي» walks on
          without one. */}
      {activeStep === "for" ? (
        <fieldset>
          <legend className="sr-only">{copy.forTitle}</legend>
          <DeckGrid count={treeFor.length} cols="s2 l2">
            {treeFor.map((option) => {
              const line = option.code ? forLines[option.code] : undefined;
              return (
                <li key={option.id}>
                  <label className="dk-opt">
                    <input type="radio" name={`${groupId}-for`} value={option.id} checked={forId === option.id} onChange={() => pickFor(option.id)} />
                    <span className="dk-opt__mark">
                      <StoryIcon code={option.code} className="" />
                    </span>
                    <span className="dk-opt__words">
                      <span className="dk-opt__name">
                        <Bi ar={option.label} fr={option.label_fr} frClassName="" />
                      </span>
                      {line ? <span className="dk-opt__line">{line.ar}</span> : null}
                    </span>
                    <span className="dk-opt__tick">
                      <Icon name="check" className="" />
                    </span>
                  </label>
                </li>
              );
            })}
          </DeckGrid>
        </fieldset>
      ) : null}

      {/* 1 · The tiers, as the Back Office wrote them (LEAD-01), plus a free number. */}
      {activeStep === "trees" ? (
        <fieldset>
          <legend className="sr-only">{copy.title}</legend>
          <DeckGrid count={treeCounts.length} cols={tileCols(treeCounts.length)} row="7.75rem" bad={answersBad}>
            {treeCounts.map((option) => {
              const tagline = option.code ? taglines[option.code] : undefined;
              return (
                <li key={option.id}>
                  <label className="dk-opt dk-opt--tile">
                    <input type="radio" name={`${groupId}-trees`} value={option.id} checked={treeId === option.id} onChange={() => pickTier(option.id)} />
                    {option.min_number ? (
                      <span className="dk-opt__tree">
                        <OliveMark trees={option.min_number} className="" />
                      </span>
                    ) : null}
                    <span className="dk-opt__big">
                      <Bi ar={option.label} fr={option.label_fr} frClassName="" />
                    </span>
                    {tagline ? <span className="dk-opt__sub">{tagline.ar}</span> : null}
                    <span className="dk-opt__tick">
                      <Icon name="check" className="" />
                    </span>
                  </label>
                </li>
              );
            })}
          </DeckGrid>
          {answersTip}

          {/* A number of one's own. Typed, so it is its own row under the tiers — and when it is wrong, the
              bubble stands on the box itself. */}
          <div className="dk-field" data-on={customSelected ? "" : undefined} data-dk-bad={tipHere?.target === "custom" ? "" : undefined}>
            <label htmlFor={customInputId} id="custom" className="dk-field__label">
              <span>{copy.customLabel}</span>
              <small id={`${customInputId}-hint`}>{customHintAr}</small>
            </label>
            <input
              ref={customRef}
              id={customInputId}
              type="text"
              inputMode="numeric"
              autoComplete="off"
              dir="ltr"
              maxLength={9}
              value={custom}
              onChange={(event) => typeCustom(event.target.value)}
              placeholder={copy.customPlaceholder}
              aria-describedby={`${customInputId}-hint`}
              aria-invalid={customInvalid || undefined}
              className="dk-input dk-input--num"
            />
            {tipHere?.target === "custom" ? <DeckTip key={tipHere.round} text={tipHere.text} /> : null}
          </div>
        </fieldset>
      ) : null}

      {/* 2 · The area that goes with each tree. Optional: «ما نعرفش» is one of the tiles, and so is walking on. */}
      {activeStep === "spacing" ? (
        <fieldset>
          <legend className="sr-only">{copy.spacingTitle}</legend>
          <DeckGrid count={spacingClasses.length + 1} cols="p2 s3 l3">
            {spacingClasses.map((option) => (
              <li key={option.id}>
                <label className="dk-opt dk-opt--tile">
                  <input type="radio" name={`${groupId}-spacing`} value={option.id} checked={spacingId === option.id} onChange={() => pickSpacing(option.id)} />
                  <span className="dk-opt__cap">{option.label}</span>
                  <span className="dk-opt__big">
                    {fmt.formatArea(option.area_m2)}
                  </span>
                  <span className="dk-opt__sub">{fmt.formatSpacing(option.row_spacing_m, option.tree_spacing_m)}</span>
                  <span className="dk-opt__tick">
                    <Icon name="check" className="" />
                  </span>
                </label>
              </li>
            ))}
            <li data-wide={spacingClasses.length % 2 === 0 ? "" : undefined}>
              <label className="dk-opt dk-opt--tile">
                <input type="radio" name={`${groupId}-spacing`} value="" checked={spacingAnswered && spacingId === null} onChange={() => pickSpacing(null)} />
                <span className="dk-opt__tree">
                  <Icon name="leaf" className="size-6" />
                </span>
                <span className="dk-opt__cap dk-opt__cap--strong">
                  <Bi ar={copy.spacingAny} fr={copy.spacingAnyFr} frClassName="" />
                </span>
                <span className="dk-opt__tick">
                  <Icon name="check" className="" />
                </span>
              </label>
            </li>
          </DeckGrid>
        </fieldset>
      ) : null}

      {/* 3 · The offer type, optional (Q-6): «اقترحولي الأنسب» is one of the answers. A card shows its picture,
          or its drawing when the Back Office has not uploaded one (§8). */}
      {activeStep === "type" ? (
        <fieldset>
          <legend className="sr-only">{copy.styleQuestion}</legend>
          <DeckGrid count={scenarios.length} cols="s2 l2">
            {scenarios.map((option) => (
              <li key={option.id}>
                <label className="dk-opt">
                  <input
                    type="radio"
                    name={`${groupId}-scenario`}
                    value={option.id}
                    checked={scenarioId === option.id}
                    onChange={() => {
                      setScenarioId(option.id);
                      settle();
                    }}
                  />
                  <span className="dk-opt__mark">
                    {option.image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element -- the address is set in the Back Office, its host is not known at build time
                      <img
                        src={option.image_url}
                        alt={[option.image_alt, showsTwin ? option.image_alt_fr : null].filter(Boolean).join(" · ")}
                        loading="lazy"
                        decoding="async"
                      />
                    ) : (
                      <GrowthIcon code={option.icon_code} className="" />
                    )}
                  </span>
                  <span className="dk-opt__words">
                    <span className="dk-opt__name">
                      <Bi ar={option.label} fr={option.label_fr} frClassName="" />
                    </span>
                    {option.description ? <span className="dk-opt__line">{option.description}</span> : null}
                  </span>
                  <span className="dk-opt__tick">
                    <Icon name="check" className="" />
                  </span>
                </label>
              </li>
            ))}
          </DeckGrid>
        </fieldset>
      ) : null}

      {/* 4 · Cash or installments; installments add their own two slides (report v3 §12). */}
      {activeStep === "payment" ? (
        <fieldset>
          <legend className="sr-only">{copy.paymentTitle}</legend>
          <DeckGrid count={2} cols="s2 l2" row="7.5rem" bad={answersBad}>
            {(
              [
                { id: "cash", label: copy.paymentCash, twin: copy.paymentCashFr, icon: "banknote" },
                { id: "installments", label: copy.paymentInstallments, twin: copy.paymentInstallmentsFr, icon: "calendar" },
              ] as const
            ).map((option) => (
              <li key={option.id}>
                <label className="dk-opt">
                  <input type="radio" name={`${groupId}-payment`} value={option.id} checked={paymentMode === option.id} onChange={() => pickPayment(option.id)} />
                  <span className="dk-opt__mark">
                    <Icon name={option.icon} className="" />
                  </span>
                  <span className="dk-opt__words">
                    <span className="dk-opt__name">
                      <Bi ar={option.label} fr={option.twin || null} frClassName="" />
                    </span>
                  </span>
                  <span className="dk-opt__tick">
                    <Icon name="check" className="" />
                  </span>
                </label>
              </li>
            ))}
          </DeckGrid>
          {answersTip}
        </fieldset>
      ) : null}

      {activeStep === "down" ? (
        <ChoiceTiles
          name={`${groupId}-down`}
          legend={copy.downPercentTitle}
          options={downPercents}
          value={downId}
          onChange={(id) => {
            setDownId(id);
            settle();
          }}
          cols={tileCols(downPercents.length)}
          bad={answersBad}
          tip={answersTip}
        />
      ) : null}

      {activeStep === "duration" ? (
        <ChoiceTiles
          name={`${groupId}-duration`}
          legend={copy.rowDuration}
          options={durations}
          value={durationId}
          onChange={(id) => {
            setDurationId(id);
            settle();
          }}
          cols={tileCols(durations.length)}
          bad={answersBad}
          tip={answersTip}
        />
      ) : null}

      {/* 5 · 0164: the tree is named before it is bought. A preview of the certificate — whose it is, what it
          is called, how many — so the visitor sees it as theirs; the number and the GPS point come with the
          reservation and the card says so. The name travels to /register with the other answers. */}
      {activeStep === "name" ? (
        <Certificate
          copy={copy}
          name={treeName}
          onName={setTreeName}
          persona={chosenFor?.label ?? null}
          trees={rowValue("trees")?.ar ?? null}
          area={rowValue("total_area")?.ar ?? null}
          inputId={nameInputId}
        />
      ) : null}

      {/* 6 · 0165: the years ahead, and — for a child's tree — the child's age at each of them. */}
      {activeStep === "years" ? (
        <Timeline
          copy={copy}
          milestones={timeline}
          startYear={startYear}
          askAge={chosenFor?.code === "child"}
          ageText={ageText}
          onAge={setAgeText}
          inputId={ageInputId}
        />
      ) : null}

      {/* 7 · The figures: what the visitor picked, plus the areas and prices the database quoted for it
          (docs/tree-area-and-cost.md). A simulation never wears the shape of stock: the dashed surface, and the
          disclaimer as this slide's own second line (`start.estimate_note`, MIL-02). Each answer is a cell
          that opens its slide again (owner, 2026-09-18: «if i want to change something i need to go pass
          everything again»); the way to the request is the bar's one button. */}
      {isSummary ? (
        <div className="dk-sum">
          <p role="status" className="sr-only">
            {announcement}
          </p>
          {leadRow?.value ? (
            <div className="dk-sum__lead" data-busy={busy ? "" : undefined}>
              <span className="dk-sum__label">{leadRow.label.ar}</span>
              <span className="dk-sum__figure">
                <Bi ar={leadRow.value.ar} fr={leadRow.value.fr} frClassName="" />
              </span>
              {perDay ? <span className="dk-sum__day">{perDay.ar}</span> : null}
              {leadRow.notes.map((note) => (
                <span key={note.ar} className="dk-sum__small">
                  {note.ar}
                </span>
              ))}
            </div>
          ) : null}

          <dl
            className="dk-sum__grid"
            aria-busy={busy || undefined}
            style={{ "--r2": Math.ceil(listRows.length / 2), "--r3": Math.ceil(listRows.length / 3) } as CSSProperties}
          >
            {listRows.map((row) => {
              // A question owns one «تبديل» and no more: see rowStep.
              const target = rowStep(row.key, steps);
              return (
                <div key={row.key} className="dk-sum__cell" data-busy={busy && PRICED_ROWS.has(row.key) ? "" : undefined}>
                  <dt>{row.label.ar}</dt>
                  <dd>
                    <span>{row.value?.ar ?? "—"}</span>
                    {row.notes.map((note) => (
                      <small key={note.ar}>{note.ar}</small>
                    ))}
                  </dd>
                  {/* The whole cell is the control: «تبديل» as a twelve-pixel word was a 16px tap target. */}
                  {target ? (
                    <button type="button" onClick={() => move(target, true)}>
                      <Icon name="pencil" className="" />
                      <span className="sr-only">
                        {copy.edit} — {row.label.ar}
                      </span>
                    </button>
                  ) : null}
                </div>
              );
            })}
          </dl>

          {summary.notice?.ar ? <p className="dk-sum__notice">{summary.notice.ar}</p> : null}
        </div>
      ) : null}
    </DeckStage>
  );
}

/**
 * How many small tiles stand abreast: three on a phone; on a wider screen all of them in one row up to five,
 * and beyond that two even rows (eight tiles are 4 + 4, not 5 + 3).
 */
function tileCols(count: number): string {
  const wide = count <= 5 ? Math.max(count, 2) : Math.min(5, Math.ceil(count / 2));
  return `p3 s${wide} l${wide}`;
}

/** Rows whose value is a price the quote computes: they dim while a newer quote loads. */
const PRICED_ROWS = new Set<SummaryRowKey>(["price_per_tree", "total_price", "annual_fee", "down", "total_financed", "remaining", "monthly"]);

/**
 * The slide that answers a summary row, when the visitor may still change it. A question owns one «تبديل» and
 * no more: the total area is read from the same spacing slide as the area per tree, and repeating the control
 * on both cells put it twice on one card.
 */
function rowStep(key: SummaryRowKey, steps: StepKey[]): StepKey | null {
  const target: Partial<Record<SummaryRowKey, StepKey>> = {
    trees: "trees",
    type: "type",
    area_per_tree: "spacing",
    payment: "payment",
    down: "down",
    duration: "duration",
  };
  const step = target[key];
  return step && steps.includes(step) ? step : null;
}

/** A row of small tiles for a short list of amounts: the down payment percentages, the durations. */
function ChoiceTiles({
  name,
  legend,
  options,
  value,
  onChange,
  cols,
  bad,
  tip,
}: {
  name: string;
  legend: string;
  options: ChoiceOption[];
  value: string | null;
  onChange: (id: string) => void;
  cols: string;
  bad: boolean;
  tip: ReactNode;
}) {
  return (
    <fieldset>
      <legend className="sr-only">{legend}</legend>
      <DeckGrid count={options.length} cols={cols} bad={bad}>
        {options.map((option) => (
          <li key={option.id}>
            <label className="dk-opt dk-opt--tile">
              <input type="radio" name={name} value={option.id} checked={value === option.id} onChange={() => onChange(option.id)} />
              <span className="dk-opt__big">
                <Bi ar={option.label} fr={option.label_fr} frClassName="" />
              </span>
              <span className="dk-opt__tick">
                <Icon name="check" className="" />
              </span>
            </label>
          </li>
        ))}
      </DeckGrid>
      {tip}
    </fieldset>
  );
}

/**
 * 0164 · the field that names the tree, and the certificate it will carry, filling in as the name is typed.
 * What the card shows is what the visitor chose — whose tree, its name, how many and how much land — and
 * nothing invented: the tree's number and its GPS point exist only once a reservation picks real trees, and
 * the card says so. The field stands ABOVE the card: a phone's keyboard covers the lower half of the screen,
 * and what is being typed has to stay in sight.
 */
function Certificate({
  copy,
  name,
  onName,
  persona,
  trees,
  area,
  inputId,
}: {
  copy: StartCopy;
  name: string;
  onName: (value: string) => void;
  persona: string | null;
  trees: string | null;
  area: string | null;
  inputId: string;
}) {
  const locale = useLocale();
  const showsTwin = useShowsTwin();
  // A name the visitor typed is the same word in both languages; only the default has a twin.
  const title = normalizeTreeName(name) ?? copy.certDefaultName;
  const owner = persona ? formatMessage(locale, copy.certFor, { for: persona }) : null;
  const size = [trees, area].filter(Boolean).join(" · ");
  const placeholder =
    showsTwin && copy.certNamePlaceholderFr ? `${copy.certNamePlaceholder} · ${copy.certNamePlaceholderFr}` : copy.certNamePlaceholder;

  return (
    <div className="dk-cert">
      <label htmlFor={inputId} className="sr-only">
        {copy.certNameLabel}
      </label>
      <input
        id={inputId}
        type="text"
        value={name}
        maxLength={TREE_NAME_MAX}
        onChange={(event) => onName(event.target.value)}
        placeholder={placeholder}
        autoComplete="off"
        dir="auto"
        className="dk-input"
      />
      <section aria-labelledby={`${inputId}-title`} className="dk-cert__card">
        <p id={`${inputId}-title`} className="dk-cert__title">
          <span>{copy.certTitle}</span>
          {copy.certBadge ? <b>{copy.certBadge}</b> : null}
        </p>
        {/* eslint-disable-next-line @next/next/no-img-element -- a small local picture, already sized and compressed */}
        <img className="dk-cert__seal" src="/auth/i-medal.webp" alt="" loading="lazy" decoding="async" />
        <p className="dk-cert__name" dir="auto">
          «{title}»
        </p>
        {owner ? <p className="dk-cert__for">{owner}</p> : null}
        {size ? <p className="dk-cert__size">{size}</p> : null}
        {copy.certPending ? <p className="dk-cert__pending">{copy.certPending}</p> : null}
      </section>
    </div>
  );
}

/** The tree along its life, as the marks on the line of years: planted, growing, its first fruit, grown, and those it outlives. */
const AGES = ["seedling", "sapling", "olive", "tree", "people"] as const;

/**
 * 0165 · «زيتونتك عبر السنين»: the years from now, what a young tree is doing then (start.timeline, the owner's
 * agronomic milestones), and — when the tree is for a child — how old the child will be at each of them. Nothing
 * here is a figure of yield or money, and the slide's second line says it is an estimate. The age stays on this
 * screen; it is not sent anywhere.
 */
function Timeline({
  copy,
  milestones,
  startYear,
  askAge,
  ageText,
  onAge,
  inputId,
}: {
  copy: StartCopy;
  milestones: TimelineMilestone[];
  startYear: number;
  askAge: boolean;
  ageText: string;
  onAge: (value: string) => void;
  inputId: string;
}) {
  const locale = useLocale();
  const ageNumber = ageText === "" ? null : Number(ageText);
  const age = askAge && ageNumber !== null && Number.isInteger(ageNumber) && ageNumber >= 0 && ageNumber <= 60 ? ageNumber : null;
  const last = milestones.length - 1;

  return (
    <div className="dk-years">
      {askAge ? (
        <div className="dk-years__ask">
          <label htmlFor={inputId}>{copy.timelineAgeLabel}</label>
          <input
            id={inputId}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            dir="ltr"
            maxLength={2}
            value={ageText}
            onChange={(event) => onAge(toWesternDigits(event.target.value).replace(/\D/g, ""))}
            className="dk-input dk-input--num"
          />
        </div>
      ) : null}

      {/* The line lies down from 40rem while the stations are few enough to stand abreast; it is upright otherwise. */}
      <div className="dk-years__stage" data-row={last <= 5 ? "" : undefined} style={{ "--n": milestones.length } as CSSProperties}>
        <span className="dk-years__track" aria-hidden="true">
          <i className="dk-years__fill" />
          <i className="dk-years__spark" />
        </span>
        <ol className="dk-years__line">
          {milestones.map((milestone, position) => {
            // How far along its life the tree is at this station: 0 at the first, 1 at the last.
            const along = last > 0 ? position / last : 0;
            return (
              <li key={milestone.years} style={{ "--i": position, "--p": along } as CSSProperties}>
                <span className="dk-years__dot" aria-hidden="true">
                  <Icon name={AGES[Math.round(along * (AGES.length - 1))]} className="" />
                </span>
                <span className="dk-years__words">
                  <span className="dk-years__head">
                    <span className="dk-years__year">{startYear + milestone.years}</span>
                    <b>{milestone.title.ar}</b>
                  </span>
                  {milestone.line ? <small>{milestone.line.ar}</small> : null}
                </span>
                {age !== null ? (
                  <span className="dk-years__age">{formatMessage(locale, copy.timelineAgeThen, { age: age + milestone.years })}</span>
                ) : null}
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
