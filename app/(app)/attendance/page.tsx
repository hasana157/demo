"use client";
import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CalendarCheck, CheckCircle2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { Status, todayStr } from "@/lib/types";
import { batchTeacherIds, prettyDate } from "@/lib/helpers";
import { Avatar, Badge, Btn, Card, Empty, Modal, PageHeader, Progress, inputCls, useToast } from "@/components/ui";

const STATUSES: Status[] = ["Present", "Absent", "Late", "Leave"];
const ON: Record<Status, string> = {
  Present: "bg-sage-600 text-white",
  Absent: "bg-red-500 text-white",
  Late: "bg-peach-500 text-ink",
  Leave: "bg-sky-600 text-white",
};

function StatusButtons({ value, onPick, name }: { value?: Status; onPick: (s: Status) => void; name: string }) {
  return (
    <div className="grid grid-cols-4 gap-2" role="group" aria-label={`Attendance for ${name}`}>
      {STATUSES.map((s) => (
        <button
          key={s}
          type="button"
          aria-pressed={value === s}
          onClick={() => onPick(s)}
          className={`h-12 rounded-xl text-sm font-semibold transition ${value === s ? ON[s] : "bg-stone-100 text-stone-600 hover:bg-stone-200"}`}
        >
          {s}
        </button>
      ))}
    </div>
  );
}

