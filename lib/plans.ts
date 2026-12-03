import { Academy, PlanId, todayStr } from "./types";

export interface Plan {
  id: PlanId;
  name: string;
  price: number; // PKR per month
  maxStudents: number;
  maxTeachers: number;
  tagline: string;
  features: string[];
  soon: string[];
  tests: boolean;
  reports: boolean;
  flagged: boolean;
}

export const PLANS: Plan[] = [
  {
    id: "free",
    name: "Free",
    price: 0,
    maxStudents: 40,
    maxTeachers: 2,
    tagline: "Everything to run daily operations.",
    features: [
      "Up to 40 students and 2 teachers",
      "Classes and batches",
      "Student and teacher attendance",
      "Fee ledger (manual payments)",
      "WhatsApp, call and SMS buttons",
    ],
    soon: [],
    tests: true,
    reports: true,
    flagged: true,
  },
  {
    id: "standard",
    name: "Standard",
    price: 2500,
    maxStudents: 150,
    maxTeachers: 999,
    tagline: "Track progress and keep parents informed.",
    features: [
      "Everything in Free",
      "Up to 150 students, unlimited teachers",
      "Daily tests, marks and teacher remarks",
      "Weekly subject-wise and monthly student reports",
      "Share reports as PDF on WhatsApp",
      "Flagged students (falling marks, low attendance)",
    ],
    soon: [],
    tests: true,
    reports: true,
    flagged: true,
  },
  {
    id: "premium",
    name: "Premium",
    price: 6000,
    maxStudents: 500,
    maxTeachers: 999,
    tagline: "Automation for busy, growing academies.",
    features: ["Everything in Standard", "Up to 500 students", "Priority support"],
    soon: [
      "Automatic WhatsApp fee reminders",
      "Automatic monthly report to parents",
      "Instant 'fee received' message",
      "Same-day absence alerts",
    ],
    tests: true,
    reports: true,
    flagged: true,
  },
];

export const getPlan = (id: PlanId): Plan => PLANS.find((p) => p.id === id) ?? PLANS[0];

/** A paid plan that has expired falls back to Free. */
export function effectivePlanId(a: Academy | null | undefined): PlanId {
  if (!a) return "free";
  if (a.plan === "free") return "free";
  if (!a.planExpires || a.planExpires < todayStr()) return "free";
  return a.plan;
}

export const DISCOUNTS: Record<number, number> = { 1: 0, 3: 0.05, 6: 0.1, 12: 0.2 };
export const priceFor = (p: Plan, months: number) =>
  Math.round(p.price * months * (1 - (DISCOUNTS[months] ?? 0)));
