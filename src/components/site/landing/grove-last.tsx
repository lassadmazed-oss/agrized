import type { ReactNode } from "react";

import "@/app/grove.css";

import { CallChooser } from "@/components/site/call-chooser";
import { FacebookMark } from "@/components/site/facebook-mark";
import Link from "@/components/site/link";
import { SitePhoto } from "@/components/site/site-photo";
import { settingText, t, type PublicConfig } from "@/lib/config";
import { Icon } from "@/components/site/icon";

/**
 * The page's last band: the stranger's questions, then the ask (owner, 2026-12-11: redesign these sections).
 * Questions first and the ask second is the order the page has always argued for — someone whose last doubt
 * has just been answered is the one to ask.
 */

export type GroveFaqItem = { q: string; a: string };

/**
 * «أسئلة شائعة». The items are `site.faq`, already filtered by the page for modules that are closed; the
 * title is `site.faq_title`. They are native <details> sharing one `name`, so the browser itself keeps a
 * single answer open — no script, and a reader without one loses nothing.
 */
export function GroveFaq({ config, items }: { config: PublicConfig; items: GroveFaqItem[] }) {
  if (items.length === 0) return null;
  const title = t(config, "site.faq_title");

  return (
    <div className="gv-faq">
      {title ? (
        <h2 className="gv-title gv-title--md gv-faq__title gv-reveal">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/grove/ask.webp" alt="" loading="lazy" />
          {title}
        </h2>
      ) : null}
      <div className="gv-faq__list">
        {items.map((item, i) => (
          <details key={item.q} name="grove-faq" className="gv-q gv-reveal" style={{ "--i": i } as React.CSSProperties}>
            <summary>
              <span>{item.q}</span>
              <i aria-hidden="true" />
            </summary>
            <p>{item.a}</p>
          </details>
        ))}
      </div>
    </div>
  );
}

/**
 * The last ask. Every word and every number on it is the owner's, read exactly as closing-cta.tsx read
 * them: `site.final_cta_*`, the contact numbers, the Facebook page. The photograph is the slot this card
 * has always had, `home.closing`.
 *
 * `children` is what belongs under the card — today the Facebook post, which is shown only when the
 * visitor asks for it (0171).
 */
export function GroveClosing({
  config,
  ctaLabel,
  ctaHref = "/start",
  children,
}: {
  config: PublicConfig;
  /** The calculator's one word, already read by the page (`estimateLabel`). */
  ctaLabel: string;
  ctaHref?: string;
  children?: ReactNode;
}) {
  const title = t(config, "site.final_cta_title");
  const note = t(config, "site.final_cta_note");
  const contactLabel = t(config, "site.final_cta_contact_label");
  const whatsapp = settingText(config, "site.contact_whatsapp");
  const phone = settingText(config, "site.contact_phone");
  const facebookUrl = settingText(config, "site.facebook_url");
  const facebookLabel = settingText(config, "site.facebook_label");

  const card =
    title || ctaLabel ? (
      <div className="gv-ask gv-reveal">
        <div className="gv-ask__photo">
          <SitePhoto config={config} slot="home.closing" fill sizes="(min-width: 1024px) 34vw, 100vw" />
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="gv-ask__art" src="/grove/calc.webp" alt="" loading="lazy" />

        <div className="gv-ask__body">
          {title ? <h2 className="gv-ask__title">{title}</h2> : null}

          <div className="gv-ask__actions">
            {ctaLabel ? (
              <Link href={ctaHref} className="gv-btn gv-btn--gold">
                {ctaLabel}
                <Icon name="arrow" className="" />
              </Link>
            ) : null}

            {phone ? (
              <CallChooser phone={phone} whatsapp={whatsapp} className="gv-ask__link">
                <ChatGlyph />
                {contactLabel}
              </CallChooser>
            ) : whatsapp ? (
              <a href={`https://wa.me/${whatsapp.replace(/\D/g, "")}`} rel="noopener" className="gv-ask__link">
                <ChatGlyph />
                {contactLabel}
              </a>
            ) : null}

            {facebookUrl.startsWith("https://") && facebookLabel ? (
              <a href={facebookUrl} target="_blank" rel="noopener noreferrer" className="gv-ask__link">
                <FacebookMark />
                {facebookLabel}
              </a>
            ) : null}
          </div>

          {/* «التسجيل مجاني وما يلزمك بشيء.» — the sentence that makes the button safe to press. */}
          {note ? <p className="gv-ask__note">{note}</p> : null}
        </div>
      </div>
    ) : null;

  if (!card && !children) return null;
  return (
    <div className="gv-closing">
      {card}
      {children ? <div className="gv-fb gv-reveal">{children}</div> : null}
    </div>
  );
}

/** The two halves of the last band, side by side from 64rem. */
export function GroveLast({ faq, closing }: { faq: ReactNode; closing: ReactNode }) {
  if (!faq && !closing) return null;
  return (
    <section className="gv gv-last gv-scene">
      <i aria-hidden="true" className="gv-leaf gv-leaf--2 gv-leaf--start" style={{ "--at": "4%" } as React.CSSProperties} />
      <i aria-hidden="true" className="gv-leaf gv-leaf--3 gv-leaf--end" style={{ "--at": "58%" } as React.CSSProperties} />
      <div className="gv-wrap">
        <div className="gv-last__grid" data-both={faq && closing ? "" : undefined}>
          {faq}
          {closing}
        </div>
      </div>
    </section>
  );
}

function ChatGlyph() {
  return <Icon name="chat" className="" />;
}
