import { addDays } from "./helpers";
import {
  Academy,
  AcademyDB,
  AttRec,
  Payment,
  Platform,
  PlanPayment,
  TestRec,
  monthStr,
  newAcademyDB,
  todayStr,
  uid,
} from "./types";

/** Sample academy data: students, batches, tests, fees and attendance history. */
export function seedAcademyDB(): AcademyDB {
  const today = todayStr();
  const month = monthStr();
  const db = newAcademyDB();

  const names = ["Ahmed Khan", "Usman Ali", "Hamza Tariq", "Fatima Noor", "Zainab Iqbal", "Hassan Raza", "Ayesha Malik", "Daniyal Shah"];
  db.students = names.map((name, i) => ({
    id: `s${i + 1}`,
    name,
    parentName: `Parent of ${name.split(" ")[0]}`,
    parentPhone: `030055500${String(i + 1).padStart(2, "0")}`,
    active: true,
    admittedAt: addDays(today, -(i + 1) * 3),
  }));
  db.teachers = [
    { id: "t1", name: "Ali Sir", phone: "03001234567", email: "ali@demo.com", password: "teacher123", subject: "Physics", active: true },
    { id: "t2", name: "Sara Madam", phone: "03111234567", email: "sara@demo.com", password: "teacher123", subject: "Chemistry", active: true },
    { id: "t3", name: "Bilal Sir", phone: "03211234567", email: "bilal@demo.com", password: "teacher123", subject: "Maths", active: true },
  ];
  db.courses = [
    { id: "c1", name: "FSc Pre-Engineering", subjects: "Physics, Chemistry, Maths" },
    { id: "c2", name: "MDCAT Preparation", subjects: "Biology, Chemistry, Physics" },
  ];
  db.batches = [
    { id: "b1", name: "FSc Pre-Engineering - Evening", courseId: "c1", teacherId: "t1", timing: "4:00 PM - 6:00 PM", monthlyFee: 3000, studentIds: ["s1", "s2", "s3", "s4"] },
    { id: "b2", name: "FSc Pre-Engineering - Morning", courseId: "c1", teacherId: "t3", timing: "9:00 AM - 11:00 AM", monthlyFee: 3500, studentIds: ["s5", "s6", "s1"] },
    { id: "b3", name: "MDCAT Weekend", courseId: "c2", teacherId: "t2", timing: "Sat-Sun 10:00 AM - 1:00 PM", monthlyFee: 5000, studentIds: ["s7", "s8", "s4"] },
  ];

  const pay = (id: string, studentId: string, batchId: string, amount: number, note: string): Payment => ({
    id, studentId, batchId, month, amount, date: today, note,
  });
  db.payments = [
    pay("p1", "s1", "b1", 3000, "Cash"),
    pay("p2", "s3", "b1", 3000, "Cash"),
    pay("p3", "s5", "b2", 3500, "Easypaisa"),
    pay("p4", "s7", "b3", 2000, "Partial payment"),
  ];

  // Tests: 5 per batch over the last 3 weeks
  const subject: Record<string, string> = { b1: "Physics", b2: "Maths", b3: "Chemistry" };
  const scores: Record<string, number[]> = {
    s1: [16, 17, 15, 18, 17],
    s2: [9, 7, 6, 5, 4],
    s3: [14, 15, 13, 14, 16],
    s4: [15, 13, 10, 8, 6],
    s5: [12, 13, 14, 15, 17],
    s6: [7, 6, 7, 5, 6],
    s7: [17, 18, 18, 19, 18],
    s8: [11, 12, 10, 13, 12],
  };
  const daysAgo = [21, 14, 7, 3, 1];
  const tests: TestRec[] = [];
  for (const b of db.batches) {
    daysAgo.forEach((d, i) => {
      const t: TestRec = {
        id: uid(),
        batchId: b.id,
        subject: subject[b.id],
        title: `Daily Test ${i + 1}`,
        date: addDays(today, -d),
        total: 20,
        marks: {},
      };
      for (const sid of b.studentIds) {
        const m = scores[sid][i];
        const p = (m / 20) * 100;
        t.marks[sid] = { m, remark: p < 40 ? "Weak - needs extra practice" : p >= 85 ? "Excellent work" : "" };
      }
      tests.push(t);
    });
  }
  db.tests = tests;

  // Attendance: last 9 days
  const att: AttRec[] = [];
  for (let d = 9; d >= 1; d--) {
    for (const b of db.batches) {
      for (const sid of b.studentIds) {
        let status: AttRec["status"] = "Present";
        if (sid === "s2" && b.id === "b1" && d <= 3) status = "Absent";
        if (sid === "s6" && b.id === "b2" && (d === 1 || d === 2 || d === 5)) status = "Absent";
        if (sid === "s8" && (d === 4 || d === 6)) status = "Absent";
        if (sid === "s4" && (d === 2 || d === 4)) status = "Late";
        att.push({ date: addDays(today, -d), batchId: b.id, studentId: sid, status });
      }
    }
  }
  db.attendance = att;
  db.teacherAttendance = [{ date: today, teacherId: "t1", status: "Present" }];
  return db;
}

/** Two demo academies plus one pending plan payment for the platform owner to approve. */
export function seedPlatform(): Platform {
  const today = todayStr();
  const a1: Academy = {
    id: "a1",
    name: "Demo Coaching Academy",
    city: "Lahore",
    phone: "03001112233",
    owner: { name: "Demo Owner", email: "academy@demo.com", password: "demo123" },
    plan: "standard",
    planExpires: addDays(today, 30),
    status: "active",
    createdAt: addDays(today, -40),
  };
  const a2: Academy = {
    id: "a2",
    name: "Iqra Tuition Centre",
    city: "Faisalabad",
    phone: "03211112233",
    owner: { name: "Iqra Owner", email: "iqra@demo.com", password: "demo123" },
    plan: "free",
    planExpires: null,
    status: "active",
    createdAt: addDays(today, -3),
  };
  const pending: PlanPayment = {
    id: "pp1",
    academyId: "a2",
    plan: "standard",
    months: 1,
    amount: 2500,
    method: "easypaisa",
    senderNumber: "03211112233",
    txnId: "EP-DEMO-123456",
    status: "pending",
    date: today,
  };
  return {
    academies: [a1, a2],
    data: { a1: seedAcademyDB(), a2: newAcademyDB() },
    planPayments: [pending],
  };
}
