"use client";

import { useState, type ReactNode } from "react";

import { ChoicePanel, useChoicePanel } from "@/components/site/choice-panel";
import { Icon, type IconName } from "@/components/site/icon";
import { useT } from "@/lib/i18n/client";

/**
 * «شارك · Partager» (owner, 2026-10-06: «add share button on the website, partager»).
 *
 * One chooser, the site's own (choice-panel.tsx — a sheet on a phone, a dropdown on a wide screen), with the
 * places a Tunisian actually sends a link: WhatsApp first, then Facebook, Telegram, an e-mail, the link itself,
 * and — where the phone has one — its own share sheet for everything else.
 *
 * WHAT IS SHARED is the page the visitor is on (or `url` when the caller names another), without its #anchor,
 * with `?ref=<channel>` added: SourceCapture already records `ref` on the first visit, so a request that arrives
 * through a shared link carries «whatsapp», «facebook»… into the CRM and the owner can see which shares bring
 * people. The message is the page's own title in the visitor's language, or `text` when the caller has a better
 * one («ابعثها لصاحبك اللي برّا»).
 *
 * The trigger is the caller's (`children`, `className`) — an icon in the header, a labelled button on an offer.
 */
export function ShareButton({
  url,
  text,
  className = "",
  ariaLabel,
  children,
}: {
  /** What to share: a site path («/projects/OFF-1») or an absolute address. The current page when absent. */
  url?: string;
  /** The words sent with the link. The page's title when absent. */
  text?: string;
  className?: string;
  /** The trigger's spoken name when its content is only an icon. */
  ariaLabel?: string;
  children: ReactNode;
}) {
  const t = useT();
  const [copied, setCopied] = useState(false);
  const { panel, toggle, close, triggerRef, panelRef, panelId, titleId } = useChoicePanel({ dropdownOnWide: true });

  /** The address with its channel, built when a row is drawn — the panel only ever renders in the browser. */
  const address = (ref: string) => {
    const target = new URL(url ?? window.location.href, window.location.origin);
    target.hash = "";
    target.searchParams.set("ref", ref);
    return target.toString();
  };
  const message = () => (text ?? document.title).trim();

  // Every row is the same forest ink on the same paper disc (owner, 2026-12-11: the old menu's coloured
  // brand discs «look so AI and don't match our style»); the pictures are the site's own icon files.
  const rows = () => {
    const external = (href: string, label: string, icon: IconName, autofocus = false) => (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        onClick={close}
        className="pp-row"
        {...(autofocus ? { "data-autofocus": "" } : {})}
      >
        <Mark icon={icon} />
        <span className="pp-row__label">{label}</span>
      </a>
    );
    const canShareNatively = typeof navigator !== "undefined" && typeof navigator.share === "function";

    return (
      <>
        {external(
          `https://wa.me/?text=${encodeURIComponent(`${message()}\n${address("whatsapp")}`)}`,
          t("ui.common.call_whatsapp"),
          "chat",
          true,
        )}
        {external(
          `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(address("facebook"))}`,
          t("ui.common.share_facebook"),
          "facebook",
        )}
        {external(
          `https://t.me/share/url?url=${encodeURIComponent(address("telegram"))}&text=${encodeURIComponent(message())}`,
          t("ui.common.share_telegram"),
          "plane",
        )}
        <a
          href={`mailto:?subject=${encodeURIComponent(message())}&body=${encodeURIComponent(`${message()}\n${address("email")}`)}`}
          onClick={close}
          className="pp-row"
        >
          <Mark icon="mail" />
          <span className="pp-row__label">{t("ui.common.share_email")}</span>
        </a>
        <button
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(address("link"));
              setCopied(true);
              window.setTimeout(() => {
                setCopied(false);
                close();
              }, 1200);
            } catch {
              // The clipboard is refused on an insecure origin; the other rows still work.
            }
          }}
          className="pp-row"
          aria-current={copied ? "true" : undefined}
        >
          <Mark icon={copied ? "check" : "link"} />
          <span className="pp-row__label" aria-live="polite">
            {copied ? t("ui.common.share_copied") : t("ui.common.share_copy")}
          </span>
        </button>
        {canShareNatively ? (
          <button
            type="button"
            onClick={async () => {
              close();
              try {
                await navigator.share({ title: message(), text: message(), url: address("share") });
              } catch {
                // Dismissing the system sheet rejects; nothing to say.
              }
            }}
            className="pp-row"
          >
            <Mark icon="more" />
            <span className="pp-row__label">{t("ui.common.share_more")}</span>
          </button>
        ) : null}
      </>
    );
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={panel !== null}
        aria-controls={panel ? panelId : undefined}
        aria-label={ariaLabel}
        title={ariaLabel}
        onClick={toggle}
        className={className}
      >
        {children}
      </button>
      <ChoicePanel
        state={panel}
        panelRef={panelRef}
        panelId={panelId}
        titleId={titleId}
        title={t("ui.common.share_title")}
        // eslint-disable-next-line @next/next/no-img-element -- a small local picture, already sized
        icon={<img src="/icons/i-plane.webp" alt="" />}
        closeLabel={t("ui.common.close")}
        onClose={close}
      >
        {rows}
      </ChoicePanel>
    </>
  );
}

function Mark({ icon }: { icon: IconName }) {
  return (
    <span className="pp-mark">
      <Icon name={icon} />
    </span>
  );
}

/** The share glyph, wherever a share button is drawn: one of the site's own icon files, in the ink around it. */
export function ShareMark({ className = "size-5" }: { className?: string }) {
  return <Icon name="share" className={className} />;
}
