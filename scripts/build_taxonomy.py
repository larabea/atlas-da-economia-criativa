"""Gera a COAOC v1.0 (Classificação Operacional de Atividades e Ocupações Criativas).

Toda decisão de inclusão/exclusão está codificada aqui, com justificativa,
critério e referência. Cada código é validado contra a lista oficial baixada:
- CNAE 2.0 classes e subclasses: API CNAE do IBGE (servicodados.ibge.gov.br/api/v2/cnae)
- CBO 2002 ocupações: MTE (gov.br/trabalho-e-emprego/.../cbo2002-ocupacao.csv)
Se um código não existir na lista oficial, o script falha (não se inventam códigos).

Camadas aninhadas (universos cumulativos):
  R1 Núcleo criativo  ⊂  R2 = R1 + Criatividade aplicada  ⊂  R3 = R2 + Ecossistema ampliado
Códigos marcados LIT pertencem apenas ao modo de comparação com a literatura
(não integram nenhum recorte COAOC).

Uso: python scripts/build_taxonomy.py
"""
from __future__ import annotations

import json
import sys
from datetime import date
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "data" / "raw"
OUT = ROOT / "config" / "taxonomies"
VERSION = "1.0.0"
REVIEW = date.today().isoformat()

# --------------------------------------------------------------------------------------
# Referências (chaves usadas nas linhas abaixo) — ver config/taxonomies/references.csv
# --------------------------------------------------------------------------------------
REFS = {
    "DCMS2016": "DCMS. Creative Industries Economic Estimates: Methodology. London: Department for Culture, Media and Sport, 2016.",
    "DCMS1998": "DCMS. Creative Industries Mapping Document. London: DCMS, 1998.",
    "UNESCO2009": "UNESCO Institute for Statistics. The 2009 UNESCO Framework for Cultural Statistics. Montreal: UIS, 2009.",
    "UNESCO2025": "UNESCO. Marco de Estatísticas Culturais 2025 (Ecossistema Cultural e Criativo). Paris: UNESCO, 2025 (trad. port. 2026).",
    "UNCTAD2008": "UNCTAD. Creative Economy Report 2008. Geneva: United Nations, 2008.",
    "THROSBY2008": "THROSBY, D. The concentric circles model of the cultural industries. Cultural Trends, v. 17, n. 3, p. 147-164, 2008.",
    "HIGGS2008": "HIGGS, P.; CUNNINGHAM, S.; BAKHSHI, H. Beyond the creative industries: mapping the creative economy in the United Kingdom. London: NESTA, 2008.",
    "FIRJAN2025": "FIRJAN. Mapeamento da Indústria Criativa no Brasil. Rio de Janeiro: Firjan, 2025 (p. 9, Figura 1; p. 48-49).",
    "FIRJAN2026": "FIRJAN. Economia Criativa: conceitos, debates e perspectivas. Relatório Técnico do GT da Indústria Criativa. Rio de Janeiro: Firjan, 2026 (seção 7, p. 44-49).",
    "CONCLA": "IBGE/CONCLA. Classificação Nacional de Atividades Econômicas – CNAE 2.0 (notas explicativas).",
    "CBO2002": "BRASIL. MTE. Classificação Brasileira de Ocupações – CBO 2002.",
}

