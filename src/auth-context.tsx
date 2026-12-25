import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { Platform } from "react-native";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "./supabase";

const DEMO_KEY = "vulnerable.demo.session.v1";
function readDemo() { try { return Platform.OS === "web" && typeof window !== "undefined" && window.localStorage.getItem(DEMO_KEY) === "1"; } catch { return false; } }
function writeDemo(active: boolean) { try { if (Platform.OS === "web" && typeof window !== "undefined") { if (active) window.localStorage.setItem(DEMO_KEY, "1"); else window.localStorage.removeItem(DEMO_KEY); } } catch { /* Temporary session remains usable. */ } }

export type DemoPost = { id: number; body: string; topic: string | null; label: string; audience: string; allowed: string[]; responses: string[] };
type AuthState = {
  demoPosts: DemoPost[];
  addDemoPost: (body: string, topic: string | null, label: string, audience: string, allowed: string[]) => void;
  addDemoResponse: (id: number, body: string) => void;
  demoActive: boolean;
  enterDemo: () => void;
  exitDemo: () => void;
  session: Session | null;
  user: User | null;
  loading: boolean;
  recoveryMode: boolean;
  setRecoveryMode: (active: boolean) => void;
};

const AuthContext = createContext<AuthState>({
  demoPosts: [], addDemoPost: () => undefined, addDemoResponse: () => undefined,
  demoActive: false,
  enterDemo: () => undefined,
  exitDemo: () => undefined,
  session: null,
  user: null,
  loading: true,
  recoveryMode: false,
  setRecoveryMode: () => undefined
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [demoPosts, setDemoPosts] = useState<DemoPost[]>([]);
  const [demoActive, setDemoActive] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [recoveryMode, setRecoveryMode] = useState(false);

  useEffect(() => {
    if (!supabase) {
      setDemoActive(readDemo());
      setLoading(false);
      return;
    }
    let active = true;
    let authEventObserved = false;
    const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!active) return;
      // The event stream is authoritative once it has emitted. A slower
      // initial getSession() response must not overwrite a newer auth event.
      authEventObserved = true;
      if (event === "SIGNED_IN" || event === "SIGNED_OUT") setRecoveryMode(false);
      setSession(nextSession);
      setLoading(false);
    });
    void supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (!authEventObserved) setSession(error ? null : data.session);
      setLoading(false);
    }).catch(() => {
      if (active) {
        if (!authEventObserved) setSession(null);
        setLoading(false);
      }
    });
    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const value = useMemo(
    () => ({ demoPosts, addDemoPost: (body: string, topic: string | null, label: string, audience: string, allowed: string[]) => { if (!supabase && demoActive && body.trim()) setDemoPosts(prev => [{id: (prev[0]?.id ?? 0)+1, body: body.trim(), topic, label, audience, allowed, responses: []}, ...prev]); }, addDemoResponse: (id: number, body: string) => { if (!supabase && demoActive && body.trim()) setDemoPosts(prev => prev.map(p => p.id === id && p.allowed.length > 0 ? {...p, responses:[...p.responses,body.trim()]} : p)); }, demoActive: !supabase && demoActive, enterDemo: () => { if (!supabase) { writeDemo(true); setDemoActive(true); } }, exitDemo: () => { writeDemo(false); setDemoActive(false); setDemoPosts([]); }, session, user: session?.user ?? null, loading, recoveryMode, setRecoveryMode }),
    [session, loading, recoveryMode, demoActive, demoPosts]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
