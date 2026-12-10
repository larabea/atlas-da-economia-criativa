import { useRef, useState, type ReactNode } from "react";
import { Download } from "lucide-react";
import type { EChartsCoreOption } from "echarts/core";
import { EChart, type EChartHandle } from "../charts/EChart";
import { downloadCSV, downloadJSON, downloadXLSX } from "../utils/export";
import { Provenance } from "./Provenance";

export type FigMeta = {
  titulo: string;
  subtitulo?: string;
  unidade: string;
  periodo: string;
  fonte: string;
  universo?: string;
  classificacao?: string;
  nota?: string;
  interpretacao?: ReactNode;
  categoria?: "A" | "B" | "C";
  indicador?: string;
};

type Props = FigMeta & {
  option?: EChartsCoreOption;
  height?: number;
  data?: Record<string, unknown>[];
  dataCols?: string[];
  children?: ReactNode;
  file: string;
  onClick?: (p: any) => void;
  /** Nível do título; 2 quando a figura não está dentro de uma seção com h2. */
  nivel?: 2 | 3;
};

/** Toda visualização carrega título, unidade, período, fonte, universo, classificação, nota, download e leitura. */
export function Figure(p: Props) {
  const ch = useRef<EChartHandle>(null);
  const [open, setOpen] = useState(false);
  const note = `${p.titulo} | Fonte: ${p.fonte} | Período: ${p.periodo} | Unidade: ${p.unidade}${p.universo ? ` | Universo: ${p.universo}` : ""}`;
  return (
    <figure className="fig" style={{ margin: 0 }}>
      <div className="fig-head">
        <div>
          {p.nivel === 2 ? <h2 className="fig-title">{p.titulo}</h2> : <h3>{p.titulo}</h3>}
          {p.subtitulo && <div className="fig-sub">{p.subtitulo}</div>}
        </div>
        <div style={{ display: "flex", gap: "0.5rem", alignItems: "center", position: "relative" }} className="noprint">
          {p.categoria && <Provenance cat={p.categoria} />}
          <button className="iconbtn" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
            <Download size={14} aria-hidden /> Baixar
          </button>
          {open && (
            <div role="menu" style={{ position: "absolute", right: 0, top: "2.1rem", background: "#191C20", border: "1px solid #2f343a", zIndex: 30, display: "grid", minWidth: "9rem" }}
              onMouseLeave={() => setOpen(false)}>
              {p.option && (
                <>
                  <MenuBtn onClick={() => ch.current?.exportImage("png", p.file)}>Imagem PNG</MenuBtn>
                  <MenuBtn onClick={() => ch.current?.exportImage("svg", p.file)}>Vetor SVG</MenuBtn>
                </>
              )}
              {p.data && p.data.length > 0 && (
                <>
                  <MenuBtn onClick={() => downloadCSV(p.file, p.data!, p.dataCols, note)}>Dados CSV</MenuBtn>
                  <MenuBtn onClick={() => downloadXLSX(p.file, p.data!, p.dataCols)}>Dados XLSX</MenuBtn>
                  <MenuBtn onClick={() => downloadJSON(p.file, { metadados: note, dados: p.data })}>Dados JSON</MenuBtn>
                </>
              )}
            </div>
          )}
        </div>
      </div>
      <div className="fig-body">
        {p.option ? <EChart ref={ch} option={p.option} height={p.height} ariaLabel={p.titulo} onClick={p.onClick} /> : p.children}
      </div>
      <figcaption className="fig-foot">
        <span><b>Unidade:</b> {p.unidade}. <b>Período:</b> {p.periodo}.</span>
        <span><b>Fonte:</b> {p.fonte}. Elaboração do Atlas da Economia Criativa Brasileira.</span>
        {(p.universo || p.classificacao) && (
          <span>
            {p.universo && <><b>Universo:</b> {p.universo}. </>}
            {p.classificacao && <><b>Classificação:</b> {p.classificacao}.</>}
          </span>
        )}
        {p.nota && <span><b>Nota metodológica:</b> {p.nota}</span>}
      </figcaption>
      {p.interpretacao && <div className="fig-read">{p.interpretacao}</div>}
    </figure>
  );
}

function MenuBtn({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button role="menuitem" onClick={onClick} style={{ background: "none", border: 0, color: "#F5F4F0", textAlign: "left", padding: "0.45rem 0.75rem", font: "inherit", fontSize: "0.85rem", cursor: "pointer" }}>
      {children}
    </button>
  );
}
