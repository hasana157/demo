"use client";
import { useState } from "react";
import { Building2, Check, CreditCard, Hourglass, Wallet, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { getPlan, effectivePlanId } from "@/lib/plans";
import { PAYMENT_ACCOUNTS } from "@/lib/config";
import { addDays, prettyDate, rs } from "@/lib/helpers";
import { Academy, PlanId, PlanPayment, todayStr } from "@/lib/types";
import { Badge, Btn, Card, Empty, PageHeader, Stat, inputCls } from "@/components/ui";

export default function PlatformPage() {
  const { platform, updatePlatform, session } = useStore();
  const [grant, setGrant] = useState<Record<string, PlanId>>({});

  if (session?.role !== "platform") return null;

  const pending = platform.planPayments.filter((p) => p.status === "pending");
  const revenue = platform.planPayments.filter((p) => p.status === "approved").reduce((a, p) => a + p.amount, 0);
  const paidAcademies = platform.academies.filter((a) => effectivePlanId(a) !== "free").length;
  const nameOf = (id: string) => platform.academies.find((a) => a.id === id)?.name ?? "Unknown academy";

  const activate = (a: Academy, plan: PlanId, months: number): Academy => {
    const base = a.plan === plan && a.planExpires && a.planExpires > todayStr() ? a.planExpires : todayStr();
    return { ...a, plan, planExpires: addDays(base, months * 30) };
  };

  const approve = (p: PlanPayment) =>
    updatePlatform((pl) => ({
      ...pl,
      planPayments: pl.planPayments.map((x) => (x.id === p.id ? { ...x, status: "approved" } : x)),
      academies: pl.academies.map((a) => (a.id === p.academyId ? activate(a, p.plan, p.months) : a)),
    }));
  const reject = (p: PlanPayment) =>
    updatePlatform((pl) => ({ ...pl, planPayments: pl.planPayments.map((x) => (x.id === p.id ? { ...x, status: "rejected" } : x)) }));
  const toggle = (a: Academy) =>
    updatePlatform((pl) => ({ ...pl, academies: pl.academies.map((x) => (x.id === a.id ? { ...x, status: x.status === "active" ? "suspended" : "active" } : x)) }));
  const grantPlan = (a: Academy) => {
    const plan = grant[a.id];
    if (!plan || plan === "free") return;
    updatePlatform((pl) => ({ ...pl, academies: pl.academies.map((x) => (x.id === a.id ? activate(x, plan, 1) : x)) }));
  };

  return (
    <>
      <PageHeader title="Platform" sub="All academies and payments on ZahaEd." />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Stat label="Academies" value={platform.academies.length} icon={Building2} tone="lavender" />
        <Stat label="On a paid plan" value={paidAcademies} icon={CreditCard} tone="sage" />
        <Stat label="Payments to verify" value={pending.length} icon={Hourglass} tone="peach" />
        <Stat label="Approved revenue" value={rs(revenue)} icon={Wallet} tone="sky" />
      </div>

      <section className="mt-8">
        <h2 className="mb-3 text-lg font-bold text-ink">Payments waiting for verification</h2>
        <Card className="mb-3 bg-brand-50 p-4 text-sm text-stone-600">
          Check each transaction ID in your {PAYMENT_ACCOUNTS.jazzcash.label} / {PAYMENT_ACCOUNTS.easypaisa.label} account before approving. Approving activates the plan immediately.
        </Card>
        {pending.length === 0 ? (
          <Card><Empty icon={Check} title="Nothing to verify">New payments from academies appear here.</Empty></Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {pending.map((p) => (
              <Card key={p.id} className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-bold text-ink">{nameOf(p.academyId)}</div>
                    <div className="text-sm text-stone-500">{getPlan(p.plan).name} &middot; {p.months} month{p.months > 1 ? "s" : ""} &middot; {prettyDate(p.date)}</div>
                  </div>
                  <div className="text-xl font-extrabold text-ink">{rs(p.amount)}</div>
                </div>
                <div className="mt-3 rounded-xl bg-cream p-3 text-sm text-stone-700">
                  <div>{PAYMENT_ACCOUNTS[p.method].label} &middot; from {p.senderNumber}</div>
                  <div className="font-semibold">Transaction ID: {p.txnId}</div>
                </div>
                <div className="mt-4 flex gap-2">
                  <Btn variant="sage" onClick={() => approve(p)}><Check size={16} /> Approve</Btn>
                  <Btn variant="ghost" className="text-red-600" onClick={() => reject(p)}><X size={16} /> Reject</Btn>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      <section className="mt-10">
        <h2 className="mb-3 text-lg font-bold text-ink">Academies</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {platform.academies.map((a) => {
            const eff = getPlan(effectivePlanId(a));
            const d = platform.data[a.id];
            return (
              <Card key={a.id} className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-lg font-bold text-ink">{a.name}</div>
                    <div className="text-sm text-stone-500">{a.city} &middot; {a.phone}</div>
                    <div className="text-sm text-stone-500">{a.owner.name} &middot; {a.owner.email}</div>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <Badge tone={eff.id === "free" ? "stone" : "lavender"}>{eff.name}</Badge>
                    {a.status === "suspended" && <Badge tone="red">Suspended</Badge>}
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 text-center text-sm">
                  <div className="rounded-xl bg-cream py-2"><div className="font-bold text-ink">{d?.students.length ?? 0}</div><div className="text-xs text-stone-500">Students</div></div>
                  <div className="rounded-xl bg-cream py-2"><div className="font-bold text-ink">{d?.teachers.length ?? 0}</div><div className="text-xs text-stone-500">Teachers</div></div>
                  <div className="rounded-xl bg-cream py-2"><div className="font-bold text-ink">{a.planExpires ? prettyDate(a.planExpires) : "-"}</div><div className="text-xs text-stone-500">Plan ends</div></div>
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <select className={`${inputCls} w-auto`} value={grant[a.id] ?? ""} onChange={(e) => setGrant({ ...grant, [a.id]: e.target.value as PlanId })} aria-label="Plan to grant">
                    <option value="">Grant plan...</option>
                    <option value="standard">Standard</option>
                    <option value="premium">Premium</option>
                  </select>
                  <Btn variant="soft" size="sm" disabled={!grant[a.id]} onClick={() => grantPlan(a)}>Grant 1 month</Btn>
                  <Btn variant="ghost" size="sm" onClick={() => toggle(a)}>{a.status === "active" ? "Suspend" : "Reactivate"}</Btn>
                </div>
              </Card>
            );
          })}
        </div>
      </section>
    </>
  );
}
