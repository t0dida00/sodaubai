import { Suspense } from "react";
import { AdminPage } from "@/features/admin/components/admin-page";
import { DashboardContent, DashboardSkeleton } from "@/features/admin/components/dashboard";

/** Admin home: key numbers, drafts to review, hot topics and searches. */
export default function AdminDashboardPage() {
  return (
    <AdminPage title="Dashboard" description="The last 7 days: posts waiting for review, sources, and what people are searching for.">
      <Suspense fallback={<DashboardSkeleton />}>
        <DashboardContent />
      </Suspense>
    </AdminPage>
  );
}
