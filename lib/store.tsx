"use client";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { PLATFORM_LOGIN } from "./config";
import { Plan, effectivePlanId, getPlan } from "./plans";
import { seedAcademyDB, seedPlatform } from "./seed";
import { Academy, AcademyDB, EMPTY_DB, Platform, Session, newAcademyDB, todayStr, uid } from "./types";

const KEY = "zahaed_platform_v2";
const SKEY = "zahaed_session_v2";
const emptyPlatform: Platform = { academies: [], data: {}, planPayments: [] };

export interface RegisterInput {
  academyName: string;
  city: string;
  phone: string;
  ownerName: string;
  email: string;
  password: string;
}

interface Ctx {
  ready: boolean;
  platform: Platform;
  session: Session | null;
  academy: Academy | null;
  plan: Plan;
  db: AcademyDB;
  login: (email: string, password: string) => string | null;
  logout: () => void;
  registerAcademy: (input: RegisterInput) => string | null;
  update: (fn: (db: AcademyDB) => AcademyDB) => void;
  updatePlatform: (fn: (p: Platform) => Platform) => void;
  loadSample: () => void;
  resetAll: () => void;
}

const StoreContext = createContext<Ctx | null>(null);

function emailTaken(p: Platform, email: string): boolean {
  const e = email.trim().toLowerCase();
  if (e === PLATFORM_LOGIN.email) return true;
  for (const a of p.academies) {
    if (a.owner.email.toLowerCase() === e) return true;
    const d = p.data[a.id];
    if (d && d.teachers.some((t) => t.email.toLowerCase() === e)) return true;
  }
  return false;
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [platform, setPlatform] = useState<Platform>(emptyPlatform);
  const [session, setSession] = useState<Session | null>(null);

  useEffect(() => {
    let p: Platform | null = null;
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) p = JSON.parse(raw) as Platform;
      const s = localStorage.getItem(SKEY);
      if (s) setSession(JSON.parse(s) as Session);
    } catch {
      /* storage blocked or corrupted */
    }
    if (!p) {
      p = seedPlatform();
      try {
        localStorage.setItem(KEY, JSON.stringify(p));
      } catch {
        /* ignore */
      }
    }
    setPlatform(p);
    setReady(true);
  }, []);

  const persist = (next: Platform) => {
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* storage full or blocked */
    }
  };
  const saveSession = (s: Session | null) => {
    setSession(s);
    try {
      if (s) localStorage.setItem(SKEY, JSON.stringify(s));
      else localStorage.removeItem(SKEY);
    } catch {
      /* ignore */
    }
  };

  const updatePlatform = useCallback((fn: (p: Platform) => Platform) => {
    setPlatform((prev) => {
      const next = fn(prev);
      persist(next);
      return next;
    });
  }, []);

  const academyId = session?.academyId;
  const update = useCallback(
    (fn: (db: AcademyDB) => AcademyDB) => {
      if (!academyId) return;
      updatePlatform((p) => ({ ...p, data: { ...p.data, [academyId]: fn(p.data[academyId] ?? newAcademyDB()) } }));
    },
    [academyId, updatePlatform]
  );

  const login = useCallback(
    (email: string, password: string): string | null => {
      const e = email.trim().toLowerCase();
      if (e === PLATFORM_LOGIN.email && password === PLATFORM_LOGIN.password) {
        saveSession({ role: "platform", id: "platform", name: "ZahaEd Admin" });
        return null;
      }
      for (const a of platform.academies) {
        if (a.owner.email.toLowerCase() === e && a.owner.password === password) {
          if (a.status === "suspended") return "This academy account is suspended. Please contact ZahaEd support.";
          saveSession({ role: "admin", id: a.id, name: a.owner.name, academyId: a.id });
          return null;
        }
        const t = platform.data[a.id]?.teachers.find((x) => x.email.toLowerCase() === e && x.password === password);
        if (t) {
          if (a.status === "suspended") return "This academy account is suspended. Please contact ZahaEd support.";
          if (!t.active) return "This teacher account has been deactivated.";
          saveSession({ role: "teacher", id: t.id, name: t.name, academyId: a.id });
          return null;
        }
      }
      return "Incorrect email or password.";
    },
    [platform]
  );

  const logout = useCallback(() => saveSession(null), []);

  const registerAcademy = useCallback(
    (input: RegisterInput): string | null => {
      if (emailTaken(platform, input.email)) return "An account with this email already exists.";
      const id = uid();
      const academy: Academy = {
        id,
        name: input.academyName.trim(),
        city: input.city.trim(),
        phone: input.phone.trim(),
        owner: { name: input.ownerName.trim(), email: input.email.trim(), password: input.password },
        plan: "free",
        planExpires: null,
        status: "active",
        createdAt: todayStr(),
      };
      updatePlatform((p) => ({ ...p, academies: [...p.academies, academy], data: { ...p.data, [id]: newAcademyDB() } }));
      saveSession({ role: "admin", id, name: academy.owner.name, academyId: id });
      return null;
    },
    [platform, updatePlatform]
  );

  const loadSample = useCallback(() => update(() => seedAcademyDB()), [update]);

  const resetAll = useCallback(() => {
    const fresh = seedPlatform();
    setPlatform(fresh);
    persist(fresh);
    saveSession(null);
  }, []);

  const academy = academyId ? platform.academies.find((a) => a.id === academyId) ?? null : null;
  const plan = getPlan(effectivePlanId(academy));
  const db = (academyId && platform.data[academyId]) || EMPTY_DB;

  return (
    <StoreContext.Provider
      value={{ ready, platform, session, academy, plan, db, login, logout, registerAcademy, update, updatePlatform, loadSample, resetAll }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const c = useContext(StoreContext);
  if (!c) throw new Error("useStore must be used inside StoreProvider");
  return c;
}
