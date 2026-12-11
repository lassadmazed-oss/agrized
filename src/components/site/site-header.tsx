import { LogoMark } from "@/components/brand/logo";
import { Wordmark } from "@/components/brand/wordmark";
import { LanguageSwitcher } from "@/components/site/language-switcher";
import { NoticeBell } from "@/components/site/notices/notice-bell";
import { noticeBellCopy } from "@/components/site/notices/copy";
import { Icon, type IconName } from "@/components/site/icon";
import { ShareButton, ShareMark } from "@/components/site/share-button";
import Link from "@/components/site/link";
import { offersTitle } from "@/components/site/offers";
import { SiteHeaderMotion } from "@/components/site/site-header-motion";
import { flagState, getPublicConfig, settingText, t, type PublicConfig } from "@/lib/config";

import "@/app/site-header.css";

type SiteHeaderProps = {
  tagline: string;
  showInterestCta: boolean;
  /** Modules that are open to the public; a link is never shown for a page that is not there yet. */
  showProjects: boolean;
};

/**
 * The calculator's own word (owner, 2026-09-19: «نظّم المنصة من الأول إلى الآخر»).
 *
 * The site has exactly two ways in and they must never borrow each other's words: /start answers with an
 * estimate, /projects sells numbered olive trees. «سجّل اهتمامك» is the act of filing a request — it belongs
 * to the form at the end of the calculator and to the form on an offer page, and to nothing else. Every
 * control that opens the calculator says what the calculator does.
 */
export function estimateLabel(config: PublicConfig): string {
  return settingText(config, "site.cta_estimate_label") || t(config, "site.unit_cta");
}

/** «كيفاش تخدم AgriZed؟» — the heading of the home page's own section, and the label of every link to it. */
export function howTitle(config: PublicConfig): string {
  return t(config, "site.how_title");
}

/** «عندك أرض أو ضيعة؟» — the landowner door, named the same on the home page and in the footer. */
export function landTitle(config: PublicConfig): string {
  return t(config, "site.land_title");
}

/**
 * The main call to action (report v3 §17, spec v2 §5): target from settings, label from the act it performs.
 * v2 starts every journey with the tree question, so anything but an explicit "register" opens /start — and
 * while it does, it carries the calculator's word, not the form's. Emptying `site.cta_primary_label` still
 * hides the button everywhere, exactly as before.
 */
export function primaryCta(config: PublicConfig): { label: string; href: "/start" | "/register" } {
  const href = settingText(config, "site.cta_primary_target", "start") === "register" ? "/register" : "/start";
  const configured = settingText(config, "site.cta_primary_label");
  return { label: configured ? (href === "/start" ? estimateLabel(config) : configured) : "", href };
}

export type SiteLink = { href: string; label: string };

/**
 * The site's table of contents, printed by the header and by the footer from this one list (owner,
 * 2026-09-19). Two rules hold it together: a destination appears only while it is actually on the site, and
 * its label is read from the very setting its destination is titled with — so a link and the section it
 * opens can never carry two different words.
 *
 * 2026-09-21: «الرئيسية» opens the list, which is what the reference draws in both menus — the bar at the
 * top and the «روابط سريعة» column of the footer. It is the one entry with no module behind it, so it is
 * the one entry that is always there; emptying `site.nav_home_label` still removes it, like every other.
 */
export function siteNav(config: PublicConfig): SiteLink[] {
  const links: SiteLink[] = [];
  const home = settingText(config, "site.nav_home_label");
  if (home) links.push({ href: "/", label: home });
  // What is real comes first.
  if (flagState(config, "projects") === "public") links.push({ href: "/projects", label: offersTitle(config) });
  if (flagState(config, "interest_form") === "public") links.push({ href: "/start", label: estimateLabel(config) });
  // «كيفاش تخدم AgriZed؟» is not in the bar any more (owner, 2026-09-23: one composition, the phone's).
  // The four steps it pointed at were part of the wide screen's second home page, and that page is gone —
  // the link survived it for a few minutes as an anchor to an id nothing renders, which is worse than no
  // link at all: it looks like navigation and does nothing. `site.how_it_works` is untouched, so putting
  // the section back anywhere restores the entry by restoring these two lines.
  if (flagState(config, "public_statistics") === "public")
    links.push({ href: "/#million", label: t(config, "site.progress_title") });
  if (flagState(config, "land_offers") === "public") links.push({ href: "/land", label: landTitle(config) });
  return links;
}

