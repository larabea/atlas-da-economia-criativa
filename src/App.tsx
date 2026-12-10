import { lazy } from "react";
import { createHashRouter, RouterProvider } from "react-router-dom";
import { Shell } from "./layouts/Shell";

// HashRouter: rotas internas funcionam no GitHub Pages sem configuração de servidor.
const P = {
  Home: lazy(() => import("./pages/Home")),
  Territorial: lazy(() => import("./pages/Territorial")),
  Municipio: lazy(() => import("./pages/Municipio")),
  Estrutura: lazy(() => import("./pages/Estrutura")),
  Trabalho: lazy(() => import("./pages/Trabalho")),
  Industria: lazy(() => import("./pages/Industria")),
  Dinamicas: lazy(() => import("./pages/Dinamicas")),
  RJ: lazy(() => import("./pages/Fluminense")),
  Governanca: lazy(() => import("./pages/Governanca")),
  Financiamento: lazy(() => import("./pages/Financiamento")),
  Inovacao: lazy(() => import("./pages/Inovacao")),
  Consumo: lazy(() => import("./pages/Consumo")),
  Resiliencia: lazy(() => import("./pages/Resiliencia")),
  Laboratorio: lazy(() => import("./pages/Laboratorio")),
  Indicadores: lazy(() => import("./pages/Indicadores")),
  Relatorios: lazy(() => import("./pages/Relatorios")),
  Relatorio: lazy(() => import("./pages/Relatorio")),
  Dados: lazy(() => import("./pages/Dados")),
  Metodologia: lazy(() => import("./pages/Metodologia")),
  Sobre: lazy(() => import("./pages/Sobre")),
  NotFound: lazy(() => import("./pages/NotFound")),
};

const router = createHashRouter([
  {
    path: "/",
    element: <Shell />,
    children: [
      { index: true, element: <P.Home /> },
      { path: "territorial", element: <P.Territorial /> },
      { path: "municipio/:cod", element: <P.Municipio /> },
      { path: "estrutura", element: <P.Estrutura /> },
      { path: "trabalho", element: <P.Trabalho /> },
      { path: "industria", element: <P.Industria /> },
      { path: "dinamicas", element: <P.Dinamicas /> },
      { path: "rio-de-janeiro", element: <P.RJ /> },
      { path: "governanca", element: <P.Governanca /> },
      { path: "financiamento", element: <P.Financiamento /> },
      { path: "inovacao", element: <P.Inovacao /> },
      { path: "consumo", element: <P.Consumo /> },
      { path: "resiliencia", element: <P.Resiliencia /> },
      { path: "laboratorio", element: <P.Laboratorio /> },
      { path: "indicadores", element: <P.Indicadores /> },
      { path: "relatorios", element: <P.Relatorios /> },
      { path: "relatorio", element: <P.Relatorio /> },
      { path: "dados", element: <P.Dados /> },
      { path: "metodologia", element: <P.Metodologia /> },
      { path: "sobre", element: <P.Sobre /> },
      { path: "*", element: <P.NotFound /> },
    ],
  },
]);

export function App() {
  return <RouterProvider router={router} />;
}
