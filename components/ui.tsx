"use client";
import React, { useCallback, useEffect, useRef, useState } from "react";
import type { LucideIcon } from "lucide-react";
import { X } from "lucide-react";

export type Tone = "lavender" | "sage" | "peach" | "sky" | "red" | "stone";

const toneBg: Record<Tone, string> = {
  lavender: "bg-brand-100 text-brand-700",
  sage: "bg-sage-100 text-sage-700",
  peach: "bg-peach-100 text-peach-700",
  sky: "bg-sky-100 text-sky-700",
  red: "bg-red-100 text-red-700",
  stone: "bg-stone-100 text-stone-600",
};

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-stone-200/70 bg-white shadow-soft ${className}`}>{children}</div>;
}

type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "soft" | "sage" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
};
export function Btn({ variant = "primary", size = "md", className = "", ...p }: BtnProps) {
  const v = {
    primary: "bg-brand-600 text-white hover:bg-brand-700",
    soft: "bg-brand-50 text-brand-700 hover:bg-brand-100",
    sage: "bg-sage-600 text-white hover:bg-sage-700",
    ghost: "bg-white text-stone-700 border border-stone-300 hover:bg-stone-50",
    danger: "bg-red-600 text-white hover:bg-red-700",
  }[variant];
  const s = { sm: "h-9 px-3 text-xs", md: "h-11 px-4 text-sm", lg: "h-14 px-6 text-base" }[size];
  return (
    <button
      type="button"
      {...p}
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-300 disabled:cursor-not-allowed disabled:opacity-50 ${v} ${s} ${className}`}
    />
  );
}

export const inputCls =
  "h-11 w-full rounded-xl border border-stone-300 bg-white px-3 text-sm text-ink placeholder:text-stone-400 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100";

export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-stone-700">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-stone-500">{hint}</span>}
    </label>
  );
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-5 shadow-xl sm:rounded-3xl sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h3 className="text-lg font-bold text-ink">{title}</h3>
          <button onClick={onClose} className="rounded-lg p-2 text-stone-500 hover:bg-stone-100" aria-label="Close">
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Badge({ tone = "stone", children }: { tone?: Tone; children: React.ReactNode }) {
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${toneBg[tone]}`}>{children}</span>;
}

export function PageHeader({ title, sub, action }: { title: string; sub?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">{title}</h1>
        {sub && <p className="mt-1 text-sm text-stone-500">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export function Stat({
  label,
  value,
  hint,
  icon: Icon,
  tone = "lavender",
}: {
  label: string;
  value: React.ReactNode;
  hint?: string;
  icon?: LucideIcon;
  tone?: Tone;
}) {
  return (
    <Card className="p-4 sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <div className="text-sm font-medium text-stone-500">{label}</div>
        {Icon && (
          <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${toneBg[tone]}`}>
            <Icon size={18} />
          </span>
        )}
      </div>
      <div className="mt-3 text-2xl font-bold tracking-tight text-ink sm:text-3xl">{value}</div>
      {hint && <div className="mt-0.5 text-xs text-stone-500">{hint}</div>}
    </Card>
  );
}

export function Empty({ icon: Icon, title, children }: { icon?: LucideIcon; title?: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-10 text-center">
      {Icon && (
        <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
          <Icon size={22} />
        </span>
      )}
      {title && <div className="font-semibold text-ink">{title}</div>}
      {children && <div className="mt-1 max-w-sm text-sm text-stone-500">{children}</div>}
    </div>
  );
}

const avatarTones = ["bg-brand-100 text-brand-700", "bg-sage-100 text-sage-700", "bg-peach-100 text-peach-700", "bg-sky-100 text-sky-700"];
export function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
  const idx = name.split("").reduce((a, c) => a + c.charCodeAt(0), 0) % avatarTones.length;
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-bold ${avatarTones[idx]}`}
      style={{ width: size, height: size, fontSize: size * 0.38 }}
      aria-hidden
    >
      {initials || "?"}
    </span>
  );
}

export function Progress({ value, max, tone = "sage" }: { value: number; max: number; tone?: "sage" | "lavender" }) {
  const pct = max ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div className="h-2.5 w-full overflow-hidden rounded-full bg-stone-100" role="progressbar" aria-valuenow={value} aria-valuemax={max}>
      <div className={`h-full rounded-full transition-all ${tone === "sage" ? "bg-sage-500" : "bg-brand-500"}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function useToast() {
  const [msg, setMsg] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const show = useCallback((m: string) => {
    setMsg(m);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setMsg(null), 2600);
  }, []);
  const node = msg ? (
    <div
      role="status"
      className="fixed bottom-24 left-1/2 z-[60] -translate-x-1/2 rounded-full bg-ink px-5 py-3 text-sm font-medium text-white shadow-lg md:bottom-8"
    >
      {msg}
    </div>
  ) : null;
  return { toast: node, show };
}