/**
 * The bar, rebuilt to the owner's reference drawing (2026-09-21).
 *
 * WHAT CHANGED, and why each one: the bar used to be a flush paper-tinted slab with a hairline under it and
 * square corners — a bar that belongs to the top of the window. The drawing detaches it: a white card with
 * rounded ends and a wide soft shadow, floating clear of the top edge, over the hero photograph rather than
 * above it. So:
 *
 *  · the surface is `--color-surface` (opaque white, #FFF) with `--shadow-float`, no border and no blur. The
 *    blur it used to carry was doing the work a shadow does, and doing it worse over a photograph;
 *  · the logo becomes a LOCKUP: the drawn olive mark, then the wordmark with the tagline UNDER it rather
 *    than beside it — which is what lets the tagline show at every width instead of only from xl up;
 *  · the nav loses its hover pills and gains the drawing's gold underline on the current section (.nav-link,
 *    globals.css);
 *  · the button grows to the drawing's height and its near-pill radius and takes the calculator glyph at its
 *    END — the side an RTL reader leaves the label on.
 *
 * It stays a SERVER component: nothing here reads the client router, nothing hydrates, and the only state
 * the bar has is which module is open. That is also why the current section is marked in CSS rather than
 * with `usePathname()` — see the `.nav-link` rule.
 *
 * THE DRAWING'S «FR» LOZENGE became real on 2026-10-03 (0109): the site speaks five languages and the bar
 * carries the selector (language-switcher.tsx) beside the account icon — at every width, because unlike the
 * calculator and the account, no other control on a phone offers it. It was left out until then because a
 * control that changes nothing is a claim about the product that is not true.
 *
 * WHAT THE DRAWING HAS AND THIS DOES NOT, reported to the owner rather than faked:
 *  · the hamburger standing beside a full four-item nav at 1790px. It opens nothing in the drawing and
 *    duplicates a menu that is already entirely visible. Between md and lg its job is done by the chip row
 *    under the bar and below md by the phone's own tab bar — neither of which needs an open state, hides a
 *    link behind a tap, or can be left hanging open over the page by a client-side navigation the way a
 *    <details> panel would be.
 */
