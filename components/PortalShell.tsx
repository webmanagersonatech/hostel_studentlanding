import { useEffect, type ReactNode } from "react";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { CalendarDays, ClipboardCheck, CreditCard, House, KeyRound, LogOut, User } from "lucide-react";
import { usePortal } from "@/context/PortalContext";
import { fileUrl } from "@/lib/api";
import { Avatar, Spinner } from "./ui";

/** The four places a student goes to every day. They sit in the bottom bar on a phone. */
const TABS = [
  { href: "/dashboard", label: "Home", icon: House },
  { href: "/fees", label: "Fees", icon: CreditCard },
  { href: "/attendance", label: "Attendance", icon: ClipboardCheck },
  { href: "/leaves", label: "Leave", icon: CalendarDays },
  { href: "/profile", label: "Profile", icon: User },
];

const isActive = (path: string, href: string) => path === href || path.startsWith(`${href}/`);

export default function PortalShell({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  const router = useRouter();
  const { status, profile, signOut } = usePortal();

  useEffect(() => {
    if (status === "anon") router.replace("/");
  }, [status, router]);

  if (status !== "authed" || !profile) return <Spinner label="Loading…" />;

  const photo = fileUrl(profile.studentPhoto);
  const path = router.pathname;

  return (
    <div className="min-h-screen md:flex">
      <Head>
        <title>{`${title} | Hostel Student Portal`}</title>
      </Head>

      {/* wide screens: side rail */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-harbor-deep p-4 text-white md:flex">
        <div className="px-3 pb-6 pt-3">
          <p className="text-lg font-extrabold leading-tight">{profile.hostelName || "Student portal"}</p>
          <p className="mt-0.5 text-sm text-white/60">Student portal</p>
        </div>
        <nav className="flex-1 space-y-1">
          {[...TABS, { href: "/change-password", label: "Password", icon: KeyRound }].map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 rounded-2xl px-4 py-3 text-[15px] font-bold transition ${
                isActive(path, href) ? "bg-white text-harbor" : "text-white/80 hover:bg-white/10"
              }`}
            >
              <Icon className="h-5 w-5" />
              {label}
            </Link>
          ))}
        </nav>
        <button onClick={signOut} className="flex items-center gap-3 rounded-2xl px-4 py-3 text-[15px] font-bold text-white/80 transition hover:bg-white/10">
          <LogOut className="h-5 w-5" />
          Log out
        </button>
      </aside>

      <div className="min-w-0 flex-1 pb-28 md:pb-12">
        <header className=" bg-harbor px-5 pb-16 pt-[max(1.25rem,env(safe-area-inset-top))] text-white md:px-10 md:pt-8">
          <div className="mx-auto flex max-w-3xl items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-white/70">{subtitle ?? profile.hostelName}</p>
              <h1 className="truncate text-[26px] font-extrabold leading-tight">{title}</h1>
            </div>
            <Link href="/profile" aria-label="My profile" className="shrink-0">
              <Avatar src={photo} name={profile.firstname} size={44} />
            </Link>
          </div>
        </header>

        <main className="mx-auto -mt-10 max-w-3xl space-y-4 px-4 md:px-10">{children}</main>
      </div>

      {/* phones: floating bottom bar */}
      <nav
        aria-label="Main"
        className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 rounded-3xl bg-white p-1.5 shadow-[0_10px_30px_-8px_rgba(16,34,45,0.35)] md:hidden"
      >
        <ul className="grid grid-cols-5">
          {TABS.map(({ href, label, icon: Icon }) => {
            const active = isActive(path, href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`flex flex-col items-center gap-0.5 rounded-2xl py-2 text-xs font-bold transition ${active ? "bg-lagoon-soft text-harbor" : "text-muted"}`}
                >
                  <Icon className="h-[22px] w-[22px]" strokeWidth={active ? 2.5 : 2} />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
