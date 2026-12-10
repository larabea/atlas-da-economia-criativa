"""Relatórios técnicos pré-gerados (ReportLab): relatório inaugural e relatório de validação.

Toda afirmação quantitativa é lida dos arquivos publicados por pipeline.publishing.export.
Uso: python -m pipeline.reporting.technical_report
"""
from __future__ import annotations

import io
import json
import math
from datetime import date

import matplotlib
import matplotlib.ticker

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import pandas as pd
from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import Image, PageBreak, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

from ..config import PUBLIC_DATA, PUBLIC_REPORTS, REPORTS

INK = colors.HexColor("#111315"); GREY = colors.HexColor("#5b6067"); ACC = colors.HexColor("#3f6c95")


def J(name):
    return json.loads((PUBLIC_DATA / name).read_text(encoding="utf-8"))


def tbl(t):
    return pd.DataFrame(t["rows"], columns=t["cols"])


def br(v, d=0):
    if v is None or (isinstance(v, float) and math.isnan(v)):
        return "—"
    s = f"{v:,.{d}f}"
    return s.replace(",", "X").replace(".", ",").replace("X", ".")


def fp(v):
    return "< 0,001" if v is not None and v < 0.001 else br(v, 3)


def styles():
    ss = getSampleStyleSheet()
    base = ParagraphStyle("b", parent=ss["Normal"], fontName="Times-Roman", fontSize=10.5, leading=14.5, alignment=TA_LEFT, textColor=INK, spaceAfter=6)
    return {
        "b": base,
        "small": ParagraphStyle("s", parent=base, fontName="Helvetica", fontSize=8, leading=10, textColor=GREY),
        "h1": ParagraphStyle("h1", parent=base, fontName="Times-Bold", fontSize=15, leading=19, spaceBefore=10, spaceAfter=8, keepWithNext=1),
        "h2": ParagraphStyle("h2", parent=base, fontName="Helvetica-Bold", fontSize=10.5, leading=13, spaceBefore=8, spaceAfter=4, keepWithNext=1),
        "title": ParagraphStyle("t", parent=base, fontName="Times-Roman", fontSize=24, leading=29),
        "sub": ParagraphStyle("st", parent=base, fontName="Helvetica", fontSize=11, leading=15, textColor=GREY),
    }


def fig(draw, w=165, h=70):
    f, ax = plt.subplots(figsize=(w / 25.4, h / 25.4), dpi=200)
    plt.rcParams.update({"font.size": 7, "font.family": "DejaVu Sans"})
    draw(ax)
    for s in ("top", "right"):
        ax.spines[s].set_visible(False)
    ax.tick_params(labelsize=7)
    f.tight_layout()
    buf = io.BytesIO(); f.savefig(buf, format="png"); plt.close(f); buf.seek(0)
    return Image(buf, width=w * mm, height=h * mm)


def table(data, widths, header=True):
    t = Table(data, colWidths=[w * mm for w in widths], repeatRows=1 if header else 0)
    t.setStyle(TableStyle([
        ("FONT", (0, 0), (-1, -1), "Helvetica", 7.8), ("FONT", (0, 0), (-1, 0), "Helvetica-Bold", 7.8),
        ("LINEBELOW", (0, 0), (-1, 0), 0.6, INK), ("LINEBELOW", (0, -1), (-1, -1), 0.4, GREY),
        ("ALIGN", (1, 1), (-1, -1), "RIGHT"), ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("TOPPADDING", (0, 0), (-1, -1), 2), ("BOTTOMPADDING", (0, 0), (-1, -1), 2)]))
    return t


def footer(c, d):
    c.saveState(); c.setFont("Helvetica", 7); c.setFillColor(GREY)
    c.drawString(18 * mm, 10 * mm, "Atlas da Economia Criativa Brasileira — Relatório técnico")
    c.drawRightString(192 * mm, 10 * mm, f"{d.page}")
    c.restoreState()


