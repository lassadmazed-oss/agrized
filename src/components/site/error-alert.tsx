"use client";

import { FloatAlert } from "@/components/site/float-alert";

/**
 * The red sentence a Server Action answered with (owner, 2026-10-03: «if there is any wrong answer or
 * missing, direct him to it»).
 *
 * IT FLOATS NOW (owner, 2026-12-11: «even alert should not change the design, could be a popup, a floating
 * popup»). It used to be a paragraph above the fields, and the screen was scrolled to it — because on a
 * phone an answer printed above the fold of a scrolled form is an answer nobody knows arrived. A card that
 * floats over the page under the header is always in view wherever the page is scrolled, so the form no
 * longer jumps to show it and no field moves to make room for it. float-alert.tsx says when it leaves.
 *
 * WHY THIS IS NOT focusFirstError(). That helper looks for the FIELD that is wrong, marked `aria-invalid`,
 * and the forms that validate on the client mark one. These forms hand the whole answer to the server,
 * which replies with a sentence and no field name — so the sentence is what is shown. Focus is left where
 * the visitor's hands are: `role="alert"` reads the sentence out without taking it.
 *
 * `pending` is the form's own: each time it falls the answer is a new one, even when its words are the same
 * as the last (the same wrong code, sent twice).
 */
export function ErrorAlert({ error, pending }: { error: string | null; pending: boolean }) {
  return <FloatAlert text={error} tone="danger" pending={pending} />;
}
