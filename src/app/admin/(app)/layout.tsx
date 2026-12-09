import { AdminShell } from "@/features/admin/components/admin-shell";

/** Every logged-in admin page sits in the sidebar shell; the login page does not. */
export default function AdminAppLayout({ children }: LayoutProps<"/admin">) {
  return <AdminShell>{children}</AdminShell>;
}
