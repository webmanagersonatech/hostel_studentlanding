import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/router";
import { AUTH_EXPIRED_EVENT, clearToken, hasValidToken, saveToken } from "@/lib/auth";
import { getProfile, type Profile } from "@/lib/api";

type Status = "loading" | "authed" | "anon";

interface PortalValue {
  status: Status;
  profile: Profile | null;
  /** Store the token (localStorage) and load the student. Throws if the profile cannot be loaded. */
  signIn: (token: string) => Promise<void>;
  signOut: () => void;
  /** Use after the profile changed. */
  setProfile: (p: Profile) => void;
  /** Use after the password changed (a new token is issued). */
  replaceToken: (token: string) => void;
}

const PortalContext = createContext<PortalValue | null>(null);

export function PortalProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [status, setStatus] = useState<Status>("loading");
  const [profile, setProfileState] = useState<Profile | null>(null);

  // On first load: if a valid token is in localStorage, load the student with it.
  useEffect(() => {
    let alive = true;
    if (!hasValidToken()) {
      clearToken();
      setStatus("anon");
      return;
    }
    getProfile()
      .then((p) => {
        if (!alive) return;
        setProfileState(p);
        setStatus("authed");
      })
      .catch(() => {
        if (!alive) return;
        clearToken();
        setStatus("anon");
      });
    return () => {
      alive = false;
    };
  }, []);

  // Any 401 from the API (token expired, password reset, account inactive) lands here.
  useEffect(() => {
    const onExpired = () => {
      setProfileState(null);
      setStatus("anon");
      if (router.pathname !== "/") router.replace("/?expired=1");
    };
    window.addEventListener(AUTH_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, onExpired);
  }, [router]);

  const signIn = useCallback(async (token: string) => {
    saveToken(token);
    try {
      const p = await getProfile();
      setProfileState(p);
      setStatus("authed");
    } catch (e) {
      clearToken();
      setStatus("anon");
      throw e;
    }
  }, []);

  const signOut = useCallback(() => {
    clearToken();
    setProfileState(null);
    setStatus("anon");
    router.replace("/");
  }, [router]);

  const replaceToken = useCallback((token: string) => saveToken(token), []);

  const value = useMemo<PortalValue>(
    () => ({ status, profile, signIn, signOut, setProfile: setProfileState, replaceToken }),
    [status, profile, signIn, signOut, replaceToken]
  );

  return <PortalContext.Provider value={value}>{children}</PortalContext.Provider>;
}

export function usePortal(): PortalValue {
  const ctx = useContext(PortalContext);
  if (!ctx) throw new Error("usePortal must be used inside <PortalProvider>");
  return ctx;
}

/** For pages that have no shell (the receipt): redirects to the login when signed out. */
export function useRequireAuth() {
  const { status } = usePortal();
  const router = useRouter();
  useEffect(() => {
    if (status === "anon") router.replace("/");
  }, [status, router]);
  return status;
}
