import { safeTip } from "../utils/html";
import { useEffect, useMemo, useRef, useState } from "react";
import maplibregl, { type GeoJSONSource } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { feature } from "topojson-client";
import type { FeatureCollection } from "geojson";
import { getJSON } from "../services/data";
import { isNum } from "../utils/format";

/** Identidade cartográfica própria: sem mapa-base de terceiros; apenas a malha oficial do IBGE. */
const NODATA = "#24282d";

export type Bin = { min: number; max: number; color: string; label: string };

export function quantileBins(values: number[], colors: string[], fmtv: (v: number) => string): Bin[] {
  const v = values.filter(isNum).sort((a, b) => a - b);
  if (!v.length) return [];
  const k = colors.length;
  const qs = Array.from({ length: k + 1 }, (_, i) => v[Math.min(v.length - 1, Math.floor((i / k) * (v.length - 1)))]);
  const bins: Bin[] = [];
  for (let i = 0; i < k; i++) {
    if (i > 0 && qs[i + 1] === qs[i] && bins.length) continue;
    bins.push({ min: qs[i], max: qs[i + 1], color: colors[i], label: `${fmtv(qs[i])} – ${fmtv(qs[i + 1])}` });
  }
  return bins;
}

export function thresholdBins(breaks: number[], colors: string[], fmtv: (v: number) => string): Bin[] {
  const out: Bin[] = [];
  for (let i = 0; i < colors.length; i++) {
    const lo = i === 0 ? -Infinity : breaks[i - 1];
    const hi = i === breaks.length ? Infinity : breaks[i];
    out.push({ min: lo, max: hi, color: colors[i], label: i === 0 ? `< ${fmtv(hi)}` : i === breaks.length ? `≥ ${fmtv(lo)}` : `${fmtv(lo)} – ${fmtv(hi)}` });
  }
  return out;
}

export function colorFor(v: unknown, bins: Bin[]): string {
  if (!isNum(v)) return NODATA;
  for (const b of bins) if (v >= b.min && v <= b.max) return b.color;
  return bins.length ? (v < bins[0].min ? bins[0].color : bins[bins.length - 1].color) : NODATA;
}

type Props = {
  level?: "municipios" | "ufs";
  values: Map<number, unknown>;
  bins?: Bin[];
  categorical?: Map<number, string>;
  labels: Map<number, string>;
  tip: (cod: number) => string;
  onSelect?: (cod: number) => void;
  selected?: number | null;
  focusUF?: number | null;
  className?: string;
  ariaLabel: string;
  legendNoData?: string;
};

let topoCache: Record<string, Promise<FeatureCollection>> = {};
function loadGeo(level: string): Promise<FeatureCollection> {
  if (!topoCache[level]) {
    topoCache[level] = getJSON<any>(`maps/${level}.topo.json`).then((t) => {
      const key = Object.keys(t.objects)[0];
      return feature(t, t.objects[key]) as unknown as FeatureCollection;
    });
  }
  return topoCache[level];
}
export function _resetTopoCache() { topoCache = {}; }

