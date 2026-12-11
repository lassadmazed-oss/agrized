import { PageSkeleton } from "@/components/admin/page-skeleton";

/** Shown on the tap, while the day's tasks are read (see PageSkeleton for why). */
export default function TerrainLoading() {
  return <PageSkeleton tiles={0} rows={5} />;
}