# --------------------------------------------------------------------------------------
# Atividades (classes CNAE 2.0, código de 5 dígitos com DV, sem pontuação)
# (classe, camada, grupo_unesco, segmento_firjan_correspondente, certeza, justificativa, exclusao_obs)
# camada: 1, 2, 3 ou "LIT" (somente comparação com a literatura)
# --------------------------------------------------------------------------------------
CNAE = [
    # --- R1 Núcleo criativo: criação e produção simbólica direta
    ("90019", 1, "Performance e celebração", "Artes Cênicas", "alta",
     "Produção e execução de espetáculos (teatro, dança, música ao vivo, circo): criação simbólica direta.", ""),
    ("90027", 1, "Artes visuais e artesanato", "Patrimônio & Artes", "alta",
     "Criação artística (artes plásticas, escrita, composição por conta própria).", ""),
    ("90035", 1, "Performance e celebração", "Artes Cênicas", "média",
     "Gestão de espaços para artes cênicas e espetáculos; incluída no núcleo por ser indissociável da produção cênica (THROSBY2008; DCMS2016).",
     "Fronteira com suporte/infraestrutura; testada no Laboratório."),
    ("91015", 1, "Patrimônio cultural e natural", "Patrimônio & Artes", "alta",
     "Bibliotecas e arquivos: guarda e difusão de patrimônio documental (UNESCO2009).", ""),
    ("91023", 1, "Patrimônio cultural e natural", "Patrimônio & Artes", "alta",
     "Museus, restauração artística e conservação de lugares e prédios históricos.", ""),
    ("59111", 1, "Audiovisual e mídias interativas", "Audiovisual", "alta",
     "Produção cinematográfica, de vídeos e de programas de TV.", ""),
    ("59120", 1, "Audiovisual e mídias interativas", "Audiovisual", "alta",
     "Pós-produção audiovisual (edição, finalização, efeitos).", ""),
    ("59201", 1, "Audiovisual e mídias interativas", "Música", "alta",
     "Gravação de som e edição de música.", ""),
    ("60101", 1, "Audiovisual e mídias interativas", "Audiovisual", "média",
     "Rádio: produção e difusão de conteúdo simbólico (UNESCO2009; DCMS2016).", "Inclui difusão; mantida no núcleo pela produção de conteúdo."),
    ("60217", 1, "Audiovisual e mídias interativas", "Audiovisual", "média",
     "Televisão aberta: produção e programação de conteúdo.", ""),
    ("60225", 1, "Audiovisual e mídias interativas", "Audiovisual", "média",
     "Programadoras e atividades relacionadas à TV por assinatura.", "Inclui empacotamento de canais."),
    ("58115", 1, "Livros e imprensa", "Editorial", "alta", "Edição de livros.", ""),
    ("58123", 1, "Livros e imprensa", "Editorial", "alta", "Edição de jornais.", ""),
    ("58131", 1, "Livros e imprensa", "Editorial", "alta", "Edição de revistas.", ""),
    ("58212", 1, "Livros e imprensa", "Editorial", "alta", "Edição integrada à impressão de livros.", ""),
    ("58221", 1, "Livros e imprensa", "Editorial", "alta", "Edição integrada à impressão de jornais.", ""),
    ("58239", 1, "Livros e imprensa", "Editorial", "alta", "Edição integrada à impressão de revistas.", ""),
    ("63917", 1, "Livros e imprensa", "Editorial", "média", "Agências de notícias: produção jornalística.", ""),
    ("74102", 1, "Design e serviços criativos", "Design", "alta", "Design e decoração de interiores.", ""),
    ("74200", 1, "Artes visuais e artesanato", "Audiovisual", "alta", "Atividades fotográficas e similares.", ""),
    ("71111", 1, "Design e serviços criativos", "Arquitetura", "alta", "Serviços de arquitetura.", ""),
    ("73114", 1, "Design e serviços criativos", "Publicidade & Marketing", "alta",
     "Agências de publicidade: criação de campanhas (DCMS2016).", ""),
    # --- R2 Criatividade aplicada: criatividade, design e conhecimento como insumo produtivo
    ("73122", 2, "Design e serviços criativos", "Publicidade & Marketing", "média",
     "Agenciamento de espaços para publicidade (mídia); componente aplicado da publicidade.", ""),
    ("73190", 2, "Design e serviços criativos", "Publicidade & Marketing", "média",
     "Atividades de publicidade não especificadas (promoção, marketing direto).", ""),
    ("62015", 2, "Audiovisual e mídias interativas", "TIC", "média",
     "Desenvolvimento de software sob encomenda (DCMS2016: IT, software and computer services).",
     "Fronteira economia criativa × economia do conhecimento (FIRJAN2026, p. 48)."),
    ("62023", 2, "Audiovisual e mídias interativas", "TIC", "média",
     "Desenvolvimento e licenciamento de software customizável.", "Idem."),
    ("62031", 2, "Audiovisual e mídias interativas", "TIC", "média",
     "Software não customizável; inclui desenvolvimento de jogos eletrônicos (FIRJAN2025, p. 52).", "Idem."),
    ("63194", 2, "Audiovisual e mídias interativas", "TIC", "baixa",
     "Portais, provedores de conteúdo e outros serviços de informação na internet: produção/curadoria de conteúdo digital.",
     "Classe heterogênea (inclui buscadores e e-mail) — FIRJAN2025, p. 52."),
    ("32116", 2, "Artes visuais e artesanato", "Moda", "média",
     "Joalheria e ourivesaria: manufatura intensiva em design.", ""),
    ("32124", 2, "Artes visuais e artesanato", "Moda", "baixa", "Bijuterias: manufatura com componente de design.", ""),
    ("58191", 2, "Livros e imprensa", "Editorial", "baixa",
     "Edição de cadastros, listas e outros produtos gráficos.", "Conteúdo simbólico fraco; mantida pela atividade editorial."),
    ("58298", 2, "Livros e imprensa", "Editorial", "baixa", "Edição integrada à impressão de cadastros e listas.", "Idem."),
    # --- R3 Ecossistema ampliado: infraestrutura, distribuição, circulação, formação e suporte
    ("59138", 3, "Audiovisual e mídias interativas", "Audiovisual", "alta", "Distribuição cinematográfica e de vídeo.", ""),
    ("59146", 3, "Audiovisual e mídias interativas", "Audiovisual", "alta", "Exibição cinematográfica.", ""),
    ("18113", 3, "Livros e imprensa", "Editorial", "média", "Impressão de jornais, livros e revistas: suporte à cadeia editorial.", ""),
    ("18300", 3, "Audiovisual e mídias interativas", "Música", "média", "Reprodução de materiais gravados em qualquer suporte.", ""),
    ("32205", 3, "Performance e celebração", "Música", "média", "Fabricação de instrumentos musicais (UNESCO2009: equipamentos e materiais de apoio).", ""),
    ("47610", 3, "Livros e imprensa", "Editorial", "baixa", "Comércio varejista de livros, jornais, revistas e papelaria.", "Inclui papelaria (não criativa)."),
    ("47628", 3, "Audiovisual e mídias interativas", "Música", "média", "Comércio varejista de discos, CDs, DVDs e fitas.", ""),
    ("77225", 3, "Audiovisual e mídias interativas", "Audiovisual", "média", "Aluguel de fitas de vídeo, DVDs e similares.", ""),
    ("85929", 3, "Educação cultural (transversal)", "Expressões Culturais", "alta", "Ensino de arte e cultura (UNESCO2009: domínio transversal de educação).", ""),
    ("94936", 3, "Performance e celebração", "Expressões Culturais", "média", "Organizações associativas ligadas à cultura e à arte.", ""),
    # --- LIT: apenas modo de comparação com a literatura (correspondências com descrições da Firjan 2025)
    ("72100", "LIT", "—", "Pesquisa & Desenvolvimento", "—", "P&D em ciências físicas e naturais (FIRJAN2025, área Tecnologia).",
     "Excluída da COAOC: economia do conhecimento não é automaticamente criativa (FIRJAN2026, p. 48)."),
    ("72207", "LIT", "—", "Pesquisa & Desenvolvimento", "—", "P&D em ciências sociais e humanas.", "Idem."),
    ("73203", "LIT", "—", "Publicidade & Marketing", "—", "Pesquisas de mercado e de opinião (FIRJAN2025, p. 9: segmento P&M inclui pesquisa de mercado).",
     "Excluída da COAOC: componente simbólico-cultural não determinante."),
    ("82300", "LIT", "—", "Publicidade & Marketing", "—", "Organização de eventos, exceto culturais e esportivos (FIRJAN2025, p. 9).",
     "Excluída da COAOC: a própria classe exclui eventos culturais."),
]

