import type { Metadata } from "next";

import { ActionForm } from "@/components/admin/action-form";
import { requireStaff, ROLE_LABELS } from "@/lib/auth";

import { changePassword } from "./actions";
import { PasswordField } from "@/components/site/password-field";

export const metadata: Metadata = { title: "كلمة السر" };

export default async function AccountPage() {
  const session = await requireStaff();

  return (
    <div className="max-w-lg space-y-6">
      <header>
        <h1 className="section-title">كلمة السر</h1>
        <p className="mt-2 text-muted">
          {session.fullName} · <span dir="ltr">{session.email}</span> · {session.roles.map((role) => ROLE_LABELS[role]).join("، ")}
        </p>
      </header>

      <section className="card p-5 sm:p-6">
        <ActionForm action={changePassword} submitLabel="تغيير كلمة السر" className="space-y-4">
          <label className="block space-y-1.5">
            <span className="text-sm font-semibold">كلمة السر الحالية</span>
            <PasswordField name="current" required autoComplete="current-password" showLabel="أظهر كلمة السر" hideLabel="أخفِ كلمة السر" />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-semibold">كلمة السر الجديدة</span>
            <PasswordField name="next" required minLength={10} autoComplete="new-password" showLabel="أظهر كلمة السر" hideLabel="أخفِ كلمة السر" />
            <span className="hint block">10 أحرف على الأقل.</span>
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-semibold">تأكيد كلمة السر الجديدة</span>
            <PasswordField name="confirm" required minLength={10} autoComplete="new-password" showLabel="أظهر كلمة السر" hideLabel="أخفِ كلمة السر" />
          </label>
        </ActionForm>
      </section>
    </div>
  );
}
