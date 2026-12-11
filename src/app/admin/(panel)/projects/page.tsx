// العروض — the real stock, counted in olive trees, from the rows that hold it.
//
// The unit is the olive tree (owner, 2026-09-18: «the unit is a tree not m carré» · «we just give each tree a
// number or an id and associate it with the client»). Every figure on this page is a count of public.trees rows,
// answered by public.staff_offer_stock through ./offer-stock — the one way the Back Office reads stock.
//
// Before this, the four tiles summed parcels.olive_tree_count grouped by parcels.status. public.parcels has no
// rows, so the head of the page read «إجمالي الزيتونات 0» directly above two offer cards declaring 500 and 100
// trees, and each card explained the contradiction with «ما تقسّمش لقطع بعد» — a lot layer the owner removed.
// The tiles and the cards now count the same rows, so they can no longer disagree.
//
// An offer whose trees were never numbered says exactly that. «0 متاحة» would mean «sold out», which is a
// different fact, and staff_offer_stock carries `status` precisely so the screen can tell the two apart.

import type { Metadata } from "next";
import Link from "next/link";

import { ActionForm } from "@/components/admin/action-form";
import { EmptyState, FormField, SectionHeader, StatTile, StatusPill } from "@/components/ui";
import { ADMIN_ROLES, hasRole, requireStaff, type StaffRole } from "@/lib/auth";
import { getPublicConfig, settingText, type PublicConfig } from "@/lib/config";
import { formatArea, formatCount } from "@/lib/format";
import { PROJECT_STATUS_LABELS, projectStatusLabel, projectStatusTone } from "@/lib/projects";
import { createClient } from "@/lib/supabase/server";

import { removeOffer, saveProject } from "./actions";
import { OfferRemove, type OfferRemoveMode } from "./offer-remove";
import { offerStocks, totalStock, type OfferStock } from "@/lib/backoffice/offers/stock";

export const metadata: Metadata = { title: "العروض" };

/** What an offer carries, as it is said on the card: [key from app.offer_history, one, many]. */
const HISTORY_LABELS: ReadonlyArray<readonly [string, string, string]> = [
  ["contracts", "عقد", "عقود"],
  ["payments", "دفعة", "دفوعات"],
  ["reservations", "حجز", "حجوزات"],
  ["requests", "مطلب", "مطالب"],
  ["held_trees", "زيتونة مش متاحة", "زيتونة مش متاحة"],
  ["visits", "زيارة", "زيارات"],
  ["subscriptions", "اشتراك", "اشتراكات"],
  ["harvests", "موسم", "مواسم"],
  ["operations", "عملية فلاحية", "عمليات فلاحية"],
  ["legal_files", "ملف قانوني", "ملفات قانونية"],
];

const WRITE_ROLES = ["finance", "admin", "super_admin"] as const satisfies readonly StaffRole[];

type StaffClient = Awaited<ReturnType<typeof createClient>>;

/** The four figures are named in `settings` (0054), so the same words reach the staff and the visitor. */
type StockLabels = { total: string; available: string; reserved: string; sold: string };

const LABEL_FALLBACK: StockLabels = {
  total: "إجمالي الزيتونات",
  available: "المتاحة",
  reserved: "المحجوزة",
  sold: "المباعة",
};

/**
 * An empty setting hides the figure on the public page («فارغ = يتخبّى الرقم»). In the Back Office a nameless
 * tile helps nobody, so an empty value falls back to the Arabic the migration seeded.
 */
function stockLabels(config: PublicConfig): StockLabels {
  return {
    total: settingText(config, "offers.stock_total_label", LABEL_FALLBACK.total) || LABEL_FALLBACK.total,
    available: settingText(config, "offers.stock_available_label", LABEL_FALLBACK.available) || LABEL_FALLBACK.available,
    reserved: settingText(config, "offers.stock_reserved_label", LABEL_FALLBACK.reserved) || LABEL_FALLBACK.reserved,
    sold: settingText(config, "offers.stock_sold_label", LABEL_FALLBACK.sold) || LABEL_FALLBACK.sold,
  };
}

/** «OFF-TNAYEUR-0001 … OFF-TNAYEUR-0100» — the visible proof that every tree of this offer carries a number. */
type CodeRange = { first: string; last: string } | null;

/**
 * Two index lookups on (project_id, seq), asked only of an offer that has tree rows. Counting is the RPC's job;
 * this reads the two codes at the ends, which no count can carry. If offers ever number in the dozens, a
 * set-returning RPC replaces this — never a full read of public.trees, which is one row per tree.
 */
