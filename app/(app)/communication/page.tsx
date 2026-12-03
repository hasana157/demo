"use client";
import { useState } from "react";
import { Info, MessageCircle, Search } from "lucide-react";
import { useStore } from "@/lib/store";
import { absentMessage, enrollments, feeMessage } from "@/lib/helpers";
import { monthStr } from "@/lib/types";
import { Avatar, Card, Empty, Field, PageHeader, inputCls } from "@/components/ui";
import CommButtons from "@/components/CommButtons";

type Tpl = "fee" | "absent" | "custom";

export default function CommunicationPage() {
  const { db, session } = useStore();
  const [tpl, setTpl] = useState<Tpl>("fee");
  const [custom, setCustom] = useState("Assalam-o-Alaikum, ");
  const [q, setQ] = useState("");

  if (session?.role !== "admin") return null;

  const dues = enrollments(db, monthStr());
  const students = db.students.filter((s) => s.active && s.name.toLowerCase().includes(q.toLowerCase()));

  const msgFor = (id: string, name: string): string => {
    if (tpl === "custom") return custom;
    if (tpl === "absent") return absentMessage(name);
    const due = dues.filter((d) => d.student.id === id).reduce((a, d) => a + d.due, 0);
    return due > 0 ? feeMessage(name, due) : `Assalam-o-Alaikum, thank you. ${name}'s fees are up to date.`;
  };

  return (
    <>
      <PageHeader title="Communication" sub="Pick a message, then tap a button to open WhatsApp, your dialer or SMS." />
      <Card className="mb-5 space-y-4 p-5">
        <Field label="Message template">
          <select className={`${inputCls} sm:max-w-xs`} value={tpl} onChange={(e) => setTpl(e.target.value as Tpl)}>
            <option value="fee">Fee reminder</option>
            <option value="absent">Absence notice</option>
            <option value="custom">Custom message</option>
          </select>
        </Field>
        {tpl === "custom" && (
          <Field label="Your message">
            <textarea className="w-full rounded-xl border border-stone-300 p-3 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100" rows={3} value={custom} onChange={(e) => setCustom(e.target.value)} />
          </Field>
        )}
        <div className="relative max-w-md">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
          <input className={`${inputCls} pl-9`} placeholder="Search students" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search students" />
        </div>
        <p className="flex gap-2 text-xs text-stone-500">
          <Info size={14} className="mt-0.5 shrink-0" />
          Nothing is sent automatically. Each button opens the app with the message written, and you press Send.
        </p>
      </Card>

      {students.length === 0 ? (
        <Card><Empty icon={MessageCircle} title="No students found" /></Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {students.map((s) => (
            <Card key={s.id} className="p-5">
              <div className="mb-3 flex items-center gap-3">
                <Avatar name={s.name} />
                <div className="min-w-0">
                  <div className="truncate font-bold text-ink">{s.name}</div>
                  <div className="truncate text-sm text-stone-500">{s.parentName} &middot; {s.parentPhone}</div>
                </div>
              </div>
              <CommButtons phone={s.parentPhone} message={msgFor(s.id, s.name)} />
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
