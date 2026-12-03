"use client";
import { useState } from "react";
import { Mail, Phone, Plus, Users } from "lucide-react";
import { useStore } from "@/lib/store";
import { Teacher, uid } from "@/lib/types";
import { Avatar, Badge, Btn, Card, Empty, Field, Modal, PageHeader, inputCls } from "@/components/ui";
import CommButtons from "@/components/CommButtons";

const blank = (): Teacher => ({ id: uid(), name: "", phone: "", email: "", password: "", subject: "", active: true, monthlySalary: 0 });

export default function TeachersPage() {
  const { db, update, session, platform } = useStore();
  const [editing, setEditing] = useState<Teacher | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [error, setError] = useState("");

  if (session?.role !== "admin") return null;

  const openNew = () => {
    setEditing({ ...blank(), password: "teacher123" });
    setIsNew(true);
    setError("");
  };

  const save = () => {
    if (!editing) return;
    if (!editing.name.trim() || !editing.email.trim() || editing.password.length < 6) {
      setError("Name, email and a password of at least 6 characters are required.");
      return;
    }
    const e = editing.email.trim().toLowerCase();
    const taken =
      platform.academies.some((a) => a.owner.email.toLowerCase() === e) ||
      platform.academies.some((a) => (platform.data[a.id]?.teachers ?? []).some((t) => t.id !== editing.id && t.email.toLowerCase() === e));
    if (taken) {
      setError("This email is already used by another account.");
      return;
    }
    update((d) => ({
      ...d,
      teachers: isNew ? [...d.teachers, editing] : d.teachers.map((t) => (t.id === editing.id ? editing : t)),
    }));
    setEditing(null);
  };

  return (
    <>
      <PageHeader
        title="Teachers"
        sub={`${db.teachers.length} teacher${db.teachers.length === 1 ? "" : "s"}. Each teacher logs in and sees only their own batches.`}
        action={<Btn onClick={openNew}><Plus size={18} /> Add teacher</Btn>}
      />
      {db.teachers.length === 0 ? (
        <Card><Empty icon={Users} title="No teachers yet">Add your first teacher so you can assign them to a batch.</Empty></Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {db.teachers.map((t) => {
            const bs = db.batches.filter((b) => b.teacherId === t.id || (b.teacherAssignments ?? []).some((a) => a.teacherId === t.id));
            return (
              <Card key={t.id} className="p-5">
                <div className="flex items-start gap-3">
                  <Avatar name={t.name} size={48} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-bold text-ink">{t.name}</h2>
                      <Badge tone={t.active ? "sage" : "stone"}>{t.active ? "Active" : "Inactive"}</Badge>
                    </div>
                    <div className="text-sm text-stone-500">{t.subject || "No subject set"}</div>
                  </div>
                </div>
                <div className="mt-4 space-y-1.5 text-sm text-stone-600">
                  <div className="flex items-center gap-2"><Phone size={14} /> {t.phone || "-"}</div>
                  <div className="flex items-center gap-2"><Mail size={14} /> {t.email}</div>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {bs.length === 0 ? <span className="text-xs text-stone-400">No batches assigned</span> : bs.map((b) => <Badge key={b.id} tone="lavender">{b.name}</Badge>)}
                </div>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                  {t.phone ? <CommButtons phone={t.phone} only={["wa", "call"]} /> : <span />}
                  <div className="flex gap-2">
                    <Btn variant="ghost" size="sm" onClick={() => { setEditing({ ...t }); setIsNew(false); setError(""); }}>Edit</Btn>
                    <Btn variant="ghost" size="sm" onClick={() => update((d) => ({ ...d, teachers: d.teachers.map((x) => (x.id === t.id ? { ...x, active: !x.active } : x)) }))}>
                      {t.active ? "Deactivate" : "Activate"}
                    </Btn>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {editing && (
        <Modal title={isNew ? "Add teacher" : "Edit teacher"} onClose={() => setEditing(null)}>
          <div className="max-h-[75dvh] space-y-4 overflow-y-auto pr-1">
            <Field label="Full name"><input className={inputCls} value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} placeholder="e.g. Ali Sir" /></Field>
            <Field label="Subject"><input className={inputCls} value={editing.subject} onChange={(e) => setEditing({ ...editing, subject: e.target.value })} placeholder="e.g. Physics" /></Field>
            <Field label="Monthly salary (Rs.)" hint="Used to prefill the monthly payroll checklist. Optional."><input className={inputCls} type="number" min={0} value={editing.monthlySalary ?? 0} onChange={(e) => setEditing({ ...editing, monthlySalary: Number(e.target.value) || 0 })} /></Field>
            <Field label="Phone"><input className={inputCls} type="tel" value={editing.phone} onChange={(e) => setEditing({ ...editing, phone: e.target.value })} placeholder="03XX XXXXXXX" /></Field>
            <Field label="Login email"><input className={inputCls} type="email" value={editing.email} onChange={(e) => setEditing({ ...editing, email: e.target.value })} /></Field>
            <Field label="Login password" hint="Share this with the teacher. At least 6 characters.">
              <input className={inputCls} value={editing.password} onChange={(e) => setEditing({ ...editing, password: e.target.value })} />
            </Field>
            {error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
            <div className="flex justify-end gap-2">
              <Btn variant="ghost" onClick={() => setEditing(null)}>Cancel</Btn>
              <Btn onClick={save}>Save teacher</Btn>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
