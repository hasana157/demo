"use client";
import Link from "next/link";
import { Lock } from "lucide-react";
import { useStore } from "@/lib/store";
import { Btn, Card } from "./ui";

const NAMES = { tests: "Tests & marks", reports: "Reports", flagged: "Flagged students" } as const;

/** Shows children only if the academy's current plan includes the feature. */
export default function PlanGate({ feature, children }: { feature: keyof typeof NAMES; children: React.ReactNode }) {
  const { plan, session } = useStore();
  if (plan[feature]) return <>{children}</>;
  return (
    <Card className="mx-auto max-w-lg p-8 text-center">
      <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-peach-100 text-peach-700">
        <Lock size={24} />
      </span>
      <h2 className="text-xl font-bold text-ink">{NAMES[feature]} is a Standard plan feature</h2>
      <p className="mt-2 text-sm text-stone-500">
        Your academy is on the <b>{plan.name}</b> plan.{" "}
        {session?.role === "admin"
          ? "Upgrade to unlock daily tests, reports and flagged-student alerts."
          : "Ask your academy owner to upgrade the plan."}
      </p>
      {session?.role === "admin" && (
        <Link href="/billing" className="mt-5 inline-block">
          <Btn size="lg">See plans</Btn>
        </Link>
      )}
    </Card>
  );
}
