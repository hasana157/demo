import Link from "next/link";
import Logo from "./Logo";
import { BRAND, TAGLINE } from "@/lib/config";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-stone-200/70 bg-cream/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link href="/" aria-label={`${BRAND} home`} className="flex items-center gap-3">
          <Logo size={36} />
          <span className="hidden border-l border-stone-300 pl-3 text-xs font-medium text-stone-600 sm:block">{TAGLINE}</span>
        </Link>
        <nav className="flex items-center gap-1 sm:gap-2">
          <a href="/#features" className="hidden rounded-xl px-3 py-2 text-sm font-medium text-stone-600 hover:bg-stone-100 sm:block">Features</a>
          <a href="/#pricing" className="hidden rounded-xl px-3 py-2 text-sm font-medium text-stone-600 hover:bg-stone-100 sm:block">Pricing</a>
          <Link href="/login" className="rounded-xl px-3 py-2 text-sm font-semibold text-stone-700 hover:bg-stone-100">Log in</Link>
          <Link href="/register" className="rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700">Register academy</Link>
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-stone-200/70 bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-8 text-sm text-stone-500 sm:px-6">
        <Logo size={28} />
        <div>&copy; {new Date().getFullYear()} {BRAND}. Made for academies in Pakistan.</div>
      </div>
    </footer>
  );
}
