import { Suspense, useEffect, useMemo, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Languages, Menu, PanelLeftClose, PanelLeftOpen, Search } from "lucide-react";
import { useMunicipios } from "../stores/panel";
import { Loading } from "../components/Provenance";

export const ROUTES: { path: string; key: string; group: string }[] = [
  { path: "/", key: "home", group: "g1" },
  { path: "/territorial", key: "territorial", group: "g1" },
  { path: "/estrutura", key: "estrutura", group: "g2" },
  { path: "/trabalho", key: "trabalho", group: "g2" },
  { path: "/industria", key: "industria", group: "g2" },
  { path: "/dinamicas", key: "dinamicas", group: "g2" },
  { path: "/rio-de-janeiro", key: "rj", group: "g2" },
  { path: "/governanca", key: "governanca", group: "g2" },
  { path: "/financiamento", key: "financiamento", group: "g2" },
  { path: "/inovacao", key: "inovacao", group: "g2" },
  { path: "/consumo", key: "consumo", group: "g2" },
  { path: "/resiliencia", key: "resiliencia", group: "g2" },
  { path: "/laboratorio", key: "laboratorio", group: "g3" },
  { path: "/indicadores", key: "indicadores", group: "g3" },
  { path: "/relatorios", key: "relatorios", group: "g3" },
  { path: "/dados", key: "biblioteca", group: "g3" },
  { path: "/metodologia", key: "metodologia", group: "g3" },
  { path: "/sobre", key: "sobre", group: "g4" },
];

export function Shell() {
  const { t, i18n } = useTranslation();
  const loc = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => { setOpen(false); window.scrollTo(0, 0); }, [loc.pathname]);
  const current = ROUTES.find((r) => r.path === loc.pathname);
  const toggleLang = () => {
    const n = i18n.language === "pt" ? "en" : "pt";
    i18n.changeLanguage(n);
    try { localStorage.setItem("atlas-lang", n); } catch { /* ignora */ }
    document.documentElement.lang = n === "pt" ? "pt-BR" : "en";
  };
  let lastGroup = "";
  return (
    <div className={`shell ${collapsed ? "collapsed" : ""}`}>
      <a className="skip" href="#conteudo" onClick={(e) => { e.preventDefault(); document.getElementById("conteudo")?.focus(); }}>{t("ui.skip")}</a>
      <nav className={`side ${open ? "open" : ""}`} aria-label="Navegação principal">
        <Link to="/" className="brand" aria-label="Atlas da Economia Criativa Brasileira, página inicial">
          <svg width="28" height="28" viewBox="0 0 32 32" aria-hidden><path d="M6 24 L13 9 L18 19 L22 13 L26 24 Z" fill="none" stroke="#79B7A3" strokeWidth="2.2" strokeLinejoin="round" /><circle cx="22" cy="13" r="2.2" fill="#D5B56D" /></svg>
          <span className="brand-name">Atlas da Economia Criativa Brasileira<span>Inteligência econômica, territorial, produtiva e institucional</span></span>
        </Link>
        <div className="nav">
          {ROUTES.map((r) => {
            const head = r.group !== lastGroup ? <div className="nav-group" key={`g${r.group}`}>{t(`nav.${r.group}`)}</div> : null;
            lastGroup = r.group;
            return (
              <div key={r.path}>
                {head}
                <NavLink to={r.path} end title={t(`nav.${r.key}`)}>
                  <span className="lbl">{t(`nav.${r.key}`)}</span>
                </NavLink>
              </div>
            );
          })}
        </div>
      </nav>
      <div className="main">
        <header className="topbar">
          <button className="iconbtn mobile-only" onClick={() => setOpen(true)} aria-label={t("ui.menu")}><Menu size={16} /></button>
          <button className="iconbtn desktop-only" onClick={() => setCollapsed((c) => !c)} aria-label={t("ui.collapse")} aria-pressed={collapsed}>
            {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
          </button>
          <div className="crumbs" aria-label="Você está em">
            <Link to="/">Atlas</Link>
            {current && current.path !== "/" && <> / {t(`nav.${current.key}`)}</>}
            {loc.pathname.startsWith("/municipio/") && <> / <Link to="/territorial">{t("nav.territorial")}</Link> / Ficha municipal</>}
          </div>
          <SearchBox />
          <button className="iconbtn" onClick={toggleLang} aria-label="Alternar idioma"><Languages size={14} /> {t("ui.lang")}</button>
        </header>
        <main id="conteudo" className="content" tabIndex={-1}>
          <Suspense fallback={<Loading />}><Outlet /></Suspense>
        </main>
      </div>
      <style>{`.mobile-only{display:none}@media (max-width:820px){.mobile-only{display:inline-flex}.desktop-only{display:none}}`}</style>
    </div>
  );
}

const INDICADORES = ["QL", "IDRC", "IDSC", "IPEC", "IRCC", "ICIC", "IEFC", "IACF", "ICCT", "ISMC", "ITCI", "IICC", "IVOC", "IDFT", "IREC", "IPDC", "Moran", "Shift-share"];

function SearchBox() {
  const { t } = useTranslation();
  const nav = useNavigate();
  const { list } = useMunicipios();
  const [q, setQ] = useState("");
  const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const hits = useMemo(() => {
    if (q.trim().length < 2) return [];
    const n = norm(q.trim());
    const ind = INDICADORES.filter((i) => norm(i).includes(n)).map((i) => ({ k: `i-${i}`, label: `Indicador ${i}`, to: `/indicadores?id=${encodeURIComponent(i.toLowerCase())}` }));
    const mun = list.filter((m) => norm(m.nome).startsWith(n) || norm(m.nome).includes(` ${n}`)).slice(0, 8)
      .map((m) => ({ k: `m-${m.cod_mun}`, label: `${m.nome} (${m.uf})`, to: `/municipio/${m.cod_mun}` }));
    return [...ind.slice(0, 3), ...mun];
  }, [q, list]);
  return (
    <div style={{ position: "relative" }} role="search">
      <label style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}>
        <Search size={14} aria-hidden />
        <span className="sr" style={{ position: "absolute", left: -9999 }}>{t("ui.search")}</span>
        <input type="search" role="combobox" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("ui.search")} style={{ minWidth: "min(16rem, 40vw)" }}
          aria-autocomplete="list" aria-controls={hits.length > 0 ? "busca-resultados" : undefined} aria-expanded={hits.length > 0}
          onKeyDown={(e) => { if (e.key === "Enter" && hits[0]) { nav(hits[0].to); setQ(""); } }} />
      </label>
      {hits.length > 0 && (
        <ul id="busca-resultados" role="listbox" style={{ position: "absolute", right: 0, top: "2.4rem", background: "#191C20", border: "1px solid #2f343a", listStyle: "none", margin: 0, padding: "0.25rem 0", minWidth: "16rem", zIndex: 40 }}>
          {hits.map((h) => (
            <li key={h.k} role="option" aria-selected={false}>
              <Link to={h.to} onClick={() => setQ("")} style={{ display: "block", padding: "0.35rem 0.75rem", textDecoration: "none", fontSize: "0.88rem" }}>{h.label}</Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
