import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { api } from "../api/client";

type RuntimeStatus = "checking" | "online" | "offline";

interface RuntimeContextValue {
  status: RuntimeStatus;
  busy: boolean;
  error: string;
  start: () => Promise<void>;
  stop: () => Promise<void>;
  clearError: () => void;
}

const RuntimeContext = createContext<RuntimeContextValue | null>(null);

const POLL_INTERVAL_MS = 15000;

export function RuntimeProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<RuntimeStatus>("checking");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const check = useCallback(() => {
    return api
      .systemStatus()
      .then(() => setStatus("online"))
      .catch(() => setStatus("offline"));
  }, []);

  useEffect(() => {
    check();
    pollRef.current = setInterval(check, POLL_INTERVAL_MS);
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [check]);

  const start = useCallback(async () => {
    setBusy(true);
    setError("");
    try {
      await api.systemStart();
      await check();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to start the container runtime");
    } finally {
      setBusy(false);
    }
  }, [check]);

  const stop = useCallback(async () => {
    setBusy(true);
    setError("");
    try {
      await api.systemStop();
      await check();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to stop the container runtime");
    } finally {
      setBusy(false);
    }
  }, [check]);

  return (
    <RuntimeContext.Provider value={{ status, busy, error, start, stop, clearError: () => setError("") }}>
      {children}
    </RuntimeContext.Provider>
  );
}

export function useRuntime() {
  const ctx = useContext(RuntimeContext);
  if (!ctx) throw new Error("useRuntime must be used within a RuntimeProvider");
  return ctx;
}
