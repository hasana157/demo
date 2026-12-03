"use client";
import { useState } from "react";
import Link from "next/link";
import { ChevronDown, ChevronUp, Clock, Layers, Plus, User } from "lucide-react";
import { useStore } from "@/lib/store";
import { paidFor, rs } from "@/lib/helpers";
import { Batch, monthStr, uid } from "@/lib/types";
import { Avatar, Badge, Btn, Card, Empty, Field, Modal, PageHeader, inputCls } from "@/components/ui";

export default function BatchesPage() {
  const { db, update, session } = useStore();
  const [editing, setEditing] = useState<Batch | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [addId, setAddId] = useState("");
  const [error, setError] = useState("");
  const month = monthStr();

  if (session?.role !== "admin") return null;

  const blank = (): Batch => ({
    id: uid(),
    name: "",
    courseId: db.courses[0]?.id ?? "",
    teacherId: db.teachers.find((t) => t.active)?.id ?? "",
    teacherAssignments: [],
    timing: "",
    monthlyFee: 3000,
    studentIds: [],
  });

  const save = () => {
    if (!editing) return;
    if (!editing.name.trim() || !editing.courseId || !editing.teacherId) {
      setError("A batch needs a name, a class and a teacher. Create a class and a teacher first if the lists are empty.");
      return;
    }
    const drafts = editing.teacherAssignments ?? [];
    if (drafts.some((a) => (!!a.subject.trim()) !== (!!a.teacherId))) {
      setError("Choose both a subject and a teacher for each extra assignment, or remove the incomplete row.");
      return;
    }
    const batch = { ...editing, teacherAssignments: drafts.filter((a) => a.subject.trim() && a.teacherId && a.teacherId !== editing.teacherId) };
    update((d) => ({
      ...d,
      batches: isNew ? [...d.batches, batch] : d.batches.map((b) => (b.id === editing.id ? batch : b)),
    }));
    setEditing(null);
  };

  const remove = (b: Batch) => {
    if (confirm(`Delete "${b.name}"? Its attendance, test and fee records will also be removed.`)) {
      update((d) => ({
        ...d,
        batches: d.batches.filter((x) => x.id !== b.id),
        attendance: d.attendance.filter((a) => a.batchId !== b.id),
        tests: d.tests.filter((t) => t.batchId !== b.id),
        payments: d.payments.filter((p) => p.batchId !== b.id),
      }));
    }
  };

  const setStudents = (batchId: string, fn: (ids: string[]) => string[]) =>
    update((d) => ({ ...d, batches: d.batches.map((b) => (b.id === batchId ? { ...b, studentIds: fn(b.studentIds) } : b)) }));

  return (
    <>
      <PageHeader
        title="Batches"
        sub="Timings, teachers, fees and enrolled students."
        action={<Btn onClick={() => { setEditing(blank()); setIsNew(true); setError(""); }}><Plus size={18} /> Add batch</Btn>}
      />
      {db.batches.length === 0 ? (
        <Card><Empty icon={Layers} title="No batches yet">A batch is a group of students taught together at a set time by one or more teachers.</Empty></Card>
      ) : (
        <div className="space-y-4">
          {db.batches.map((b) => {
            const teacherIds = Array.from(new Set([b.teacherId, ...(b.teacherAssignments ?? []).map((a) => a.teacherId)]));
            const teacherLabel = [db.teachers.find((t) => t.id === b.teacherId)?.name, ...(b.teacherAssignments ?? []).map((a) => `${a.subject}: ${db.teachers.find((t) => t.id === a.teacherId)?.name ?? "Teacher"}`)].filter(Boolean).join(" · ");
            const course = db.courses.find((c) => c.id === b.courseId);
            const isOpen = open === b.id;
            const candidates = db.students.filter((s) => s.active && !b.studentIds.includes(s.id));
            return (
              <Card key={b.id}>
                <div className="p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-bold text-ink">{b.name}</h2>
                      <div className="text-sm text-stone-500">{course?.name ?? "No class"}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-xl font-extrabold text-ink">{rs(b.monthlyFee)}</div>
                      <div className="text-xs text-stone-500">per month</div>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-stone-600">
                    <span className="flex items-center gap-1.5"><User size={14} /> {teacherLabel || teacherIds.map((id) => db.teachers.find((t) => t.id === id)?.name).filter(Boolean).join(", ") || "No teacher"}</span>
                    <span className="flex items-center gap-1.5"><Clock size={14} /> {b.timing || "No timing"}</span>
                    <span>{b.studentIds.length} students</span>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Btn variant="soft" size="sm" onClick={() => { setOpen(isOpen ? null : b.id); setAddId(""); }}>
                      {isOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />} Students
                    </Btn>
                    <Btn variant="ghost" size="sm" onClick={() => { setEditing({ ...b }); setIsNew(false); setError(""); }}>Edit</Btn>
                    <Btn variant="ghost" size="sm" className="text-red-600" onClick={() => remove(b)}>Delete</Btn>
                  </div>
                </div>
                {isOpen && (
                  <div className="border-t border-stone-100 bg-cream/60 p-5">
                    {b.studentIds.length === 0 && <p className="text-sm text-stone-500">No students enrolled yet.</p>}
                    <div className="grid gap-2 sm:grid-cols-2">
                      {b.studentIds.map((sid) => {
                        const s = db.students.find((x) => x.id === sid);
                        if (!s) return null;
                        const paid = paidFor(db, sid, b.id, month) >= (b.studentFees?.[sid] ?? b.monthlyFee);
                        return (
                          <div key={sid} className="flex flex-wrap items-center gap-3 rounded-xl border border-stone-200 bg-white p-3">
                            <Avatar name={s.name} size={36} />
                            <div className="min-w-0 flex-1">
                              <Link href={`/students/${sid}`} className="block truncate text-sm font-semibold text-ink hover:underline">{s.name}</Link>
                              <Badge tone={paid ? "sage" : "peach"}>{paid ? "Paid" : "Pending"}</Badge>
                            </div>
                            <label className="w-28 text-[10px] font-semibold text-stone-500">Monthly fee
                              <input className={`${inputCls} mt-1 h-10 px-2 text-sm`} type="number" min={0} defaultValue={b.studentFees?.[sid] ?? b.monthlyFee} aria-label={`Monthly fee for ${s.name}`} onBlur={(e) => {
                                const fee = Math.max(0, Number(e.target.value) || 0);
                                update((d) => ({ ...d, batches: d.batches.map((batch) => batch.id === b.id ? { ...batch, studentFees: { ...(batch.studentFees ?? {}), [sid]: fee } } : batch) }));
                              }} />
                            </label>
                            <button className="rounded-lg px-2 py-1 text-xs font-semibold text-red-600 hover:bg-red-50" onClick={() => setStudents(b.id, (ids) => ids.filter((x) => x !== sid))}>Remove</button>
                          </div>
                        );
                      })}
                    </div>
                    <div className="mt-4 flex gap-2">
                      <select className={inputCls} value={addId} onChange={(e) => setAddId(e.target.value)} aria-label="Choose a student to enrol">
                        <option value="">Choose a student to enrol...</option>
                        {candidates.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                      </select>
                      <Btn disabled={!addId} onClick={() => { setStudents(b.id, (ids) => [...ids, addId]); setAddId(""); }}>Enrol</Btn>
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {editing && (
        <Modal title={isNew ? "Add batch" : "Edit batch"} onClose={() => setEditing(null)}>
          <div className="space-y-4">
            <Field label="Batch name"><input className={inputCls} value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} placeholder="e.g. FSc Pre-Engineering - Evening" /></Field>
            <Field label="Class">
              <select className={inputCls} value={editing.courseId} onChange={(e) => setEditing({ ...editing, courseId: e.target.value })}>
                {db.courses.length === 0 && <option value="">No classes yet</option>}
                {db.courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </Field>
            <Field label="Lead teacher">
              <select className={inputCls} value={editing.teacherId} onChange={(e) => setEditing({ ...editing, teacherId: e.target.value })}>
                {db.teachers.length === 0 && <option value="">No teachers yet</option>}
                {db.teachers.filter((t) => t.active || t.id === editing.teacherId).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </Field>
            <div>
              <span className="mb-1.5 block text-sm font-medium text-stone-700">Additional subject teachers <span className="font-normal text-stone-400">(optional)</span></span>
              <p className="mb-2 text-xs text-stone-500">Assign a subject to another teacher in this batch, such as English with Sir Ahsan and Maths with Ma’am Maryam.</p>
              <div className="space-y-2">
                {(editing.teacherAssignments ?? []).map((a, index) => (
                  <div key={index} className="flex flex-col gap-2 rounded-xl bg-cream p-2 sm:flex-row">
                    <input className={inputCls} placeholder="Subject" aria-label="Assigned subject" value={a.subject} onChange={(e) => setEditing({ ...editing, teacherAssignments: (editing.teacherAssignments ?? []).map((x, i) => i === index ? { ...x, subject: e.target.value } : x) })} />
                    <select className={inputCls} aria-label="Subject teacher" value={a.teacherId} onChange={(e) => setEditing({ ...editing, teacherAssignments: (editing.teacherAssignments ?? []).map((x, i) => i === index ? { ...x, teacherId: e.target.value } : x) })}>
                      <option value="">Choose teacher</option>{db.teachers.filter((t) => t.active && t.id !== editing.teacherId).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                    </select>
                    <Btn variant="ghost" onClick={() => setEditing({ ...editing, teacherAssignments: (editing.teacherAssignments ?? []).filter((_, i) => i !== index) })}>Remove</Btn>
                  </div>
                ))}
                <Btn variant="soft" size="sm" onClick={() => setEditing({ ...editing, teacherAssignments: [...(editing.teacherAssignments ?? []), { subject: "", teacherId: "" }] })}><Plus size={16} /> Add subject teacher</Btn>
              </div>
            </div>
            <Field label="Timing"><input className={inputCls} value={editing.timing} onChange={(e) => setEditing({ ...editing, timing: e.target.value })} placeholder="4:00 PM - 6:00 PM" /></Field>
            <Field label="Monthly fee (Rs.)"><input className={inputCls} type="number" min={0} value={editing.monthlyFee} onChange={(e) => setEditing({ ...editing, monthlyFee: Number(e.target.value) || 0 })} /></Field>
            {error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
            <div className="flex justify-end gap-2">
              <Btn variant="ghost" onClick={() => setEditing(null)}>Cancel</Btn>
              <Btn onClick={save}>Save batch</Btn>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
