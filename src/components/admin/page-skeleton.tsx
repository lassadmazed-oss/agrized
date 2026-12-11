/**
 * What stands in a Back Office page's place while the server is still reading its data.
 *
 * WHY IT EXISTS (owner, 2026-12-11: «the admin is super slow … routing is super slow, loading is super
 * slow»). Every Back Office page is rendered per request — it reads the signed-in person's rows — and a
 * route like that with no `loading.tsx` is neither prefetched nor shown until the whole answer is back: the
 * click did nothing for as long as the queries took, and the old page stayed on screen. With a loading
 * file the router prefetches the frame of each link it can see and swaps to it ON THE CLICK; the page's
 * own content streams into that frame. (node_modules/next/dist/docs/01-app/01-getting-started/
 * 04-linking-and-navigating.md, «Dynamic routes without loading.tsx».)
 *
 * It is the shape most of these pages share — a title, a row of figures, a list — so the real page lands
 * on something that already looks like it. Nothing here reads data, and nothing here may: a fallback
 * that waits is not a fallback.
 */
export function PageSkeleton({ tiles = 4, rows = 7 }: { tiles?: number; rows?: number }) {
  return (
    <div role="status" aria-busy="true" aria-label="جارٍ التحميل…" className="space-y-5">
      <div className="space-y-2">
        <div className="skeleton h-7 w-56 max-w-[60%]" />
        <div className="skeleton h-3.5 w-80 max-w-[85%]" />
      </div>

      {tiles > 0 ? (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {Array.from({ length: tiles }, (_, index) => (
            <div key={index} className="rounded-lg border border-line bg-surface p-4">
              <div className="skeleton h-3 w-20" />
              <div className="skeleton mt-3 h-6 w-14" />
            </div>
          ))}
        </div>
      ) : null}

      <div className="overflow-hidden rounded-lg border border-line bg-surface">
        <div className="border-b border-line p-3">
          <div className="skeleton h-8 w-64 max-w-full" />
        </div>
        <ul>
          {Array.from({ length: rows }, (_, index) => (
            <li key={index} className="flex items-center gap-4 border-b border-line px-4 py-3.5 last:border-b-0">
              <div className="skeleton h-3.5 w-1/4" />
              <div className="skeleton h-3.5 w-1/6" />
              <div className="skeleton hidden h-3.5 w-1/5 sm:block" />
              <div className="skeleton ms-auto h-3.5 w-16" />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
