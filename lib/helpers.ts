import { AcademyDB, Batch, Status, Student, monthStr, todayStr } from "./types";

// ---------- dates ----------
export const addDays = (d: string, n: number) => {
  const x = new Date(d + "T00:00:00Z");
  x.setUTCDate(x.getUTCDate() + n);
  return x.toISOString().slice(0, 10);
};
export const mEnd = (m: string) => {
  const [y, mo] = m.split("-").map(Number);
  return `${m}-${String(new Date(y, mo, 0).getDate()).padStart(2, "0")}`;
};
export const prettyDate = (d: string) => {
  const [y, m, day] = d.split("-").map(Number);
  const names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${day} ${names[m - 1]} ${y}`;
};

// ---------- phone / messaging links ----------
export function normalizePhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("92")) return digits;
  if (digits.startsWith("0")) return "92" + digits.slice(1);
  return digits;
}
export const isRealPhone = (p: string) => p.replace(/\D/g, "").length >= 11;
export const waLink = (phone: string, msg?: string) =>
  `https://wa.me/${normalizePhone(phone)}${msg ? `?text=${encodeURIComponent(msg)}` : ""}`;
export const telLink = (phone: string) => `tel:+${normalizePhone(phone)}`;
export const smsLink = (phone: string, msg?: string) =>
  `sms:+${normalizePhone(phone)}${msg ? `?body=${encodeURIComponent(msg)}` : ""}`;

export const rs = (n: number) => `Rs. ${n.toLocaleString("en-US")}`;
export const batchTeacherIds = (batch: Batch) => Array.from(new Set([batch.teacherId, ...(batch.teacherAssignments ?? []).map((x) => x.teacherId).filter(Boolean)]));

export const feeMessage = (studentName: string, due: number) =>
  `Assalam-o-Alaikum, this is a gentle reminder that ${studentName}'s monthly fee of ${rs(due)} is pending. Kindly submit it at your earliest convenience. Thank you.`;
export const absentMessage = (studentName: string) =>
  `Assalam-o-Alaikum, ${studentName} was absent from class today. Please let us know the reason. Thank you.`;

// ---------- fees ----------
export function paidFor(db: AcademyDB, studentId: string, batchId: string, month: string): number {
  return db.payments
    .filter((p) => p.studentId === studentId && p.batchId === batchId && p.month === month)
    .reduce((a, p) => a + p.amount, 0);
}
export function admissionPaidFor(db: AcademyDB, studentId: string): number {
  return db.payments.filter((p) => p.studentId === studentId && p.feeType === "admission").reduce((a, p) => a + p.amount, 0);
}
export interface Enrollment {
  batch: Batch;
  student: Student;
  fee: number;
  paid: number;
  due: number;
}
export function enrollments(db: AcademyDB, month: string): Enrollment[] {
  const out: Enrollment[] = [];
  for (const batch of db.batches) {
    for (const sid of batch.studentIds) {
      const student = db.students.find((s) => s.id === sid);
      if (!student) continue;
      const paid = paidFor(db, sid, batch.id, month);
      const fee = batch.studentFees?.[sid] ?? batch.monthlyFee;
      out.push({ batch, student, fee, paid, due: Math.max(0, fee - paid) });
    }
  }
  return out;
}

// ---------- attendance / tests ----------
export interface AttSummary {
  Present: number;
  Absent: number;
  Late: number;
  Leave: number;
  total: number;
  pct: number | null;
}
export function attSummary(db: AcademyDB, sid: string, from: string, to: string, bid?: string): AttSummary {
  const a = { Present: 0, Absent: 0, Late: 0, Leave: 0 } as Record<Status, number>;
  for (const r of db.attendance) {
    if (r.studentId === sid && r.date >= from && r.date <= to && (!bid || r.batchId === bid)) a[r.status]++;
  }
  const total = a.Present + a.Absent + a.Late;
  return { ...a, total, pct: total ? Math.round(((a.Present + a.Late) / total) * 100) : null };
}

export interface TestRow {
  date: string;
  subject: string;
  title: string;
  batchId: string;
  m: number;
  total: number;
  pct: number;
  remark: string;
}
export function studentTests(db: AcademyDB, sid: string, from: string, to: string): TestRow[] {
  const rows: TestRow[] = [];
  for (const t of db.tests) {
    const mk = t.marks[sid];
    if (t.date >= from && t.date <= to && mk && mk.m != null) {
      rows.push({
        date: t.date,
        subject: t.subject,
        title: t.title,
        batchId: t.batchId,
        m: mk.m,
        total: t.total,
        pct: Math.round((mk.m / t.total) * 100),
        remark: mk.remark || "",
      });
    }
  }
  return rows.sort((a, b) => a.date.localeCompare(b.date));
}
export interface SubStat {
  n: number;
  sum: number;
  hi: number;
  lo: number;
  avg: number;
}
export function subjectStats(ts: TestRow[]): Record<string, SubStat> {
  const o: Record<string, SubStat> = {};
  for (const t of ts) {
    const x = (o[t.subject] = o[t.subject] || { n: 0, sum: 0, hi: 0, lo: 100, avg: 0 });
    x.n++;
    x.sum += t.pct;
    x.hi = Math.max(x.hi, t.pct);
    x.lo = Math.min(x.lo, t.pct);
  }
  for (const k of Object.keys(o)) o[k].avg = Math.round(o[k].sum / o[k].n);
  return o;
}

// ---------- flagged students ----------
export interface FlagInfo {
  student: Student;
  reasons: string[];
}
export function getFlags(db: AcademyDB): FlagInfo[] {
  const today = todayStr();
  const out: FlagInfo[] = [];
  for (const s of db.students) {
    if (!s.active) continue;
    const reasons: string[] = [];
    const ts = studentTests(db, s.id, "0000-01-01", "9999-12-31");
    const bySub: Record<string, TestRow[]> = {};
    ts.forEach((t) => (bySub[t.subject] = bySub[t.subject] || []).push(t));
    for (const sub of Object.keys(bySub)) {
      const l = bySub[sub].slice(-3);
      if (l.length === 3) {
        if (l.every((x) => x.pct < 40)) {
          reasons.push(`${sub}: last 3 tests all below 40% (${l.map((x) => x.pct + "%").join(", ")})`);
        } else if (l[0].pct > l[1].pct && l[1].pct > l[2].pct && l[0].pct - l[2].pct >= 15) {
          reasons.push(`${sub}: marks falling steadily (${l.map((x) => x.pct + "%").join(" > ")})`);
        }
      }
    }
    const a = attSummary(db, s.id, addDays(today, -30), today);
    if (a.total >= 4 && a.pct !== null && a.pct < 75) {
      reasons.push(`Low attendance: ${a.pct}% (${a.Absent} absences in the last 30 days)`);
    }
    for (const b of db.batches.filter((x) => x.studentIds.includes(s.id))) {
      const recs = db.attendance
        .filter((r) => r.batchId === b.id && r.studentId === s.id)
        .sort((x, y) => x.date.localeCompare(y.date))
        .slice(-3);
      if (recs.length === 3 && recs.every((r) => r.status === "Absent")) {
        reasons.push(`${b.name}: absent 3 classes in a row`);
      }
    }
    if (reasons.length) out.push({ student: s, reasons });
  }
  return out.sort((a, b) => b.reasons.length - a.reasons.length);
}
export const flagMessage = (f: FlagInfo) =>
  `Assalam-o-Alaikum, we have noticed some concerns about ${f.student.name}: ${f.reasons.join("; ")}. Please get in touch with the academy so we can help. Thank you.`;

// ---------- report text (shown on screen and written to PDF) ----------
const nameOf = (db: AcademyDB, id: string) => db.students.find((s) => s.id === id)?.name ?? "Unknown";

export function studentReportLines(
  db: AcademyDB,
  academyName: string,
  sid: string,
  from: string,
  to: string,
  label: string
): string[] {
  const s = db.students.find((x) => x.id === sid);
  if (!s) return [];
  const L: string[] = [];
  L.push(`## ${academyName} - ${label} Student Report`);
  L.push(`Student: ${s.name}   |   Parent: ${s.parentName}`);
  L.push(`Period: ${prettyDate(from)} to ${prettyDate(to)}`);
  L.push("");
  const a = attSummary(db, sid, from, to);
  L.push("## Attendance");
  L.push(`Present ${a.Present} | Absent ${a.Absent} | Late ${a.Late} | Leave ${a.Leave} | Attendance ${a.pct == null ? "-" : a.pct + "%"}`);
  L.push("");
  const ts = studentTests(db, sid, from, to);
  const st = subjectStats(ts);
  L.push("## Subject-wise marks");
  if (!ts.length) L.push("No tests were held in this period.");
  for (const k of Object.keys(st)) {
    L.push(`${k}: ${st[k].n} test(s) | Average ${st[k].avg}% | Highest ${st[k].hi}% | Lowest ${st[k].lo}%`);
  }
  L.push("");
  L.push("## Daily tests and teacher remarks");
  if (!ts.length) L.push("-");
  for (const t of ts) {
    L.push(`${t.date}  ${t.subject} - ${t.title}: ${t.m}/${t.total} (${t.pct}%)${t.remark ? "  Remark: " + t.remark : ""}`);
  }
  L.push("");
  L.push("## Fee status");
  const month = monthStr(from);
  const admissionDue = Math.max(0, (s.admissionFee ?? 0) - admissionPaidFor(db, sid));
  if (s.admissionFee) L.push(`Admission fee: ${admissionDue ? "Pending " + rs(admissionDue) : "Paid"}`);
  for (const b of db.batches.filter((x) => x.studentIds.includes(sid))) {
    const fee = b.studentFees?.[sid] ?? b.monthlyFee;
    const due = Math.max(0, fee - paidFor(db, sid, b.id, month));
    L.push(`${b.name}: ${due ? "Pending " + rs(due) : "Paid"}`);
  }
  const f = getFlags(db).find((x) => x.student.id === sid);
  if (f) {
    L.push("");
    L.push("## Alerts");
    f.reasons.forEach((r) => L.push("- " + r));
  }
  return L;
}

export function weeklyReportLines(db: AcademyDB, batch: Batch, from: string, to: string): string[] {
  const teacher = db.teachers.find((t) => t.id === batch.teacherId)?.name ?? "-";
  const L: string[] = [
    `## Weekly Subject-wise Report - ${batch.name}`,
    `Teacher: ${teacher}   |   Period: ${prettyDate(from)} to ${prettyDate(to)}`,
    "",
  ];
  const tests = db.tests.filter((t) => t.batchId === batch.id && t.date >= from && t.date <= to);
  L.push("## Subject-wise summary");
  const subs = Array.from(new Set(tests.map((t) => t.subject)));
  if (!subs.length) L.push("No tests were held this week.");
  for (const sub of subs) {
    const ts = tests.filter((t) => t.subject === sub);
    const ps: number[] = [];
    for (const t of ts) {
      for (const sid of batch.studentIds) {
        const m = t.marks[sid];
        if (m && m.m != null) ps.push(Math.round((m.m / t.total) * 100));
      }
    }
    if (ps.length) {
      L.push(
        `${sub}: ${ts.length} test(s) | Class average ${Math.round(ps.reduce((x, y) => x + y, 0) / ps.length)}% | Highest ${Math.max(...ps)}% | Lowest ${Math.min(...ps)}%`
      );
    }
  }
  L.push("");
  L.push("## Student-wise");
  for (const sid of batch.studentIds) {
    const ts = studentTests(db, sid, from, to).filter((t) => t.batchId === batch.id);
    const st = subjectStats(ts);
    const a = attSummary(db, sid, from, to, batch.id);
    const marks = Object.keys(st).map((k) => `${k} ${st[k].avg}%`).join(", ") || "no test";
    L.push(`${nameOf(db, sid)}: ${marks} | Attendance ${a.pct == null ? "-" : a.pct + "%"} (${a.Absent} absent)`);
    ts.filter((t) => t.remark).forEach((t) => L.push(`     Remark (${t.date}): ${t.remark}`));
  }
  return L;
}
