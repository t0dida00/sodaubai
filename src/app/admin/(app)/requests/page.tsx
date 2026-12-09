import { Suspense } from "react";
import { AdminPage, RowsSkeleton } from "@/features/admin/components/admin-page";
import { RequestsContent } from "@/features/admin/components/request-list";

export default function AdminRequestsPage({ searchParams }: PageProps<"/admin/requests">) {
  return (
    <AdminPage
      title="Request posts"
      description="Posts suggested from the public site with “Đề xuất vụ việc”: a link, and the sender's note, name and email when they gave them. Create the post from a request you take up, then mark it done."
    >
      <Suspense fallback={<RowsSkeleton label="Loading the requests" rows={3} />}>
        <RequestsContent searchParams={searchParams} />
      </Suspense>
    </AdminPage>
  );
}
