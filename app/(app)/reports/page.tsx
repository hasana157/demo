"use client";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Download, FileText, MessageCircle } from "lucide-react";
import { useStore } from "@/lib/store";
import { addDays, attSummary, mEnd, prettyDate, studentTests, subjectStats } from "@/lib/helpers";
import { monthStr, todayStr } from "@/lib/types";
import { downloadPDF, sharePDF, ShareItem } from "@/lib/pdf";
import { BrandedDocument, makeBrandedPDF } from "@/lib/brandedPdf";
import PlanGate from "@/components/PlanGate";
import { Avatar, Btn, Card, Empty, Field, PageHeader, inputCls, useToast } from "@/components/ui";

function ReportPreview({ doc }: { doc: BrandedDocument }) {
  return <Card className="overflow-hidden p-0">
    <header className="border-b border-brand-100 bg-gradient-to-r from-brand-50 to-white p-5 sm:p-7">
      <div className="flex items-center gap-4">
        {doc.academyLogo ? <img src={doc.academyLogo} alt={`${doc.academyName} logo`} className="h-16 w-16 rounded-2xl bg-white object-contain p-1 shadow-sm" /> : <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-100 text-lg font-extrabold text-brand-700">{doc.academyName.split(/\s+/).map((x) => x[0]).join("").slice(0, 3)}</div>}
        <div className="min-w-0"><div className="text-xs font-bold uppercase tracking-[.14em] text-brand-700">Academy report</div><h2 className="mt-1 truncate text-xl font-extrabold text-ink sm:text-2xl">{doc.academyName}</h2><p className="mt-1 text-sm font-semibold text-stone-600">{doc.title} <span className="font-normal">· {doc.subtitle}</span></p></div>
      </div>
      <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3">{doc.details.map(([k, v]) => <div key={k} className="rounded-xl border border-stone-100 bg-white/90 px-3 py-2"><div className="text-[11px] font-semibold uppercase tracking-wide text-stone-400">{k}</div><div className="mt-0.5 truncate text-sm font-bold text-ink">{v}</div></div>)}</div>
    </header>
    <div className="grid grid-cols-2 gap-2 p-4 sm:grid-cols-3 sm:p-6">{doc.summary.map(([k, v], i) => <div key={k} className={`rounded-2xl p-3 sm:p-4 ${i === 0 ? "bg-brand-700 text-white" : "bg-cream text-ink"}`}><div className={`text-xs font-semibold ${i === 0 ? "text-brand-100" : "text-stone-500"}`}>{k}</div><div className="mt-1 text-lg font-extrabold sm:text-xl">{v}</div></div>)}</div>
    <div className="px-4 pb-5 sm:px-6 sm:pb-7">
      <div className="mb-3 flex items-end justify-between gap-2"><h3 className="font-bold text-ink">Marks and activity</h3><span className="text-xs text-stone-400">Low scores are highlighted</span></div>
      <div className="hidden overflow-x-auto rounded-xl border border-stone-200 sm:block"><table className="w-full min-w-[680px] border-collapse text-left text-sm"><thead className="bg-brand-700 text-white"><tr>{doc.columns.map((c) => <th key={c} className="whitespace-nowrap px-3 py-3 text-xs font-bold">{c}</th>)}</tr></thead><tbody>{doc.rows.length ? doc.rows.map((r, ri) => <tr key={ri} className={`border-t border-stone-100 ${r.low ? "bg-red-50 text-red-800" : ri % 2 ? "bg-white" : "bg-stone-50/70"}`}>{r.cells.map((c, ci) => <td key={ci} className={`max-w-56 px-3 py-3 ${r.low && ci === 2 ? "font-extrabold" : ci === 0 ? "font-semibold text-ink" : ""}`}>{c}</td>)}</tr>) : <tr><td colSpan={doc.columns.length} className="px-4 py-8 text-center text-stone-500">No records for this period yet.</td></tr>}</tbody></table></div>
      <div className="space-y-2 sm:hidden">{doc.rows.length ? doc.rows.map((r, ri) => <div key={ri} className={`rounded-xl border p-3 ${r.low ? "border-red-200 bg-red-50" : "border-stone-200 bg-white"}`}><div className="flex items-start justify-between gap-2"><div className="font-bold text-ink">{r.cells[0]}</div><span className={`shrink-0 rounded-lg px-2 py-1 text-xs font-extrabold ${r.low ? "bg-red-100 text-red-800" : "bg-sage-100 text-sage-800"}`}>{r.cells[4] ?? r.cells[3]}</span></div><div className="mt-1 text-sm text-stone-600">{r.cells.slice(1, 3).filter((x) => x && x !== "—").join(" · ")}</div><div className="mt-2 flex flex-wrap gap-2 text-xs text-stone-600"><span className="rounded-lg bg-cream px-2 py-1">Marks: {r.cells[3] ?? "—"}</span>{r.cells[5] && r.cells[5] !== "—" && <span className="rounded-lg bg-cream px-2 py-1">{r.cells[5]}</span>}</div></div>) : <p className="rounded-xl bg-cream p-4 text-center text-sm text-stone-500">No records for this period yet.</p>}</div>
      <p className="mt-4 text-xs text-stone-500">Prepared by <b>{doc.academyName}</b> · Generated from academy records</p>
    </div>
  </Card>;
}

function ReportsInner() {
  const { db, academy, session } = useStore();
  const params = useSearchParams();
  const { toast, show } = useToast();
  const [tab, setTab] = useState<"weekly" | "monthly">(params.get("tab") === "monthly" ? "monthly" : "weekly");
  const [batchId, setBatchId] = useState("");
  const [endDate, setEndDate] = useState(todayStr());
  const [studentId, setStudentId] = useState(params.get("student") ?? "");
  const [month, setMonth] = useState(monthStr());
  const academyName = academy?.name ?? "Academy";
  const batch = db.batches.find((b) => b.id === batchId) ?? db.batches[0];
  const student = db.students.find((s) => s.id === studentId) ?? db.students[0];
  const from = addDays(endDate, -6);
  if (session?.role !== "admin") return null;
  if (!batch || !student) return <Card><Empty icon={FileText} title="No data to report yet">Add batches and students, then come back here.</Empty></Card>;

  const weeklyTests = db.tests.filter((t) => t.batchId === batch.id && t.date >= from && t.date <= endDate);
  const weeklyRows = batch.studentIds.map((sid) => {
    const s = db.students.find((x) => x.id === sid);
    if (!s) return null;
    const tests = studentTests(db, sid, from, endDate).filter((t) => t.batchId === batch.id);
    const earned = tests.reduce((n, t) => n + t.m, 0), possible = tests.reduce((n, t) => n + t.total, 0);
    const attendance = attSummary(db, sid, from, endDate, batch.id);
    const pct = possible ? Math.round(earned / possible * 100) : null;
    return { cells: [s.name, `${tests.length}`, possible ? `${earned} / ${possible}` : "—", pct == null ? "—" : `${pct}%`, attendance.pct == null ? "—" : `${attendance.pct}%`], low: pct != null && pct < 40 };
  }).filter((r): r is NonNullable<typeof r> => !!r);
  const weeklyScored = weeklyRows.map((r) => Number(r.cells[3].replace("%", ""))).filter(Number.isFinite);
  const weeklyDoc: BrandedDocument = {
    academyName, academyLogo: academy?.logo, title: "Weekly class report", subtitle: `${prettyDate(from)} – ${prettyDate(endDate)}`,
    details: [["Class / batch", batch.name], ["Teacher", db.teachers.find((t) => t.id === batch.teacherId)?.name ?? "—"], ["Week ending", prettyDate(endDate)]],
    summary: [["Students", `${weeklyRows.length}`], ["Tests held", `${weeklyTests.length}`], ["Class average", weeklyScored.length ? `${Math.round(weeklyScored.reduce((a, b) => a + b, 0) / weeklyScored.length)}%` : "—"]],
    columns: ["Student", "Tests", "Marks obtained", "Average", "Attendance"], rows: weeklyRows,
  };

  const monthlyTests = studentTests(db, student.id, `${month}-01`, mEnd(month));
  const attendance = attSummary(db, student.id, `${month}-01`, mEnd(month));
  const earned = monthlyTests.reduce((n, t) => n + t.m, 0), possible = monthlyTests.reduce((n, t) => n + t.total, 0);
  const stats = subjectStats(monthlyTests);
  const monthlyRows = monthlyTests.map((t) => ({ cells: [prettyDate(t.date), t.subject, t.title, `${t.m} / ${t.total}`, `${t.pct}%`, t.remark || "—"], low: t.pct < 40 }));
  const subjectSummary = Object.keys(stats).map((k) => `${k} ${stats[k].avg}% avg`).join(", ");
  const attendanceSummary = `Attendance: ${attendance.Present} present · ${attendance.Absent} absent · ${attendance.Late} late`;
  const monthlyDoc: BrandedDocument = {
    academyName, academyLogo: academy?.logo, title: "Student progress report", subtitle: new Date(`${month}-01T12:00:00`).toLocaleDateString("en-PK", { month: "long", year: "numeric" }),
    details: [["Student", student.name], ["Parent / guardian", student.parentName || "—"], ["Reporting period", `${month}`]],
    summary: [["Marks obtained", `${earned} / ${possible || 0}`], ["Overall result", possible ? `${Math.round(earned / possible * 100)}%` : "—"], ["Attendance", attendance.pct == null ? "—" : `${attendance.pct}%`]],
    columns: ["Date", "Subject", "Test", "Marks", "Result", "Teacher remark"], rows: monthlyRows,
    note: attendanceSummary + (subjectSummary ? ` · Subjects: ${subjectSummary}` : ""),
  };
  const current = tab === "weekly" ? weeklyDoc : monthlyDoc;
  const fileName = tab === "weekly" ? `Weekly_${batch.name.replace(/\W+/g, "_")}_${endDate}.pdf` : `${student.name.replace(/\W+/g, "_")}_report_${month}.pdf`;
  const currentShare: ShareItem = { lines: [], fname: fileName, phone: tab === "monthly" ? student.parentPhone : undefined, msg: tab === "monthly" ? `Assalam-o-Alaikum, please find ${student.name}'s progress report from ${academyName} for ${month}.` : `${academyName} weekly class report for ${batch.name} (${from} to ${endDate}).` };
  const preparePDF = async () => makeBrandedPDF(current);
  const download = async () => { try { downloadPDF(await preparePDF(), fileName); } catch { show("Could not create the PDF. Please try again."); } };
  const share = async (item: ShareItem) => {
    try { item.blob = await preparePDF(); const r = await sharePDF(item); if (r === "downloaded") show("PDF downloaded. Attach it in the WhatsApp chat that opened."); if (r === "shared") show("Shared"); }
    catch { show("Could not create the PDF. Please try again."); }
  };
  const sendToParent = async (sid: string) => {
    const s = db.students.find((x) => x.id === sid);
    if (!s) return;
    const item = { ...currentShare, fname: `${s.name.replace(/\W+/g, "_")}_weekly_${endDate}.pdf`, phone: s.parentPhone, msg: `Assalam-o-Alaikum, please find ${s.name}'s weekly progress report from ${academyName} for ${prettyDate(from)} to ${prettyDate(endDate)}.` };
    await share(item);
  };

  return <>
    <PageHeader title="Reports" sub="Clear, academy-branded progress reports that are ready to share with parents." />
    <div className="mb-5 grid grid-cols-2 gap-2 sm:flex sm:gap-2">{([ ["weekly", "Weekly class"], ["monthly", "Monthly student"] ] as const).map(([id, label]) => <button key={id} onClick={() => setTab(id)} className={`min-h-11 rounded-xl px-4 text-sm font-semibold ${tab === id ? "bg-brand-600 text-white" : "border border-stone-300 bg-white text-stone-600"}`}>{label}</button>)}</div>
    <Card className="mb-5 p-4 sm:p-5">
      {tab === "weekly" ? <div className="grid gap-3 sm:grid-cols-3"><Field label="Batch"><select className={inputCls} value={batch.id} onChange={(e) => setBatchId(e.target.value)}>{db.batches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></Field><Field label="Week ending"><input className={inputCls} type="date" value={endDate} onChange={(e) => setEndDate(e.target.value || todayStr())} /></Field><div className="flex items-end pb-2 text-sm text-stone-500">{weeklyRows.length} students · {weeklyTests.length} tests</div></div> : <div className="grid gap-3 sm:grid-cols-3"><Field label="Student"><select className={inputCls} value={student.id} onChange={(e) => setStudentId(e.target.value)}>{db.students.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field><Field label="Month"><input className={inputCls} type="month" value={month} onChange={(e) => setMonth(e.target.value || monthStr())} /></Field><div className="flex items-end pb-2 text-sm text-stone-500">{monthlyTests.length} tests · marks shown as obtained / total</div></div>}
      <div className="mt-4 grid grid-cols-1 gap-2 sm:flex"><Btn variant="ghost" className="w-full sm:w-auto" onClick={download}><Download size={16} /> Download branded PDF</Btn><Btn variant="sage" className="w-full sm:w-auto" onClick={() => share(currentShare)}><MessageCircle size={16} /> {tab === "monthly" ? "Send report to parent" : "Share class report"}</Btn></div>
    </Card>
    <ReportPreview doc={current} />
    {tab === "weekly" && <section className="mt-7"><h2 className="mb-3 text-base font-bold text-ink">Quick-send individual reports</h2><div className="grid gap-2 sm:grid-cols-2">{batch.studentIds.map((sid) => { const s = db.students.find((x) => x.id === sid); if (!s) return null; const a = attSummary(db, sid, from, endDate, batch.id); return <Card key={sid} className="flex items-center gap-3 p-3"><Avatar name={s.name} size={38} /><div className="min-w-0 flex-1"><div className="truncate text-sm font-bold text-ink">{s.name}</div><div className="text-xs text-stone-500">Attendance {a.pct == null ? "—" : `${a.pct}%`}</div></div><Btn variant="sage" size="sm" onClick={() => sendToParent(sid)}>Send PDF</Btn></Card>; })}</div></section>}
    <p className="mt-4 text-center text-xs text-stone-400">WhatsApp opens with a ready message. On desktop, attach the downloaded PDF to send it.</p>{toast}
  </>;
}

export default function ReportsPage() {
  return <PlanGate feature="reports"><Suspense fallback={<div className="p-4 text-stone-500">Loading...</div>}><ReportsInner /></Suspense></PlanGate>;
}
