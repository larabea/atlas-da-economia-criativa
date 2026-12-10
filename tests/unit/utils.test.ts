import { describe, expect, it } from "vitest";
import { csvCell, toCSV } from "../../src/utils/export";
import { brl, compact, fmt, pct, pp, UNAVAILABLE } from "../../src/utils/format";
import { concentracao, crescimentoRelativo, variacao } from "../../src/utils/insights";
import { getJSON, rows } from "../../src/services/data";

describe("csvCell (proteção contra CSV injection)", () => {
  it("prefixa conteúdos que iniciam fórmula", () => {
    for (const s of ["=1+1", "+cmd", "-2+3", "@SUM(A1)", "\tx"]) expect(csvCell(s).startsWith("'")).toBe(true);
  });
  it("não altera números, inclusive negativos", () => {
    expect(csvCell(-2.5)).toBe("-2,5");
    expect(csvCell(10)).toBe("10");
  });
  it("ausência vira célula vazia, nunca zero", () => {
    expect(csvCell(null)).toBe("");
    expect(csvCell(undefined)).toBe("");
    expect(csvCell(Number.NaN)).toBe("");
  });
  it("escapa aspas, separador e quebra de linha", () => {
    expect(csvCell('a;"b"')).toBe('"a;""b"""');
  });
  it("monta CSV com nota de fonte", () => {
    const out = toCSV([{ a: 1, b: "x" }], ["a", "b"], "Fonte: IBGE");
    expect(out.split("\n")).toEqual(["Fonte: IBGE", "a;b", "1;x"]);
  });
});

describe("formatação pt-BR", () => {
  it("formata números e explicita ausência", () => {
    expect(fmt(1234567)).toBe("1.234.567");
    expect(fmt(null)).toBe("—");
    expect(pct(12.345, 1)).toBe("12,3%");
    expect(pp(1.5)).toBe("+1,5 p.p.");
    expect(pp(-1.5)).toBe("-1,5 p.p.");
    expect(compact(2_500_000)).toBe("2,5 mi");
    expect(brl(10)).toBe("R$ 10");
  });
  it("mensagem padronizada de indisponibilidade", () => {
    expect(UNAVAILABLE).toBe("Dado indisponível para este recorte territorial ou período.");
  });
});

describe("motor determinístico de análises", () => {
  it("variação percentual e divisão por zero", () => {
    expect(variacao(100, 110)).toBeCloseTo(10);
    expect(variacao(0, 5)).toBeNull();
  });
  it("crescimento relativo descreve diferença em p.p.", () => {
    const i = crescimentoRelativo("X", 100, 120, 1000, 1100, 2022, 2024)!;
    expect(i.observado).toContain("20,0%");
    expect(i.observado).toContain("+10,0 p.p.");
    expect(i.interpretacao).toContain("ganhou");
  });
  it("não gera análise sem dado", () => {
    expect(concentracao(Number.NaN, 2024, "UFs")).toBeNull();
  });
});

describe("serviço de dados", () => {
  it("converte tabela colunar em registros", () => {
    expect(rows({ cols: ["a", "b"], rows: [[1, 2]] })).toEqual([{ a: 1, b: 2 }]);
    expect(rows(null)).toEqual([]);
  });
  it("recusa caminhos com travessia", async () => {
    await expect(getJSON("../segredo.json")).rejects.toThrow("inválido");
    await expect(getJSON("data/<script>.json")).rejects.toThrow("inválido");
  });
});

import { safeTip } from "../../src/utils/html";
describe("dicas do mapa", () => {
  it("mantém apenas negrito e quebra de linha", () => {
    expect(safeTip("<b>Rio</b><br/>QL 1,2")).toBe("<b>Rio</b><br/>QL 1,2");
    expect(safeTip('<img src=x onerror="alert(1)"><b>x</b>')).toBe("&lt;img src=x onerror=&quot;alert(1)&quot;&gt;<b>x</b>");
  });
});
