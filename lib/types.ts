export type Status = "Present" | "Absent" | "Late" | "Leave";
export type PlanId = "free" | "standard" | "premium";

export interface Teacher {
  id: string;
  name: string;
  phone: string;
  email: string;
  password: string;
  subject: string;
  active: boolean;
  monthlySalary?: number;
}
export interface Student {
  id: string;
  name: string;
  parentName: string;
  parentPhone: string;
  active: boolean;
  subjectTeachers?: { subject: string; teacherId: string }[];
  admissionFee?: number;
  admittedAt?: string;
  leftAt?: string;
}
export interface Course {
  id: string;
  name: string;
  subjects: string;
}
export interface Batch {
  id: string;
  name: string;
  courseId: string;
  teacherId: string;
  teacherAssignments?: { subject: string; teacherId: string }[];
  timing: string;
  monthlyFee: number;
  studentIds: string[];
  studentFees?: Record<string, number>;
}
export interface AttRec {
  date: string;
  batchId: string;
  studentId: string;
  status: Status;
}
export interface TeacherAtt {
  date: string;
  teacherId: string;
  status: Status;
}
/** A fee payment received from a student */
export interface Payment {
  id: string;
  studentId: string;
  batchId: string;
  month: string; // YYYY-MM
  amount: number;
  date: string;
  note: string;
  feeType?: "tuition" | "admission";
}
export interface Expense {
  id: string;
  month: string;
  title: string;
  category: "teacher-pay" | "rent" | "electricity" | "water" | "supplies" | "other";
  amount: number;
  paid: boolean;
  date: string;
  teacherId?: string;
}
export interface TestMark {
  m: number | null;
  remark: string;
}
export interface TestRec {
  id: string;
  batchId: string;
  studentIds?: string[];
  subject: string;
  title: string;
  date: string;
  total: number;
  marks: Record<string, TestMark>;
}

/** Everything that belongs to ONE academy */
export interface AcademyDB {
  teachers: Teacher[];
  students: Student[];
  courses: Course[];
  batches: Batch[];
  attendance: AttRec[];
  teacherAttendance: TeacherAtt[];
  tests: TestRec[];
  payments: Payment[];
  expenses: Expense[];
}
export type DB = AcademyDB;

export interface Academy {
  id: string;
  name: string;
  city: string;
  phone: string;
  owner: { name: string; email: string; password: string };
  plan: PlanId;
  planExpires: string | null;
  status: "active" | "suspended";
  createdAt: string;
  logo?: string;
}
export type PayMethod = "jazzcash" | "easypaisa";
/** A subscription payment from an academy to ZahaEd */
export interface PlanPayment {
  id: string;
  academyId: string;
  plan: PlanId;
  months: number;
  amount: number;
  method: PayMethod;
  senderNumber: string;
  txnId: string;
  status: "pending" | "approved" | "rejected";
  date: string;
}
export interface Platform {
  academies: Academy[];
  data: Record<string, AcademyDB>;
  planPayments: PlanPayment[];
}
export interface Session {
  role: "platform" | "admin" | "teacher";
  id: string;
  name: string;
  academyId?: string;
}

export const uid = () => Math.random().toString(36).slice(2, 10);

export const todayStr = () => {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
};
export const monthStr = (date = todayStr()) => date.slice(0, 7);

export const newAcademyDB = (): AcademyDB => ({
  teachers: [],
  students: [],
  courses: [],
  batches: [],
  attendance: [],
  teacherAttendance: [],
  tests: [],
  payments: [],
  expenses: [],
});
export const EMPTY_DB: AcademyDB = newAcademyDB();
