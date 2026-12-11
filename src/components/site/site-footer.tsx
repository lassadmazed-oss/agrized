import type { ReactNode } from "react";

import { Wordmark } from "@/components/brand/wordmark";
import { CallChooser } from "@/components/site/call-chooser";
import { FacebookMark } from "@/components/site/facebook-mark";
import { LanguageSwitcher } from "@/components/site/language-switcher";
import Link from "@/components/site/link";
import { siteNav } from "@/components/site/site-header";
import { flagState, getPublicConfig, settingJson, settingText, t } from "@/lib/config";
import { formatPhoneFor } from "@/lib/phone";

import s from "./site-footer.module.css";

type SiteFooterProps = {
  legalNotice: string;
  taglineFr: string;
  phone: string;
  whatsapp: string;
  email: string;
  /** Authors of the CC BY photographs on the site; the licence requires naming them. */
  credits?: { text: string; url: string | null }[];
};

/** A link the owner adds once the page behind it exists. Nothing is seeded, so nothing is printed today. */
type LegalLink = { label: string; href: string };

/**
 * The end of every page. Until 2026-09-19 its only link was the staff door, so a visitor who scrolled to the
 * bottom of the catalogue had no way back into the site: the footer prints the same table of contents as the
 * header (siteNav), which is the site's own map and names each destination with the setting that titles it.
 * It reads the configuration itself, like <SiteHeader>, so the layout passes it no new props.
 *
 * 2026-12-11 (owner: «redesign the footer, something super modern and clean»): it stops being a band and
 * becomes a CARD — the dark panel of the home page's call band, inset on the paper, with three columns and a
 * line of small print. The drawing and its reasons are in site-footer.module.css; what is worth knowing here:
 *
 *  · THIS CARD IS ON EVERY PUBLIC PAGE, not only the home page: /projects, /start, /register, /land and the
 *    coverage map all end here.
 *  · NOT ONE SENTENCE IS WRITTEN HERE. Headings, links, the closing line, the legal notice, the copyright
 *    and the staff door are settings in the visitor's language; emptying one removes it. A column with
 *    nothing to say is not drawn, and the grid closes over the gap.
 *  · THE PHOTOGRAPH IS GONE. The band used to lay `home.land` under an 80% wash, where it read as a stain
 *    rather than as a picture. The card's ground is drawn instead (contour lines and grain),
 *    and the photographers are still credited below — the licence is about the site, not about this band.
 *  · «سياسة الخصوصية · شروط الاستخدام» and social marks are still NOT invented here: `site.legal_links` is
 *    read so the owner can add them the day the pages exist, and the one page that exists, Facebook (0169),
 *    is a row of the contact column.
 *  · NO FOOTER ON A PHONE, as before (owner, 2026-09-22: «takes too much space and yeah bad»): below `md`
 *    the tab bar is the site's map and the home page's last band carries the contact. One class, on the
 *    <footer>, decides it.
 */