def inaugural():
    S = styles()
    meta, nac, uf, hip, val, esp, fin, gov = (J(x) for x in ("meta.json", "nacional.json", "uf.json", "hipoteses.json", "validacao.json",
                                                             "espacial.json", "financiamento.json", "governanca.json"))
    mun = tbl(J("municipios.json"))
    serie = tbl(nac["serie"]); ufs = tbl(uf["serie"])
    a0, a1 = meta["cempre"]["serie_B"]
    b0 = serie[(serie.serie == "B") & (serie.ano == a0)].iloc[0]; b1 = serie[(serie.serie == "B") & (serie.ano == a1)].iloc[0]
    g_c = 100 * (b1.po_R2 / b0.po_R2 - 1); g_t = 100 * (b1.po_total / b0.po_total - 1)
    H = {h["id"]: h for h in hip}
    icct = pd.DataFrame(nac["icct"]); ic = icct[(icct.serie == "B") & (icct.ano == a1) & (icct.escala == "municípios")].set_index("universo")
    espec = mun[(mun.ql_R2 >= 1) & (mun.po_R2 >= meta["massa_critica"])]  # limite inferior já atende: especialização certa
    rj = mun[mun.cod_uf == 33]
    story = []
    P = lambda t, s="b": story.append(Paragraph(t, S[s]))

    # Capa
    story += [Spacer(1, 50 * mm)]
    P("Dinâmicas da Economia Criativa Brasileira", "title")
    P("Estrutura produtiva, transversalidade industrial e capacidades territoriais, com ênfase no Rio de Janeiro", "sub")
    story.append(Spacer(1, 25 * mm))
    P(f"Relatório técnico inaugural do Atlas da Economia Criativa Brasileira. Versão metodológica {meta['versao_metodologica']}. "
      f"Dados processados em {meta['gerado_em'][:10]}. Autoria: Lara Beatriz de Carvalho Silva.", "sub")
    P("Plataforma independente de pesquisa. Não financiada, encomendada, aprovada ou validada pela Firjan ou por outra instituição citada.", "small")
    story.append(PageBreak())

    P("Sumário", "h1")
    secs = ["Sumário executivo", "Introdução", "Problema de pesquisa", "Revisão da literatura", "Interlocução com os estudos da Firjan",
            "Modelo MDCT", "Classificação COAOC", "Dados", "Métodos", "Indicadores propostos", "Validação", "Estrutura produtiva",
            "Especialização territorial", "Transversalidade industrial", "Trabalho e formação", "Governança", "Financiamento",
            "Diagnóstico fluminense", "Discussão", "Implicações", "Limitações", "Agenda futura", "Referências", "Apêndice metodológico"]
    for i, s in enumerate(secs, 1):
        P(f"{i}. {s}")
    story.append(PageBreak())

    def H1(n, t): P(f"{n}. {t}", "h1")

    H1(1, "Sumário executivo")
    P(f"Em {a1}, {br(b1.po_R2)} pessoas estavam ocupadas em unidades locais das atividades do núcleo criativo e da criatividade aplicada "
      f"(universo R2 da COAOC), {br(b1.part_R2, 2)}% do pessoal ocupado total do CEMPRE/IBGE. Entre {a0} e {a1}, esse contingente variou "
      f"{br(g_c, 1)}%, ante {br(g_t, 1)}% do total.")
    P(f"O emprego criativo é mais concentrado territorialmente que o emprego total: o ICCT entre municípios foi {br(ic.loc['R2','icct'], 2)} em {a1} "
      f"(R1: {br(ic.loc['R1','icct'], 2)}; R3: {br(ic.loc['R3','icct'], 2)}). Ainda assim, {br(len(espec))} municípios apresentam especialização com "
      f"massa crítica, dos quais {br(int((espec.populacao < 100000).sum()))} têm menos de 100 mil habitantes.")
    if "H5" in H and H["H5"]["evidencia"]:
        ev = H["H5"]["evidencia"]
        c1 = next(x for x in ev["modelo_1"]["coeficientes"] if x["termo"] == "icic")
        c3 = next(x for x in ev["modelo_3_unidades_locais"]["coeficientes"] if x["termo"] == "icic")
        P(f"Instrumentos formais de gestão cultural (ICIC, MUNIC 2021) e especialização criativa, controlados porte, renda e UF: com todos os municípios e "
          f"participação em estabelecimentos, coeficiente {br(c3['coef'], 4)} (p {fp(c3['p']) if c3['p'] < 0.001 else '= ' + fp(c3['p'])}; n = {br(ev['modelo_3_unidades_locais']['n'])}); "
          f"na amostra sem sigilo, com participação no pessoal ocupado, {br(c1['coef'], 4)} (p {fp(c1['p']) if c1['p'] < 0.001 else '= ' + fp(c1['p'])}; n = {br(ev['modelo_1']['n'])}). "
          f"Resultado da H5: {H['H5']['resultado']}. Trata-se de associação, não de efeito causal.")
    if "H6" in H:
        e = H["H6"]["evidencia"]
        P(f"A captação via Lei de Incentivo é {br(e['razao'], 2)} vezes mais concentrada entre UFs (HHI) que o emprego criativo; "
          f"SP e RJ somam {br(100*e['participacao_sp_rj_captacao'], 0)}% da captação e {br(100*e['participacao_sp_rj_emprego'], 0)}% do emprego criativo.")
    P("Ocupações criativas, transversalidade industrial e remuneração mediana dependem da RAIS, não processada nesta versão por estar disponível apenas via FTP.")

    H1(2, "Introdução")
    P("O Atlas é uma infraestrutura aberta de pesquisa que integra registros administrativos e estatísticas oficiais para investigar onde a economia criativa "
      "se localiza no Brasil e em que condições se desenvolve. Este relatório apresenta exclusivamente resultados calculados pelo pipeline reprodutível do projeto.")
    H1(3, "Problema de pesquisa")
    P("Quais condições econômicas, produtivas, territoriais e institucionais estão associadas à capacidade dos territórios brasileiros de desenvolver, "
      "diversificar e sustentar atividades intensivas em criatividade, conhecimento e inovação? As hipóteses H1–H10 estão em research/hypotheses/hypotheses.md.")
    H1(4, "Revisão da literatura")
    P("A magnitude da economia criativa depende da definição adotada (Markusen et al., 2008). As abordagens setorial (DCMS, 1998; UNCTAD, 2008) e ocupacional "
      "(Higgs; Cunningham; Bakhshi, 2008) são complementares. A concentração espacial é explicada principalmente por economias de aglomeração, e municípios "
      "menores podem desenvolver especializações (Ramalho; Figueiredo, 2026, p. 32–36). Ver docs/literature-review.md.")
    H1(5, "Interlocução com os estudos da Firjan")
    P("Os estudos da Firjan (2025a; 2025b; 2026) funcionam como referências e interlocutores. O Atlas estende a escala estadual do Mapeamento (Firjan, 2025a, p. 30–33) "
      "para municípios e séries temporais; não reproduz a escala de pontuação do Mapa Rio Soft Power (Firjan, 2025b, p. 14–19); e operacionaliza lacunas "
      "apontadas pelo GT (Firjan, 2026, p. 66–68). A matriz completa está em docs/research-gap-matrix.md. Um exemplo de dependência classificatória: para o mesmo "
      "ano (2023) e a mesma fonte (RAIS), o emprego em empresas criativas soma 1.244.367 na Firjan (2025a, p. 56) e 1.422.262 em Ramalho e Figueiredo (2026, p. 39).")
    H1(6, "Modelo MDCT")
    P("Proposta analítica do Atlas com sete dimensões: estrutura produtiva; trabalho e talentos; inovação e transversalidade; governança; financiamento e circulação; "
      "ativos territoriais; dinamismo e resiliência. Nesta versão, três dimensões não têm dados integrados (trabalho, inovação, ativos), razão pela qual o índice "
      "composto IPDC não é publicado (OECD/JRC, 2008).")
    H1(7, "Classificação COAOC")
    P("Três universos aninhados de classes CNAE 2.0 e ocupações CBO: R1 núcleo (22 classes), R2 núcleo + aplicada (32), R3 ecossistema (42) e LIT, modo de "
      "comparação com a literatura (46). Todos os códigos foram validados contra as listas oficiais do IBGE e do MTE.")
    H1(8, "Dados")
    story.append(table([["Fonte", "Uso", "Período"],
                        ["CEMPRE/IBGE (SIDRA 9528, 9509, 6450, 1685)", "Pessoal ocupado, unidades, salários", f"2006–2021; 2022–{a1}"],
                        ["MUNIC 2021/IBGE", "Instrumentos de gestão cultural", "2021"],
                        ["SICONFI/Tesouro (DCA I-E)", "Despesa por função", "2022–2024"],
                        ["SALIC/MinC", "Projetos incentivados", "coortes " + ", ".join(map(str, meta["salic_coortes"]))],
                        ["IBGE (população, PIB, malhas)", "Denominadores e mapas", f"{meta['populacao_ano']}; {meta['pib_ano']}"],
                        ["BCB/SGS 433", "Deflator IPCA", f"preços de {meta['precos_base']}"]], [70, 60, 35]))
    P("Células desidentificadas pelo sigilo estatístico do IBGE são tratadas como ausentes; somas municipais com sigilo são limites inferiores.", "small")
    H1(9, "Métodos")
    P("Quociente locacional (Isard, 1960); decomposição shift-share (Dunn, 1960); HHI, Gini e curvas de Lorenz; I de Moran global e LISA (Moran, 1950; Anselin, 1995) "
      "com 999 permutações e correção FDR; regressão por mínimos quadrados com efeitos fixos de UF e erros robustos HC1; k-means com avaliação por silhueta e estabilidade.")
    H1(10, "Indicadores propostos")
    P("Propostas operacionais do Atlas, versão 1.0, sujeitas a validação: IDRC, IPEC, IRCC, ICIC, IEFC, IACF, ISMC (calculados) e ITCI, IICC, IVOC, IREC (implementados, "
      "aguardando RAIS/CAGED). Adaptados: IDSC (Shannon), ICCT (HHI), IDFT (variação total).")
    H1(11, "Validação")
    sens = pd.DataFrame(val["ipec_sensibilidade"])
    story.append(table([["QL mínimo", "Massa crítica", "Municípios IPEC = 100", "Válidos"]] +
                       [[br(r.ql_min, 2), str(r.massa), br(r.ipec100), br(r.validos)] for r in sens.itertuples()], [35, 35, 45, 30]))
    P("Sensibilidade do IPEC (série 2022–2024) aos limiares. Validade de conteúdo e validação externa permanecem pendentes (docs/methodology/validation-protocol.md).", "small")

    H1(12, "Estrutura produtiva")
    cls = tbl(nac["classes"]); tx = pd.DataFrame(J("taxonomia.json")["classes"])
    last = cls[cls.ano == a1].merge(tx, on="cnae_classe")
    grp = last[last.camada.isin(["1", "2", "3"])].groupby("grupo").po.sum().sort_values()
    story.append(fig(lambda ax: (ax.barh(grp.index, grp.values / 1000, color="#3f6c95"), ax.set_xlabel("mil pessoas ocupadas")), h=60))
    P(f"Pessoal ocupado por domínio, universo R3, Brasil, {a1}. Fonte: CEMPRE/IBGE. Elaboração do Atlas.", "small")
    s = serie.copy()
    def ev(ax):
        for u, c in (("R1", "#4E7A6C"), ("R2", "#3f6c95"), ("R3", "#b08f3e")):
            for sr in ("A", "B"):
                d = s[s.serie == sr]; ax.plot(d.ano, d[f"part_{u}"], color=c, label=u if sr == "B" else None)
        ax.axvspan(2021, 2022, color="#cb846b", alpha=0.15); ax.set_ylabel("% do pessoal ocupado"); ax.legend(frameon=False)
        ax.xaxis.set_major_locator(matplotlib.ticker.MaxNLocator(integer=True))
    story.append(fig(ev, h=60))
    P("Participação no pessoal ocupado total por universo. Faixa sombreada: quebra de série 2021/2022 (não comparar valores entre séries).", "small")

    H1(13, "Especialização territorial")
    u = ufs[(ufs.ano == a1) & (ufs.serie == "B")].sort_values("ql_R2", ascending=False)
    story.append(table([["UF", "Pessoal ocupado R2", "Participação (%)", "QL R2"]] +
                       [[r.uf, br(r.po_R2), br(r.part_R2, 2), br(r.ql_R2, 2)] for r in u.head(10).itertuples()], [20, 45, 40, 30]))
    P(f"Dez UFs com maior QL no universo R2, {a1}. O I de Moran global do log(1+QL de estabelecimentos R2) municipal foi {br(esp['matrizes']['queen']['I'], 3)} "
      f"(Queen), {br(esp['matrizes']['rook']['I'], 3)} (Rook) e {br(esp['matrizes']['knn']['I'], 3)} (6 vizinhos) "
      f"(pseudo p ≤ 0,001 com 999 permutações; n = {br(esp['n_municipios'])} municípios). Na amostra de municípios sem sigilo, com pessoal ocupado, o I foi "
      f"{br(esp['robustez_pessoal_ocupado']['I'], 3)} (p = {br(esp['robustez_pessoal_ocupado']['p_sim'], 3)}; n = {br(esp['robustez_pessoal_ocupado']['n'])}): "
      "a amostra sem sigilo é esparsa e não sustenta inferência espacial." if all(esp['matrizes'][k]['p_sim'] <= 0.001 for k in esp['matrizes']) else
      f"I de Moran (Queen) = {br(esp['matrizes']['queen']['I'], 3)}.")
    e2 = H["H2"]["evidencia"]
    P(f"H2: {br(e2['municipios_ipec100_A_ate100mil'])} municípios com menos de 100 mil habitantes mantiveram especialização com massa crítica em todos os anos válidos "
      f"de 2017–2021, e {br(e2['municipios_ipec100_B_ate100mil'])} em 2022–{a1}.")

    H1(14, "Transversalidade industrial")
    P("Não calculada nesta versão. O cruzamento CNAE × CBO necessário ao ITCI e ao IICC existe apenas nos microdados da RAIS, distribuídos por FTP. "
      "O código está implementado e testado com dados sintéticos (tests/unit/test_rais_pipeline.py). Nenhum valor é estimado.")
    H1(15, "Trabalho e formação")
    P("Não calculados nesta versão (RAIS, Novo CAGED e INEP pendentes). O proxy de remuneração média relativa do CEMPRE é apresentado na plataforma com rótulo próprio e não substitui o IREC.")

    H1(16, "Governança")
    comp = gov["componentes"]
    story.append(table([["Instrumento (MUNIC 2021)", "Possui", "Não possui", "Não informado"]] +
                       [[k.replace("_", " "), br(v["sim"]), br(v["nao"]), br(v["ausente"])] for k, v in comp.items()], [60, 30, 30, 30]))
    if H["H5"]["evidencia"]:
        for chave in ("modelo_1", "modelo_3_unidades_locais"):
            m1 = H["H5"]["evidencia"][chave]
            story.append(Spacer(1, 4))
            story.append(table([["Termo", "Coef.", "EP", "p"]] + [[c["termo"], br(c["coef"], 4), br(c["ep"], 4), fp(c["p"])] for c in m1["coeficientes"]], [50, 30, 30, 25]))
            P(f"{m1['especificacao']}. n = {br(m1['n'])}; R<super>2</super> = {br(m1['r2'], 3)}.", "small")
        P(H["H5"]["nota"], "small")

    H1(17, "Financiamento")
    co = pd.DataFrame(fin["salic_coortes"])
    story.append(table([["Coorte", "Projetos", "Aprovado (R$ mi)", "Captado (R$ mi)", "IACF (%)"]] +
                       [[str(int(r.ano_projeto)), br(r.projetos), br(r.aprovado / 1e6, 1), br(r.captado / 1e6, 1), br(r.iacf, 1)] for r in co.itertuples()], [25, 25, 35, 35, 25]))
    P("Valores nominais da API do SALIC; coortes recentes ainda em captação. Captação não equivale a execução.", "small")
    sn = pd.DataFrame(fin["siconfi_nacional"])
    if not sn.empty:
        P(f"Despesa municipal liquidada na função Cultura: R$ {br(sn.cultura_liq.iloc[-1]/1e9, 2)} bilhões em {int(sn.ano.iloc[-1])} "
          f"({br(int(sn.entes_declarantes.iloc[-1]))} municípios declarantes); IEFC mediano de {br(sn.iefc_mediana.iloc[-1], 2)}%.")

    H1(18, "Diagnóstico fluminense")
    tot = rj.po_R2.sum(); cap = rj[rj.cod_mun == 3304557].po_R2.sum()
    rje = rj[(rj.ql_R2 >= 1) & (rj.po_R2 >= meta["massa_critica"])]
    P(f"Os 92 municípios fluminenses somam {br(tot)} pessoas ocupadas no universo R2 (soma divulgada, {a1}); a capital concentra {br(100*cap/tot, 0)}%. "
      f"{br(len(rje))} municípios são especializados com massa crítica. {br(int((rj.conselho == 1).sum()))} declararam conselho de cultura, "
      f"{br(int((rj.fundo == 1).sum()))} fundo e {br(int((rj.plano == 1).sum()))} plano (MUNIC 2021).")
    top = rj.sort_values("po_R2", ascending=False).head(12)
    lb = lambda r, v, d=0: ("≥ " if r.sigilo_R2 else "") + br(v, d)
    story.append(table([["Município", "Pess. ocup. R2", "QL R2", "QL estab.", "IDRC estab.", "ICIC", "IEFC (%)"]] +
                       [[r.nome, lb(r, r.po_R2), lb(r, r.ql_R2, 2), br(r.ql_ul_R2, 2), br(r.idrc_ul, 1), br(r.icic), br(r.iefc, 2)] for r in top.itertuples()],
                       [40, 30, 18, 20, 26, 12, 16]))
    P("Doze municípios com maior pessoal ocupado criativo. “≥” indica soma com células em sigilo (limite inferior).", "small")
    P("O módulo não reproduz a escala do Mapa Rio Soft Power (Firjan, 2025b) e não mede reputação.", "small")

    H1(19, "Discussão")
    P("Os resultados convergem com a literatura consultada quanto à concentração e à existência de especializações em municípios menores, e acrescentam "
      "a dimensão temporal (persistência) e institucional. A forte autocorrelação espacial sugere que a especialização criativa não é um atributo isolado de "
      "municípios, mas de manchas regionais, o que reforça a escala das regiões imediatas como unidade de política (Ramalho; Figueiredo, 2026, p. 53).")
    H1(20, "Implicações")
    P("Para pesquisa: a sensibilidade classificatória (ISMC) recomenda publicar resultados sob mais de uma delimitação. Para política: a concentração do "
      "financiamento acima da do emprego (H6) indica que a distribuição de recursos não acompanha a base produtiva existente; isso é descrição, não avaliação.")
    H1(21, "Limitações")
    for t in ("Emprego formal apenas (CEMPRE); informalidade não captada.", "Sigilo estatístico reduz a amostra municipal e a enviesa para municípios maiores.",
              "Séries com quebra em 2022; janela curta na série atual.", "Associações não identificam causalidade.",
              "Ocupações, remuneração mediana e transversalidade aguardam a RAIS."):
        P("• " + t)
    H1(22, "Agenda futura")
    P("Processar RAIS 2022–2025 e Novo CAGED; integrar INEP, Comex Stat (com correspondência verificada de bens criativos), INPI e ANCINE; mapear a COAOC ao Marco "
      "UNESCO 2025; submeter os indicadores propostos à revisão por pares.")
    H1(23, "Referências")
    for r in ("ANSELIN, L. Local indicators of spatial association — LISA. Geographical Analysis, v. 27, n. 2, p. 93-115, 1995.",
              "DUNN, E. S. A statistical and analytical technique for regional analysis. Papers of the Regional Science Association, v. 6, p. 97-112, 1960.",
              "FIRJAN. Mapeamento da Indústria Criativa no Brasil. Rio de Janeiro: Firjan, 2025a.",
              "FIRJAN. Mapa Rio Soft Power. Rio de Janeiro: Firjan, 2025b.",
              "FIRJAN SENAI SESI. Economia criativa: conceitos, debates e perspectivas. Rio de Janeiro, 2026.",
              "HIGGS, P.; CUNNINGHAM, S.; BAKHSHI, H. Beyond the creative industries. London: NESTA, 2008.",
              "ISARD, W. Methods of regional analysis. Cambridge: MIT Press, 1960.",
              "MARKUSEN, A. et al. Defining the creative economy. Economic Development Quarterly, v. 22, n. 1, p. 24-45, 2008.",
              "MORAN, P. A. P. Notes on continuous stochastic phenomena. Biometrika, v. 37, p. 17-23, 1950.",
              "OECD; EU; JRC. Handbook on constructing composite indicators. Paris: OECD, 2008.",
              "RAMALHO, P. V. L.; FIGUEIREDO, J. L. de. Análise da distribuição espacial da economia criativa no Brasil. Geosul, v. 41, n. 97, p. 31-56, 2026."):
        P(r, "small")
    H1(24, "Apêndice metodológico")
    P("Fórmulas, fichas e testes: config/indicators/registry.yaml e tests/statistical. Classificação: config/taxonomies. Proveniência: METHODOLOGICAL_PROVENANCE.md. "
      "Hashes das coletas: data/metadata/source_manifest.json.")

    for out in (REPORTS / "relatorio-tecnico-inaugural.pdf", PUBLIC_REPORTS / "relatorio-tecnico-inaugural.pdf"):
        doc = SimpleDocTemplate(str(out), pagesize=A4, leftMargin=18 * mm, rightMargin=18 * mm, topMargin=18 * mm, bottomMargin=18 * mm,
                                title="Dinâmicas da Economia Criativa Brasileira", author="Lara Beatriz de Carvalho Silva")
        doc.build(list(story), onLaterPages=footer)


