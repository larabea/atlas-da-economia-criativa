import type { ReactNode } from "react";
import { UNAVAILABLE } from "../utils/format";

const LABEL = {
  A: "Indicador consolidado",
  B: "Indicador adaptado",
  C: "Proposto pelo Atlas",
};
const TITLE = {
  A: "Indicador previamente desenvolvido e reconhecido na literatura; referência original na ficha.",
  B: "Baseado em metodologia existente, modificada para as perguntas do Atlas; fórmula original e adaptada na ficha.",
  C: "Medida operacional proposta pelo Atlas, versão 1.0, sujeita a validação; não é medida inédita ou validada internacionalmente.",
};

export function Provenance({ cat }: { cat: "A" | "B" | "C" }) {
  return (
    <span className={`prov ${cat}`} title={TITLE[cat]}>
      <svg width="8" height="8" aria-hidden>
        {cat === "A" && <rect width="8" height="8" fill="currentColor" />}
        {cat === "B" && <path d="M0 8 L8 8 L8 0 Z" fill="currentColor" />}
        {cat === "C" && <circle cx="4" cy="4" r="3.2" fill="none" stroke="currentColor" strokeWidth="1.6" />}
      </svg>
      {LABEL[cat]}
    </span>
  );
}

export function Unavailable({ children }: { children?: ReactNode }) {
  return (
    <div className="empty" role="status">
      <strong>{UNAVAILABLE}</strong>
      {children}
    </div>
  );
}

export function Blocked({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <aside className="blocked" aria-label={`Funcionalidade bloqueada: ${titulo}`}>
      <h3>{titulo}</h3>
      <div style={{ fontSize: "0.92rem", color: "#dcdbd6" }}>{children}</div>
    </aside>
  );
}

export function Loading() {
  return <div className="loading" role="status" aria-live="polite">Carregando dados…</div>;
}

export function ErrorMsg({ msg }: { msg: string }) {
  return (
    <div className="empty err" role="alert">
      <strong>Os dados não puderam ser carregados.</strong>
      {msg}. Verifique a conexão e recarregue a página; se persistir, os arquivos em <code>public/data</code> precisam ser regenerados com <code>python -m pipeline.publishing.export</code>.
    </div>
  );
}

export function PageHead({ titulo, lede, children }: { titulo: string; lede: ReactNode; children?: ReactNode }) {
  return (
    <header className="phead">
      <h1>{titulo}</h1>
      <p className="lede">{lede}</p>
      {children}
    </header>
  );
}
