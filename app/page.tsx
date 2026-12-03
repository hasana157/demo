import Link from "next/link";
import {
  ArrowDown, ArrowRight, BarChart3, BookOpenCheck, CalendarCheck, Check, ClipboardCheck,
  FileText, GraduationCap, Layers3, MessageCircle, ShieldCheck, Wallet,
} from "lucide-react";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
import PricingCards from "@/components/PricingCards";
import SchoolIllustration from "@/components/SchoolIllustration";
import { BRAND, PAYMENT_ACCOUNTS, SETUP_FEE, TAGLINE } from "@/lib/config";
import { rs } from "@/lib/helpers";

const FEATURES = [
  { icon: GraduationCap, title: "Student records", text: "Keep student details, parent contacts, subjects and teacher assignments together.", tint: "bg-brand-100 text-brand-700" },
  { icon: CalendarCheck, title: "Fast attendance", text: "Teachers mark a whole class present, then tap only the students who are away.", tint: "bg-sage-100 text-sage-700" },
  { icon: Wallet, title: "Fees at a glance", text: "Record payments, see the balance due and share a branded receipt with parents.", tint: "bg-peach-100 text-peach-700" },
  { icon: ClipboardCheck, title: "Tests and progress", text: "Enter marks and remarks, highlight students who may need extra support.", tint: "bg-sky-100 text-sky-700" },
  { icon: Layers3, title: "Batches or one-to-one", text: "Organise students in groups or assign each student to subject teachers individually.", tint: "bg-brand-100 text-brand-700" },
  { icon: MessageCircle, title: "Parent communication", text: "Open WhatsApp with a clear fee reminder, progress update or attendance note ready.", tint: "bg-sage-100 text-sage-700" },
];

const STEPS = [
  ["01", "Set up your academy", "Add your classes, subjects and teachers once."],
  ["02", "Add students your way", "Enrol a batch together or manage one student at a time."],
  ["03", "Keep the day moving", "Take attendance, record fees and enter test marks from a phone."],
];

const FAQ = [
  { q: "Can teachers use it from a phone?", a: "Yes. Teacher screens are designed for quick taps on a phone: choose a class, mark attendance and record test marks with remarks." },
  { q: "Do students have to be in a batch?", a: "No. Add a student individually and assign each subject to a different teacher, or enrol students in batches." },
  { q: "Can I send reports and fee receipts to parents?", a: "You can create branded PDF reports and receipts. WhatsApp opens with a message ready; on desktop, attach the downloaded PDF to the chat." },
  { q: "Is this ready for real student records?", a: "This is a demo prototype. Data is stored in this browser, and accounts are not production-secure yet. Use sample data while testing." },
];

