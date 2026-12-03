"use client";
import { useState } from "react";
import { Check, CircleDollarSign, Plus, Receipt, Trash2, Wallet } from "lucide-react";
import { useStore } from "@/lib/store";
import { rs } from "@/lib/helpers";
import { Expense, monthStr, todayStr, uid } from "@/lib/types";
import { Badge, Btn, Card, Empty, Field, Modal, PageHeader, Stat, inputCls } from "@/components/ui";

const CATEGORIES: { id: Expense["category"]; label: string }[] = [
  { id: "teacher-pay", label: "Teacher pay" }, { id: "rent", label: "Rent" }, { id: "electricity", label: "Electricity" },
  { id: "water", label: "Water" }, { id: "supplies", label: "Supplies" }, { id: "other", label: "Other" },
];
const labelFor = (category: Expense["category"]) => CATEGORIES.find((x) => x.id === category)?.label ?? "Other";

export default function ExpensesPage() {
  const { db, update, session } = useStore();
  const [month, setMonth] = useState(monthStr());
  const [filter, setFilter] = useState<"all" | "paid" | "unpaid">("all");
  const [editing, setEditing] = useState<Expense | null>(null);
  const [selectedTeachers, setSelectedTeachers] = useState<string[]>([]);
  const [salaryAmounts, setSalaryAmounts] = useState<Record<string, number>>({});
  const [error, setError] = useState("");

  if (session?.role !== "admin") return null;
  const expenses = db.expenses ?? [];
  const monthly = expenses.filter((e) => e.month === month).sort((a, b) => b.date.localeCompare(a.date));
  const visible = monthly.filter((e) => filter === "all" || (filter === "paid" ? e.paid : !e.paid));
  const payments = db.payments.filter((p) => p.month === month);
  const tuitionIncome = payments.filter((p) => p.feeType !== "admission").reduce((sum, p) => sum + p.amount, 0);
  const admissionIncome = payments.filter((p) => p.feeType === "admission").reduce((sum, p) => sum + p.amount, 0);
  const income = tuitionIncome + admissionIncome;
  const expenseTotal = monthly.reduce((sum, e) => sum + e.amount, 0);
  const expensePaid = monthly.filter((e) => e.paid).reduce((sum, e) => sum + e.amount, 0);
  const unpaidTotal = expenseTotal - expensePaid;
  const newAdmissions = db.students.filter((s) => s.admittedAt?.startsWith(month)).length;
  const studentsLeft = db.students.filter((s) => s.leftAt?.startsWith(month)).length;
  const payrollIds = new Set(monthly.filter((e) => e.category === "teacher-pay" && e.teacherId).map((e) => e.teacherId));
  const payrollTeachers = db.teachers.filter((t) => t.active);

  const blankExpense = (): Expense => ({ id: uid(), month, title: "", category: "other", amount: 0, paid: false, date: todayStr() });
  const saveExpense = () => {
    if (!editing) return;
    if (!editing.title.trim()) return setError("Add a short name for this expense.");
    if (editing.amount <= 0) return setError("Enter an amount greater than zero.");
    const item = { ...editing, title: editing.title.trim(), month, date: todayStr() };
    update((d) => ({ ...d, expenses: [...(d.expenses ?? []).filter((e) => e.id !== item.id), item] }));
    setEditing(null);
    setError("");
  };
  const createPayroll = () => {
    const selected = payrollTeachers.filter((t) => selectedTeachers.includes(t.id) && !payrollIds.has(t.id));
    const invalid = selected.find((t) => (salaryAmounts[t.id] ?? t.monthlySalary ?? 0) <= 0);
    if (invalid) return setError(`Enter a monthly pay amount for ${invalid.name}.`);
    if (!selected.length) return setError("Select at least one teacher without a payroll entry for this month.");
    const added: Expense[] = selected.map((t) => ({ id: uid(), month, title: `Salary · ${t.name}`, category: "teacher-pay", amount: salaryAmounts[t.id] ?? t.monthlySalary ?? 0, paid: false, date: todayStr(), teacherId: t.id }));
    update((d) => ({
      ...d,
      teachers: d.teachers.map((t) => {
        const selectedTeacher = selected.find((x) => x.id === t.id);
        return selectedTeacher ? { ...t, monthlySalary: salaryAmounts[t.id] ?? t.monthlySalary ?? 0 } : t;
      }),
      expenses: [...(d.expenses ?? []), ...added],
    }));
    setSelectedTeachers([]);
    setError("");
  };
  const togglePaid = (expense: Expense) => update((d) => ({ ...d, expenses: (d.expenses ?? []).map((e) => e.id === expense.id ? { ...e, paid: !e.paid } : e) }));
  const removeExpense = (expense: Expense) => {
    if (!confirm(`Remove ${expense.title} from ${month}?`)) return;
    update((d) => ({ ...d, expenses: (d.expenses ?? []).filter((e) => e.id !== expense.id) }));
  };

  return <>
    <PageHeader title="Monthly finances" sub="See money received, admissions, expenses and what remains for the month." action={<Btn onClick={() => { setEditing(blankExpense()); setError(""); }}><Plus size={18} /> Add expense</Btn>} />
    <div className="mb-5"><Field label="Month"><input className={`${inputCls} max-w-xs`} type="month" value={month} onChange={(e) => { setMonth(e.target.value || monthStr()); setSelectedTeachers([]); }} /></Field></div>

    <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
      <Stat label="Fees collected" value={rs(tuitionIncome)} hint="Tuition payments" icon={Wallet} tone="sage" />
      <Stat label="Admission income" value={rs(admissionIncome)} hint={`${newAdmissions} new admission${newAdmissions === 1 ? "" : "s"}`} icon={CircleDollarSign} tone="sky" />
      <Stat label="Expenses" value={rs(expenseTotal)} hint={`${rs(unpaidTotal)} unpaid`} icon={Receipt} tone="peach" />
      <Stat label="Net revenue" value={rs(income - expenseTotal)} hint={`${rs(expensePaid)} expenses paid`} icon={Check} tone={income >= expenseTotal ? "sage" : "peach"} />
    </div>
    <div className="mt-3 grid grid-cols-2 gap-2 rounded-2xl border border-stone-200 bg-white p-3 text-sm sm:flex sm:items-center sm:gap-6 sm:px-5">
      <div><span className="text-stone-500">Total income</span><div className="font-extrabold text-ink">{rs(income)}</div></div>
      <div><span className="text-stone-500">Students admitted</span><div className="font-extrabold text-ink">{newAdmissions}</div></div>
      <div><span className="text-stone-500">Students left</span><div className="font-extrabold text-ink">{studentsLeft}</div></div>
      <div><span className="text-stone-500">Cash after paid expenses</span><div className="font-extrabold text-ink">{rs(income - expensePaid)}</div></div>
    </div>

    <section className="mt-7">
      <div className="mb-3"><h2 className="text-lg font-extrabold text-ink">Teacher payroll checklist</h2><p className="text-sm text-stone-500">Select teachers to add their monthly pay as unpaid expenses. Mark each paid after sending it.</p></div>
      {payrollTeachers.length === 0 ? <Card><Empty icon={Receipt} title="No active teachers">Add teachers before preparing payroll.</Empty></Card> : <Card className="p-3 sm:p-5"><div className="space-y-2">{payrollTeachers.map((t) => {
        const alreadyAdded = payrollIds.has(t.id);
        const salary = salaryAmounts[t.id] ?? t.monthlySalary ?? 0;
        return <div key={t.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-stone-100 p-3">
          <input type="checkbox" className="h-5 w-5 accent-brand-600" aria-label={`Select ${t.name} for payroll`} checked={selectedTeachers.includes(t.id)} disabled={alreadyAdded} onChange={(e) => setSelectedTeachers((old) => e.target.checked ? [...old, t.id] : old.filter((id) => id !== t.id))} />
          <div className="min-w-0 flex-1"><div className="truncate text-sm font-bold text-ink">{t.name}</div><div className="text-xs text-stone-500">{alreadyAdded ? "Payroll added for this month" : "Monthly salary"}</div></div>
          <label className="w-32 text-xs text-stone-500">Pay (Rs.)<input className={`${inputCls} mt-1 h-10 px-2 text-sm`} type="number" min={0} value={salary} disabled={alreadyAdded} onChange={(e) => setSalaryAmounts({ ...salaryAmounts, [t.id]: Number(e.target.value) || 0 })} /></label>
        </div>;
      })}</div><div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center"><Btn className="w-full sm:w-auto" onClick={createPayroll}><Plus size={16} /> Add selected payroll</Btn>{error && <p role="alert" className="text-sm text-red-700">{error}</p>}</div></Card>}
    </section>

    <section className="mt-8">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-lg font-extrabold text-ink">Expenses</h2><p className="text-sm text-stone-500">{monthly.length} item{monthly.length === 1 ? "" : "s"} · {rs(expenseTotal)} this month</p></div><select className={`${inputCls} w-auto`} value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)} aria-label="Filter expenses"><option value="all">All expenses</option><option value="unpaid">Unpaid</option><option value="paid">Paid</option></select></div>
      {visible.length === 0 ? <Card><Empty icon={Receipt} title={monthly.length ? "No expenses match this filter" : "No expenses for this month"}>Add rent, bills, supplies or payroll to track your academy costs.</Empty></Card> : <div className="space-y-2">{visible.map((e) => <Card key={e.id} className="flex flex-wrap items-center gap-3 p-3 sm:p-4"><button type="button" aria-label={e.paid ? `Mark ${e.title} unpaid` : `Mark ${e.title} paid`} onClick={() => togglePaid(e)} className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${e.paid ? "bg-sage-100 text-sage-700" : "border border-stone-300 text-stone-400 hover:bg-cream"}`}>{e.paid ? <Check size={20} /> : <span className="h-4 w-4 rounded border border-current" />}</button><div className="min-w-0 flex-1"><div className={`truncate font-bold ${e.paid ? "text-stone-500 line-through" : "text-ink"}`}>{e.title}</div><div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-stone-500"><span>{labelFor(e.category)}</span><span>·</span><span>{e.date}</span><Badge tone={e.paid ? "sage" : "peach"}>{e.paid ? "Paid" : "Unpaid"}</Badge></div></div><div className="text-right text-base font-extrabold text-ink">{rs(e.amount)}</div><button type="button" aria-label={`Remove ${e.title}`} onClick={() => removeExpense(e)} className="flex h-10 w-10 items-center justify-center rounded-lg text-stone-400 hover:bg-red-50 hover:text-red-600"><Trash2 size={17} /></button></Card>)}</div>}
    </section>

    {editing && <Modal title="Add monthly expense" onClose={() => setEditing(null)}><div className="max-h-[75dvh] space-y-4 overflow-y-auto pr-1"><Field label="Expense name"><input className={inputCls} value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} placeholder="e.g. Academy rent" /></Field><Field label="Category"><select className={inputCls} value={editing.category} onChange={(e) => setEditing({ ...editing, category: e.target.value as Expense["category"] })}>{CATEGORIES.filter((x) => x.id !== "teacher-pay").map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}</select></Field><Field label="Amount (Rs.)"><input className={inputCls} type="number" min={1} value={editing.amount || ""} onChange={(e) => setEditing({ ...editing, amount: Number(e.target.value) || 0 })} /></Field><label className="flex min-h-11 items-center gap-3 text-sm font-semibold text-ink"><input type="checkbox" className="h-5 w-5 accent-brand-600" checked={editing.paid} onChange={(e) => setEditing({ ...editing, paid: e.target.checked })} /> Already paid</label>{error && <p role="alert" className="text-sm text-red-700">{error}</p>}<div className="grid grid-cols-2 gap-2"><Btn className="w-full" variant="ghost" onClick={() => setEditing(null)}>Cancel</Btn><Btn className="w-full" onClick={saveExpense}>Save expense</Btn></div></div></Modal>}
  </>;
}
