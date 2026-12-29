import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/cms/admin-guard";
import { AdminNav } from "@/components/admin/AdminNav";
import { signOutAction } from "@/lib/actions/auth";
import { openResearchDeskAction } from "@/app/admin-portal/actions";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();

  return (
    <div className="min-h-screen bg-black text-offwhite">
      <div className="border-b border-charcoal">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6 lg:px-8">
          <div>
            <span className="font-serif text-lg font-extrabold tracking-tight">
              <span className="text-white">JOSEPH</span> <span className="text-accent">MMWA</span>
            </span>
            <span className="ml-2 text-xs font-bold uppercase tracking-[0.15em] text-gray-muted">
              Admin
            </span>
          </div>
          <nav className="flex flex-wrap items-center gap-1 text-sm" aria-label="Workspaces">
            <Link href="/" className="focus-ring rounded px-3 py-1.5 text-gray-secondary-light hover:text-accent">
              Site
            </Link>
            <Link href="/admin-portal" className="focus-ring rounded px-3 py-1.5 text-gray-secondary-light hover:text-accent">
              Portal
            </Link>
            <span className="rounded px-3 py-1.5 text-accent">Website</span>
            <form action={openResearchDeskAction}>
              <button type="submit" className="focus-ring rounded px-3 py-1.5 text-gray-secondary-light hover:text-accent">
                Research Desk
              </button>
            </form>
            <form action={signOutAction}>
              <button type="submit" className="focus-ring rounded px-3 py-1.5 text-gray-secondary-light hover:text-accent">
                Sign out
              </button>
            </form>
          </nav>
        </div>
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <AdminNav />
        </div>
      </div>

      <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-8">{children}</div>
    </div>
  );
}
