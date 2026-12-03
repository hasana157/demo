"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen,
  CalendarCheck,
  ClipboardList,
  CreditCard,
  FileText,
  Flag,
  GraduationCap,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  MoreHorizontal,
  MessageCircle,
  Receipt,
  School,
  Shield,
  Users,
  Wallet,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useStore } from "@/lib/store";
import { getFlags, prettyDate } from "@/lib/helpers";
import Logo from "@/components/Logo";
import { Avatar, Badge } from "@/components/ui";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  badge?: number;
}

const ADMIN_NAV: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/flagged", label: "Flagged students", icon: Flag },
  { href: "/teachers", label: "Teachers", icon: Users },
  { href: "/students", label: "Students", icon: GraduationCap },
  { href: "/classes", label: "Classes", icon: BookOpen },
  { href: "/batches", label: "Batches", icon: Layers },
  { href: "/attendance", label: "Attendance", icon: CalendarCheck },
  { href: "/tests", label: "Tests & marks", icon: ClipboardList },
  { href: "/reports", label: "Reports", icon: FileText },
  { href: "/fees", label: "Fees", icon: Wallet },
  { href: "/expenses", label: "Expenses", icon: Receipt },
  { href: "/communication", label: "Communication", icon: MessageCircle },
  { href: "/billing", label: "Plan & billing", icon: CreditCard },
];
const TEACHER_NAV: NavItem[] = [
  { href: "/dashboard", label: "My classes", icon: School },
  { href: "/attendance", label: "Attendance", icon: CalendarCheck },
  { href: "/tests", label: "Tests & marks", icon: ClipboardList },
];
const PLATFORM_NAV: NavItem[] = [{ href: "/owner", label: "Platform", icon: Shield }];
const ADMIN_MOBILE_NAV: NavItem[] = [
  { href: "/dashboard", label: "Home", icon: LayoutDashboard },
  { href: "/students", label: "Students", icon: GraduationCap },
  { href: "/attendance", label: "Attendance", icon: CalendarCheck },
];
const ADMIN_GROUP_START: Record<string, string> = {
  "/dashboard": "OVERVIEW",
  "/students": "PEOPLE",
  "/classes": "ACADEMIC SETUP",
  "/attendance": "DAILY OPERATIONS",
};

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { ready, session, academy, plan, db, logout, resetAll, updatePlatform } = useStore();
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const role = session?.role;
  const baseNav = role === "platform" ? PLATFORM_NAV : role === "teacher" ? TEACHER_NAV : ADMIN_NAV;
  const allowed =
    !!session &&
    (role === "platform"
      ? pathname.startsWith("/owner")
      : !pathname.startsWith("/owner") && !!academy && (role === "admin" || TEACHER_NAV.some((n) => pathname.startsWith(n.href))));

  useEffect(() => {
    if (!ready) return;
    if (!session) {
      router.replace("/login");
      return;
    }
    if (session.role === "platform") {
      if (!pathname.startsWith("/owner")) router.replace("/owner");
      return;
    }
    if (!academy) {
      logout();
      router.replace("/login");
      return;
    }
    if (pathname.startsWith("/owner")) {
      router.replace("/dashboard");
      return;
    }
    if (session.role === "teacher" && !TEACHER_NAV.some((n) => pathname.startsWith(n.href))) router.replace("/dashboard");
  }, [ready, session, academy, pathname, router, logout]);

  useEffect(() => setOpen(false), [pathname]);

  if (!ready || !allowed || !session) {
    return <div className="flex min-h-screen items-center justify-center text-stone-500">Loading...</div>;
  }

  const flagCount = role === "admin" && plan.flagged ? getFlags(db).length : 0;
  const nav = baseNav.map((n) => (n.href === "/flagged" ? { ...n, badge: flagCount } : n));
  const expired = role === "admin" && academy && academy.plan !== "free" && plan.id === "free";

  const doLogout = () => {
    logout();
    router.replace("/login");
  };

  const NavLinks = ({ onClick }: { onClick?: () => void }) => (
    <>
      {nav.map((n) => {
        const active = pathname.startsWith(n.href);
        const Icon = n.icon;
        return (
          <div key={n.href}>
            {role === "admin" && ADMIN_GROUP_START[n.href] && <div className="mb-1 mt-4 px-3 text-[10px] font-extrabold tracking-[.14em] text-stone-400 first:mt-0">{ADMIN_GROUP_START[n.href]}</div>}
            <Link href={n.href} onClick={onClick} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${active ? "bg-brand-100 text-brand-700" : "text-stone-600 hover:bg-stone-100"}`}>
              <Icon size={18} /><span className="flex-1">{n.label}</span>
              {!!n.badge && <span className="rounded-full bg-peach-100 px-2 py-0.5 text-xs font-bold text-peach-700">{n.badge}</span>}
            </Link>
          </div>
        );
      })}
    </>
  );

  const Profile = () => (
    <div className="space-y-3 border-t border-stone-200/70 p-4">
      <div className="flex items-center gap-3">
        <Avatar name={session.name} />
        <div className="min-w-0">
          <div className="truncate text-sm font-bold text-ink">{session.name}</div>
          <div className="text-xs text-stone-500">
            {role === "admin" ? "Academy owner" : role === "teacher" ? "Teacher" : "ZahaEd admin"}
          </div>
        </div>
      </div>
      {role === "admin" && academy && (
        <div className="space-y-2 rounded-xl bg-cream p-3 text-xs text-stone-600">
          <label className="block cursor-pointer rounded-lg border border-stone-200 bg-white px-3 py-2 text-center font-semibold text-stone-700 hover:bg-stone-50">
            {academy.logo ? "Change academy logo" : "Add academy logo"}
            <input className="sr-only" type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" onChange={(e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              if (file.size > 500_000) { alert("Please choose a logo smaller than 500 KB."); e.currentTarget.value = ""; return; }
              const reader = new FileReader();
              reader.onload = () => updatePlatform((p) => ({ ...p, academies: p.academies.map((a) => a.id === academy.id ? { ...a, logo: String(reader.result) } : a) }));
              reader.readAsDataURL(file);
              e.currentTarget.value = "";
            }} />
          </label>
          {academy.logo && <button className="w-full text-center text-stone-500 underline" onClick={() => updatePlatform((p) => ({ ...p, academies: p.academies.map((a) => a.id === academy.id ? { ...a, logo: undefined } : a) }))}>Remove logo</button>}
          <div className="flex items-center justify-between">
            <span>Plan</span>
            <Badge tone={plan.id === "free" ? "stone" : "lavender"}>{plan.name}</Badge>
          </div>
          {academy.planExpires && plan.id !== "free" && <div className="mt-1">Renews by {prettyDate(academy.planExpires)}</div>}
        </div>
      )}
      {role === "platform" && (
        <button
          className="text-xs text-stone-500 underline"
          onClick={() => {
            if (confirm("Reset ALL demo data in this browser?")) {
              resetAll();
              router.replace("/login");
            }
          }}
        >
          Reset demo data
        </button>
      )}
      <button onClick={doLogout} className="flex h-11 w-full items-center gap-2 rounded-xl border border-stone-300 px-3 text-sm font-semibold text-stone-700 hover:bg-stone-50">
        <LogOut size={16} /> Log out
      </button>
    </div>
  );

  return (
    <div className="min-h-screen md:flex">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-stone-200/70 bg-white md:flex">
        <div className="p-5">
          {academy?.logo ? <div className="flex items-center gap-2.5"><img src={academy.logo} alt={`${academy.name} logo`} className="h-9 w-9 rounded-xl object-contain" /><span className="text-xl font-extrabold tracking-tight text-ink">{academy.name}</span></div> : <Logo size={36} />}
          {academy && <div className="mt-3 truncate text-xs font-medium text-stone-500">{academy.name}</div>}
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-3">
          <NavLinks />
        </nav>
        <Profile />
      </aside>

      <div className="min-w-0 flex-1">
        {/* Mobile top bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-stone-200/70 bg-white/95 px-4 py-3 backdrop-blur md:hidden">
          <Logo size={32} />
          {role === "admin" ? (
            <button onClick={() => setOpen(true)} className="flex h-11 w-11 items-center justify-center rounded-xl hover:bg-stone-100" aria-label="Open menu">
              <Menu size={22} />
            </button>
          ) : (
            <button onClick={doLogout} className="flex h-11 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-stone-600 hover:bg-stone-100">
              <LogOut size={16} /> Log out
            </button>
          )}
        </header>

        {/* Mobile drawer (owner) */}
        {open && (
          <div className="fixed inset-0 z-50 md:hidden">
            <div className="absolute inset-0 bg-ink/40" onClick={() => setOpen(false)} />
            <div className="absolute inset-y-0 right-0 flex w-72 max-w-[85vw] flex-col bg-white shadow-xl">
              <div className="flex items-center justify-between p-4">
                <span className="font-bold text-ink">Menu</span>
                <button onClick={() => setOpen(false)} className="rounded-lg p-2 hover:bg-stone-100" aria-label="Close menu"><X size={20} /></button>
              </div>
              <nav className="flex-1 space-y-1 overflow-y-auto px-3"><NavLinks onClick={() => setOpen(false)} /></nav>
              <Profile />
            </div>
          </div>
        )}

        <main className="mx-auto w-full max-w-6xl px-4 py-6 pb-28 sm:px-6 md:pb-10">
          {expired && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-peach-100 px-4 py-3 text-sm text-peach-700">
              <span>Your paid plan has expired, so your academy is back on the Free plan.</span>
              <Link href="/billing" className="font-bold underline">Renew now</Link>
            </div>
          )}
          {children}
        </main>

        {/* Mobile bottom bar keeps each role's daily destinations close at hand. */}
        {(role === "teacher" || role === "admin") && (
          <nav className={`fixed inset-x-0 bottom-0 z-30 grid ${role === "admin" ? "grid-cols-4" : "grid-cols-3"} border-t border-stone-200 bg-white pb-[env(safe-area-inset-bottom)] md:hidden`}>
            {(role === "admin" ? ADMIN_MOBILE_NAV : nav).map((n) => {
              const active = pathname.startsWith(n.href);
              const Icon = n.icon;
              return (
                <Link key={n.href} href={n.href} className={`flex min-h-[64px] flex-col items-center justify-center gap-1 text-xs font-semibold ${active ? "text-brand-700" : "text-stone-500"}`}>
                  <Icon size={21} />
                  {n.label}
                </Link>
              );
            })}
            {role === "admin" && <button type="button" onClick={() => setOpen(true)} className={`flex min-h-[64px] flex-col items-center justify-center gap-1 text-xs font-semibold ${open || !ADMIN_MOBILE_NAV.some((n) => pathname.startsWith(n.href)) ? "text-brand-700" : "text-stone-500"}`}><MoreHorizontal size={22} />More</button>}
          </nav>
        )}
      </div>
    </div>
  );
}
