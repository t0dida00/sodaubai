import type { Metadata } from "next";
import { AdminHeader } from "@/features/admin/components/admin-header";
import { LoginForm } from "@/features/admin/components/login-form";
import { SITE } from "@/lib/site";

export const metadata: Metadata = { title: `Admin sign-in · ${SITE.name}` };

export default function AdminLoginPage() {
  return (
    <>
      <AdminHeader />
      <main className="mx-auto w-full max-w-[400px] px-4 pb-16 pt-16 sm:pt-24">
        <h1 className="text-[26px] font-bold text-ink">Sign in</h1>
        <p className="mt-1 text-sm text-muted">For editors who review posts. Accounts are issued by an administrator.</p>
        <LoginForm />
      </main>
    </>
  );
}