export async function SiteFooter({ legalNotice, taglineFr, phone, whatsapp, email, credits = [] }: SiteFooterProps) {
  const config = await getPublicConfig();
  /*
   * THE FOLLOW-UP DOOR, and why it is added HERE rather than in siteNav().
   *
   * «وين وصل مطلبي؟» (/track) is where somebody who already sent a demand reads back the number the intake
   * gave them. It belongs at the bottom of the page and not in the header bar: the bar is where a visitor is
   * offered something — the catalogue, the simulator, an account — and this is where a visitor who has
   * already accepted comes back to ask what happened. That is the footer's job, which is also why the staff
   * door and the legal small print live down here and nowhere else.
   *
   * It is NOT gated on `interest_form`. That flag decides whether a NEW demand may be sent; the demands
   * already in the table keep their reference numbers, and the day the intake closes for the season every one
   * of those numbers must still open something. /track itself makes the same argument at the top of its page.
   *
   * The word is the owner's, from `site.nav_track_label` — emptying that setting removes the link, the same
   * contract every other sentence in this footer has.
   */
  const trackLabel = settingText(config, "site.nav_track_label");
  // «للتوانسة بالخارج» (0130) rides here and not in the bar for the same reason: the bar is full — a fifth link
  // pushed the French button onto three lines at 1280px — and the page's real door is the band on the home page.
  const abroadLabel = flagState(config, "abroad") === "public" ? t(config, "ui.abroad.nav") : "";
  const links = [
    ...siteNav(config),
    ...(abroadLabel ? [{ href: "/abroad", label: abroadLabel }] : []),
    ...(trackLabel ? [{ href: "/track", label: trackLabel }] : []),
  ];
  // The word that introduces the photographers: a setting like every other sentence on the site, so emptying
  // it prints the names alone and the owner never edits code.
  const creditsLabel = settingText(config, "site.photo_credits_label");
  const navTitle = settingText(config, "site.nav_title");
  const contactTitle = settingText(config, "site.contact_title");
  const staffLabel = settingText(config, "site.staff_door_label");
  const copyright = settingText(config, "site.copyright_label");
  const homeAria = t(config, "ui.shell.home_aria");
  const navAria = navTitle || t(config, "ui.shell.nav_aria");
  // The French line under the wordmark is the Arabic site's bilingual signature. On the French, German,
  // Italian and English sites the header already prints the tagline in the page's own language, so a
  // French line under it would be a third language on the page, not a signature.
  const showTaglineFr = config.locale === "ar" && Boolean(taglineFr);
  // «تونس، صفاقس». A place is a fact about the company, so it has no fallback: no setting, no line.
  const address = settingText(config, "site.contact_address");
  // The line the site closes on. It says the same thing under any page, so it ends the site, not one page.
  const closingLine = settingText(config, "site.closing_title", settingText(config, "site.vision_title"));
  const legalLinks = settingJson<LegalLink[]>(config, "site.legal_links", []).filter(
    (link) => link && link.label && link.href,
  );

  // 0169: the Facebook page, opened beside the site. Both words and address are settings; either empty, no row.
  const facebookUrl = settingText(config, "site.facebook_url");
  const facebookLabel = settingText(config, "site.facebook_label");
  const facebook = facebookUrl.startsWith("https://") && facebookLabel ? { url: facebookUrl, label: facebookLabel } : null;

  const hasContact = Boolean(phone || whatsapp || email || address || facebook);
  const whatsappDigits = whatsapp.replace(/\D/g, "");

  return (
    <footer className={`${s.footer} hidden md:block`}>
      <div className={s.card}>
        <div className={s.ground} aria-hidden="true">
          <span className={s.contours} />
          <span className={s.grain} />
        </div>

        <div className={s.top}>
          <div className={s.lead}>
            <Link href="/" className={s.brand} aria-label={homeAria}>
              <span className={s.emblem}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/brand/agrized-emblem.webp" alt="" width={512} height={500} loading="lazy" />
              </span>
              <span>
                <Wordmark onDark className="text-[1.85rem]" />
                {showTaglineFr ? (
                  <span dir="ltr" className={`block text-start ${s.tagline}`}>
                    {taglineFr}
                  </span>
                ) : null}
              </span>
            </Link>
            {closingLine ? <p className={s.closing}>{closingLine}</p> : null}
            {/* PRN-01, site-wide: «AgriZed لا تضمن أي إنتاج أو مردود مالي». It ends every page and it stays. */}
            {legalNotice ? <p className={s.legal}>{legalNotice}</p> : null}
          </div>

          {links.length > 0 ? (
            <nav aria-label={navAria}>
              {navTitle ? <h2 className={s.heading}>{navTitle}</h2> : null}
              <ul className={s.list}>
                {links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className={s.link}>
                      {link.label}
                      <ArrowGlyph />
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ) : null}

          {hasContact ? (
            <div>
              {contactTitle ? <h2 className={s.heading}>{contactTitle}</h2> : null}
              <ul className={s.list}>
                {phone ? (
                  <li>
                    {/* Call or WhatsApp, chosen in one panel (owner, 2026-10-05) — the chooser every call button uses. */}
                    <CallChooser
                      phone={phone}
                      whatsapp={whatsapp}
                      ariaLabel={`${t(config, "ui.common.call_us")} · ${formatPhoneFor(phone, config.locale)}`}
                      className={s.reach}
                    >
                      <span aria-hidden="true" className={s.tile}>
                        <PhoneGlyph />
                      </span>
                      <span dir="ltr">{formatPhoneFor(phone, config.locale)}</span>
                    </CallChooser>
                  </li>
                ) : null}
                {whatsappDigits ? (
                  <ContactRow href={`https://wa.me/${whatsappDigits}`} icon={<WhatsAppGlyph />} external>
                    <span dir="ltr">{formatPhoneFor(whatsapp, config.locale)}</span>
                  </ContactRow>
                ) : null}
                {email ? (
                  <ContactRow href={`mailto:${email}`} icon={<MailGlyph />}>
                    <span dir="ltr">{email}</span>
                  </ContactRow>
                ) : null}
                {facebook ? (
                  <ContactRow href={facebook.url} icon={<FacebookMark className="size-[1.05rem] flex-none" />} external>
                    {facebook.label}
                  </ContactRow>
                ) : null}
                {address ? <ContactRow icon={<PinGlyph />}>{address}</ContactRow> : null}
              </ul>
            </div>
          ) : null}
        </div>

        <div className={s.rule} aria-hidden="true" />

        {/* The small print: what the page owes rather than what it offers. The staff door keeps its place —
            people who need it know where to look — as the quietest link on the card. */}
        <div className={s.bar}>
          {copyright ? <p>{copyright}</p> : null}
          {/* Every language, by its own name: the same choice as the header's selector, as plain links. */}
          <LanguageSwitcher choices={config.locales} variant="list" className={s.langs} />
          <div className={s.doors}>
            {legalLinks.map((link) => (
              <Link key={link.href} href={link.href}>
                {link.label}
              </Link>
            ))}
            {staffLabel ? <Link href="/admin/login">{staffLabel}</Link> : null}
          </div>
        </div>
        {credits.length > 0 ? <PhotoCredits credits={credits} label={creditsLabel} /> : null}
      </div>
    </footer>
  );
}

/** One way to reach somebody: the glyph on a glass tile, then the value. A link when there is somewhere to go. */
function ContactRow({
  href,
  icon,
  external = false,
  children,
}: {
  href?: string;
  icon: ReactNode;
  /** Another site (WhatsApp, the Facebook page): a new tab, and nothing of this one sent along. */
  external?: boolean;
  children: ReactNode;
}) {
  const inner = (
    <>
      <span aria-hidden="true" className={s.tile}>
        {icon}
      </span>
      <span className="min-w-0">{children}</span>
    </>
  );

  return (
    <li>
      {href ? (
        <a
          href={href}
          rel={external ? "noopener noreferrer" : "noopener"}
          target={external ? "_blank" : undefined}
          className={s.reach}
        >
          {inner}
        </a>
      ) : (
        <span className={s.reach}>{inner}</span>
      )}
    </li>
  );
}

/** Drawn pointing left — forward, in Arabic; the stylesheet turns it for the Latin sites. */
function ArrowGlyph() {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M16 10H4.5M9 5l-5 5 5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function PhoneGlyph() {
  return (
    <svg viewBox="0 0 20 20" className="size-[1.05rem]" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 13.8v2a1.3 1.3 0 0 1-1.5 1.3 13 13 0 0 1-5.6-2 12.6 12.6 0 0 1-3.9-3.9 13 13 0 0 1-2-5.7A1.3 1.3 0 0 1 5.3 4h2a1.3 1.3 0 0 1 1.3 1.1c.1.7.3 1.3.5 1.9a1.3 1.3 0 0 1-.3 1.4l-.8.8a10.4 10.4 0 0 0 3.8 3.8l.8-.8a1.3 1.3 0 0 1 1.4-.3c.6.2 1.2.4 1.9.5a1.3 1.3 0 0 1 1.1 1.4Z" />
    </svg>
  );
}

function WhatsAppGlyph() {
  return (
    <svg viewBox="0 0 20 20" className="size-[1.05rem]" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3.6 16.4 4.7 13A7 7 0 1 1 7.3 15.5l-3.7.9Z" />
      <path d="M7.8 8c.2 1.2.7 2.2 1.6 3 .8.9 1.8 1.4 3 1.6l.7-1-1.6-.8-.7.6a5 5 0 0 1-1.8-1.8l.6-.7L8.8 7.3l-1 .7Z" />
    </svg>
  );
}

function MailGlyph() {
  return (
    <svg viewBox="0 0 20 20" className="size-[1.05rem]" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2.5" y="4.5" width="15" height="11" rx="2" />
      <path d="m3 6 7 4.5L17 6" />
    </svg>
  );
}

function PinGlyph() {
  return (
    <svg viewBox="0 0 20 20" className="size-[1.05rem]" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10 17.5s5.5-4.6 5.5-9a5.5 5.5 0 1 0-11 0c0 4.4 5.5 9 5.5 9Z" />
      <circle cx="10" cy="8.4" r="2" />
    </svg>
  );
}

/**
 * The authors of the CC BY photographs, printed.
 *
 * Until 2026-09-19 this was a <details>: `text-xs text-muted`, `list-none`, the webkit marker hidden, no
 * chevron, no plus, no underline at rest. Closed, it was a 12px grey line indistinguishable from the 12px
 * grey contact lines beside it, its only affordance was `hover:underline` — which does not exist on the
 * device most visitors use — and its tap target was about 16px tall, a third of the 3rem minimum.
 *
 * The house disclosure pattern (the FAQ on the home page: a `min-h-12` row with a gold «+» that rotates
 * open) would have fixed the affordance, and it is the right answer where the hidden content is worth a
 * gesture. It is not the right answer here. An attribution is not something a visitor goes looking for —
 * it is something the licence requires the site to state — so hiding it behind a control that must first
 * announce itself costs more room than the names do. Something worth saying belongs on the page: the
 * names are printed, once, in the strip where the small print lives, with no control at all.
 *
 * The credits are separated by the gap of a flex row, not by a « · ». Each credit already carries one
 * inside itself — the live values are «Monica Arellano-Ongpin · CC BY 2.0» — so a second interpunct
 * between two of them produced «… CC BY 2.0 · Aries Tottle …», in which no reader can tell which dot
 * divides a photographer from their licence and which divides one photographer from the next. Laying
 * them out instead of punctuating them also keeps the bidi straight: each credit is a Latin island with
 * `dir`, which isolates it, and there is no neutral character left between two islands to be reordered.
 */
function PhotoCredits({ credits, label }: { credits: { text: string; url: string | null }[]; label: string }) {
  return (
    <p className={s.credits}>
      {label ? <span>{label}:</span> : null}
      {credits.map((credit) =>
        credit.url ? (
          <a key={credit.text} href={credit.url} dir="ltr" rel="noopener">
            {credit.text}
          </a>
        ) : (
          <span key={credit.text} dir="ltr">
            {credit.text}
          </span>
        ),
      )}
    </p>
  );
}