export async function SiteHeader({ tagline, showInterestCta, showProjects }: SiteHeaderProps) {
  const config = await getPublicConfig();
  const cta = primaryCta(config);
  // The same word the phone's tab bar prints under the account icon, from the same setting, so renaming it
  // in الإعدادات renames it in both places.
  const accountLabel = t(config, "zitounti.screen_title");
  const hasCta = showInterestCta && Boolean(cta.label);
  // Every door the site has, the calculator included. It used to be filtered out of the list whenever the
  // filled button was printed, which left the bar WITHOUT a way to the calculator at every width where the
  // button does not fit. Now the link is always in the list and marked as the button's twin; the stylesheet
  // shows exactly one of the two at any width (`[data-twin]`, site-header.css).
  const links = siteNav(config).filter((link) => (link.href === "/projects" ? showProjects : true));

  return (
    /* THE BAR, REDRAWN (owner, 2026-12-11: «redesign the header completely, something better, more
       animation, and a nice version for mobile»).

       WHAT IT IS. From md one pill of frosted glass that floats: the lockup, the sections, the tools. On a
       phone a frosted strip flush with the top of the screen — the owner rejected a floating card there
       twice (2026-09-21, 09-22), because a phone page opens on paper and a card with a shadow over paper is
       a card that lost its page. Both carry the same four behaviours, all in site-header-motion.tsx:
         · it CONDENSES once the page has moved (the tagline folds away, the bar loses height);
         · on a phone it LEAVES when the reader scrolls down and comes back the moment he scrolls up;
         · (it carried a hairline along its foot that filled with the scroll; the owner had it removed);
         · one dark pill GLIDES between the sections — to the one under the pointer, then back to the one
           that is current, which on the home page follows the section being read.
       Without script it is still a complete bar: every link is a link and the current one is filled in CSS.

       WHAT DID NOT CHANGE. `.site-header` still carries the position (sticky; fixed over the home page's
       stage; absent on the phone screens that bring their own bar — globals.css). Every word is still the
       owner's: the sections are siteNav(), the button is primaryCta(), the door is `zitounti.screen_title`.
       And a phone still gets no second navigation: the tab bar at its foot is the navigation there. */
    <header className="site-header hx" data-cta={hasCta ? "" : undefined}>
      <SiteHeaderMotion />
      <div className="hx-bar">
        {/* THE LOCKUP: mark, then the name with what the name promises under it. A lockup is a drawing, not
            a sentence: the mark stays on the left of the Latin wordmark in every language (`.hx-brand` is
            laid out left to right whatever the page's direction). */}
        <Link href="/" className="hx-brand" aria-label={t(config, "ui.shell.home_aria")}>
          <LogoMark className="hx-brand__mark" />
          <span className="hx-brand__words">
            <Wordmark className="hx-brand__name" />
            {tagline ? (
              <span className="hx-brand__tag">
                <span>{tagline}</span>
              </span>
            ) : null}
          </span>
        </Link>

        {links.length > 0 ? (
          <nav aria-label={t(config, "ui.shell.nav_aria")} className="hx-nav">
            {/* The glider. It is only drawn once the script has measured where the current section is. */}
            <span className="hx-nav__pill" aria-hidden="true" />
            <ul>
              {links.map((link, index) => (
                <li key={link.href} style={{ "--i": index } as React.CSSProperties}>
                  {/* data-nav="home" is how the home page's own marker reaches its entry; every other
                      destination is marked with aria-current by whoever knows it is current. */}
                  <Link
                    href={link.href}
                    data-nav={link.href === "/" ? "home" : undefined}
                    data-twin={hasCta && link.href === cta.href ? "" : undefined}
                    className="hx-link"
                  >
                    <NavGlyph href={link.href} />
                    <span>{link.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}

        <div className="hx-tools">
          {/* The calculator, as the bar's one filled button. On the home page the stage carries the same
              door as its first button, so here it waits folded until the stage has scrolled away. */}
          {hasCta ? (
            <span className="hx-cta-fold">
              <Link href={cta.href} className="hx-cta">
                <Icon name="calculator" className="hx-cta__mark" />
                <span>{cta.label}</span>
              </Link>
            </span>
          ) : null}

          <LanguageSwitcher choices={config.locales} className="hx-tool hx-tool--lang" />

          {/* 0174 «إشعارات الموقع»: what waits for this visitor. From md here; a phone has its own bell. */}
          <NoticeBell copy={noticeBellCopy(config)} placement="header" />

          {/* «شارك · Partager» (owner, 2026-10-06): the page the visitor is on, to WhatsApp, Facebook,
              Telegram, an e-mail or the clipboard. At every width — on a phone it is the one way to pass a
              page on without leaving it. */}
          <ShareButton ariaLabel={t(config, "ui.common.share")} className="hx-tool hx-tool--share">
            <ShareMark className="size-5" />
          </ShareButton>

          {/* حسابي — the account door, from md up. Below md the phone's tab bar already carries it. */}
          <Link href="/zitounti" aria-label={accountLabel} title={accountLabel} className="hx-door">
            <Icon name="person" className="size-[1.15rem]" />
            <span className="hx-door__label">{accountLabel}</span>
          </Link>
        </div>

        {/* NO SCROLL LINE (owner, 2026-12-11: «remove this … from the header, the thing of the scrolling»,
            with a crop of the gold hairline that filled along the bar's foot as the page went by). The
            scrollbar already says how far down the page he is; do not bring the line back. */}
      </div>
    </header>
  );
}

/**
 * One small glyph per section of the bar, as the owner's reference draws them (2026-12-11): a house for
 * home, four tiles for the offers, the calculator, rising bars for the progress figures, a pin for the
 * land offers. Chosen by destination, not by label, so renaming a section in الإعدادات never changes its
 * picture — and each one is a file of the site's own (icon.tsx), not a drawing in code.
 */
const NAV_ICONS: Record<string, IconName> = {
  "/": "home",
  "/projects": "grid",
  "/start": "calculator",
  "/#million": "chart",
  "/land": "pin",
};

function NavGlyph({ href }: { href: string }) {
  const name = NAV_ICONS[href];
  return name ? <Icon name={name} className="hx-link__ico" /> : null;
}
