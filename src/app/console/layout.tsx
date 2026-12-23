import { adminPath } from "@/lib/console/access";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getStaff } from "@/lib/console/staff";
import { signOut } from "./actions";

export const metadata: Metadata = {
  title: { template: "%s · Realogic console", default: "Realogic console" },
  robots: { index: false, follow: false },
};

export default function ConsoleLayout({ children }: LayoutProps<"/console">) {
  return (
    <div className="flex flex-1 flex-col bg-page text-ink">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex min-h-14 w-full max-w-[1180px] flex-wrap items-center gap-x-4 gap-y-1 px-4 py-1.5">
          <Link href={adminPath("/")} className="flex items-center gap-2">
            <span className="font-wordmark text-[17px] font-extrabold tracking-[1.5px] text-lb-deep">REALOGIC</span>
            <span className="rounded-chip bg-lb-tint px-2 py-0.5 font-lb text-xs font-bold text-lb">console</span>
          </Link>
          <Suspense fallback={null}>
            <StaffNav />
          </Suspense>
        </div>
      </header>
      <div className="flex flex-1 flex-col">{children}</div>
    </div>
  );
}

// Shown only to a two-factor staff session; the sign-in pages get the bare header.
async function StaffNav() {
  const staff = await getStaff();
  if (!staff) return null;
  return (
    <>
      <nav className="flex items-center gap-1">
        {/* A client's sales team sees the leads pipeline only. */}
        {!staff.clientId && (
          <Link href={adminPath("/properties")} className="flex min-h-11 items-center px-2 font-semibold text-body hover:text-lb">
            Properties
          </Link>
        )}
        <Link href={adminPath("/leads")} className="flex min-h-11 items-center px-2 font-semibold text-body hover:text-lb">
          Leads
        </Link>
        <Link href={adminPath("/analytics")} className="flex min-h-11 items-center px-2 font-semibold text-body hover:text-lb">
          Analytics
        </Link>
        {!staff.clientId && (
          <Link href={adminPath("/market-rates")} className="flex min-h-11 items-center px-2 font-semibold text-body hover:text-lb">
            Market rates
          </Link>
        )}
        {staff.role === "lb_admin" && (
          <Link href={adminPath("/staff")} className="flex min-h-11 items-center px-2 font-semibold text-body hover:text-lb">
            Staff
          </Link>
        )}
      </nav>
      <form action={signOut} className="ml-auto flex items-center gap-3">
        <span className="text-sm text-muted max-sm:hidden">{staff.displayName ?? staff.email}</span>
        <button type="submit" className="min-h-11 text-sm font-semibold text-lb hover:text-lb-deep">
          Sign out
        </button>
      </form>
    </>
  );
}
