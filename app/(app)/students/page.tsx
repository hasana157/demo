"use client";
import { useState } from "react";
import Link from "next/link";
import { GraduationCap, Phone, Plus, Search } from "lucide-react";
import { useStore } from "@/lib/store";
import { Student, todayStr, uid } from "@/lib/types";
import { Avatar, Badge, Btn, Card, Empty, Field, Modal, PageHeader, inputCls } from "@/components/ui";

const blank = (): Student => ({ id: uid(), name: "", parentName: "", parentPhone: "", active: true });

export default function StudentsPage() {
  const { db, update, session } = useStore();
  const [q, setQ] = useState("");
  const [batchFilter, setBatchFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<"active" | "inactive" | "all">("active");
  const [editing, setEditing] = useState<Student | null>(null);
  const [enrolled, setEnrolled] = useState<string[]>([]);
  const [isNew, setIsNew] = useState(false);
  const [error, setError] = useState("");

  if (session?.role !== "admin") return null;

  const query = q.trim().toLowerCase();
  const list = db.students
    .filter((s) => !query || [s.name, s.parentName, s.parentPhone].some((value) => value.toLowerCase().includes(query)))
    .filter((s) => statusFilter === "all" || (statusFilter === "active" ? s.active : !s.active))
    .filter((s) => batchFilter === "all" || db.batches.some((b) => b.id === batchFilter && b.studentIds.includes(s.id)))
    .sort((a, b) => a.name.localeCompare(b.name));
  const activeCount = db.students.filter((s) => s.active).length;

  const openEdit = (s: Student, nw: boolean) => {
    setEditing({ ...s });
    setIsNew(nw);
    setError("");
    setEnrolled(db.batches.filter((b) => b.studentIds.includes(s.id)).map((b) => b.id));
  };

  const save = () => {
    if (!editing) return;
    if (!editing.name.trim() || editing.parentPhone.replace(/\D/g, "").length < 10) {
      setError("Student name and a valid parent phone number are required.");
      return;
    }
    const previous = db.students.find((s) => s.id === editing.id);
    const savedStudent: Student = {
      ...editing,
      admissionFee: Math.max(0, Number(editing.admissionFee) || 0),
      admittedAt: isNew ? todayStr() : previous?.admittedAt,
      leftAt: editing.active ? undefined : previous?.active ? todayStr() : previous?.leftAt,
    };
    update((d) => ({
      ...d,
      students: isNew ? [...d.students, savedStudent] : d.students.map((s) => (s.id === savedStudent.id ? savedStudent : s)),
      batches: d.batches.map((b) => {
        const has = b.studentIds.includes(editing.id);
        const want = enrolled.includes(b.id);
        if (want && !has) return { ...b, studentIds: [...b.studentIds, editing.id] };
        if (!want && has) return { ...b, studentIds: b.studentIds.filter((x) => x !== editing.id) };
        return b;
      }),
    }));
    setEditing(null);
  };

  return (
    <>
      <PageHeader
        title="Students"
        sub={`${activeCount} active students. Add a student individually or enroll them in one or more batches.`}
        action={<Btn onClick={() => openEdit(blank(), true)}><Plus size={18} /> Add student</Btn>}
      />
      <div className="mb-5 grid gap-2 sm:grid-cols-[minmax(0,1fr)_14rem_10rem]">
        <div className="relative">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
          <input className={`${inputCls} pl-9`} placeholder="Name, parent or phone number" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search by student name, parent name or phone number" />
        </div>
        <select className={inputCls} value={batchFilter} onChange={(e) => setBatchFilter(e.target.value)} aria-label="Filter by batch">
          <option value="all">All batches</option>{db.batches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
        <select className={inputCls} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)} aria-label="Filter by student status">
          <option value="active">Active students</option><option value="inactive">Inactive students</option><option value="all">All statuses</option>
        </select>
      </div>
      <p className="-mt-3 mb-4 text-xs text-stone-500">Showing {list.length} of {db.students.length} students</p>

      {list.length === 0 ? (
        <Card><Empty icon={GraduationCap} title={db.students.length ? "No students match these filters" : "No students yet"}>{db.students.length ? "Change your search or filters to see more students." : "Add your first student and enrol them in a batch."}</Empty></Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((s) => {
            const bs = db.batches.filter((b) => b.studentIds.includes(s.id));
            return (
              <Card key={s.id} className="flex flex-col p-5">
                <div className="flex items-center gap-3">
                  <Avatar name={s.name} size={46} />
                  <div className="min-w-0">
                    <Link href={`/students/${s.id}`} className="block truncate text-lg font-bold text-ink hover:underline">{s.name}</Link>
                    <div className="truncate text-sm text-stone-500">{s.parentName || "Parent not set"}</div>
                  </div>
                  {!s.active && <Badge tone="stone">Inactive</Badge>}
                </div>
                <div className="mt-3 flex items-center gap-2 text-sm text-stone-600"><Phone size={14} /> {s.parentPhone}</div>
                <div className="mt-3 flex flex-1 flex-wrap content-start gap-1.5">
                  {bs.length === 0 ? <span className="text-xs text-stone-400">Not in any batch</span> : bs.map((b) => <Badge key={b.id} tone="lavender">{b.name}</Badge>)}
                  {(s.subjectTeachers ?? []).filter((a) => a.subject.trim()).map((a, i) => <Badge key={`${a.teacherId}-${i}`} tone="sky">{a.subject} · {db.teachers.find((t) => t.id === a.teacherId)?.name ?? "Choose teacher"}</Badge>)}
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2">
                  <Link href={`/students/${s.id}`}><Btn variant="soft" size="sm" className="w-full">Open profile</Btn></Link>
                  <Btn variant="ghost" size="sm" onClick={() => openEdit(s, false)}>Edit</Btn>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {editing && (
        <Modal title={isNew ? "Add student" : "Edit student"} onClose={() => setEditing(null)}>
          <div className="max-h-[75dvh] space-y-4 overflow-y-auto pr-1">
            <Field label="Student name"><input className={inputCls} value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} placeholder="e.g. Ahmed Khan" /></Field>
            <Field label="Parent name"><input className={inputCls} value={editing.parentName} onChange={(e) => setEditing({ ...editing, parentName: e.target.value })} /></Field>
            <Field label="Parent phone / WhatsApp" hint="Used for fee reminders and reports."><input className={inputCls} type="tel" value={editing.parentPhone} onChange={(e) => setEditing({ ...editing, parentPhone: e.target.value })} placeholder="03XX XXXXXXX" /></Field>
            <Field label="One-time admission fee (Rs.)" hint="Optional. Record payment later from Fees."><input className={inputCls} type="number" min={0} value={editing.admissionFee ?? 0} onChange={(e) => setEditing({ ...editing, admissionFee: Number(e.target.value) || 0 })} /></Field>
              <div>
              <span className="mb-1.5 block text-sm font-medium text-stone-700">Enrollment</span>
              <div className="space-y-1 rounded-xl border border-stone-200 p-2">
                {db.batches.length === 0 && <p className="p-2 text-sm text-stone-500">Create a batch first.</p>}
                {db.batches.map((b) => (
                  <label key={b.id} className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-lg px-2 text-sm hover:bg-stone-50">
                    <input type="checkbox" className="h-4 w-4 accent-brand-600" checked={enrolled.includes(b.id)} onChange={(e) => setEnrolled(e.target.checked ? [...enrolled, b.id] : enrolled.filter((x) => x !== b.id))} />
                    {b.name} <span className="text-stone-400">(Rs. {b.monthlyFee.toLocaleString("en-US")})</span>
                  </label>
                ))}
              </div>
            </div>
            <div>
              <span className="mb-1.5 block text-sm font-medium text-stone-700">Individual subjects and teachers</span>
              <p className="mb-2 text-xs text-stone-500">Use this for one-to-one tuition. The student does not need to be in a batch.</p>
              <div className="space-y-2">
                {(editing.subjectTeachers ?? []).map((assignment, index) => (
                  <div key={index} className="flex gap-2">
                    <input className={inputCls} aria-label="Subject" placeholder="e.g. English" value={assignment.subject} onChange={(e) => setEditing({ ...editing, subjectTeachers: (editing.subjectTeachers ?? []).map((x, i) => i === index ? { ...x, subject: e.target.value } : x) })} />
                    <select className={inputCls} aria-label="Teacher" value={assignment.teacherId} onChange={(e) => setEditing({ ...editing, subjectTeachers: (editing.subjectTeachers ?? []).map((x, i) => i === index ? { ...x, teacherId: e.target.value } : x) })}>
                      <option value="">Choose teacher</option>{db.teachers.filter((t) => t.active).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                    </select>
                    <Btn variant="ghost" onClick={() => setEditing({ ...editing, subjectTeachers: (editing.subjectTeachers ?? []).filter((_, i) => i !== index) })}>×</Btn>
                  </div>
                ))}
                <Btn variant="soft" size="sm" onClick={() => setEditing({ ...editing, subjectTeachers: [...(editing.subjectTeachers ?? []), { subject: "", teacherId: "" }] })}><Plus size={16} /> Add subject teacher</Btn>
              </div>
            </div>
            <label className="flex items-center gap-3 text-sm">
              <input type="checkbox" className="h-4 w-4 accent-brand-600" checked={editing.active} onChange={(e) => setEditing({ ...editing, active: e.target.checked })} /> Active student
            </label>
            {error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
            <div className="flex justify-end gap-2">
              <Btn variant="ghost" onClick={() => setEditing(null)}>Cancel</Btn>
              <Btn onClick={save}>Save student</Btn>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