# --------------------------------------------------------------------------------------
# Ocupações (CBO 2002). Família (4 dígitos) inclui todas as ocupações, salvo exceções.
# (codigo, camada, grupo, segmento_firjan, certeza, justificativa, observacao)
# --------------------------------------------------------------------------------------
CBO_FAM = [
    ("2611", 1, "Livros e imprensa", "Editorial", "alta", "Jornalismo: produção intelectual e simbólica.", ""),
    ("2614", 1, "Livros e imprensa", "Editorial", "média", "Tradutores e intérpretes: produção intelectual (DCMS2016: authors, writers and translators).", ""),
    ("2615", 1, "Livros e imprensa", "Editorial", "alta", "Profissionais da escrita.", ""),
    ("2616", 1, "Livros e imprensa", "Editorial", "alta", "Editores.", ""),
    ("2617", 1, "Audiovisual e mídias interativas", "Audiovisual", "alta", "Locutores, comentaristas e repórteres de mídias audiovisuais.", ""),
    ("2618", 1, "Artes visuais e artesanato", "Audiovisual", "alta", "Fotógrafos profissionais.", ""),
    ("2619", 1, "Audiovisual e mídias interativas", "Audiovisual", "alta", "Assistentes de direção (TV) e continuístas.", ""),
    ("2621", 1, "Performance e celebração", "Patrimônio & Artes", "alta", "Produtores artísticos e culturais.", ""),
    ("2622", 1, "Performance e celebração", "Artes Cênicas", "alta", "Diretores de espetáculos.", ""),
    ("2623", 1, "Performance e celebração", "Artes Cênicas", "alta", "Cenógrafos.", ""),
    ("2624", 1, "Artes visuais e artesanato", "Design", "alta", "Artistas visuais, designers (gráfico, produto, moda) e conservadores-restauradores.", ""),
    ("2625", 1, "Performance e celebração", "Artes Cênicas", "alta", "Atores.", ""),
    ("2626", 1, "Performance e celebração", "Música", "alta", "Compositores, arranjadores, regentes e musicólogos.", ""),
    ("2627", 1, "Performance e celebração", "Música", "alta", "Músicos intérpretes.", ""),
    ("2628", 1, "Performance e celebração", "Artes Cênicas", "alta", "Artistas da dança.", ""),
    ("2629", 1, "Design e serviços criativos", "Design", "alta", "Designer de interiores de nível superior.", ""),
    ("2141", 1, "Design e serviços criativos", "Arquitetura", "alta", "Arquitetos e urbanistas.", ""),
    ("3721", 1, "Audiovisual e mídias interativas", "Audiovisual", "alta", "Captadores de imagens em movimento.", ""),
    ("3731", 1, "Audiovisual e mídias interativas", "Audiovisual", "média", "Técnicos de operação de registros sonoros/audiovisuais.", ""),
    ("3741", 1, "Audiovisual e mídias interativas", "Música", "média", "Técnicos em áudio.", ""),
    ("3742", 1, "Performance e celebração", "Artes Cênicas", "média", "Técnicos em cenografia.", ""),
    ("3744", 1, "Audiovisual e mídias interativas", "Audiovisual", "alta", "Montagem, edição e finalização de mídia audiovisual.", ""),
    ("3751", 1, "Design e serviços criativos", "Design", "alta", "Designers de interiores, vitrines e visual merchandising.", ""),
    ("3761", 1, "Performance e celebração", "Expressões Culturais", "alta", "Dançarinos tradicionais e populares.", ""),
    ("3762", 1, "Performance e celebração", "Artes Cênicas", "alta", "Artistas de circo.", ""),
    ("3763", 1, "Performance e celebração", "Artes Cênicas", "média", "Apresentadores de eventos, programas e espetáculos.", ""),
    ("7911", 1, "Artes visuais e artesanato", "Expressões Culturais", "alta", "Artesãos.", ""),
    ("2613", 2, "Patrimônio cultural e natural", "Patrimônio & Artes", "alta", "Arquivistas e museólogos: gestão do patrimônio.", ""),
    ("2534", 2, "Design e serviços criativos", "Publicidade & Marketing", "média", "Profissionais de mídias digitais (CBO incluída em 2021).", ""),
    ("3185", 2, "Design e serviços criativos", "Arquitetura", "média", "Desenhistas projetistas de construção civil e arquitetura.", ""),
    ("3186", 2, "Design e serviços criativos", "Design", "média", "Desenhistas projetistas da mecânica.", ""),
    ("3187", 2, "Design e serviços criativos", "Design", "média", "Desenhistas projetistas da eletrônica.", ""),
    ("3188", 2, "Design e serviços criativos", "Moda", "média", "Desenhistas projetistas e modelistas (móveis, roupas, calçados).", ""),
    ("7510", 2, "Artes visuais e artesanato", "Moda", "média", "Joalheiros e lapidadores de gemas.", ""),
    ("7511", 2, "Artes visuais e artesanato", "Moda", "média", "Artesãos de metais preciosos e semipreciosos.", ""),
    ("7681", 2, "Artes visuais e artesanato", "Moda", "baixa", "Tecelagem manual, tricô, crochê, rendas.", ""),
    ("7682", 2, "Artes visuais e artesanato", "Moda", "baixa", "Confecção artesanal de peças e tecidos.", ""),
    ("7683", 2, "Artes visuais e artesanato", "Moda", "baixa", "Confecção artesanal de calçados e artefatos de couro.", ""),
    ("3171", 2, "Audiovisual e mídias interativas", "TIC", "média", "Desenvolvedores web, de sistemas e de multimídia (inclui desenvolvedor de jogos — FIRJAN2025, p. 53).", ""),
    ("2124", 2, "Audiovisual e mídias interativas", "TIC", "baixa", "Analistas de TI (desenvolvimento de sistemas).", "Fronteira economia do conhecimento."),
    ("2612", 3, "Patrimônio cultural e natural", "Patrimônio & Artes", "média", "Bibliotecários e documentalistas: infraestrutura informacional.", ""),
    ("3711", 3, "Patrimônio cultural e natural", "Patrimônio & Artes", "média", "Técnicos em biblioteconomia.", ""),
    ("3712", 3, "Patrimônio cultural e natural", "Patrimônio & Artes", "média", "Técnicos em museologia.", ""),
    ("3713", 3, "Livros e imprensa", "Editorial", "média", "Técnicos em artes gráficas.", ""),
    ("3743", 3, "Audiovisual e mídias interativas", "Audiovisual", "média", "Operadores de aparelhos de projeção.", ""),
    ("3732", 3, "Audiovisual e mídias interativas", "Audiovisual", "média", "Supervisores e técnicos em mídias audiovisuais.", ""),
    ("3180", 3, "Design e serviços criativos", "Design", "baixa", "Desenhistas técnicos em geral (suporte ao projeto).", ""),
    ("3181", 3, "Design e serviços criativos", "Arquitetura", "baixa", "Desenhistas técnicos da construção civil e arquitetura.", ""),
    ("3184", 3, "Design e serviços criativos", "Design", "baixa", "Desenhistas técnicos de produtos e serviços diversos.", ""),
    ("7661", 3, "Livros e imprensa", "Editorial", "baixa", "Pré-impressão gráfica.", ""),
    ("7687", 3, "Livros e imprensa", "Editorial", "baixa", "Encadernadores e recuperadores de livros.", ""),
    # LIT: apenas comparação com a literatura (Firjan 2025)
    ("1423", "LIT", "—", "Publicidade & Marketing", "—", "Gerentes de comercialização, marketing e comunicação.", "Função gerencial; não determinantemente criativa."),
    ("1425", "LIT", "—", "TIC", "—", "Gerentes de TI (FIRJAN2025, Tabela 2).", "Idem."),
    ("2031", "LIT", "—", "Pesquisa & Desenvolvimento", "—", "Pesquisadores das ciências naturais e exatas.", "Economia do conhecimento."),
    ("2032", "LIT", "—", "Pesquisa & Desenvolvimento", "—", "Pesquisadores de engenharia e tecnologia.", "Idem."),
    ("2033", "LIT", "—", "Biotecnologia", "—", "Pesquisadores das ciências da saúde.", "Idem."),
    ("2035", "LIT", "—", "Pesquisa & Desenvolvimento", "—", "Pesquisadores das ciências sociais e humanas.", "Idem."),
    ("3764", "LIT", "—", "Moda", "—", "Modelos.", "Excluída: não é ocupação de criação."),
]
# Exceções e ocupações isoladas (código de 6 dígitos)
CBO_OCC = [
    ("253110", 1, "Design e serviços criativos", "Publicidade & Marketing", "alta", "Redator de publicidade.", ""),
    ("253115", 1, "Design e serviços criativos", "Publicidade & Marketing", "alta", "Publicitário.", ""),
    ("253125", 1, "Design e serviços criativos", "Publicidade & Marketing", "alta", "Diretor de arte (publicidade).", ""),
    ("253130", 1, "Design e serviços criativos", "Publicidade & Marketing", "alta", "Diretor de criação.", ""),
    ("253120", 2, "Design e serviços criativos", "Publicidade & Marketing", "média", "Diretor de mídia (publicidade).", ""),
    ("253135", "LIT", "—", "Publicidade & Marketing", "—", "Diretor de contas.", "Função comercial."),
    ("253140", "LIT", "—", "Publicidade & Marketing", "—", "Agenciador de propaganda.", "Função comercial."),
    ("212405", 2, "Audiovisual e mídias interativas", "TIC", "baixa", "Analista de desenvolvimento de sistemas.", "Fronteira."),
    ("271105", "LIT", "—", "Expressões Culturais", "—", "Chefe de cozinha (FIRJAN2025, p. 49: subgrupo Gastronomia).",
     "Excluída da COAOC: CBO não distingue gastronomia de base simbólico-cultural (FIRJAN2026, p. 47)."),
    ("510130", "LIT", "—", "Expressões Culturais", "—", "Chefe de bar (FIRJAN2025, p. 49).", "Idem."),
    ("840120", "LIT", "—", "Expressões Culturais", "—", "Chefe de confeitaria (FIRJAN2025, p. 49).", "Idem."),
    ("325005", "LIT", "—", "Expressões Culturais", "—", "Enólogo (FIRJAN2025, p. 49).", "Idem."),
]
# Ocupações excluídas dentro de famílias incluídas
CBO_EXCLUDE = {
    "317115": "Programador de máquinas-ferramenta com comando numérico: não é desenvolvimento de software criativo.",
    "212410": "Analista de redes: infraestrutura de TI.",
    "212415": "Analista de sistemas de automação: automação industrial.",
    "212420": "Analista de suporte computacional: suporte técnico.",
    "212425": "Arquiteto de soluções de TI: infraestrutura.",
    "212430": "Analista de testes de TI.",
}


