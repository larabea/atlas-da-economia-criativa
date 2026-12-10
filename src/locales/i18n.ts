import i18n from "i18next";
import { initReactI18next } from "react-i18next";

// Idioma principal: português brasileiro. Secundário: inglês (navegação e rótulos estruturais).
const pt = {
  nav: {
    g1: "Panorama", g2: "Análises", g3: "Pesquisa e método", g4: "Projeto",
    home: "Visão geral", territorial: "Atlas territorial", estrutura: "Estrutura produtiva", trabalho: "Trabalho e talentos",
    industria: "Criatividade na indústria", dinamicas: "Dinâmicas territoriais", rj: "Economia criativa fluminense",
    governanca: "Governança e instituições", financiamento: "Financiamento", inovacao: "Inovação e internacionalização",
    consumo: "Consumo e circulação", resiliencia: "Dinamismo e resiliência", laboratorio: "Laboratório de pesquisa",
    indicadores: "Indicadores do Atlas", relatorios: "Central de relatórios", biblioteca: "Biblioteca de dados",
    metodologia: "Metodologia", sobre: "Sobre o projeto",
  },
  ui: { search: "Buscar município ou indicador", menu: "Menu", collapse: "Recolher navegação", lang: "English", skip: "Pular para o conteúdo" },
};
const en: typeof pt = {
  nav: {
    g1: "Overview", g2: "Analyses", g3: "Research and method", g4: "Project",
    home: "Overview", territorial: "Territorial atlas", estrutura: "Productive structure", trabalho: "Work and talent",
    industria: "Creativity in industry", dinamicas: "Territorial dynamics", rj: "Rio de Janeiro creative economy",
    governanca: "Governance and institutions", financiamento: "Funding", inovacao: "Innovation and trade",
    consumo: "Consumption and circulation", resiliencia: "Dynamism and resilience", laboratorio: "Research lab",
    indicadores: "Atlas indicators", relatorios: "Reports", biblioteca: "Data library", metodologia: "Methodology", sobre: "About",
  },
  ui: { search: "Search municipality or indicator", menu: "Menu", collapse: "Collapse navigation", lang: "Português", skip: "Skip to content" },
};

let lng = "pt";
try { lng = localStorage.getItem("atlas-lang") ?? "pt"; } catch { /* armazenamento indisponível */ }

i18n.use(initReactI18next).init({ resources: { pt: { translation: pt }, en: { translation: en } }, lng, fallbackLng: "pt", interpolation: { escapeValue: false } });

export default i18n;