function AttendanceInner() {
  const { db, update, session } = useStore();
  const params = useSearchParams();
  const isAdmin = session?.role === "admin";
  const { toast, show } = useToast();

  const myBatches = useMemo(
    () => (isAdmin ? db.batches : db.batches.filter((b) => batchTeacherIds(b).includes(session?.id ?? ""))),
    [db.batches, isAdmin, session?.id]
  );

  const [tab, setTab] = useState<"mark" | "history" | "teachers">("mark");
  const [pickedBatch, setPickedBatch] = useState(params.get("batch") ?? "");
  const [date, setDate] = useState(todayStr());
  const [confirming, setConfirming] = useState(false);

  const batch = myBatches.find((b) => b.id === pickedBatch) ?? myBatches[0];
  const batchId = batch?.id ?? "";

  const rec = (sid: string) => db.attendance.find((a) => a.date === date && a.batchId === batchId && a.studentId === sid);
  const marked = batch ? batch.studentIds.filter((sid) => rec(sid)).length : 0;
  const total = batch?.studentIds.length ?? 0;
  const unmarked = total - marked;

  const mark = (studentId: string, status: Status) =>
    update((d) => ({
      ...d,
      attendance: [
        ...d.attendance.filter((a) => !(a.date === date && a.batchId === batchId && a.studentId === studentId)),
        { date, batchId, studentId, status },
      ],
    }));

  const markMany = (ids: string[], status: Status) =>
    update((d) => ({
      ...d,
      attendance: [
        ...d.attendance.filter((a) => !(a.date === date && a.batchId === batchId && ids.includes(a.studentId))),
        ...ids.map((studentId) => ({ date, batchId, studentId, status })),
      ],
    }));

  const markTeacher = (teacherId: string, status: Status) =>
    update((d) => ({
      ...d,
      teacherAttendance: [...d.teacherAttendance.filter((a) => !(a.date === date && a.teacherId === teacherId)), { date, teacherId, status }],
    }));

  const history = useMemo(() => {
    const byDate = new Map<string, Record<Status, number>>();
    for (const r of db.attendance.filter((a) => a.batchId === batchId)) {
      const cur = byDate.get(r.date) ?? { Present: 0, Absent: 0, Late: 0, Leave: 0 };
      cur[r.status]++;
      byDate.set(r.date, cur);
    }
    return Array.from(byDate.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [db.attendance, batchId]);

  const counts = (Object.fromEntries(STATUSES.map((s) => [s, 0])) as Record<Status, number>);
  batch?.studentIds.forEach((sid) => {
    const r = rec(sid);
    if (r) counts[r.status]++;
  });

  const tabs = [
    { id: "mark" as const, label: "Mark attendance" },
    { id: "history" as const, label: "History" },
    ...(isAdmin ? [{ id: "teachers" as const, label: "Teachers" }] : []),
  ];

  const finish = () => {
    setConfirming(false);
    show(`Attendance saved for ${batch?.name ?? "this batch"}`);
  };

  return (
    <>
      <PageHeader title="Attendance" sub={isAdmin ? "Student and teacher attendance." : "Tap a status for each student. It saves automatically."} />

      <div className="mb-4 flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`h-11 rounded-xl px-4 text-sm font-semibold ${tab === t.id ? "bg-brand-600 text-white" : "border border-stone-300 bg-white text-stone-600"}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="mb-5 flex flex-wrap gap-3">
        {tab !== "teachers" && myBatches.length > 0 && (
          <select className={`${inputCls} sm:max-w-xs`} value={batchId} onChange={(e) => setPickedBatch(e.target.value)} aria-label="Batch">
            {myBatches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        )}
        {tab !== "history" && <input type="date" className={`${inputCls} sm:max-w-[12rem]`} value={date} onChange={(e) => setDate(e.target.value || todayStr())} aria-label="Date" />}
      </div>

      {tab === "mark" && (
        !batch ? (
          <Card>
            <Empty icon={CalendarCheck} title="No batch available">
              {isAdmin ? "Create a batch and enrol students first." : "Batches assigned to you will appear here."}
            </Empty>
          </Card>
        ) : total === 0 ? (
          <Card><Empty icon={CalendarCheck} title="No students in this batch">Ask the academy owner to enrol students.</Empty></Card>
        ) : (
          <>
            <Card className="mb-4 p-4">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold text-ink">{marked} of {total} marked</span>
                <Btn variant="soft" size="sm" onClick={() => markMany(batch.studentIds, "Present")}>Mark all present</Btn>
              </div>
              <div className="mt-3"><Progress value={marked} max={total} /></div>
            </Card>
            <div className="space-y-3">
              {batch.studentIds.map((sid) => {
                const s = db.students.find((x) => x.id === sid);
                if (!s) return null;
                const r = rec(sid);
                return (
                  <Card key={sid} className={`p-4 ${r ? "" : "border-peach-200"}`}>
                    <div className="mb-3 flex items-center gap-3">
                      <Avatar name={s.name} size={40} />
                      <div className="min-w-0 flex-1 truncate text-base font-bold text-ink">{s.name}</div>
                      {!r && <Badge tone="peach">Not marked</Badge>}
                    </div>
                    <StatusButtons value={r?.status} onPick={(st) => mark(sid, st)} name={s.name} />
                  </Card>
                );
              })}
            </div>
            <div className="sticky bottom-20 z-20 mt-5 md:bottom-4">
              <Btn size="lg" className="w-full shadow-lg" onClick={() => setConfirming(true)}>
                <CheckCircle2 size={20} /> Finish attendance
              </Btn>
            </div>
          </>
        )
      )}

      {tab === "history" && (
        <Card>
          {history.length === 0 ? (
            <Empty icon={CalendarCheck} title="No attendance yet">Records appear here once attendance is marked.</Empty>
          ) : (
            <ul className="divide-y divide-stone-100">
              {history.map(([d, c]) => (
                <li key={d} className="flex flex-wrap items-center justify-between gap-2 p-4 text-sm">
                  <span className="font-semibold text-ink">{prettyDate(d)}</span>
                  <span className="flex flex-wrap gap-1.5">
                    <Badge tone="sage">Present {c.Present}</Badge>
                    <Badge tone="red">Absent {c.Absent}</Badge>
                    <Badge tone="peach">Late {c.Late}</Badge>
                    <Badge tone="sky">Leave {c.Leave}</Badge>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}

      {tab === "teachers" && isAdmin && (
        <div className="space-y-3">
          {db.teachers.filter((t) => t.active).length === 0 && <Card><Empty icon={CalendarCheck} title="No active teachers" /></Card>}
          {db.teachers.filter((t) => t.active).map((t) => {
            const r = db.teacherAttendance.find((a) => a.date === date && a.teacherId === t.id);
            return (
              <Card key={t.id} className="p-4">
                <div className="mb-3 flex items-center gap-3">
                  <Avatar name={t.name} size={40} />
                  <div>
                    <div className="font-bold text-ink">{t.name}</div>
                    <div className="text-xs text-stone-500">{t.subject}</div>
                  </div>
                </div>
                <StatusButtons value={r?.status} onPick={(st) => markTeacher(t.id, st)} name={t.name} />
              </Card>
            );
          })}
        </div>
      )}

      {confirming && batch && (
        <Modal title="Finish attendance?" onClose={() => setConfirming(false)}>
          <p className="text-sm text-stone-600">
            {batch.name} &middot; {prettyDate(date)}
          </p>
          <div className="mt-4 grid grid-cols-4 gap-2 text-center">
            {STATUSES.map((s) => (
              <div key={s} className="rounded-xl bg-cream py-3">
                <div className="text-xl font-bold text-ink">{counts[s]}</div>
                <div className="text-xs text-stone-500">{s}</div>
              </div>
            ))}
          </div>
          {unmarked > 0 ? (
            <div className="mt-4 rounded-xl bg-peach-50 p-3 text-sm text-peach-700">
              {unmarked} student{unmarked > 1 ? "s are" : " is"} not marked yet.
            </div>
          ) : (
            <p className="mt-4 text-sm text-stone-500">Everyone is marked. Changes are saved automatically.</p>
          )}
          <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-end">
            <Btn variant="ghost" onClick={() => setConfirming(false)}>Go back</Btn>
            {unmarked > 0 && (
              <Btn
                variant="soft"
                onClick={() => {
                  markMany(batch.studentIds.filter((sid) => !rec(sid)), "Present");
                  finish();
                }}
              >
                Mark the rest present and finish
              </Btn>
            )}
            {unmarked === 0 && <Btn onClick={finish}>Confirm</Btn>}
          </div>
        </Modal>
      )}
      {toast}
    </>
  );
}

export default function AttendancePage() {
  return (
    <Suspense fallback={<div className="p-4 text-stone-500">Loading...</div>}>
      <AttendanceInner />
    </Suspense>
  );
}
