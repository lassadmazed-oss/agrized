/**
 * What stands on /register while the server prepares it.
 *
 * WHY IT EXISTS (owner, 2026-12-11, of the calculator's last button: «when i hit سجّل اهتمامك it did not
 * work and took ages to get to the next»). This page is rendered per request — it checks the answers in the
 * address against the lists, prices them again and reads the visitor's own details — and a route like that
 * with no loading file is neither prefetched nor shown until all of it is back: the button looked dead for
 * as long as the reads took. With this file the router fetches the frame ahead and swaps to it ON the click;
 * the form streams into it. (node_modules/next/dist/docs/01-app/01-getting-started/04-linking-and-navigating.md,
 * «Dynamic routes without loading.tsx».)
 *
 * It is the form's own stage (components/site/deck), already standing: the same card in the same place, pale
 * bars where the words will be, so nothing jumps when the real slide lands. It reads nothing: a fallback
 * that waits is not a fallback.
 */
import { DeckSkeleton } from "@/components/site/deck/deck";

export default function RegisterLoading() {
  return <DeckSkeleton />;
}