export default function Landing() {
  return <>
    <SiteHeader />
    <main>
      <section className="relative isolate overflow-hidden bg-gradient-to-b from-brand-50 via-[#fffdf9] to-cream">
        <div className="pointer-events-none absolute -right-24 -top-24 -z-10 h-80 w-80 rounded-full bg-brand-100/70 blur-3xl" />
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-14 pt-10 sm:px-6 sm:pb-20 sm:pt-16 lg:grid-cols-[1fr_0.92fr] lg:gap-14 lg:py-20">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white/80 px-3 py-1.5 text-xs font-bold text-brand-700 shadow-sm"><BookOpenCheck size={15} /> FOR ACADEMIES, SCHOOLS & TUITION CENTRES</div>
            <h1 className="mt-5 max-w-2xl text-[2.65rem] font-extrabold leading-[1.08] tracking-tight text-ink sm:text-6xl">A happier school day starts with <span className="text-brand-700">less admin.</span></h1>
            <p className="mt-4 text-lg font-bold text-brand-700">{TAGLINE}</p>
            <p className="mt-3 max-w-xl text-base leading-7 text-stone-600 sm:text-lg">Attendance, fees, tests and parent updates, all in one simple place. Made for busy academy owners and teachers who work from their phones.</p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Link href="/register" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-brand-700 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-brand-700/15 transition hover:-translate-y-0.5 hover:bg-brand-600">Set up your academy <ArrowRight size={17} /></Link>
              <Link href="/login" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-brand-200 bg-white px-5 py-3 text-sm font-bold text-brand-700 transition hover:bg-brand-50">Explore the demo <ArrowDown size={16} /></Link>
            </div>
            <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-xs font-medium text-stone-500"><span className="inline-flex items-center gap-1.5"><Check size={14} className="text-sage-600" /> Easy for teachers</span><span className="inline-flex items-center gap-1.5"><Check size={14} className="text-sage-600" /> Works on mobile</span><span className="inline-flex items-center gap-1.5"><Check size={14} className="text-sage-600" /> Free plan available</span></div>
          </div>

          <div className="relative mx-auto w-full max-w-[520px]">
            <div className="absolute -inset-3 rounded-[2rem] bg-gradient-to-br from-brand-200/60 via-white to-sage-100/80 blur-sm" />
            <div className="relative overflow-hidden rounded-[1.75rem] border border-white bg-white/90 p-3 shadow-[0_24px_70px_rgba(94,76,59,0.16)] sm:p-5">
              <div className="flex items-center justify-between px-2 pt-1"><div><div className="text-xs font-semibold uppercase tracking-wider text-stone-400">A little more organised</div><div className="mt-1 text-sm font-extrabold text-ink">Your academy, at a glance</div></div><span className="rounded-full bg-sage-100 px-2.5 py-1 text-[11px] font-bold text-sage-700">Today</span></div>
              <div className="-mb-2 mt-1"><SchoolIllustration /></div>
              <div className="grid grid-cols-3 gap-2 sm:gap-3">
                {[["Students", "128", "bg-brand-50"], ["Present", "92%", "bg-sage-50"], ["Fees tracked", "Rs 24k", "bg-peach-50"]].map(([label, value, tone]) => <div key={label} className={`rounded-xl ${tone} px-2 py-2.5 sm:px-3`}><div className="text-[10px] font-semibold text-stone-500 sm:text-xs">{label}</div><div className="mt-0.5 truncate text-sm font-extrabold text-ink sm:text-base">{value}</div></div>)}
              </div>
            </div>
            <div className="absolute -bottom-5 -left-3 hidden items-center gap-2 rounded-xl border border-stone-100 bg-white px-3 py-2 shadow-soft sm:flex"><span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sage-100 text-sage-700"><Check size={17} /></span><span><b className="block text-xs text-ink">Attendance saved</b><small className="text-[10px] text-stone-500">Your class is up to date</small></span></div>
          </div>
        </div>
      </section>

      <section className="border-y border-stone-200/70 bg-white">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-4 px-4 py-5 text-center sm:grid-cols-4 sm:px-6 sm:py-6">
          {[["01", "One-to-one or batch"], ["02", "Quick teacher tools"], ["03", "Branded PDF reports"], ["04", "Parent-ready receipts"]].map(([n, text]) => <div key={n} className="flex items-center justify-center gap-2"><span className="text-xs font-extrabold text-brand-500">{n}</span><span className="text-xs font-semibold text-stone-600 sm:text-sm">{text}</span></div>)}
        </div>
      </section>

      <section id="features" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-2xl text-center"><span className="text-xs font-extrabold uppercase tracking-[.18em] text-brand-600">Made for the school day</span><h2 className="mt-3 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">The everyday work, made easier.</h2><p className="mt-3 text-stone-600">Keep the details organised, so teachers can spend less time on registers and more time helping students.</p></div>
        <div className="mt-9 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{FEATURES.map(({ icon: Icon, title, text, tint }, i) => <article key={title} className="group rounded-2xl border border-stone-200/80 bg-white p-5 transition hover:-translate-y-1 hover:border-brand-200 hover:shadow-soft sm:p-6"><div className="flex items-center justify-between"><span className={`flex h-11 w-11 items-center justify-center rounded-xl ${tint}`}><Icon size={21} /></span><span className="text-xs font-bold text-stone-300">0{i + 1}</span></div><h3 className="mt-4 font-extrabold text-ink">{title}</h3><p className="mt-1.5 text-sm leading-6 text-stone-600">{text}</p></article>)}</div>
      </section>

      <section className="bg-[#f3ede3] py-16 sm:py-20">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-2">
          <div><span className="text-xs font-extrabold uppercase tracking-[.18em] text-brand-700">Built for real routines</span><h2 className="mt-3 max-w-lg text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">Small tasks should take seconds, not the whole break.</h2><p className="mt-4 max-w-xl leading-7 text-stone-600">The teacher view keeps the next action clear. Open a class, mark everyone present, tap the few changes, and move on.</p><ul className="mt-6 space-y-3">{["Large, phone-friendly controls", "Mark all present in one tap", "Enter test marks and remarks together", "No fees or admin settings in teacher accounts"].map((t) => <li key={t} className="flex items-start gap-2.5 text-sm font-semibold text-stone-700"><span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white text-sage-700"><Check size={13} /></span>{t}</li>)}</ul></div>
          <div className="mx-auto w-full max-w-md rounded-[2rem] border border-white/80 bg-white p-4 shadow-[0_20px_55px_rgba(94,76,59,0.12)] sm:p-6"><div className="flex items-center justify-between border-b border-stone-100 pb-4"><div><div className="text-xs font-semibold text-stone-400">MY CLASS · 9:00 AM</div><div className="mt-1 text-lg font-extrabold text-ink">FSc Morning</div></div><span className="rounded-full bg-sage-100 px-3 py-1 text-xs font-bold text-sage-700">Attendance</span></div><div className="mt-4 flex items-center justify-between rounded-xl bg-sage-50 p-3"><span className="text-sm font-bold text-sage-800">Mark all present</span><span className="flex h-7 w-7 items-center justify-center rounded-full bg-sage-600 text-white"><Check size={15} /></span></div><div className="mt-3 space-y-2">{[["Ayesha Malik", "Present"], ["Hamza Tariq", "Present"], ["Zainab Iqbal", "Absent"]].map(([name, status]) => <div key={name} className="flex items-center justify-between rounded-xl border border-stone-100 p-3"><span className="flex items-center gap-3 text-sm font-semibold text-ink"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-100 text-xs font-extrabold text-brand-700">{name.split(" ").map((x) => x[0]).join("")}</span>{name}</span><span className={`rounded-lg px-2 py-1 text-xs font-bold ${status === "Absent" ? "bg-peach-100 text-peach-700" : "bg-sage-100 text-sage-700"}`}>{status}</span></div>)}</div><div className="mt-4 flex items-center gap-2 rounded-xl bg-cream p-3 text-xs text-stone-500"><ShieldCheck size={16} className="shrink-0 text-brand-600" /> Simple teacher access, right from a phone.</div></div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="text-center"><span className="text-xs font-extrabold uppercase tracking-[.18em] text-brand-600">Simple to start</span><h2 className="mt-3 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">From setup to a smoother day.</h2></div>
        <div className="mt-9 grid gap-3 md:grid-cols-3">{STEPS.map(([num, title, text], i) => <div key={num} className="relative rounded-2xl border border-stone-200 bg-white p-5 sm:p-6">{i < 2 && <div className="absolute right-[-14px] top-10 z-10 hidden h-7 w-7 items-center justify-center rounded-full border border-stone-200 bg-cream text-stone-400 md:flex"><ArrowRight size={14} /></div>}<div className="text-4xl font-black tracking-tight text-brand-200">{num}</div><h3 className="mt-3 font-extrabold text-ink">{title}</h3><p className="mt-1.5 text-sm leading-6 text-stone-600">{text}</p></div>)}</div>
      </section>

      <section id="pricing" className="border-y border-stone-200/70 bg-white py-16 sm:py-20"><div className="mx-auto max-w-6xl px-4 sm:px-6"><div className="mx-auto max-w-xl text-center"><span className="text-xs font-extrabold uppercase tracking-[.18em] text-brand-600">Clear plans</span><h2 className="mt-3 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">A plan for every stage.</h2><p className="mt-3 text-stone-600">Start with the basics and choose more capacity as your academy grows.</p></div><div className="mt-9"><PricingCards /></div><div className="mt-6 grid gap-3 sm:grid-cols-2"><div className="rounded-2xl bg-cream p-5"><div className="flex items-center gap-2 font-bold text-ink"><Wallet size={18} className="text-brand-600" /> Local payment options</div><p className="mt-2 text-sm leading-6 text-stone-600">Pay by {PAYMENT_ACCOUNTS.jazzcash.label} or {PAYMENT_ACCOUNTS.easypaisa.label} and enter the transaction ID for verification.</p></div><div className="rounded-2xl bg-cream p-5"><div className="flex items-center gap-2 font-bold text-ink"><BarChart3 size={18} className="text-brand-600" /> Guided setup</div><p className="mt-2 text-sm leading-6 text-stone-600">Optional data import and a teacher training session: {rs(SETUP_FEE)} one-time.</p></div></div></div></section>

      <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6 sm:py-20"><div className="text-center"><span className="text-xs font-extrabold uppercase tracking-[.18em] text-brand-600">Good to know</span><h2 className="mt-3 text-3xl font-extrabold tracking-tight text-ink">Questions from academy owners.</h2></div><div className="mt-7 space-y-3">{FAQ.map((item) => <details key={item.q} className="group rounded-2xl border border-stone-200 bg-white p-4 open:border-brand-200 open:bg-brand-50/50 sm:p-5"><summary className="cursor-pointer list-none pr-6 font-bold text-ink marker:hidden">{item.q}</summary><p className="mt-3 text-sm leading-6 text-stone-600">{item.a}</p></details>)}</div></section>

      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 sm:pb-20"><div className="relative overflow-hidden rounded-[2rem] bg-brand-700 px-5 py-10 text-center text-white sm:px-10 sm:py-14"><div className="pointer-events-none absolute -right-10 -top-20 h-56 w-56 rounded-full border-[30px] border-white/5"/><div className="pointer-events-none absolute -bottom-28 -left-10 h-64 w-64 rounded-full border-[34px] border-white/5"/><div className="relative"><span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold text-brand-100"><GraduationCap size={15} /> GROW WITH YOUR STUDENTS</span><h2 className="mx-auto mt-4 max-w-2xl text-3xl font-extrabold tracking-tight sm:text-4xl">Bring your academy day into one simple place.</h2><p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-brand-100 sm:text-base">Create an account, explore the demo, and see how it feels for your teachers.</p><Link href="/register" className="mt-6 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-brand-700 shadow-sm transition hover:-translate-y-0.5 hover:bg-brand-50">Get started <ArrowRight size={17} /></Link></div></div></section>
    </main>
    <SiteFooter />
  </>;
}
