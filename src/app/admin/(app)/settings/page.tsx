import { Suspense } from "react";
import { AdminPage, RowsSkeleton } from "@/features/admin/components/admin-page";
import { SettingsContent } from "@/features/admin/components/settings-form";

export default function AdminSettingsPage() {
  return (
    <AdminPage title="Settings" description="Applies to the whole system; every change is recorded in the activity log.">
      <Suspense fallback={<RowsSkeleton label="Loading settings" rows={4} />}>
        <SettingsContent />
      </Suspense>
    </AdminPage>
  );
}
