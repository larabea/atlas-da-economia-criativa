import { useEffect, useState } from "react";
import { getJSON } from "../services/data";

export type Load<T> = { data: T | null; error: string | null; loading: boolean };

export function useData<T = any>(path: string | null): Load<T> {
  const [state, setState] = useState<Load<T>>({ data: null, error: null, loading: !!path });
  useEffect(() => {
    let alive = true;
    if (!path) {
      setState({ data: null, error: null, loading: false });
      return;
    }
    setState((s) => ({ ...s, loading: true, error: null }));
    getJSON<T>(path)
      .then((d) => alive && setState({ data: d, error: null, loading: false }))
      .catch((e: Error) => alive && setState({ data: null, error: e.message, loading: false }));
    return () => {
      alive = false;
    };
  }, [path]);
  return state;
}

/** Estado persistente em parâmetros da URL (links compartilháveis) com fallback em memória. */
export function useParam(key: string, initial: string): [string, (v: string) => void] {
  const read = () => {
    const h = window.location.hash;
    const q = h.includes("?") ? new URLSearchParams(h.split("?")[1]) : new URLSearchParams();
    return q.get(key) ?? initial;
  };
  const [v, setV] = useState<string>(read);
  const set = (nv: string) => {
    setV(nv);
    const [path, qs] = window.location.hash.split("?");
    const q = new URLSearchParams(qs ?? "");
    q.set(key, nv);
    window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}${path || "#/"}?${q.toString()}`);
  };
  return [v, set];
}
