import { Suspense } from "react";
import { AdminPage, RowsSkeleton } from "@/features/admin/components/admin-page";
import { TakedownsContent } from "@/features/admin/components/takedown-list";

export default function AdminTakedownsPage({ searchParams }: PageProps<"/admin/takedowns">) {
  return (
    <AdminPage
      title="Revoke requests"
      description="Requests sent from a public post page by the person named or their representative. Deny the post if the request is justified, then record how it was handled."
    >
      <Suspense fallback={<RowsSkeleton label="Loading revoke requests" rows={3} />}>
        <TakedownsContent searchParams={searchParams} />
      </Suspense>
    </AdminPage>
  );
}
