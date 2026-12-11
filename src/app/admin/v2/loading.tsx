import { PageSkeleton } from "@/components/admin/page-skeleton";

/** Shown on the click, while the page behind it is read (see PageSkeleton for why). */
export default function ConsoleLoading() {
  return <PageSkeleton tiles={0} rows={6} />;
}
