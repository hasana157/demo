"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Info } from "lucide-react";
import { useStore } from "@/lib/store";
import { DEMO_ACCOUNTS } from "@/lib/config";
import Logo from "@/components/Logo";
import { Btn, Card, Field, inputCls } from "@/components/ui";

export default function LoginPage() {
  const { ready, session, login } = useStore();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (ready && session) router.replace(session.role === "platform" ? "/owner" : "/dashboard");
  }, [ready, session, router]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const err = login(email, password);
    setError(err);
  };

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 flex justify-center">
          <Link href="/"><Logo size={44} /></Link>
        </div>
        <Card className="p-6 sm:p-7">
          <h1 className="text-2xl font-bold text-ink">Welcome back</h1>
          <p className="mt-1 text-sm text-stone-500">Log in as an academy owner or teacher.</p>
          <form onSubmit={submit} className="mt-5 space-y-4">
            <Field label="Email">
              <input className={inputCls} type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@academy.com" required />
            </Field>
            <Field label="Password">
              <input className={inputCls} type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </Field>
            {error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
            <Btn type="submit" size="lg" className="w-full">Log in</Btn>
          </form>
          <p className="mt-5 text-center text-sm text-stone-500">
            New here? <Link href="/register" className="font-semibold text-brand-700 hover:underline">Register your academy</Link>
          </p>
        </Card>

        <Card className="mt-4 p-5">
          <div className="mb-3 text-sm font-bold text-ink">Demo accounts</div>
          <div className="grid gap-2 sm:grid-cols-2">
            {DEMO_ACCOUNTS.map((d) => (
              <button
                key={d.email}
                type="button"
                onClick={() => {
                  setEmail(d.email);
                  setPassword(d.password);
                  setError(null);
                }}
                className="rounded-xl border border-stone-200 bg-cream px-3 py-2.5 text-left transition hover:border-brand-300 hover:bg-brand-50"
              >
                <div className="text-sm font-semibold text-ink">{d.label}</div>
                <div className="text-xs text-stone-500">{d.hint}</div>
              </button>
            ))}
          </div>
          <p className="mt-3 flex gap-2 text-xs text-stone-500">
            <Info size={14} className="mt-0.5 shrink-0" />
            Prototype: data is stored in this browser only, and logins are not yet secure. Production will use a shared database with real authentication.
          </p>
        </Card>
      </div>
    </main>
  );
}
