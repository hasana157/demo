"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, FileText } from "lucide-react";
import { useStore } from "@/lib/store";
import { absentMessage, admissionPaidFor, attSummary, feeMessage, paidFor, prettyDate, rs } from "@/lib/helpers";
import { addDays } from "@/lib/helpers";
import { monthStr, todayStr } from "@/lib/types";
import { Avatar, Badge, Btn, Card, Empty } from "@/components/ui";
import CommButtons from "@/components/CommButtons";

export default function StudentProfile() {
  const params = useParams<{ id: string }>();
  const { db, session, plan } = useStore();
  if (session?.role !== "admin") return null;
  const s = db.students.find((x) => x.id === params.id);
  if (!s) {
    return (
      <Card>
        <Empty title="Student not found">
          <Link href="/students" className="font-semibold text-brand-700 underline">Back to students</Link>
        </Empty>
      </Card>
    );
  }
  const month = monthStr();
  const today = todayStr();
  const bs = db.batches.filter((b) => b.studentIds.includes(s.id));
  const admissionDue = Math.max(0, (s.admissionFee ?? 0) - admissionPaidFor(db, s.id));
  const totalDue = admissionDue + bs.reduce((a, b) => a + Math.max(0, (b.studentFees?.[s.id] ?? b.monthlyFee) - paidFor(db, s.id, b.id, month)), 0);
  const a = attSummary(db, s.id, addDays(today, -90), today);
  const pays = db.payments.filter((p) => p.studentId === s.id).sort((x, y) => y.date.localeCompare(x.date));

  return (
    <>
      <Link href="/students" className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline">
        <ArrowLeft size={16} /> All students
      </Link>
      <Card className="mb-5 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Avatar name={s.name} size={60} />
            <div>
              <h1 className="text-2xl font-bold text-ink">{s.name}</h1>
              <div className="text-sm text-stone-500">Parent: {s.parentName || "-"} &middot; {s.parentPhone}</div>
            </div>
          </div>
          {plan.reports && (
            <Link href={`/reports?tab=monthly&student=${s.id}`}><Btn variant="soft"><FileText size={16} /> Monthly report</Btn></Link>
          )}
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="font-bold text-ink">Contact parent</h2>
          <p className="mb-3 mt-1 text-sm text-stone-500">Buttons open the app with the message ready. You just press Send.</p>
          <div className="space-y-4">
            <div>
              <div className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-stone-500">Fee reminder</div>
              <CommButtons phone={s.parentPhone} message={totalDue > 0 ? feeMessage(s.name, totalDue) : undefined} />
            </div>
            <div>
              <div className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-stone-500">Absence notice</div>
              <CommButtons phone={s.parentPhone} message={absentMessage(s.name)} only={["wa", "sms"]} />
            </div>
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="font-bold text-ink">Attendance (last 90 days)</h2>
          <div className="mt-3 grid grid-cols-4 gap-2 text-center">
            {[["Present", a.Present, "bg-sage-100 text-sage-700"], ["Absent", a.Absent, "bg-red-100 text-red-700"], ["Late", a.Late, "bg-peach-100 text-peach-700"], ["Leave", a.Leave, "bg-sky-100 text-sky-700"]].map(([l, v, c]) => (
              <div key={l as string} className={`rounded-xl py-3 ${c}`}>
                <div className="text-xl font-bold">{v}</div>
                <div className="text-xs font-medium">{l}</div>
              </div>
            ))}
          </div>
          <div className="mt-3 text-sm text-stone-600">Attendance rate: <b>{a.pct == null ? "-" : `${a.pct}%`}</b></div>
        </Card>

        <Card className="p-5">
          <h2 className="font-bold text-ink">Batches and fees ({month})</h2>
          {s.admissionFee ? <div className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-brand-50 p-3"><div><div className="text-sm font-semibold text-ink">One-time admission fee</div><div className="text-xs text-stone-500">{rs(s.admissionFee)}</div></div>{admissionDue ? <Badge tone="peach">Due {rs(admissionDue)}</Badge> : <Badge tone="sage">Paid</Badge>}</div> : null}
          {bs.length === 0 ? <p className="mt-3 text-sm text-stone-500">Not enrolled in any batch.</p> : (
            <ul className="mt-3 space-y-3">
              {bs.map((b) => {
                const fee = b.studentFees?.[s.id] ?? b.monthlyFee;
                const due = Math.max(0, fee - paidFor(db, s.id, b.id, month));
                return (
                  <li key={b.id} className="flex items-center justify-between gap-3 rounded-xl bg-cream p-3">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-ink">{b.name}</div>
                      <div className="text-xs text-stone-500">{b.timing} &middot; {rs(fee)}/month</div>
                    </div>
                    {due === 0 ? <Badge tone="sage">Paid</Badge> : <Badge tone="peach">Due {rs(due)}</Badge>}
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card className="p-5">
          <h2 className="font-bold text-ink">Payment history</h2>
          {pays.length === 0 ? <p className="mt-3 text-sm text-stone-500">No payments recorded yet.</p> : (
            <ul className="mt-3 divide-y divide-stone-100 text-sm">
              {pays.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <div className="truncate font-medium text-ink">{p.feeType === "admission" ? "Admission fee" : db.batches.find((b) => b.id === p.batchId)?.name ?? "Batch"}</div>
                    <div className="text-xs text-stone-500">{prettyDate(p.date)} &middot; {p.note || "Payment"}</div>
                  </div>
                  <div className="font-bold text-ink">{rs(p.amount)}</div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
