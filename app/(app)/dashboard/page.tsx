"use client";
import Link from "next/link";
import { CalendarCheck, CheckCircle2, ClipboardList, Clock, Flag, GraduationCap, Layers, Sparkles, Users, Wallet, AlertCircle, School } from "lucide-react";
import { useStore } from "@/lib/store";
import { admissionPaidFor, batchTeacherIds, enrollments, feeMessage, getFlags, rs } from "@/lib/helpers";
import { monthStr, todayStr } from "@/lib/types";
import { Avatar, Badge, Btn, Card, Empty, PageHeader, Progress, Stat } from "@/components/ui";
import CommButtons from "@/components/CommButtons";

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
};

export default function DashboardPage() {
  const { db, session, academy, plan, loadSample } = useStore();
  if (!session) return null;
  const month = monthStr();
  const today = todayStr();

  // ---------------- Teacher ----------------
  if (session.role === "teacher") {
    const mine = db.batches.filter((b) => batchTeacherIds(b).includes(session.id));
    const assignedStudents = new Set(mine.flatMap((b) => b.studentIds));
    const pendingAttendance = mine.filter((b) => b.studentIds.length > 0 && db.attendance.filter((a) => a.batchId === b.id && a.date === today && b.studentIds.includes(a.studentId)).length < b.studentIds.length);
    return (
      <>
        <PageHeader title={`${greeting()}, ${session.name}`} sub={`${new Date(`${today}T12:00:00`).toLocaleDateString("en-PK", { weekday: "long", day: "numeric", month: "long" })} · Your classes and today's next steps.`} />
        <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Stat label="My classes" value={mine.length} icon={School} tone="lavender" />
          <Stat label="My students" value={assignedStudents.size} icon={GraduationCap} tone="sky" />
          <Stat label="Attendance to finish" value={pendingAttendance.length} hint="Today's classes" icon={CalendarCheck} tone={pendingAttendance.length ? "peach" : "sage"} />
        </div>
        {pendingAttendance.length > 0 && <Card className="mb-5 flex flex-wrap items-center justify-between gap-3 border-peach-200 bg-peach-50 p-4"><div><div className="font-bold text-ink">Attendance needs your attention</div><p className="mt-0.5 text-sm text-stone-600">{pendingAttendance.length} class{pendingAttendance.length === 1 ? "" : "es"} still need attendance today.</p></div><Link href={`/attendance?batch=${pendingAttendance[0].id}`}><Btn><CalendarCheck size={17} /> Continue attendance</Btn></Link></Card>}
        {mine.length === 0 ? (
          <Card><Empty icon={School} title="No classes yet">Your academy owner has not assigned a batch to you yet.</Empty></Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {mine.map((b) => {
              const marked = db.attendance.filter((a) => a.batchId === b.id && a.date === today && b.studentIds.includes(a.studentId)).length;
              const total = b.studentIds.length;
              const done = total > 0 && marked >= total;
              return (
                <Card key={b.id} className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-bold text-ink">{b.name}</h2>
                      <div className="mt-1 flex items-center gap-1.5 text-sm text-stone-500"><Clock size={14} /> {b.timing || "Timing not set"}</div>
                    </div>
                    {done ? <Badge tone="sage">Attendance done</Badge> : <Badge tone="peach">Attendance pending</Badge>}
                  </div>
                  <div className="mt-4 flex items-center justify-between text-sm text-stone-600">
                    <span>{total} students</span>
                    <span>{marked} of {total} marked today</span>
                  </div>
                  <div className="mt-2"><Progress value={marked} max={total} /></div>
                  <div className="mt-5 grid gap-2 sm:grid-cols-2">
                    <Link href={`/attendance?batch=${b.id}`}>
                      <Btn size="lg" className="w-full" variant={done ? "soft" : "primary"}>
                        <CalendarCheck size={18} /> {done ? "View attendance" : "Mark attendance"}
                      </Btn>
                    </Link>
                    {plan.tests && (
                      <Link href={`/tests?batch=${b.id}`}>
                        <Btn size="lg" variant="soft" className="w-full"><ClipboardList size={18} /> Add test marks</Btn>
                      </Link>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </>
    );
  }

  // ---------------- Academy owner ----------------
  const enr = enrollments(db, month);
  const pending = enr.filter((e) => e.due > 0);
  const pendingAdmissions = db.students.map((s) => Math.max(0, (s.admissionFee ?? 0) - admissionPaidFor(db, s.id))).filter((due) => due > 0);
  const pendingTotal = pending.reduce((a, e) => a + e.due, 0) + pendingAdmissions.reduce((a, due) => a + due, 0);
  const collected = db.payments.filter((p) => p.month === month).reduce((a, p) => a + p.amount, 0);
  const todays = db.attendance.filter((a) => a.date === today);
  const presentCount = todays.filter((a) => a.status === "Present" || a.status === "Late").length;
  const pct = todays.length ? Math.round((presentCount / todays.length) * 100) : null;
  const flags = plan.flagged ? getFlags(db) : [];
  const empty = db.students.length === 0 && db.batches.length === 0;

  return (
    <>
      <PageHeader title={`${greeting()}, ${session.name}`} sub={`Welcome to ${academy?.name ?? "your academy"}.`} />

      {empty && (
        <Card className="mb-6 border-brand-200 bg-brand-50 p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="max-w-xl">
              <h2 className="flex items-center gap-2 text-lg font-bold text-ink"><Sparkles size={18} className="text-brand-600" /> Let&apos;s set up your academy</h2>
              <p className="mt-1 text-sm text-stone-600">
                Add your teachers, create a class and batch, then enrol your students. Or load sample data to explore every feature first.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link href="/teachers"><Btn>Add teachers</Btn></Link>
                <Link href="/classes"><Btn variant="soft">Create a class</Btn></Link>
                <Link href="/students"><Btn variant="soft">Add students</Btn></Link>
              </div>
            </div>
            <Btn variant="ghost" onClick={() => { if (confirm("Load sample data into this academy?")) loadSample(); }}>Load sample data</Btn>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        <Stat label="Active students" value={db.students.filter((s) => s.active).length} hint="Across all classes" icon={GraduationCap} tone="lavender" />
        <Stat label="Teachers" value={db.teachers.filter((t) => t.active).length} icon={Users} tone="sky" />
        <Stat label="Active batches" value={db.batches.length} icon={Layers} tone="sage" />
        <Stat label="Today's attendance" value={pct === null ? "-" : `${pct}%`} hint={todays.length ? `${todays.length} records` : "Not marked yet"} icon={CalendarCheck} tone="sage" />
        <Stat label="Fees collected" value={rs(collected)} hint="Tuition + admission this month" icon={Wallet} tone="lavender" />
        <Stat label="Pending fees" value={rs(pendingTotal)} hint={`${pending.length + pendingAdmissions.length} fee items`} icon={AlertCircle} tone="peach" />
      </div>

      <section className="mt-6">
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-stone-500">Quick actions</h2>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          <Link href="/students"><Btn className="w-full" variant="soft"><GraduationCap size={17} /> Add student</Btn></Link>
          <Link href="/attendance"><Btn className="w-full" variant="soft"><CalendarCheck size={17} /> Attendance</Btn></Link>
          <Link href="/fees"><Btn className="w-full" variant="soft"><Wallet size={17} /> Fees</Btn></Link>
          <Link href="/expenses"><Btn className="w-full" variant="soft"><Wallet size={17} /> Expenses</Btn></Link>
          <Link href="/reports"><Btn className="w-full" variant="soft"><ClipboardList size={17} /> Reports</Btn></Link>
        </div>
      </section>

      {/* Flagged */}
      <section className="mt-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-bold text-ink"><Flag size={18} className="text-peach-600" /> Flagged students</h2>
          {plan.flagged && <Link href="/flagged" className="text-sm font-semibold text-brand-700 hover:underline">See all</Link>}
        </div>
        {!plan.flagged ? (
          <Card className="flex flex-wrap items-center justify-between gap-3 p-5">
            <p className="max-w-lg text-sm text-stone-600">Spot students with falling marks or low attendance early. Available on the Standard plan.</p>
            <Link href="/billing"><Btn variant="soft">See plans</Btn></Link>
          </Card>
        ) : flags.length === 0 ? (
          <Card><Empty icon={CheckCircle2} title="No flagged students">Everyone is on track right now.</Empty></Card>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {flags.slice(0, 4).map((f) => (
              <Card key={f.student.id} className="border-peach-200 p-4">
                <div className="flex items-center gap-3">
                  <Avatar name={f.student.name} />
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-ink">{f.student.name}</div>
                    <div className="truncate text-sm text-stone-500">{f.reasons[0]}</div>
                  </div>
                  <Badge tone="peach">{f.reasons.length} alert{f.reasons.length > 1 ? "s" : ""}</Badge>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Pending fee reminders as cards */}
      <section className="mt-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-bold text-ink">Pending fee reminders</h2>
          <Link href="/fees" className="text-sm font-semibold text-brand-700 hover:underline">All fees</Link>
        </div>
        {pending.length === 0 ? (
          <Card><Empty icon={CheckCircle2} title="All fees are up to date">No pending fees this month.</Empty></Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {pending.slice(0, 6).map((e) => (
              <Card key={e.batch.id + e.student.id} className="flex flex-col p-5">
                <div className="flex items-center gap-3">
                  <Avatar name={e.student.name} />
                  <div className="min-w-0">
                    <Link href={`/students/${e.student.id}`} className="block truncate font-bold text-ink hover:underline">{e.student.name}</Link>
                    <div className="truncate text-sm text-stone-500">{e.batch.name}</div>
                  </div>
                </div>
                <div className="mt-4 text-2xl font-extrabold tracking-tight text-ink">{rs(e.due)}</div>
                <div className="text-xs text-stone-500">{e.paid > 0 ? `${rs(e.paid)} paid of ${rs(e.fee)}` : "Due this month"}</div>
                <div className="mt-4">
                  <CommButtons phone={e.student.parentPhone} message={feeMessage(e.student.name, e.due)} only={["wa", "call"]} waLabel="WhatsApp reminder" />
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
