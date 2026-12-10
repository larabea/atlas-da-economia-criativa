import { useMemo } from "react";
import { useData } from "../hooks/useData";
import { rows, type Table } from "../services/data";

export type Mun = {
  cod_mun: number; nome: string; uf: string; cod_uf: number; regiao: string; cod_rgi: number; rgi: string; cod_rgint: number; rgint: string;
  populacao: number | null; porte: string; pib_pc: number | null; po_total: number | null; ul_total: number | null; ul_R2: number | null;
  idsc_R3: number | null; idsc_ul_R3: number | null; ql_ul_R2: number | null; idrc_ul: number | null; g_ul_criativo: number | null; g_ul_total: number | null; idrc: number | null; g_criativo: number | null; g_total: number | null; ipec_B: number | null; ipec_A: number | null;
  icic: number | null; icic_parcial: number | null; icic_6: number | null; icic_conselho_ativo: number | null;
  orgao_gestor: number | null; conselho: number | null; conselho_ativo: number | null; fundo: number | null; plano: number | null;
  secretaria_exclusiva: number | null; lei_patrimonio: number | null;
  iefc: number | null; cultura_liq: number | null; cultura_real_pc: number | null; declarou_dca: boolean | null;
  salic_captado_real: number | null; salic_projetos: number | null; salic_captado_pc: number | null; lisa: string | null;
  [k: string]: any;
};

export function useMunicipios() {
  const d = useData<Table & { ano: number }>("data/municipios.json");
  const list = useMemo(() => rows<Mun>(d.data), [d.data]);
  const byCod = useMemo(() => new Map(list.map((m) => [m.cod_mun, m])), [list]);
  return { ...d, list, byCod, ano: d.data?.ano };
}

export function useMeta() {
  return useData<any>("data/meta.json");
}
