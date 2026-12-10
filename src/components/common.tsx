import type { ReactNode } from "react";
import { UNIVERSOS } from "../utils/format";
import type { Insight } from "../utils/insights";

export function UniverseSelect({ value, onChange, include = ["R1", "R2", "R3", "LIT"] }: { value: string; onChange: (v: string) => void; include?: string[] }) {
  return (
    <label className="ctl">
      Universo (COAOC)
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {include.map((u) => <option key={u} value={u}>{u}: {UNIVERSOS[u]}</option>)}
      </select>
    </label>
  );
}

export function Seg<T extends string>({ value, options, onChange, label }: { value: T; options: { v: T; l: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="ctl" role="group" aria-label={label}>
      <span className="meta">{label}</span>
      <div className="seg">
        {options.map((o) => <button key={o.v} aria-pressed={value === o.v} onClick={() => onChange(o.v)}>{o.l}</button>)}
      </div>
    </div>
  );
}

export function InsightList({ items }: { items: (Insight | null)[] }) {
  const ok = items.filter(Boolean) as Insight[];
  if (!ok.length) return null;
  return (
    <div className="prose" style={{ display: "grid", gap: "1rem" }}>
      {ok.map((i, k) => (
        <div key={k} style={{ borderLeft: "2px solid #3a3f45", paddingLeft: "1rem" }}>
          <p style={{ marginBottom: "0.3rem" }}>{i.observado}</p>
          {i.interpretacao && <p className="meta" style={{ marginBottom: "0.2rem" }}>Interpretação: {i.interpretacao}</p>}
          {i.limitacao && <p className="meta" style={{ marginBottom: 0 }}>Limitação: {i.limitacao}</p>}
        </div>
      ))}
    </div>
  );
}

export function Block({ titulo, meta, children }: { titulo: string; meta?: ReactNode; children: ReactNode }) {
  return (
    <section className="block">
      <h2>{titulo}</h2>
      {meta && <p className="meta">{meta}</p>}
      {children}
    </section>
  );
}

export const FONTE_CEMPRE = "IBGE, Cadastro Central de Empresas (CEMPRE), tabelas SIDRA 9528 e 9509 (2022–2024) e 6450 e 1685 (2006–2021)";
export const CLASSIF = "COAOC v1.0 (Atlas), classes CNAE 2.0";
