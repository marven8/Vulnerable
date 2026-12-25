import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { Platform } from "react-native";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "./supabase";
import { DemoProvider,useDemo } from "./demo/context";

const DEMO_KEY = "vulnerable.demo.session.v1";
function readDemo() { try { return Platform.OS === "web" && typeof window !== "undefined" && window.localStorage.getItem(DEMO_KEY) === "1"; } catch { return false; } }
function writeDemo(active: boolean) { try { if (Platform.OS === "web" && typeof window !== "undefined") { if (active) window.localStorage.setItem(DEMO_KEY, "1"); else window.localStorage.removeItem(DEMO_KEY); } } catch { /* Temporary session remains usable. */ } }

type AuthState = {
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
  demoActive: false,
  enterDemo: () => undefined,
  exitDemo: () => undefined,
  session: null,
  user: null,
  loading: true,
  recoveryMode: false,
  setRecoveryMode: () => undefined
});

export function AuthProvider({children}:{children:React.ReactNode}) {
  return <DemoProvider><AuthProviderInner>{children}</AuthProviderInner></DemoProvider>;
}
function AuthProviderInner({ children }: { children: React.ReactNode }) {
  const {dispatch}=useDemo();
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
    () => ({ demoActive: !supabase && demoActive, enterDemo: () => { if (!supabase) { if (!demoActive) dispatch({kind:"reset"}); writeDemo(true); setDemoActive(true); } }, exitDemo: () => { writeDemo(false); setDemoActive(false); dispatch({kind:"reset"}); }, session, user: session?.user ?? null, loading, recoveryMode, setRecoveryMode }),
    [session, loading, recoveryMode, demoActive, dispatch]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
