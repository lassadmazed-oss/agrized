"use client";

import type { ReactNode } from "react";

import { ChoicePanel, useChoicePanel } from "@/components/site/choice-panel";
import { Icon } from "@/components/site/icon";
import { useLocale, useT } from "@/lib/i18n/client";
import { formatPhoneFor } from "@/lib/phone";

/**
 * «اتصل بينا» opens a choice (owner, 2026-10-05: «for the call buttons make a popup to choose between either
 * direct call or call WhatsApp, something nice and clean»): a plain phone call, or WhatsApp — where the
 * visitor calls or writes, whichever suits them; for the many who live abroad it is the line they use anyway.
 *
 * Every call button on the site goes through here, so the choice is the same everywhere: the footer, the home
 * page's last section, the tracking page, the sign-in screen. The trigger is the caller's (`children`,
 * `className`); the panel is the site's one chooser (choice-panel.tsx) — a sheet on a phone, a dropdown on a
 * wide screen.
 *
 * WhatsApp uses `site.contact_whatsapp`, and the phone number when that is empty: in Tunisia the business line
 * is almost always the WhatsApp line too. An empty phone means no button at all — the caller does not render
 * this.
 */
export function CallChooser({
  phone,
  whatsapp,
  className = "",
  ariaLabel,
  children,
}: {
  /** E.164, from site.contact_phone. */
  phone: string;
  /** E.164, from site.contact_whatsapp; the phone number when empty. */
  whatsapp?: string | null;
  className?: string;
  /** The trigger's spoken name when its content is only an icon. */
  ariaLabel?: string;
  children: ReactNode;
}) {
  const t = useT();
  const locale = useLocale();
  const { panel, toggle, close, triggerRef, panelRef, panelId, titleId } = useChoicePanel({ dropdownOnWide: true });

  const dial = phone.replace(/[^\d+]/g, "");
  const chat = (whatsapp?.trim() ? whatsapp : phone).replace(/\D/g, "");

  const rows = () => (
    <>
      <a href={`tel:${dial}`} data-autofocus="" onClick={close} className="pp-row">
        <span className="pp-mark">
          <Icon name="phone" />
        </span>
        <span className="pp-row__label">
          {t("ui.common.call_direct")}
          {/* The line keeps the row's direction (so it starts under the title), the number inside it reads
              left to right. */}
          <span className="pp-row__sub tabular-nums">
            <span dir="ltr">{formatPhoneFor(phone, locale)}</span>
          </span>
        </span>
        <Icon name="chevron" className="pp-row__go" />
      </a>
      <a href={`https://wa.me/${chat}`} target="_blank" rel="noopener noreferrer" onClick={close} className="pp-row">
        <span className="pp-mark">
          <Icon name="chat" />
        </span>
        <span className="pp-row__label">
          {t("ui.common.call_whatsapp")}
          <span className="pp-row__sub">{t("ui.common.call_whatsapp_note")}</span>
        </span>
        <Icon name="chevron" className="pp-row__go" />
      </a>
    </>
  );

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={panel !== null}
        aria-controls={panel ? panelId : undefined}
        aria-label={ariaLabel}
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
        title={t("ui.common.call_title")}
        icon={<PhoneMark />}
        closeLabel={t("ui.common.close")}
        onClose={close}
      >
        {rows}
      </ChoicePanel>
    </>
  );
}

export function PhoneMark({ className = "size-5" }: { className?: string }) {
  return <Icon name="phone" className={className} />;
}

export function WhatsAppMark({ className = "size-5" }: { className?: string }) {
  return <Icon name="whatsapp" className={className} />;
}
