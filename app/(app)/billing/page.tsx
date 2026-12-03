"use client";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Clock, MessageCircle } from "lucide-react";
import { useStore } from "@/lib/store";
import { DISCOUNTS, Plan, getPlan, priceFor } from "@/lib/plans";
import { PAYMENT_ACCOUNTS, SUPPORT_WHATSAPP } from "@/lib/config";
import { isRealPhone, prettyDate, rs, waLink } from "@/lib/helpers";
import { PayMethod, PlanId, PlanPayment, todayStr, uid } from "@/lib/types";
import PricingCards from "@/components/PricingCards";
import { Badge, Btn, Card, Field, PageHeader, Progress, inputCls } from "@/components/ui";

function BillingInner() {
  const { academy, plan, db, platform, updatePlatform, session } = useStore();
  const params = useSearchParams();
  const initial = params.get("plan") as PlanId | null;
  const [selected, setSelected] = useState<Plan | null>(initial && initial !== "free" ? getPlan(initial) : null);
  const [months, setMonths] = useState(1);
  const [method, setMethod] = useState<PayMethod>("jazzcash");
  const [sender, setSender] = useState("");
  const [txn, setTxn] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  if (session?.role !== "admin" || !academy) return null;

  const mine = platform.planPayments.filter((p) => p.academyId === academy.id).sort((a, b) => b.date.localeCompare(a.date));
  const hasPending = mine.some((p) => p.status === "pending");
  const acct = PAYMENT_ACCOUNTS[method];
  const amount = selected ? priceFor(selected, months) : 0;
  const students = db.students.filter((s) => s.active).length;

  const submit = () => {
    if (!selected) return;
    if (sender.replace(/\D/g, "").length < 10) return setError("Enter the mobile number you sent the payment from.");
    if (txn.trim().length < 6) return setError("Enter the transaction ID from your payment receipt.");
    const p: PlanPayment = {
      id: uid(),
      academyId: academy.id,
      plan: selected.id,
      months,
      amount,
      method,
      senderNumber: sender.trim(),
      txnId: txn.trim(),
      status: "pending",
      date: todayStr(),
    };
    updatePlatform((pl) => ({ ...pl, planPayments: [...pl.planPayments, p] }));
    setDone(true);
    setError("");
    setSelected(null);
    setSender("");
    setTxn("");
  };

  const statusTone = { pending: "peach", approved: "sage", rejected: "red" } as const;

  return (
    <>
      <PageHeader title="Plan & billing" sub="Upgrade any time. Pay by JazzCash or Easypaisa." />

      <div className="mb-6 grid gap-4 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-1">
          <div className="text-sm text-stone-500">Current plan</div>
          <div className="mt-1 flex items-center gap-2">
            <span className="text-2xl font-extrabold text-ink">{plan.name}</span>
            <Badge tone={plan.id === "free" ? "stone" : "lavender"}>{plan.id === "free" ? "Free" : "Active"}</Badge>
          </div>
          {academy.planExpires && plan.id !== "free" && <div className="mt-1 text-sm text-stone-500">Valid until {prettyDate(academy.planExpires)}</div>}
          {academy.plan !== "free" && plan.id === "free" && <div className="mt-1 text-sm text-peach-700">Your {getPlan(academy.plan).name} plan expired.</div>}
        </Card>
        <Card className="p-5 lg:col-span-2">
          <div className="text-sm font-semibold text-ink">Usage</div>
          <div className="mt-3 space-y-4">
            <div>
              <div className="mb-1 flex justify-between text-sm text-stone-600"><span>Students</span><span>{students} / {plan.maxStudents}</span></div>
              <Progress value={students} max={plan.maxStudents} tone="lavender" />
            </div>
            <div>
              <div className="mb-1 flex justify-between text-sm text-stone-600"><span>Teachers</span><span>{db.teachers.length} / {plan.maxTeachers >= 999 ? "Unlimited" : plan.maxTeachers}</span></div>
              <Progress value={plan.maxTeachers >= 999 ? 0 : db.teachers.length} max={plan.maxTeachers >= 999 ? 1 : plan.maxTeachers} tone="lavender" />
            </div>
          </div>
        </Card>
      </div>

      {hasPending && (
        <Card className="mb-6 flex items-center gap-3 border-peach-200 bg-peach-50 p-4 text-sm text-peach-700">
          <Clock size={18} className="shrink-0" /> You have a payment waiting for verification. Your plan will be activated once ZahaEd confirms it.
        </Card>
      )}
      {done && (
        <Card className="mb-6 flex items-center gap-3 border-sage-200 bg-sage-50 p-4 text-sm text-sage-700">
          <CheckCircle2 size={18} className="shrink-0" /> Payment submitted. ZahaEd will verify it and activate your plan.
        </Card>
      )}

      <PricingCards current={plan.id} onSelect={(p) => { setSelected(p); setDone(false); setError(""); window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" }); }} />

      {selected && (
        <Card className="mt-8 p-5 sm:p-6">
          <h2 className="text-xl font-bold text-ink">Upgrade to {selected.name}</h2>

          <div className="mt-5">
            <div className="mb-2 text-sm font-semibold text-ink">1. Choose how long</div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {Object.keys(DISCOUNTS).map(Number).map((m) => (
                <button
                  key={m}
                  onClick={() => setMonths(m)}
                  className={`rounded-xl border p-3 text-left transition ${months === m ? "border-brand-500 bg-brand-50" : "border-stone-200 bg-white hover:border-stone-300"}`}
                >
                  <div className="font-bold text-ink">{m} month{m > 1 ? "s" : ""}</div>
                  <div className="text-sm text-stone-600">{rs(priceFor(selected, m))}</div>
                  {DISCOUNTS[m] > 0 && <div className="text-xs font-semibold text-sage-700">Save {Math.round(DISCOUNTS[m] * 100)}%</div>}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6">
            <div className="mb-2 text-sm font-semibold text-ink">2. Send {rs(amount)} to our account</div>
            <div className="mb-3 flex gap-2">
              {(Object.keys(PAYMENT_ACCOUNTS) as PayMethod[]).map((m) => (
                <button key={m} onClick={() => setMethod(m)} className={`h-11 rounded-xl px-4 text-sm font-semibold ${method === m ? "bg-brand-600 text-white" : "border border-stone-300 bg-white text-stone-600"}`}>
                  {PAYMENT_ACCOUNTS[m].label}
                </button>
              ))}
            </div>
            <div className="rounded-2xl bg-cream p-4 text-sm">
              <div className="flex justify-between"><span className="text-stone-500">Account title</span><b className="text-ink">{acct.title}</b></div>
              <div className="mt-1 flex justify-between"><span className="text-stone-500">{acct.label} number</span><b className="text-ink">{acct.number}</b></div>
              <div className="mt-1 flex justify-between"><span className="text-stone-500">Amount</span><b className="text-ink">{rs(amount)}</b></div>
            </div>
          </div>

          <div className="mt-6">
            <div className="mb-2 text-sm font-semibold text-ink">3. Enter your payment details</div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Number you paid from"><input className={inputCls} type="tel" value={sender} onChange={(e) => setSender(e.target.value)} placeholder="03XX XXXXXXX" /></Field>
              <Field label="Transaction ID"><input className={inputCls} value={txn} onChange={(e) => setTxn(e.target.value)} placeholder="From the receipt message" /></Field>
            </div>
            {error && <p role="alert" className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
            <div className="mt-4 flex flex-wrap gap-2">
              <Btn size="lg" onClick={submit}>Submit payment</Btn>
              <Btn size="lg" variant="ghost" onClick={() => setSelected(null)}>Cancel</Btn>
              {isRealPhone(SUPPORT_WHATSAPP) && (
                <a href={waLink(SUPPORT_WHATSAPP, `Hello, I paid ${rs(amount)} for the ${selected.name} plan. Transaction ID: ${txn || "-"}`)} target="_blank" rel="noreferrer">
                  <Btn size="lg" variant="soft"><MessageCircle size={18} /> Send receipt on WhatsApp</Btn>
                </a>
              )}
            </div>
          </div>
        </Card>
      )}

      <h2 className="mb-3 mt-10 text-lg font-bold text-ink">Payment history</h2>
      {mine.length === 0 ? (
        <Card className="p-6 text-center text-sm text-stone-500">No payments yet.</Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {mine.map((p) => (
            <Card key={p.id} className="flex items-center justify-between gap-3 p-4">
              <div>
                <div className="font-bold text-ink">{getPlan(p.plan).name} &middot; {p.months} month{p.months > 1 ? "s" : ""}</div>
                <div className="text-xs text-stone-500">{prettyDate(p.date)} &middot; {PAYMENT_ACCOUNTS[p.method].label} &middot; {p.txnId}</div>
              </div>
              <div className="text-right">
                <div className="font-bold text-ink">{rs(p.amount)}</div>
                <Badge tone={statusTone[p.status]}>{p.status === "pending" ? "Verifying" : p.status === "approved" ? "Approved" : "Rejected"}</Badge>
              </div>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}

export default function BillingPage() {
  return (
    <Suspense fallback={<div className="p-4 text-stone-500">Loading...</div>}>
      <BillingInner />
    </Suspense>
  );
}