export function ChoroplethMap(p: Props) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const [geo, setGeo] = useState<FeatureCollection | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const level = p.level ?? "municipios";
  const idKey = level === "municipios" ? "cod_mun" : "cod_uf";

  useEffect(() => {
    loadGeo(level).then(setGeo).catch((e) => setErr(String(e.message ?? e)));
  }, [level]);

  const colored = useMemo(() => {
    if (!geo) return null;
    return {
      ...geo,
      features: geo.features
        .filter((f) => !p.focusUF || Math.floor(Number(f.properties?.[idKey]) / (level === "municipios" ? 100000 : 1)) === p.focusUF)
        .map((f) => {
          const id = Number(f.properties?.[idKey]);
          const c = p.categorical ? p.categorical.get(id) ?? NODATA : colorFor(p.values.get(id), p.bins ?? []);
          return { ...f, id, properties: { ...f.properties, id, fill: c } };
        }),
    } as FeatureCollection;
  }, [geo, p.values, p.bins, p.categorical, p.focusUF, idKey, level]);

  const tipRef = useRef(p.tip);
  tipRef.current = p.tip;
  const selRef = useRef(p.onSelect);
  selRef.current = p.onSelect;

  useEffect(() => {
    if (!el.current || !colored) return;
    if (!map.current) {
      const m = new maplibregl.Map({
        container: el.current,
        style: { version: 8, sources: {}, layers: [{ id: "bg", type: "background", paint: { "background-color": "#0e1012" } }] },
        bounds: bbox(colored),
        fitBoundsOptions: { padding: 16 },
        attributionControl: { compact: true, customAttribution: "Malha: IBGE" },
        dragRotate: false,
        pitchWithRotate: false,
      });
      m.touchZoomRotate.disableRotation();
      m.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
      map.current = m;
      const popup = new maplibregl.Popup({ closeButton: false, closeOnClick: false, maxWidth: "280px" });
      m.on("load", () => {
        m.addSource("t", { type: "geojson", data: colored });
        m.addLayer({ id: "fill", type: "fill", source: "t", paint: { "fill-color": ["get", "fill"], "fill-opacity": 0.95 } });
        m.addLayer({ id: "line", type: "line", source: "t", paint: { "line-color": "#111315", "line-width": level === "municipios" ? 0.15 : 0.8 } });
        m.addLayer({ id: "sel", type: "line", source: "t", paint: { "line-color": "#D5B56D", "line-width": 2 }, filter: ["==", ["get", "id"], -1] });
        m.on("mousemove", "fill", (e) => {
          const f = e.features?.[0];
          if (!f) return;
          m.getCanvas().style.cursor = "pointer";
          popup.setLngLat(e.lngLat).setHTML(safeTip(tipRef.current(Number(f.properties?.id)))).addTo(m);
        });
        m.on("mouseleave", "fill", () => { m.getCanvas().style.cursor = ""; popup.remove(); });
        m.on("click", "fill", (e) => { const f = e.features?.[0]; if (f && selRef.current) selRef.current(Number(f.properties?.id)); });
      });
    } else {
      const m = map.current;
      const apply = () => {
        (m.getSource("t") as GeoJSONSource | undefined)?.setData(colored);
        m.fitBounds(bbox(colored), { padding: 16, duration: 0 });
      };
      if (m.isStyleLoaded()) apply(); else m.once("load", apply);
    }
  }, [colored, level]);

  useEffect(() => {
    const m = map.current;
    if (!m) return;
    const f = () => m.getLayer("sel") && m.setFilter("sel", ["==", ["get", "id"], p.selected ?? -1]);
    if (m.isStyleLoaded()) f(); else m.once("load", f);
  }, [p.selected]);

  useEffect(() => () => { map.current?.remove(); map.current = null; }, []);

  if (err) return <div className="empty err" role="alert"><strong>Malha geográfica indisponível.</strong>{err}</div>;
  return (
    <div>
      <div ref={el} className={`map ${p.className ?? ""}`} role="region" aria-label={p.ariaLabel} />
      {p.bins && (
        <div className="legend" aria-label="Legenda">
          {p.bins.map((b) => <span key={b.label}><i style={{ background: b.color }} />{b.label}</span>)}
          <span><i style={{ background: NODATA }} />{p.legendNoData ?? "Dado indisponível"}</span>
        </div>
      )}
    </div>
  );
}

function bbox(fc: FeatureCollection): [number, number, number, number] {
  let x0 = 180, y0 = 90, x1 = -180, y1 = -90;
  const walk = (c: any) => {
    if (typeof c[0] === "number") { x0 = Math.min(x0, c[0]); x1 = Math.max(x1, c[0]); y0 = Math.min(y0, c[1]); y1 = Math.max(y1, c[1]); }
    else c.forEach(walk);
  };
  fc.features.forEach((f: any) => walk(f.geometry.coordinates));
  if (x0 > x1) return [-74, -34, -34, 6];
  return [x0, y0, x1, y1];
}
