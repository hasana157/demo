"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, Download, MessageCircle, Wallet } from "lucide-react";
import { useStore } from "@/lib/store";
import { admissionPaidFor, Enrollment, enrollments, feeMessage, rs } from "@/lib/helpers";
import { monthStr, Payment, Student, todayStr, uid } from "@/lib/types";
import { downloadPDF, sharePDF } from "@/lib/pdf";
import { BrandedDocument, makeBrandedPDF } from "@/lib/brandedPdf";
import { Avatar, Badge, Btn, Card, Empty, Field, Modal, PageHeader, Progress, Stat, inputCls } from "@/components/ui";
import CommButtons from "@/components/CommButtons";

interface PayTarget {
  student: Student;
  batchId: string;
  batchName: string;
  feeType: "tuition" | "admission";
  feeTotal: number;
  paid: number;
  due: number;
}

export default function FeesPage() {
  const { db, update, session, academy } = useStore();
  const [month, setMonth] = useState(monthStr());
  const [batchFilter, setBatchFilter] = useState("all");
  const [onlyPending, setOnlyPending] = useState(false);
  const [paying, setPaying] = useState<PayTarget | null>(null);
  const [amount, setAmount] = useState(0);
  const [note, setNote] = useState("Cash");
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState<{ target: PayTarget; payment: Payment; priorPaid: number; remainingBefore: number } | null>(null);

  const rows = useMemo(() => enrollments(db, month), [db, month]);
  if (session?.role !== "admin") return null;

  const filtered = rows.filter((r) => (batchFilter === "all" || r.batch.id === batchFilter) && (!onlyPending || r.due > 0));
  const admissions = db.students.map((student) => {
    const paid = admissionPaidFor(db, student.id);
    const feeTotal = student.admissionFee ?? 0;
    return { student, paid, feeTotal, due: Math.max(0, feeTotal - paid) };
  }).filter((x) => x.feeTotal > 0);
  const admissionCollected = db.payments.filter((p) => p.month === month && p.feeType === "admission").reduce((sum, p) => sum + p.amount, 0);
  const collected = rows.reduce((a, r) => a + r.paid, 0) + admissionCollected;
  const pending = rows.reduce((a, r) => a + r.due, 0) + admissions.reduce((sum, x) => sum + x.due, 0);

  const openPay = (r: Enrollment) => {
    setPaying({ student: r.student, batchId: r.batch.id, batchName: r.batch.name, feeType: "tuition", feeTotal: r.fee, paid: r.paid, due: r.due });
    setAmount(r.due);
    setNote("Cash");
    setError("");
  };
  const openAdmissionPay = (r: (typeof admissions)[number]) => {
    setPaying({ student: r.student, batchId: "", batchName: "Admission", feeType: "admission", feeTotal: r.feeTotal, paid: r.paid, due: r.due });
    setAmount(r.due);
    setNote("Cash");
    setError("");
  };

  const savePayment = () => {
    if (!paying) return;
    if (amount <= 0) return setError("Enter an amount greater than zero.");
    if (amount > paying.due) return setError(`The amount cannot be more than the pending ${rs(paying.due)}.`);
    const payment: Payment = { id: uid(), studentId: paying.student.id, batchId: paying.batchId, feeType: paying.feeType, month, amount, date: todayStr(), note };
    update((d) => ({
      ...d,
      payments: [...d.payments, payment],
    }));
    setReceipt({ target: paying, payment, priorPaid: paying.paid, remainingBefore: paying.due });
    setPaying(null);
  };
  const openReceipt = (payment: Payment) => {
    const student = db.students.find((s) => s.id === payment.studentId);
    const batch = db.batches.find((b) => b.id === payment.batchId);
    if (!student || (payment.feeType !== "admission" && !batch)) return;
    const index = db.payments.findIndex((p) => p.id === payment.id);
    const priorPaid = db.payments.slice(0, index).filter((p) => p.studentId === payment.studentId && (payment.feeType === "admission" ? p.feeType === "admission" : p.feeType !== "admission" && p.batchId === payment.batchId && p.month === payment.month)).reduce((sum, p) => sum + p.amount, 0);
    const feeTotal = payment.feeType === "admission" ? student.admissionFee ?? 0 : batch!.studentFees?.[student.id] ?? batch!.monthlyFee;
    const remainingBefore = Math.max(0, feeTotal - priorPaid);
    setReceipt({ target: { student, batchId: payment.batchId, batchName: payment.feeType === "admission" ? "Admission" : batch!.name, feeType: payment.feeType ?? "tuition", feeTotal, paid: priorPaid, due: remainingBefore }, payment, priorPaid, remainingBefore });
  };
  const receiptBalance = receipt ? Math.max(0, receipt.remainingBefore - receipt.payment.amount) : 0;

  const receiptDoc: BrandedDocument | null = receipt ? {
    academyName: academy?.name ?? "Academy", academyLogo: academy?.logo, title: "Fee payment receipt", subtitle: `Receipt ${receipt.payment.id.toUpperCase()}`,
    details: [["Student", receipt.target.student.name], ["Fee type", receipt.target.batchName], ["Fee month", receipt.payment.month]],
    summary: [["Received now", rs(receipt.payment.amount)], ["Total paid", rs(receipt.priorPaid + receipt.payment.amount)], ["Balance due", rs(receiptBalance)]],
    columns: ["Description", "Amount"],
    rows: [
      { cells: [receipt.target.feeType === "admission" ? "One-time admission fee" : "Monthly tuition fee", rs(receipt.target.feeTotal)] },
      { cells: [`Paid before this receipt · ${receipt.payment.month}`, rs(receipt.priorPaid)] },
      { cells: [`Payment received · ${receipt.payment.date} · ${receipt.payment.note}`, rs(receipt.payment.amount)] },
      { cells: ["Remaining balance", rs(receiptBalance)] },
    ],
    note: "Thank you for your payment. Please keep this receipt for your records.",
  } : null;
  const downloadReceipt = async () => {
    if (!receiptDoc || !receipt) return;
    try { downloadPDF(await makeBrandedPDF(receiptDoc), `Fee_Receipt_${receipt.payment.id}.pdf`); }
    catch { setError("Could not create the receipt PDF. Please try again."); }
  };
  const shareReceipt = async () => {
    if (!receiptDoc || !receipt) return;
    try {
      const blob = await makeBrandedPDF(receiptDoc);
      await sharePDF({ lines: [], blob, fname: `Fee_Receipt_${receipt.payment.id}.pdf`, phone: receipt.target.student.parentPhone, msg: `Assalam-o-Alaikum, ${academy?.name ?? "The academy"} received ${rs(receipt.payment.amount)} for ${receipt.target.student.name}'s ${receipt.payment.month} ${receipt.target.feeType} fee. Total paid: ${rs(receipt.priorPaid + receipt.payment.amount)}. Remaining balance: ${rs(receiptBalance)}. Please find the receipt attached.` });
    } catch { setError("Could not create the receipt PDF. Please try again."); }
  };

  return (
    <>
      <PageHeader title="Fees" sub="Track tuition, admission fees, partial payments and parent receipts." />
      <div className="mb-5 grid grid-cols-2 gap-3 sm:gap-4">
        <Stat label="Collected" value={rs(collected)} hint={month} icon={CheckCircle2} tone="sage" />
        <Stat label="Pending" value={rs(pending)} hint={month} icon={AlertCircle} tone="peach" />
      </div>

      <div className="mb-5 flex flex-wrap items-center gap-3">
        <input type="month" className={`${inputCls} sm:max-w-[12rem]`} value={month} onChange={(e) => setMonth(e.target.value || monthStr())} aria-label="Month" />
        <select className={`${inputCls} sm:max-w-xs`} value={batchFilter} onChange={(e) => setBatchFilter(e.target.value)} aria-label="Batch">
          <option value="all">All batches</option>
          {db.batches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
        <label className="flex min-h-[44px] items-center gap-2 text-sm font-medium text-stone-700">
          <input type="checkbox" className="h-4 w-4 accent-brand-600" checked={onlyPending} onChange={(e) => setOnlyPending(e.target.checked)} /> Pending only
        </label>
      </div>

      {filtered.length === 0 ? (
        <Card><Empty icon={Wallet} title="No fee records">Enrol students in batches to see their monthly fees here.</Empty></Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((r) => (
            <Card key={r.batch.id + r.student.id} className="flex flex-col p-5">
              <div className="flex items-center gap-3">
                <Avatar name={r.student.name} />
                <div className="min-w-0 flex-1">
                  <Link href={`/students/${r.student.id}`} className="block truncate font-bold text-ink hover:underline">{r.student.name}</Link>
                  <div className="truncate text-sm text-stone-500">{r.batch.name}</div>
                </div>
                {r.due === 0 ? <Badge tone="sage">Paid</Badge> : <Badge tone="peach">Due</Badge>}
              </div>
              <div className="mt-4 flex items-end justify-between">
                <div>
                  <div className="text-xs text-stone-500">{r.due === 0 ? "Fully paid" : "Pending"}</div>
                  <div className="text-2xl font-extrabold tracking-tight text-ink">{r.due === 0 ? rs(r.fee) : rs(r.due)}</div>
                </div>
                <div className="text-right text-xs text-stone-500">{rs(r.paid)} of {rs(r.fee)}</div>
              </div>
              <div className="mt-2"><Progress value={r.paid} max={r.fee} /></div>
              {r.due > 0 && (
                <div className="mt-4 space-y-3">
                  <Btn variant="sage" className="w-full" onClick={() => openPay(r)}>Record payment</Btn>
                  <CommButtons phone={r.student.parentPhone} message={feeMessage(r.student.name, r.due)} only={["wa", "call", "sms"]} waLabel="Reminder" />
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      {admissions.length > 0 && <section className="mt-8"><div className="mb-3 flex items-center justify-between"><h2 className="text-base font-bold text-ink">Admission fees</h2><span className="text-xs text-stone-500">One-time student charges</span></div><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{admissions.map((a) => <Card key={a.student.id} className="flex items-center gap-3 p-4"><Avatar name={a.student.name} size={40} /><div className="min-w-0 flex-1"><div className="truncate font-bold text-ink">{a.student.name}</div><div className="text-xs text-stone-500">{a.paid ? `${rs(a.paid)} of ${rs(a.feeTotal)} paid` : `Admission ${rs(a.feeTotal)}`}</div></div>{a.due ? <Btn size="sm" variant="sage" onClick={() => openAdmissionPay(a)}>Collect {rs(a.due)}</Btn> : <Badge tone="sage">Paid</Badge>}</Card>)}</div></section>}

      {db.payments.length > 0 && <section className="mt-8"><h2 className="mb-3 text-base font-bold text-ink">Recent payments · resend a receipt</h2><div className="space-y-2">{db.payments.slice().reverse().slice(0, 8).map((p) => { const s = db.students.find((x) => x.id === p.studentId); const b = db.batches.find((x) => x.id === p.batchId); if (!s) return null; const kind = p.feeType === "admission" ? "Admission fee" : b?.name ?? "Tuition fee"; return <Card key={p.id} className="flex items-center gap-3 p-3 sm:p-4"><Avatar name={s.name} size={38} /><div className="min-w-0 flex-1"><div className="truncate text-sm font-bold text-ink">{s.name} <span className="font-normal text-stone-500">· {kind}</span></div><div className="text-xs text-stone-500">{p.month} · {p.date} · {p.note}</div></div><div className="text-right"><div className="text-sm font-bold text-ink">{rs(p.amount)}</div><Btn variant="soft" size="sm" onClick={() => openReceipt(p)}>Receipt</Btn></div></Card>; })}</div></section>}

      {paying && (
        <Modal title="Record payment" onClose={() => setPaying(null)}>
          <div className="space-y-4">
            <p className="text-sm text-stone-600">{paying.student.name} &middot; {paying.batchName} &middot; {month}. Pending: <b>{rs(paying.due)}</b></p>
            <Field label="Amount (Rs.)"><input className={inputCls} type="number" min={1} max={paying.due} value={amount} onChange={(e) => setAmount(Number(e.target.value) || 0)} /></Field>
            <Field label="Note" hint="For example Cash, Easypaisa or Bank transfer."><input className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
            {error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
            <div className="flex justify-end gap-2">
              <Btn variant="ghost" onClick={() => setPaying(null)}>Cancel</Btn>
              <Btn variant="sage" onClick={savePayment}>Save payment</Btn>
            </div>
          </div>
        </Modal>
      )}
      {receipt && receiptDoc && (
        <Modal title="Payment saved · receipt ready" onClose={() => setReceipt(null)}>
          <div className="space-y-4">
            <div className="flex items-center gap-3 rounded-2xl bg-brand-50 p-4">
              {academy?.logo ? <img src={academy.logo} alt="Academy logo" className="h-12 w-12 rounded-xl bg-white object-contain p-1" /> : <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-100 font-bold text-brand-700">{(academy?.name ?? "A").slice(0, 1)}</div>}
              <div><div className="font-bold text-ink">{academy?.name ?? "Academy"}</div><div className="text-xs text-stone-500">Receipt {receipt.payment.id.toUpperCase()} · {receipt.payment.date}</div></div>
            </div>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div className="rounded-xl bg-cream p-3"><div className="text-xs text-stone-500">Student</div><b>{receipt.target.student.name}</b></div>
              <div className="rounded-xl bg-cream p-3"><div className="text-xs text-stone-500">Month · fee type</div><b>{receipt.payment.month} · {receipt.target.batchName}</b></div>
              <div className="rounded-xl bg-sage-50 p-3"><div className="text-xs text-stone-500">Received now</div><b>{rs(receipt.payment.amount)}</b></div>
              <div className="rounded-xl bg-peach-50 p-3"><div className="text-xs text-stone-500">Balance remaining</div><b>{rs(receiptBalance)}</b></div>
            </div>
            <p className="text-xs text-stone-500">Payment method: {receipt.payment.note}. Receipt totals are based on this payment and previously recorded payments for the selected month.</p>
            {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
            <div className="grid gap-2 sm:flex"><Btn className="w-full sm:w-auto" variant="ghost" onClick={downloadReceipt}><Download size={16} /> Download receipt PDF</Btn><Btn className="w-full sm:w-auto" variant="sage" onClick={shareReceipt}><MessageCircle size={16} /> Send receipt to parent</Btn></div>
          </div>
        </Modal>
      )}
    </>
  );
}
