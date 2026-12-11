/* eslint-disable @next/next/no-img-element -- a measuring page: the pictures are the bundled samples, at the drawing's own size. */
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { CSSProperties } from "react";

import { ShowcaseFlow } from "@/components/site/landing/showcase-kit";
import { ShowcaseOffers, type ShowcaseOffer } from "@/components/site/landing/showcase-offers";
import { ShowcaseVoices, type ShowcaseVoice } from "@/components/site/landing/showcase-voices";
import { StageSteps } from "@/components/site/landing/stage-steps";
import { StageTrust } from "@/components/site/landing/stage-trust";
import { getPublicConfig } from "@/lib/config";

/**
 * THE MEASURING PAGE of the showcase. Not a page of the site: it answers 404 in production.
 *
 * WHY IT EXISTS. The owner drew the four bands as one picture and asked for them «exactly». «Exactly» can
 * only be measured against the same content, and the home page must not print the drawing's content — its
 * offers are the catalogue's and its clients' words are the owner's to write. So the drawing's own sample
 * (three made-up projects, three made-up clients) lives HERE and nowhere else, drawn by the very components
 * the home page uses, held still, at the drawing's size. `npm run showcase:diff` opens this page at 1024
 * wide, lays the screenshot over the reference and reports every place where the two disagree.
 *
 *   /dev/showcase            the two showcase bands, with paper of the reference's height where the
 *                            other two bands stand — the whole sheet is then 1024 × 1536, like the drawing
 *   /dev/showcase?stage=1    the other two bands drawn for real (they read their words from `settings`)
 *   /dev/showcase?motion=1   nothing held still: the arrivals, the drift and the lean, as a visitor gets them
 *
 * The words below are a fixture, which is the one place the rule against hard-coded copy does not reach:
 * they are the reference's, they are never shown to a visitor, and translating them would only make the
 * measurement wrong.
 */

export const metadata: Metadata = { title: "showcase · measuring page", robots: { index: false, follow: false } };

const PHOTO = (name: string) => <img src={`/landing/showcase/${name}.webp`} alt="" width={600} height={303} decoding="sync" />;

const SAMPLE_OFFERS: Omit<ShowcaseOffer, "key">[] = [
  {
    href: "#",
    photo: PHOTO("offer-3"),
    place: "تونس",
    name: "مشروع زراعة عضوية",
    kind: "أرض فلاحية مروية",
    price: { amount: "1,200 DT", note: "ابتداء من" },
    count: { figure: "10", label: "عائد سنوي", value: "≈ 14%" },
    extent: "5 هكتار",
  },
  {
    href: "#",
    photo: PHOTO("offer-2"),
    place: "صفاقس",
    name: "مشروع زيتون مكثف",
    kind: "أرض + أشجار عمرها 10 سنوات",
    price: { amount: "1,800 DT", note: "ابتداء من" },
    count: { figure: "10", label: "عائد سنوي", value: "≈ 14%" },
    extent: "10 هكتار",
  },
  {
    href: "#",
    photo: PHOTO("offer-1"),
    place: "تونس",
    name: "مشروع بستان زيتون",
    kind: "أرض فلاحية + أشجار مثمرة",
    price: { amount: "2,500 DT", note: "ابتداء من" },
    count: { figure: "10", label: "عائد سنوي", value: "≈ 16%" },
    extent: "20 هكتار",
  },
];

const SAMPLE_VOICES: Omit<ShowcaseVoice, "key">[] = [
  {
    text: "كل شيء واضح وشفاف.\nأنصح بشدة بالتعامل مع AgriZed.",
    name: "محمد القروي",
    role: "فلاح ومستثمر",
    stars: 5,
    photo: "/landing/showcase/voice-1.webp",
  },
  {
    text: "فرصة استثمارية ممتازة\nوفريق متعاون ومحترف.",
    name: "سامي بن علي",
    role: "مستثمر فلاحي",
    stars: 5,
    photo: "/landing/showcase/voice-2.webp",
  },
  {
    text: "منصة رائعة وسهلة الاستعمال.\nساعدتنا بزاف في تطوير عملنا.",
    name: "نورة العلوي",
    role: "صاحبة صالون تجميل",
    stars: 5,
    photo: "/landing/showcase/voice-3.webp",
  },
];

/** The reference shows four dots under each row: four screenfuls of three. */
const fourScreens = <T,>(sample: T[]): (T & { key: string })[] =>
  Array.from({ length: 12 }, (_, index) => ({ ...sample[index % sample.length], key: `s${index}` }));

const RAIL = { previous: "السابق", next: "التالي", dot: "الصفحة {step} من {total}" };

/** Paper of a band's height, where a band this page is not measuring stands in the drawing. */
const gap = (referencePixels: number): CSSProperties => ({ height: `calc(${referencePixels} * var(--u))` });

export default async function ShowcaseMeasuringPage({ searchParams }: PageProps<"/[lang]/dev/showcase">) {
  if (process.env.NODE_ENV === "production") notFound();

  const query = await searchParams;
  const still = query.motion !== "1";
  const config = query.stage === "1" ? await getPublicConfig() : null;

  return (
    <main>
      <ShowcaseFlow still={still}>
        <ShowcaseOffers
          badge="مشاريعنا المتاحة"
          title="فرص استثمارية مختارة بعناية"
          lead="مشاريع رقمية جاهزة ومربحة في المجال الفلاحي"
          cta="تفاصيل المشروع"
          labels={RAIL}
          offers={fourScreens(SAMPLE_OFFERS)}
        />

        {config ? (
          <>
            <StageSteps config={config} />
            <StageTrust config={config} stats={[]} />
          </>
        ) : (
          // Steps: y 470–810 of the drawing. The figures band: 810–1140.
          <div aria-hidden="true" style={gap(670)} />
        )}

        <ShowcaseVoices
          badge="ماذا يقول عملاؤنا؟"
          title="ثقة عملائنا .. هي أكبر دليل على نجاحنا"
          starsLabel={(stars) => `${stars} من 5`}
          labels={RAIL}
          voices={fourScreens(SAMPLE_VOICES)}
        />
      </ShowcaseFlow>
    </main>
  );
}
