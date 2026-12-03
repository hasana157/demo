"use client";
import Link from "next/link";
import { Check, Clock } from "lucide-react";
import { PLANS, Plan } from "@/lib/plans";
import type { PlanId } from "@/lib/types";
import { rs } from "@/lib/helpers";
import { Badge, Btn } from "./ui";

/** Public pages: cards link to /register?plan=... Inside the app: pass `onSelect` to get buttons. */
export default function PricingCards({
  current,
  onSelect,
  ctaLabel = "Get started",
}: {
  current?: PlanId;
  onSelect?: (p: Plan) => void;
  ctaLabel?: string;
}) {
  return (
    <div className="grid gap-5 md:grid-cols-3">
      {PLANS.map((p) => {
        const popular = p.id === "standard";
        const isCurrent = current === p.id;
        return (
          <div
            key={p.id}
            className={`relative flex flex-col rounded-3xl border bg-white p-6 shadow-soft ${popular ? "border-brand-500 ring-2 ring-brand-100" : "border-stone-200"}`}
          >
            {popular && (
              <span className="absolute -top-3 left-6 rounded-full bg-brand-600 px-3 py-1 text-xs font-bold text-white">Most popular</span>
            )}
            <h3 className="text-lg font-bold text-ink">{p.name}</h3>
            <p className="mt-1 text-sm text-stone-500">{p.tagline}</p>
            <div className="mt-4 flex items-baseline gap-1">
              <span className="text-4xl font-extrabold tracking-tight text-ink">{p.price === 0 ? "Free" : rs(p.price)}</span>
              {p.price > 0 && <span className="text-sm text-stone-500">/ month</span>}
            </div>
            <ul className="mt-5 flex-1 space-y-2.5 text-sm text-stone-700">
              {p.features.map((f) => (
                <li key={f} className="flex gap-2">
                  <Check size={16} className="mt-0.5 shrink-0 text-sage-600" /> {f}
                </li>
              ))}
              {p.soon.map((f) => (
                <li key={f} className="flex gap-2 text-stone-500">
                  <Clock size={16} className="mt-0.5 shrink-0 text-peach-600" />
                  <span>
                    {f} <Badge tone="peach">Coming soon</Badge>
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-6">
              {onSelect ? (
                <Btn
                  variant={popular ? "primary" : "soft"}
                  size="lg"
                  className="w-full"
                  disabled={isCurrent || p.price === 0}
                  onClick={() => onSelect(p)}
                >
                  {isCurrent ? "Current plan" : p.price === 0 ? "Included" : `Choose ${p.name}`}
                </Btn>
              ) : (
                <Link href={`/register?plan=${p.id}`}>
                  <Btn variant={popular ? "primary" : "soft"} size="lg" className="w-full">
                    {p.price === 0 ? "Start free" : ctaLabel}
                  </Btn>
                </Link>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
