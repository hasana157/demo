"use client";
import { useState } from "react";
import { BookOpen, Plus } from "lucide-react";
import { useStore } from "@/lib/store";
import { Course, uid } from "@/lib/types";
import { Badge, Btn, Card, Empty, Field, Modal, PageHeader, inputCls } from "@/components/ui";

export default function ClassesPage() {
  const { db, update, session } = useStore();
  const [editing, setEditing] = useState<Course | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [error, setError] = useState("");

  if (session?.role !== "admin") return null;

  const save = () => {
    if (!editing) return;
    if (!editing.name.trim()) return setError("Please enter a class name.");
    update((d) => ({
      ...d,
      courses: isNew ? [...d.courses, editing] : d.courses.map((c) => (c.id === editing.id ? editing : c)),
    }));
    setEditing(null);
  };

  const remove = (c: Course) => {
    if (db.batches.some((b) => b.courseId === c.id)) {
      alert("This class still has batches. Delete or move those batches first.");
      return;
    }
    if (confirm(`Delete "${c.name}"?`)) update((d) => ({ ...d, courses: d.courses.filter((x) => x.id !== c.id) }));
  };

  return (
    <>
      <PageHeader
        title="Classes"
        sub="Courses and the subjects they cover."
        action={<Btn onClick={() => { setEditing({ id: uid(), name: "", subjects: "" }); setIsNew(true); setError(""); }}><Plus size={18} /> Add class</Btn>}
      />
      {db.courses.length === 0 ? (
        <Card><Empty icon={BookOpen} title="No classes yet">Create a class like &quot;FSc Pre-Engineering&quot;, then add batches to it.</Empty></Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {db.courses.map((c) => (
            <Card key={c.id} className="p-5">
              <h2 className="text-lg font-bold text-ink">{c.name}</h2>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {c.subjects ? c.subjects.split(",").map((s) => <Badge key={s} tone="sky">{s.trim()}</Badge>) : <span className="text-xs text-stone-400">No subjects listed</span>}
              </div>
              <div className="mt-3 text-sm text-stone-500">{db.batches.filter((b) => b.courseId === c.id).length} batch(es)</div>
              <div className="mt-4 flex gap-2">
                <Btn variant="ghost" size="sm" onClick={() => { setEditing({ ...c }); setIsNew(false); setError(""); }}>Edit</Btn>
                <Btn variant="ghost" size="sm" className="text-red-600" onClick={() => remove(c)}>Delete</Btn>
              </div>
            </Card>
          ))}
        </div>
      )}

      {editing && (
        <Modal title={isNew ? "Add class" : "Edit class"} onClose={() => setEditing(null)}>
          <div className="space-y-4">
            <Field label="Class name"><input className={inputCls} value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} placeholder="e.g. FSc Pre-Engineering" /></Field>
            <Field label="Subjects" hint="Separate with commas."><input className={inputCls} value={editing.subjects} onChange={(e) => setEditing({ ...editing, subjects: e.target.value })} placeholder="Physics, Chemistry, Maths" /></Field>
            {error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
            <div className="flex justify-end gap-2">
              <Btn variant="ghost" onClick={() => setEditing(null)}>Cancel</Btn>
              <Btn onClick={save}>Save class</Btn>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
