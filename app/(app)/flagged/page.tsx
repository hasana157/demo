"use client";
import Link from "next/link";
import { CheckCircle2, FileText, TriangleAlert } from "lucide-react";
import { useStore } from "@/lib/store";
import { flagMessage, getFlags } from "@/lib/helpers";
import PlanGate from "@/components/PlanGate";
import CommButtons from "@/components/CommButtons";
import { Avatar, Badge, Btn, Card, Empty, PageHeader } from "@/components/ui";

function FlaggedInner() {
  const { db, session } = useStore();
  if (session?.role !== "admin") return null;
  const flags = getFlags(db);

  return (
    <>
      <PageHeader title="Flagged students" sub="Students who may need attention. Contact parents early." />
      <Card className="mb-5 bg-brand-50 p-4 text-sm text-stone-600">
        <b className="text-ink">A student is flagged when:</b> the last 3 tests in a subject are all below 40%, marks fall steadily across 3 tests (15+ points), attendance drops below 75% in the last 30 days, or they miss 3 classes in a row.
      </Card>
      {flags.length === 0 ? (
        <Card><Empty icon={CheckCircle2} title="No flagged students">Everyone is on track right now.</Empty></Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {flags.map((f) => (
            <Card key={f.student.id} className="border-peach-200 p-5">
              <div className="flex items-center gap-3">
                <Avatar name={f.student.name} size={46} />
                <div className="min-w-0 flex-1">
                  <Link href={`/students/${f.student.id}`} className="block truncate text-lg font-bold text-ink hover:underline">{f.student.name}</Link>
                  <div className="truncate text-sm text-stone-500">{f.student.parentName} &middot; {f.student.parentPhone}</div>
                </div>
                <Badge tone={f.reasons.length > 1 ? "red" : "peach"}>{f.reasons.length} alert{f.reasons.length > 1 ? "s" : ""}</Badge>
              </div>
              <ul className="mt-4 space-y-2">
                {f.reasons.map((r) => (
                  <li key={r} className="flex gap-2 text-sm text-stone-700">
                    <TriangleAlert size={16} className="mt-0.5 shrink-0 text-peach-600" /> {r}
                  </li>
                ))}
              </ul>
              <div className="mt-4 space-y-3">
                <CommButtons phone={f.student.parentPhone} message={flagMessage(f)} only={["wa", "call", "sms"]} />
                <Link href={`/reports?tab=monthly&student=${f.student.id}`}>
                  <Btn variant="soft" size="sm"><FileText size={14} /> Open monthly report</Btn>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}

export default function FlaggedPage() {
  return (
    <PlanGate feature="flagged">
      <FlaggedInner />
    </PlanGate>
  );
}
