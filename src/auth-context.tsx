import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "./supabase";
import { DemoProvider,useDemo } from "./demo/context";

type AuthState = {
  demoActive: boolean;
  enterDemo: () => void;
  demoAccountId: string | null;
  exitDemo: () => void;
  session: Session | null;
  user: User | null;
  loading: boolean;
  recoveryMode: boolean;
  setRecoveryMode: (active: boolean) => void;
};

const AuthContext = createContext<AuthState>({
  demoActive: false,
  demoAccountId: null,
  enterDemo: () => undefined,
  exitDemo: () => undefined,
  session: null,
  user: null,
  loading: true,
  recoveryMode: false,
  setRecoveryMode: () => undefined
});

export function AuthProvider({children}:{children:React.ReactNode}) {
  return <DemoProvider enabled={!supabase}><AuthProviderInner>{children}</AuthProviderInner></DemoProvider>;
}
function AuthProviderInner({ children }: { children: React.ReactNode }) {
  const {workspace,ready,open,exit,lastEmail}=useDemo();
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [recoveryMode, setRecoveryMode] = useState(false);

  useEffect(() => {
    if (!supabase) {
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
    () => ({ demoActive: !supabase && !!workspace.active, demoAccountId: !supabase?workspace.active:null, enterDemo: () => { if (!supabase) open(lastEmail,"quick"); }, exitDemo: exit, session, user: session?.user ?? null, loading: loading||(!supabase&&!ready), recoveryMode, setRecoveryMode }),
    [session, loading, recoveryMode, workspace.active, ready, open, exit, lastEmail]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
