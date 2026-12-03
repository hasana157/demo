"use client";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useStore } from "@/lib/store";
import { getPlan } from "@/lib/plans";
import { PlanId } from "@/lib/types";
import Logo from "@/components/Logo";
import { Btn, Card, Field, inputCls } from "@/components/ui";

function RegisterForm() {
  const { registerAcademy } = useStore();
  const router = useRouter();
  const params = useSearchParams();
  const wanted = (params.get("plan") as PlanId | null) ?? "free";
  const plan = getPlan(wanted);

  const [f, setF] = useState({ academyName: "", city: "", phone: "", ownerName: "", email: "", password: "" });
  const [error, setError] = useState("");
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (f.password.length < 6) return setError("Password must be at least 6 characters.");
    if (f.phone.replace(/\D/g, "").length < 10) return setError("Please enter a valid phone number.");
    const err = registerAcademy(f);
    if (err) return setError(err);
    router.replace(plan.price > 0 ? `/billing?plan=${plan.id}` : "/dashboard");
  };

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-lg">
        <div className="mb-6 flex justify-center">
          <Link href="/"><Logo size={44} /></Link>
        </div>
        <Card className="p-6 sm:p-7">
          <h1 className="text-2xl font-bold text-ink">Register your academy</h1>
          <p className="mt-1 text-sm text-stone-500">
            {plan.price > 0
              ? `You will start on the Free plan and choose ${plan.name} (Rs. ${plan.price.toLocaleString("en-US")}/month) right after.`
              : "Create your account. The Free plan needs no payment."}
          </p>
          <form onSubmit={submit} className="mt-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Academy name"><input className={inputCls} value={f.academyName} onChange={set("academyName")} placeholder="e.g. Al-Noor Academy" required /></Field>
              <Field label="City"><input className={inputCls} value={f.city} onChange={set("city")} placeholder="e.g. Lahore" required /></Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Your name"><input className={inputCls} value={f.ownerName} onChange={set("ownerName")} required /></Field>
              <Field label="Phone / WhatsApp"><input className={inputCls} type="tel" value={f.phone} onChange={set("phone")} placeholder="03XX XXXXXXX" required /></Field>
            </div>
            <Field label="Email (used to log in)"><input className={inputCls} type="email" value={f.email} onChange={set("email")} required /></Field>
            <Field label="Password" hint="At least 6 characters."><input className={inputCls} type="password" autoComplete="new-password" value={f.password} onChange={set("password")} required /></Field>
            {error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
            <Btn type="submit" size="lg" className="w-full">Create academy</Btn>
          </form>
          <p className="mt-5 text-center text-sm text-stone-500">
            Already registered? <Link href="/login" className="font-semibold text-brand-700 hover:underline">Log in</Link>
          </p>
        </Card>
      </div>
    </main>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-stone-500">Loading...</div>}>
      <RegisterForm />
    </Suspense>
  );
}
