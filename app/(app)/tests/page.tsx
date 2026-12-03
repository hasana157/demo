"use client";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ClipboardList, Plus } from "lucide-react";
import { useStore } from "@/lib/store";
import { TestRec, todayStr, uid } from "@/lib/types";
import { batchTeacherIds, prettyDate } from "@/lib/helpers";
import PlanGate from "@/components/PlanGate";
import { Avatar, Badge, Btn, Card, Empty, Field, PageHeader, Tone, inputCls, useToast } from "@/components/ui";

const pctTone = (p: number | null): Tone => (p == null ? "stone" : p < 40 ? "red" : p < 60 ? "peach" : "sage");
const REMARKS = ["Excellent work", "Good", "Needs improvement", "Weak - needs extra practice", "Absent for the test", "Not paying attention"];

function TestsInner() {
  const { db, update, session } = useStore();
  const params = useSearchParams();
  const isAdmin = session?.role === "admin";
  const { toast, show } = useToast();

  const mine = isAdmin ? db.batches : db.batches.filter((b) => batchTeacherIds(b).includes(session?.id ?? ""));
  const individualStudents = db.students.filter((s) => s.active && (s.subjectTeachers ?? []).some((a) => isAdmin || a.teacherId === session?.id));
  const [picked, setPicked] = useState(params.get("batch") ?? (mine[0]?.id ?? (individualStudents.length ? "individual" : "")));
  const [individualStudentId, setIndividualStudentId] = useState("");
  const batch = mine.find((b) => b.id === picked) ?? mine[0];
  const [openId, setOpenId] = useState<string | null>(null);
  const [subj, setSubj] = useState<string | null>(null);
  const [title, setTitle] = useState<string | null>(null);
  const [date, setDate] = useState(todayStr());
  const [total, setTotal] = useState(20);

  const individualStudent = individualStudents.find((s) => s.id === individualStudentId) ?? individualStudents[0];
  const individualMode = picked === "individual";
  if (!batch && !individualStudent) {
    return (
      <Card>
        <Empty icon={ClipboardList} title="No batch available">
          {isAdmin ? "Create a class, a teacher and a batch first. Then you can add tests here." : "Batches assigned to you will appear here."}
        </Empty>
      </Card>
    );
  }

  const individualAssignment = individualStudent?.subjectTeachers?.find((a) => isAdmin || a.teacherId === session?.id);
  const activeBatch = individualMode ? undefined : batch;
  const batchSubject = activeBatch?.teacherAssignments?.find((a) => a.teacherId === session?.id)?.subject ?? db.teachers.find((t) => t.id === activeBatch?.teacherId)?.subject ?? "";
  const defSubject = individualMode ? individualAssignment?.subject ?? "" : batchSubject;
  const allowedSubjects = isAdmin ? [] : Array.from(new Set((individualMode
    ? (individualStudent?.subjectTeachers ?? []).filter((a) => a.teacherId === session?.id).map((a) => a.subject.trim())
    : [
        ...(activeBatch?.teacherAssignments ?? []).filter((a) => a.teacherId === session?.id).map((a) => a.subject.trim()),
        ...(activeBatch?.teacherId === session?.id ? [db.teachers.find((t) => t.id === session?.id)?.subject.trim() ?? ""] : []),
      ]).filter(Boolean)));
  const defTitle = `Daily Test ${db.tests.filter((t) => t.batchId === (individualMode ? "" : activeBatch?.id)).length + 1}`;
  const canSee = (t: TestRec) => t.batchId ? mine.some((b) => b.id === t.batchId) : (t.studentIds ?? []).some((id) => individualStudents.some((s) => s.id === id));
  const open = db.tests.find((t) => t.id === openId && canSee(t));
  const list = db.tests.filter(canSee).sort((a, b) => b.date.localeCompare(a.date));

  const create = () => {
    const subject = (subj ?? defSubject).trim();
    if (!subject) return show("Please enter the subject.");
    if (!isAdmin && allowedSubjects.length > 0 && !allowedSubjects.includes(subject)) return show("Choose a subject assigned to you.");
    if (total <= 0) return show("Total marks must be greater than zero.");
    if (individualMode && !individualStudent) return show("Choose a student first.");
    const t: TestRec = { id: uid(), batchId: individualMode ? "" : activeBatch!.id, ...(individualMode ? { studentIds: [individualStudent!.id] } : {}), subject, title: (title ?? defTitle).trim() || defTitle, date, total, marks: {} };
    update((d) => ({ ...d, tests: [...d.tests, t] }));
    setOpenId(t.id);
    setTitle(null);
  };

  const setMark = (tid: string, sid: string, m: number | null) =>
    update((d) => ({
      ...d,
      tests: d.tests.map((t) => (t.id === tid ? { ...t, marks: { ...t.marks, [sid]: { m, remark: t.marks[sid]?.remark ?? "" } } } : t)),
    }));
  const setRemark = (tid: string, sid: string, remark: string) =>
    update((d) => ({
      ...d,
      tests: d.tests.map((t) => (t.id === tid ? { ...t, marks: { ...t.marks, [sid]: { m: t.marks[sid]?.m ?? null, remark: remark.trim() } } } : t)),
    }));
  const del = (id: string) => {
    if (!confirm("Delete this test and all its marks?")) return;
    update((d) => ({ ...d, tests: d.tests.filter((t) => t.id !== id) }));
    if (openId === id) setOpenId(null);
  };

  const avgOf = (t: TestRec) => {
    const b = db.batches.find((x) => x.id === t.batchId);
    const ps = (b?.studentIds ?? t.studentIds ?? []).filter((s) => t.marks[s]?.m != null).map((s) => ((t.marks[s].m as number) / t.total) * 100);
    return ps.length ? Math.round(ps.reduce((x, y) => x + y, 0) / ps.length) : null;
  };

  return (
    <>
      <PageHeader title="Tests & marks" sub={isAdmin ? "View class test progress. Teachers enter marks and remarks." : "Create a test, enter marks and leave each student a quick remark."} />

      {isAdmin && <Card className="mb-5 border-brand-200 bg-brand-50 p-4 text-sm text-brand-700">Test entry is assigned to teachers. You can review the saved marks and remarks here.</Card>}
      {!isAdmin && (
      <Card className="mb-6 p-5">
        <h2 className="mb-4 font-bold text-ink">New test</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <Field label="Batch">
            <select className={inputCls} value={individualMode ? "individual" : (batch?.id ?? "")} onChange={(e) => { setPicked(e.target.value); setSubj(null); setTitle(null); }}>
              {mine.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              {individualStudents.length > 0 && <option value="individual">Individual student</option>}
            </select>
          </Field>
          {individualMode && <Field label="Student"><select className={inputCls} value={individualStudent?.id ?? ""} onChange={(e) => { setIndividualStudentId(e.target.value); setSubj(null); }}>{individualStudents.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>}
          <Field label="Subject">{!isAdmin && allowedSubjects.length > 0 ? <select className={inputCls} value={subj ?? defSubject} onChange={(e) => setSubj(e.target.value)}>{allowedSubjects.map((s) => <option key={s} value={s}>{s}</option>)}</select> : <input className={inputCls} value={subj ?? defSubject} onChange={(e) => setSubj(e.target.value)} />}</Field>
          <Field label="Test title"><input className={inputCls} value={title ?? defTitle} onChange={(e) => setTitle(e.target.value)} /></Field>
          <Field label="Date"><input className={inputCls} type="date" value={date} onChange={(e) => setDate(e.target.value || todayStr())} /></Field>
          <Field label="Total marks"><input className={inputCls} type="number" min={1} value={total} onChange={(e) => setTotal(Number(e.target.value) || 0)} /></Field>
        </div>
        <div className="mt-4"><Btn size="lg" onClick={create}><Plus size={18} /> Create and enter marks</Btn></div>
      </Card>
      )}

      {open && (
        <Card className="mb-6 border-brand-300">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 p-5">
            <div>
              <h2 className="text-lg font-bold text-ink">{open.title} <span className="font-medium text-stone-500">&middot; {open.subject}</span></h2>
              <div className="text-sm text-stone-500">{prettyDate(open.date)} &middot; Total {open.total} marks</div>
            </div>
            <Btn variant="sage" onClick={() => { setOpenId(null); if (!isAdmin) show("Marks saved"); }}>{isAdmin ? "Close review" : "Done · marks saved"}</Btn>
          </div>
          <datalist id="remarks">{REMARKS.map((r) => <option key={r} value={r} />)}</datalist>
          <div className="grid gap-3 p-5 lg:grid-cols-2">
            {(db.batches.find((b) => b.id === open.batchId)?.studentIds ?? open.studentIds ?? []).map((sid) => {
              const s = db.students.find((x) => x.id === sid);
              if (!s) return null;
              const mk = open.marks[sid] ?? { m: null, remark: "" };
              const p = mk.m == null ? null : Math.round((mk.m / open.total) * 100);
              return (
                <div key={sid + String(mk.m) + mk.remark} className="rounded-2xl border border-stone-200 bg-cream/50 p-4">
                  <div className="mb-3 flex items-center gap-3">
                    <Avatar name={s.name} size={36} />
                    <div className="min-w-0 flex-1 truncate font-bold text-ink">{s.name}</div>
                    <Badge tone={pctTone(p)}>{p == null ? "-" : `${p}%`}</Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      inputMode="numeric"
                      min={0}
                      max={open.total}
                      defaultValue={mk.m ?? ""}
                      placeholder="Marks"
                      aria-label={`Marks for ${s.name}`}
                      className={`${inputCls} w-24 text-center text-base font-bold`}
                      disabled={isAdmin}
                      onBlur={(e) => {
                        const v = e.target.value.trim();
                        if (v === "") return setMark(open.id, sid, null);
                        const n = Number(v);
                        if (isNaN(n) || n < 0 || n > open.total) {
                          show(`Marks must be between 0 and ${open.total}`);
                          e.target.value = mk.m == null ? "" : String(mk.m);
                          return;
                        }
                        setMark(open.id, sid, n);
                      }}
                    />
                    <span className="text-sm text-stone-500">/ {open.total}</span>
                    <input
                      list="remarks"
                      defaultValue={mk.remark}
                      placeholder="Remark (optional)"
                      aria-label={`Remark for ${s.name}`}
                      className={`${inputCls} min-w-0 flex-1`}
                      disabled={isAdmin}
                      onBlur={(e) => { if (e.target.value.trim() !== mk.remark) setRemark(open.id, sid, e.target.value); }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      <h2 className="mb-3 text-lg font-bold text-ink">Recent tests</h2>
      {list.length === 0 ? (
        <Card><Empty icon={ClipboardList} title="No tests yet">Create your first test above.</Empty></Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {list.slice(0, 12).map((t) => {
            const b = db.batches.find((x) => x.id === t.batchId);
            const avg = avgOf(t);
            return (
              <Card key={t.id} className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-bold text-ink">{t.title}</div>
                    <div className="text-sm text-stone-500">{prettyDate(t.date)} &middot; {b?.name ?? db.students.find((s) => (t.studentIds ?? []).includes(s.id))?.name}</div>
                  </div>
                  <Badge tone="sky">{t.subject}</Badge>
                </div>
                <div className="mt-3 flex items-center justify-between text-sm">
                  <span className="text-stone-600">Class average</span>
                  <Badge tone={pctTone(avg)}>{avg == null ? "-" : `${avg}%`}</Badge>
                </div>
                <div className="mt-4 flex gap-2">
                  <Btn variant="soft" size="sm" onClick={() => { setOpenId(t.id); window.scrollTo({ top: 0, behavior: "smooth" }); }}>{isAdmin ? "View marks" : "Open / edit marks"}</Btn>
                  {!isAdmin && <Btn variant="ghost" size="sm" className="text-red-600" onClick={() => del(t.id)}>Delete</Btn>}
                </div>
              </Card>
            );
          })}
        </div>
      )}
      {toast}
    </>
  );
}

export default function TestsPage() {
  return (
    <PlanGate feature="tests">
      <Suspense fallback={<div className="p-4 text-stone-500">Loading...</div>}>
        <TestsInner />
      </Suspense>
    </PlanGate>
  );
}