def validacao():
    S = styles()
    val, hip, nac, esp = J("validacao.json"), J("hipoteses.json"), J("nacional.json"), J("espacial.json")
    story = [Paragraph("Relatório de validação dos indicadores", S["title"]), Spacer(1, 6),
             Paragraph(f"Atlas da Economia Criativa Brasileira. Gerado em {date.today().isoformat()}. Protocolo: docs/methodology/validation-protocol.md.", S["sub"])]
    P = lambda t, s="b": story.append(Paragraph(t, S[s]))
    P("1. Validação computacional", "h1")
    P("Todas as fórmulas possuem testes com resultados conhecidos (tests/statistical/test_indicators.py e test_spatial.py). Resultado da última execução: ver TEST_REPORT.md.")
    P("2. Robustez a limiares (IPEC)", "h1")
    story.append(table([["QL mínimo", "Massa", "IPEC = 100", "Válidos"]] + [[br(r["ql_min"], 2), str(r["massa"]), br(r["ipec100"]), br(r["validos"])] for r in val["ipec_sensibilidade"]], [30, 25, 30, 25]))
    P("3. Sensibilidade classificatória (ISMC)", "h1")
    story.append(table([["Medida", "Ano", "R1", "R2", "R3", "LIT", "ISMC"]] + [[r["medida"][:40], str(r["ano"])] + [br(r["valores"][u], 2) for u in ("R1", "R2", "R3", "LIT")] + [br(r["ismc"], 1)] for r in nac["ismc"]], [55, 12, 17, 17, 17, 17, 15]))
    P("4. Sensibilidade à matriz espacial", "h1")
    story.append(table([["Matriz", "I", "z", "p", "n"]] + [[k, br(v["I"], 3), br(v["z_sim"], 1), br(v["p_sim"], 3), br(v["n"])] for k, v in esp["matrizes"].items()], [30, 25, 25, 25, 25]))
    P("5. Validade convergente/discriminante (Spearman)", "h1")
    m = pd.DataFrame(val["correlacoes_spearman"]["matriz"])
    story.append(table([[""] + list(m.columns)] + [[i] + [br(v, 2) for v in r] for i, r in zip(m.index, m.values)], [28] + [23] * len(m.columns)))
    P(f"n = {val['correlacoes_spearman']['n']} municípios com todos os indicadores.", "small")
    P("6. Variantes do ICIC (Spearman)", "h1")
    v = pd.DataFrame(val["icic_variantes_spearman"])
    story.append(table([[""] + list(v.columns)] + [[i] + [br(x, 3) for x in r] for i, r in zip(v.index, v.values)], [40, 35, 35, 40]))
    P("7. Situação das hipóteses", "h1")
    cel = ParagraphStyle("cel", parent=S["small"], textColor=INK)
    story.append(table([["H", "Situação", "Resultado"]] + [[h["id"], Paragraph(h["status"], cel), Paragraph(h["resultado"], cel)] for h in hip], [12, 50, 100]))
    P("8. Pendências", "h1")
    P("Validade de conteúdo (revisão por especialistas) e validação externa não foram realizadas. Indicadores calculados não estão, por isso, cientificamente validados.")
    for out in (REPORTS / "indicator-validation.pdf", PUBLIC_REPORTS / "indicator-validation.pdf"):
        SimpleDocTemplate(str(out), pagesize=A4, leftMargin=18 * mm, rightMargin=18 * mm, topMargin=18 * mm, bottomMargin=18 * mm,
                          title="Relatório de validação dos indicadores").build(list(story), onLaterPages=footer)


if __name__ == "__main__":
    inaugural()
    validacao()
    print("relatórios gerados")