def load_official():
    cls = json.loads((RAW / "ibge_cnae" / "cnae_classes.json").read_text(encoding="utf-8"))
    sub = json.loads((RAW / "ibge_cnae" / "cnae_subclasses.json").read_text(encoding="utf-8"))
    cnae_cls = {c["id"]: c["descricao"] for c in cls}
    cnae_sub = [(s["id"], s["descricao"], s["classe"]["id"]) for s in sub]
    occ = pd.read_csv(RAW / "mte_cbo" / "cbo2002-ocupacao.csv", sep=";", encoding="latin1", dtype=str)
    occ.columns = ["cod", "titulo"]
    fam = pd.read_csv(RAW / "mte_cbo" / "cbo2002-familia.csv", sep=";", encoding="latin1", dtype=str)
    fam.columns = ["cod", "titulo"]
    return cnae_cls, cnae_sub, occ, fam


def recorte(c):
    return {1: "R1_nucleo", 2: "R2_aplicada", 3: "R3_ecossistema", "LIT": "LIT_comparacao"}[c]


def main() -> None:
    cnae_cls, cnae_sub, occ, fam = load_official()
    errors = []
    rows_cnae = []
    for (cod, cam, grupo, seg, cert, just, obs) in CNAE:
        if cod not in cnae_cls:
            errors.append(f"CNAE classe inexistente: {cod}")
            continue
        subs = [s for s in cnae_sub if s[2] == cod]
        for sid, sdesc, _ in subs:
            rows_cnae.append({
                "codigo_oficial": sid, "nivel": "subclasse", "cnae_classe": cod,
                "descricao": sdesc.capitalize(), "descricao_classe": cnae_cls[cod].capitalize(),
                "sistema": "CNAE", "versao_sistema": "2.0 (subclasses 2.3)",
                "grupo": grupo, "recorte": recorte(cam), "camada": str(cam),
                "segmento_firjan_correspondente": seg,
                "justificativa": just,
                "criterio_inclusao": {1: "Criação/produção simbólica direta", 2: "Criatividade/design como insumo produtivo relevante",
                                      3: "Infraestrutura, circulação, formação ou suporte", "LIT": "Correspondência com recorte da literatura"}[cam],
                "criterio_exclusao": obs or "—",
                "referencia": "CONCLA; " + ("FIRJAN2025" if seg else ""),
                "grau_certeza": cert, "observacoes": obs, "versao_coaoc": VERSION, "data_revisao": REVIEW,
            })
    occ_set = dict(zip(occ.cod, occ.titulo))
    fam_set = dict(zip(fam.cod, fam.titulo))
    rows_cbo = {}
    for (f, cam, grupo, seg, cert, just, obs) in CBO_FAM:
        if f not in fam_set:
            errors.append(f"CBO família inexistente: {f}")
            continue
        for oc, tit in occ_set.items():
            if oc[:4] == f and oc not in CBO_EXCLUDE:
                rows_cbo[oc] = dict(codigo_oficial=oc, nivel="ocupação", familia=f, familia_titulo=fam_set[f], descricao=tit,
                                    sistema="CBO", versao_sistema="2002 (atualizações MTE)", grupo=grupo, recorte=recorte(cam),
                                    camada=str(cam), segmento_firjan_correspondente=seg, justificativa=just,
                                    criterio_inclusao="Família incluída integralmente", criterio_exclusao="—",
                                    referencia="CBO2002", grau_certeza=cert, observacoes=obs,
                                    versao_coaoc=VERSION, data_revisao=REVIEW)
    for (oc, cam, grupo, seg, cert, just, obs) in CBO_OCC:
        if oc not in occ_set:
            errors.append(f"CBO ocupação inexistente: {oc}")
            continue
        rows_cbo[oc] = dict(codigo_oficial=oc, nivel="ocupação", familia=oc[:4], familia_titulo=fam_set.get(oc[:4], ""),
                            descricao=occ_set[oc], sistema="CBO", versao_sistema="2002 (atualizações MTE)", grupo=grupo,
                            recorte=recorte(cam), camada=str(cam), segmento_firjan_correspondente=seg, justificativa=just,
                            criterio_inclusao="Ocupação selecionada individualmente", criterio_exclusao=obs or "—",
                            referencia="CBO2002", grau_certeza=cert, observacoes=obs, versao_coaoc=VERSION, data_revisao=REVIEW)
    for oc in CBO_EXCLUDE:
        if oc not in occ_set:
            errors.append(f"CBO exclusão inexistente: {oc}")
    if errors:
        print("\n".join(errors))
        sys.exit(1)

    dc = pd.DataFrame(rows_cnae)
    db = pd.DataFrame(sorted(rows_cbo.values(), key=lambda r: r["codigo_oficial"]))
    OUT.mkdir(parents=True, exist_ok=True)
    dc.to_csv(OUT / "coaoc_cnae.csv", index=False)
    db.to_csv(OUT / "coaoc_cbo.csv", index=False)
    # Universos cumulativos
    for nome, cams in (("core", {"1"}), ("applied", {"1", "2"}), ("extended", {"1", "2", "3"})):
        u = pd.concat([
            dc[dc.camada.isin(cams)][["codigo_oficial", "sistema", "cnae_classe", "descricao", "recorte", "grau_certeza"]],
            db[db.camada.isin(cams)][["codigo_oficial", "sistema", "descricao", "recorte", "grau_certeza"]],
        ])
        u.to_csv(OUT / f"{nome}.csv", index=False)
    # Modo de comparação com a literatura (Firjan 2025 — correspondência proposta pelo Atlas)
    fr = pd.concat([
        dc[["codigo_oficial", "sistema", "cnae_classe", "descricao", "segmento_firjan_correspondente", "camada"]],
        db[["codigo_oficial", "sistema", "descricao", "segmento_firjan_correspondente", "camada"]],
    ])
    fr["area_firjan"] = fr.segmento_firjan_correspondente.map({
        "Publicidade & Marketing": "Consumo", "Arquitetura": "Consumo", "Design": "Consumo", "Moda": "Consumo",
        "Editorial": "Mídia", "Audiovisual": "Mídia",
        "Patrimônio & Artes": "Cultura", "Música": "Cultura", "Artes Cênicas": "Cultura", "Expressões Culturais": "Cultura",
        "Pesquisa & Desenvolvimento": "Tecnologia", "Biotecnologia": "Tecnologia", "TIC": "Tecnologia"})
    fr["nota"] = ("Classificação de referência: Firjan (2025), 4 áreas e 13 segmentos (p. 9). Correspondência código a código "
                  "PROPOSTA PELO ATLAS a partir das descrições publicadas; a lista oficial de códigos da Firjan não consta "
                  "dos documentos consultados e esta tabela NÃO a reproduz.")
    fr.to_csv(OUT / "firjan_reference.csv", index=False)
    # Crosswalk classe CNAE -> subclasses e CBO família -> ocupações
    cw = pd.concat([
        dc[["cnae_classe", "codigo_oficial"]].rename(columns={"cnae_classe": "origem", "codigo_oficial": "destino"}).assign(tipo="CNAE classe→subclasse"),
        db[["familia", "codigo_oficial"]].rename(columns={"familia": "origem", "codigo_oficial": "destino"}).assign(tipo="CBO família→ocupação"),
    ])
    cw.to_csv(OUT / "crosswalk.csv", index=False)
    pd.DataFrame([{"chave": k, "referencia_abnt": v} for k, v in REFS.items()]).to_csv(OUT / "references.csv", index=False)
    # Lista de classes (para CEMPRE, que é publicado no nível de classe)
    cls_rows = [{"cnae_classe": c, "descricao": cnae_cls[c].capitalize(), "camada": str(cam), "recorte": recorte(cam),
                 "grupo": g, "segmento_firjan_correspondente": s, "grau_certeza": ce, "justificativa": j}
                for (c, cam, g, s, ce, j, o) in CNAE]
    pd.DataFrame(cls_rows).to_csv(OUT / "coaoc_cnae_classes.csv", index=False)
    print(f"COAOC {VERSION}: {len(dc)} subclasses CNAE ({len(CNAE)} classes), {len(db)} ocupações CBO — validadas contra listas oficiais.")
    print(dc.groupby("recorte").cnae_classe.nunique().to_dict(), db.groupby("recorte").size().to_dict())


if __name__ == "__main__":
    main()
