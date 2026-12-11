"use client";

import { clockText, GROVE_ZONE, useMinute, useTimeZone, zoneCity } from "@/components/site/abroad/time";
import { useLocale } from "@/lib/i18n/client";

import s from "./abroad-bridge.module.css";

/**
 * The two glass chips of «للتوانسة بالخارج» on the home page: the hour where the visitor is, at the phone's
 * end of the flight, and the hour in Tunis, at the grove's end. Live, from the same clock the abroad page
 * reads (components/site/abroad/time.ts) — before a single sentence, they say «we know you are not here».
 *
 * A VISITOR ON TUNISIAN TIME gets no second clock (two identical hours read as a mistake, as the abroad
 * page already decided): the chip at the phone's end then carries the promise instead — «في الوقت اللي
 * يناسبك، بالتوقيت متاعك». The server does not know the zone either, so that is also what it renders; a
 * visitor abroad sees it become his own hour when the page wakes.
 *
 * The words are the owner's and arrive as props from the server component (abroad-bridge.tsx).
 */
export function AbroadBridgeChips({ tunisLabel, youLabel, promise }: { tunisLabel: string; youLabel: string; promise: string }) {
  const locale = useLocale();
  const minute = useMinute();
  const zone = useTimeZone();
  const at = minute === null ? null : minute * 60_000;
  const away = zone !== null && zone !== GROVE_ZONE;

  return (
    <>
      <p className={`${s.chip} ${s.chipYou}`}>
        {away && at !== null ? (
          <>
            <span className={s.chipLabel}>{youLabel}</span>
            <b dir="ltr" className={s.chipTime}>
              {clockText(at, zone, locale)}
            </b>
            {/* A city name is Latin in every language. */}
            <span dir="ltr" className={s.chipPlace}>
              {zoneCity(zone)}
            </span>
          </>
        ) : (
          <span className={s.chipPromise}>{promise}</span>
        )}
      </p>
      <p className={`${s.chip} ${s.chipTunis}`}>
        <span className={s.chipLabel}>{tunisLabel}</span>
        <b dir="ltr" className={s.chipTime}>
          {/* A dash of the same width holds the place until the browser has said what time it is. */}
          {at === null ? "--:--" : clockText(at, GROVE_ZONE, locale)}
        </b>
        <span dir="ltr" className={s.chipPlace}>
          Tunis
        </span>
      </p>
    </>
  );
}
