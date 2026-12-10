import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMunicipios } from "../stores/panel";
import { PageHead } from "../components/Provenance";
import { Block } from "../components/common";
import { dataUrl } from "../services/data";
import { downloadCSV, downloadJSON, downloadXLSX } from "../utils/export";

export const TIPOS: { id: string; nome: string; escopo: "br" | "uf" | "mun" | "rj" | "qualquer"; bloqueado?: string }[] = [
  { id: "panorama", nome: "Panorama Nacional", escopo: "br" },
  { id: "estadual", nome: "Diagnóstico Estadual", escopo: "uf" },
  { id: "municipal", nome: "Perfil Municipal", escopo: "mun" },
  { id: "fluminense", nome: "Diagnóstico Fluminense", escopo: "rj" },
  { id: "conjuntural", nome: "Boletim Conjuntural", escopo: "br", bloqueado: "Requer Novo CAGED (mensal)." },
  { id: "dinamicas", nome: "Relatório de Dinâmicas Territoriais", escopo: "qualquer" },
  { id: "talentos", nome: "Relatório de Talentos", escopo: "qualquer", bloqueado: "Requer RAIS (ocupações)." },
  { id: "transversalidade", nome: "Relatório de Transversalidade Industrial", escopo: "qualquer", bloqueado: "Requer RAIS (CNAE × CBO)." },
  { id: "governanca", nome: "Relatório de Governança", escopo: "qualquer" },
  { id: "financiamento", nome: "Relatório de Financiamento", escopo: "qualquer" },
  { id: "inovacao", nome: "Relatório de Inovação", escopo: "qualquer", bloqueado: "INPI não integrado." },
  { id: "internacionalizacao", nome: "Relatório de Internacionalização", escopo: "qualquer", bloqueado: "Comex Stat não integrado." },
  { id: "validacao", nome: "Relatório de Validação Metodológica", escopo: "br" },
  { id: "nota", nome: "Nota Técnica Personalizada", escopo: "qualquer" },
  { id: "comparativo", nome: "Comparativo Territorial", escopo: "mun" },
];

export default function Relatorios() {
  const nav = useNavigate();
  const mun = useMunicipios();
  const [tipo, setTipo] = useState("municipal");
  const [uf, setUf] = useState("33");
  const [cod, setCod] = useState("3304557");
  const [cod2, setCod2] = useState("3550308");
  const [u, setU] = useState("R2");
  const t = TIPOS.find((x) => x.id === tipo)!;
  const ufs = useMemo(() => [...new Map(mun.list.map((x) => [x.cod_uf, x.uf])).entries()].sort((a, b) => a[1].localeCompare(b[1])), [mun.list]);
  const muns = useMemo(() => mun.list.filter((x) => String(x.cod_uf) === uf).sort((a, b) => a.nome.localeCompare(b.nome)), [mun.list, uf]);
  const gerar = () => {
    const q = new URLSearchParams({ tipo, universo: u, uf, cod, cod2 });
    nav(`/relatorio?${q.toString()}`);
  };
  const exportData = (fmt: "csv" | "xlsx" | "json") => {
    const sel = t.escopo === "mun" ? mun.list.filter((x) => String(x.cod_mun) === cod || (tipo === "comparativo" && String(x.cod_mun) === cod2))
      : t.escopo === "uf" ? mun.list.filter((x) => String(x.cod_uf) === uf) : t.escopo === "rj" ? mun.list.filter((x) => x.cod_uf === 33) : mun.list;
    const name = `atlas-${tipo}`;
    if (fmt === "csv") downloadCSV(name, sel as any, undefined, "Atlas da Economia Criativa Brasileira; fontes: CEMPRE/IBGE, MUNIC/IBGE, SICONFI, SALIC");
    else if (fmt === "xlsx") downloadXLSX(name, sel as any);
    else downloadJSON(name, sel);
  };
  return (
    <article>
      <PageHead titulo="Central de relatórios" lede="Relatórios personalizados gerados no navegador a partir dos dados publicados, com capa, sumário, metodologia, limitações e referências; PDF por impressão do navegador." />
      <Block titulo="Relatório técnico inaugural (pré-gerado pelo pipeline)">
        <p className="prose">Dinâmicas da Economia Criativa Brasileira: estrutura produtiva, transversalidade industrial e capacidades territoriais, com ênfase no Rio de Janeiro.</p>
        <p><a href={dataUrl("reports/relatorio-tecnico-inaugural.pdf")}>Baixar PDF</a></p><p><a href={dataUrl("reports/indicator-validation.pdf")}>Relatório de validação dos indicadores (PDF)</a></p>
      </Block>
      <Block titulo="Gerar relatório personalizado">
        <div className="controls">
          <label className="ctl">Tipo<select value={tipo} onChange={(e) => setTipo(e.target.value)}>{TIPOS.map((x) => <option key={x.id} value={x.id}>{x.nome}{x.bloqueado ? " (indisponível)" : ""}</option>)}</select></label>
          {(t.escopo === "uf" || t.escopo === "mun" || t.escopo === "qualquer") && (
            <label className="ctl">UF<select value={uf} onChange={(e) => { setUf(e.target.value); }}>{ufs.map(([c, s]) => <option key={c} value={String(c)}>{s}</option>)}</select></label>)}
          {(t.escopo === "mun" || t.escopo === "qualquer") && (
            <label className="ctl">Município<select value={cod} onChange={(e) => setCod(e.target.value)}><option value="">(toda a UF)</option>{muns.map((m) => <option key={m.cod_mun} value={String(m.cod_mun)}>{m.nome}</option>)}</select></label>)}
          {tipo === "comparativo" && (
            <label className="ctl">Comparar com (código IBGE)<input type="text" inputMode="numeric" pattern="[0-9]{7}" value={cod2} onChange={(e) => setCod2(e.target.value.replace(/\D/g, "").slice(0, 7))} /></label>)}
          <label className="ctl">Classificação<select value={u} onChange={(e) => setU(e.target.value)}>{["R1", "R2", "R3", "LIT"].map((x) => <option key={x}>{x}</option>)}</select></label>
        </div>
        {t.bloqueado ? <p className="empty"><strong>Relatório indisponível nesta versão.</strong>{t.bloqueado} O tipo existe na Central para documentar a lacuna; não é gerado com dados incompletos.</p> : (
          <div className="controls">
            <button className="btn" onClick={gerar}>Gerar relatório</button>
            <button className="btn ghost" onClick={() => exportData("csv")}>Dados em CSV</button>
            <button className="btn ghost" onClick={() => exportData("xlsx")}>Dados em XLSX</button>
            <button className="btn ghost" onClick={() => exportData("json")}>Dados em JSON</button>
          </div>
        )}
        <p className="meta">PNG e SVG de cada gráfico estão no botão Baixar de cada figura. Para PDF, use Imprimir na página do relatório e escolha Salvar como PDF.</p>
      </Block>
    </article>
  );
}