async function treeCodeRange(supabase: StaffClient, projectId: string): Promise<CodeRange> {
  const [first, last] = await Promise.all([
    supabase.from("trees").select("code").eq("project_id", projectId).order("seq", { ascending: true }).limit(1).maybeSingle(),
    supabase.from("trees").select("code").eq("project_id", projectId).order("seq", { ascending: false }).limit(1).maybeSingle(),
  ]);
  if (!first.data || !last.data) return null;
  return { first: first.data.code, last: last.data.code };
}

export default async function OffersPage({ searchParams }: PageProps<"/admin/projects">) {
  const session = await requireStaff();
  const canWrite = hasRole(session, WRITE_ROLES);
  const canDelete = hasRole(session, ADMIN_ROLES);
  // Archived offers are out of the list (owner, 2026-10-03: a button to remove offers) and one link away.
  const showArchived = (await searchParams).archived === "1";
  const supabase = await createClient();
  const config = await getPublicConfig();
  const labels = stockLabels(config);

  const projects = await supabase
    .from("projects")
    .select("id, code, name, governorate_id, location_description, status, total_area_m2, tree_count, created_at")
    .order("created_at", { ascending: false });
  if (projects.error) throw new Error(projects.error.message);

  const allRows = projects.data ?? [];
  const archivedCount = allRows.filter((project) => project.status === "archived").length;
  const rows = allRows.filter((project) => (project.status === "archived") === showArchived);

  // What each offer carries decides its remove button: «حذف» for an untouched offer, «أرشفة» for one with
  // requests, reservations, contracts, payments or visits (public.staff_offer_history, 0120).
  //
  // Read TOGETHER with the stock (2026-12-11, owner: «the admin is super slow»): the two need only the list of
  // offers, and awaiting one after the other was a second crossing of the network for nothing.
  const history = new Map<string, Record<string, number>>();
  const [historyRead, stocks] = await Promise.all([
    canWrite && rows.length > 0 ? supabase.rpc("staff_offer_history", { p_projects: rows.map((project) => project.id) }) : null,
    offerStocks(
      supabase,
      rows.map((project) => project.id),
    ),
  ]);
  for (const row of historyRead?.data ?? []) history.set(row.project_id, (row.history ?? {}) as Record<string, number>);
  const removeMode = (project: { id: string; status: string }): OfferRemoveMode | null => {
    if (!canWrite) return null;
    if (project.status === "archived") return "restore";
    const carries = history.get(project.id);
    if (carries && Object.keys(carries).length === 0 && canDelete) return "delete";
    return "archive";
  };

  /**
   * Why this offer shows «أرشفة» and not «حذف» (owner, 2026-10-03: «idk why i cannot remove»).
   *
   * The button alone could not say it: an offer that carries one visit and an offer that carries two contracts
   * both came out as «أرشفة», with nothing on the card to tell them apart or to explain why the offer would not
   * go. So the reason is printed beside the button, in the offer's own numbers — and when the history is empty
   * and the button is still not «حذف», the reason is the reader's own role, which is worth saying too.
   */
  const removeReason = (project: { id: string; status: string }): string | null => {
    if (!canWrite || project.status === "archived") return null;
    const carries = history.get(project.id);
    if (!carries) return null;
    const parts = HISTORY_LABELS.flatMap(([key, one, many]) => {
      const n = carries[key] ?? 0;
      return n > 0 ? [`${formatCount(n)} ${n === 1 ? one : many}`] : [];
    });
    if (parts.length > 0) return `ما يتفسخش: فيه ${parts.join(" و")}.`;
    return canDelete ? null : "الحذف للمدير العام وحده.";
  };

  const totals = totalStock(stocks.values());

  // The codes are worth a round trip only where trees exist; an offer with none has a sentence, not a range.
  const ranges = new Map<string, CodeRange>(
    await Promise.all(
      rows
        .filter((project) => (stocks.get(project.id)?.trees_total ?? 0) > 0)
        .map(async (project) => [project.id, await treeCodeRange(supabase, project.id)] as [string, CodeRange]),
    ),
  );

  const governorateName = new Map(config.governorates.map((g) => [g.id, g.name_ar]));
  const unnumbered = [...stocks.values()].filter((stock) => stock.status === "not_generated");
  const unnumberedTrees = unnumbered.reduce((sum, stock) => sum + (stock.trees_declared ?? 0), 0);
  const partial = [...stocks.values()].filter((stock) => stock.status === "partial");

  return (
    <div className="space-y-6">
      <SectionHeader
        level={1}
        title={showArchived ? "العروض المؤرشفة" : "العروض"}
        description={
          showArchived
            ? "عروض متخبّية من الموقع ومن القائمة، وكل ما فيها محفوظ. «رجّع العرض» يرجّعو للقائمة كـ«جاهز (داخلي)»."
            : "مخزون حقيقي: أرض موجودة، وكل زيتونة فيها عندها رقمها وحالتها وصاحبها. موش محاكاة — المحاكي يعطي مثال تقديري، والعرض يتباع."
        }
        actions={
          showArchived ? (
            <Link href="/admin/projects" className="btn btn-ghost btn-sm">
              رجوع للعروض
            </Link>
          ) : archivedCount > 0 ? (
            <Link href="/admin/projects?archived=1" className="btn btn-ghost btn-sm">
              المؤرشفة ({formatCount(archivedCount)})
            </Link>
          ) : null
        }
      />

      {rows.length > 0 ? (
        <div className="space-y-2">
          <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatTile size="sm" label={labels.total} value={totals.total} note={`${formatCount(rows.length)} عرض · زيتونات مرقّمة`} />
            <StatTile size="sm" label={labels.available} value={totals.available} quiet={totals.available === 0} />
            <StatTile
              size="sm"
              label={labels.reserved}
              value={totals.reserved}
              quiet={totals.reserved === 0}
              note="محجوزة لحريف معيّن"
            />
            <StatTile size="sm" label={labels.sold} value={totals.sold} quiet={totals.sold === 0} />
          </dl>

          {unnumbered.length > 0 ? (
            <p className="hint">
              {`${formatCount(unnumbered.length)} عرض مازالت زيتوناته ما ترقّمتش${
                unnumberedTrees > 0 ? ` (${formatCount(unnumberedTrees)} زيتونة مصرّح بيها)` : ""
              }، فما دخلوش في الأرقام اللي فوق. افتح العرض وولّد زيتوناته باش كل وحدة تولّي عندها رقمها وحالتها.`}
            </p>
          ) : null}
          {partial.length > 0 ? (
            <p className="hint">
              {formatCount(partial.length)} عرض العدد المولّد فيه يختلف على العدد المصرّح به في بطاقته. افتح العرض وولّد
              زيتوناته من جديد باش يتساوو.
            </p>
          ) : null}
        </div>
      ) : null}

      {/* `.disclosure` (globals.css) draws the marker, so the typed «+» that stood in for one is gone. */}
      {canWrite && !showArchived ? (
        <details className="panel disclosure">
          <summary className="font-semibold">عرض جديد</summary>
          <div className="border-t border-line pt-cozy">
            <ActionForm
              action={saveProject.bind(null, null)}
              submitLabel="إنشاء العرض"
              className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
              buttonClassName="btn btn-primary btn-sm sm:col-span-2 lg:col-span-3 lg:w-48"
            >
              <FormField size="sm" label="رمز العرض">
                <input name="code" required placeholder="OFF-TNAYEUR" dir="ltr" className="field field-sm text-left" />
              </FormField>
              <FormField size="sm" label="الاسم">
                <input name="name" required className="field field-sm" />
              </FormField>
              <FormField size="sm" label="الولاية">
                <select name="governorate_id" required defaultValue="" className="field field-sm">
                  <option value="" disabled>
                    اختر
                  </option>
                  {config.governorates.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name_ar}
                    </option>
                  ))}
                </select>
              </FormField>
              <FormField size="sm" label="نوع المشروع">
                <select name="project_type_id" defaultValue="" className="field field-sm">
                  <option value="">بدون</option>
                  {config.projectTypes.map((type) => (
                    <option key={type.id} value={type.id}>
                      {type.label_ar}
                    </option>
                  ))}
                </select>
              </FormField>
              <FormField size="sm" label="المساحة الجملية (م²)">
                <input name="total_area_m2" inputMode="decimal" dir="ltr" className="field field-sm text-left" />
              </FormField>
              <FormField size="sm" label="الحالة">
                <select name="status" defaultValue="draft" className="field field-sm">
                  {Object.entries(PROJECT_STATUS_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </FormField>
            </ActionForm>
          </div>
        </details>
      ) : null}

      {rows.length === 0 && showArchived ? (
        <EmptyState title="ما فماش عروض مؤرشفة">العروض اللي تأرشفها تظهر هنا، وتنجم ترجّعها من هنا.</EmptyState>
      ) : rows.length === 0 ? (
        <EmptyState title="ما فماش عروض بعد">
          العرض هو أرض موجودة بزيتوناتها. أنشئ أول عرض من فوق، اكتب عدد الزيتونات، ثم ولّدها باش كل زيتونة يكون عندها
          رقمها.
        </EmptyState>
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2">
          {rows.map((project) => {
            const stock = stocks.get(project.id);
            const mode = removeMode(project);
            return (
              // The card opens the offer; its foot carries the two acts on it. Two controls inside one link
              // would be a link inside a link, so the link is the card's body and the foot sits beside it.
              <li key={project.id} className="card flex h-full flex-col overflow-hidden p-0 transition-colors hover:border-forest">
                <Link href={`/admin/projects/${project.id}`} className="block flex-1 p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="font-semibold">{project.name}</h2>
                      <p className="text-sm text-muted">
                        <span dir="ltr" className="inline-block">
                          {project.code}
                        </span>
                        {" · "}
                        {[project.location_description, governorateName.get(project.governorate_id)].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                    <StatusPill toneClass={projectStatusTone(project.status)}>{projectStatusLabel(project.status)}</StatusPill>
                  </div>

                  <OfferStockLine
                    stock={stock}
                    declaredTrees={project.tree_count}
                    labels={labels}
                    range={ranges.get(project.id) ?? null}
                  />

                  <p className="mt-2 text-xs text-muted tabular-nums">
                    {project.total_area_m2 ? formatArea(Number(project.total_area_m2)) : "المساحة ما تكتبتش"}
                    {stock && stock.min_trees > 1 ? ` · أقلّ عدد في الطلب: ${formatCount(stock.min_trees)} زيتونة` : ""}
                  </p>
                </Link>
                {canWrite ? (
                  <div className="flex flex-wrap items-start justify-end gap-2 border-t border-line bg-paper/60 px-4 py-2.5">
                    {mode !== "restore" ? (
                      <Link href={`/admin/projects/${project.id}?tab=card`} className="btn btn-secondary btn-sm">
                        <PencilMark />
                        تعديل
                      </Link>
                    ) : null}
                    {mode ? (
                      <OfferRemove
                        action={removeOffer.bind(null, project.id, mode)}
                        mode={mode}
                        name={project.name}
                        reason={removeReason(project)}
                      />
                    ) : null}
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/** One figure of the card line. A zero stays grey: it is a fact, not something to deal with. */
function Figure({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-baseline gap-1.5">
      <dt className="text-muted">{label}</dt>
      <dd className={`font-semibold tabular-nums ${value === 0 ? "text-muted" : "text-ink"}`}>{formatCount(value)}</dd>
    </div>
  );
}

/**
 * The stock of one offer on its card: the four counts and the codes at the ends of its numbering, or — when the
 * trees were never numbered — what is missing and what to do about it. The card itself opens the offer, which is
 * where «توليد الزيتونات» lives.
 */
function OfferStockLine({
  stock,
  declaredTrees,
  labels,
  range,
}: {
  stock: OfferStock | undefined;
  /** What the offer's card declares (projects.tree_count), used while no tree row exists. */
  declaredTrees: number | null;
  labels: StockLabels;
  range: CodeRange;
}) {
  if (!stock || stock.status === "not_generated") {
    return (
      <div className="mt-4 space-y-1">
        <p className="text-sm font-semibold text-ink">الزيتونات ما ترقّمتش بعد</p>
        <p className="text-xs leading-5 text-muted">
          {declaredTrees
            ? `العرض مصرّح بـ ${formatCount(declaredTrees)} زيتونة: افتح العرض وولّدها باش كل وحدة تاخذ رقمها وحالتها.`
            : "اكتب عدد الزيتونات في بطاقة العرض، ثم ولّدها من صفحة العرض باش كل وحدة تاخذ رقمها."}
        </p>
      </div>
    );
  }

  return (
    <>
      <dl className="mt-4 flex flex-wrap items-baseline gap-x-5 gap-y-1 text-sm">
        <Figure label={labels.total} value={stock.trees_total} />
        <Figure label={labels.available} value={stock.trees_available} />
        <Figure label={labels.reserved} value={stock.trees_reserved} />
        <Figure label={labels.sold} value={stock.trees_sold} />
      </dl>

      {range ? (
        <p className="mt-1.5 text-xs text-muted">
          الأرقام{" "}
          <span dir="ltr" className="inline-block tabular-nums">
            {range.first} … {range.last}
          </span>
        </p>
      ) : null}

      {stock.status === "partial" ? (
        <p className="mt-1.5 text-xs text-danger">
          المولّد {formatCount(stock.trees_total)} زيتونة والمصرّح به {formatCount(declaredTrees ?? 0)}: افتح العرض وولّد
          زيتوناته من جديد.
        </p>
      ) : null}
    </>
  );
}

/** The edit button's pencil. Decoration: the word beside it is what the button says. */
function PencilMark() {
  return (
    <svg
      viewBox="0 0 20 20"
      aria-hidden="true"
      focusable="false"
      className="size-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12.8 3.7a1.9 1.9 0 0 1 2.7 2.7L7 14.9l-3.5.8.8-3.5 8.5-8.5Z" />
      <path d="m11.5 5 2.7 2.7" />
    </svg>
  );
}
