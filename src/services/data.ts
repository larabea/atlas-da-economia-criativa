// Acesso aos dados estáticos publicados pelo pipeline (public/data). Sem backend.
const BASE = import.meta.env.BASE_URL;
const cache = new Map<string, Promise<unknown>>();

export function dataUrl(path: string): string {
  return `${BASE}${path.replace(/^\//, "")}`;
}

export function getJSON<T = unknown>(path: string): Promise<T> {
  if (!/^[a-z0-9_./-]+$/i.test(path) || path.includes("..")) {
    return Promise.reject(new Error("Caminho de dados inválido"));
  }
  if (!cache.has(path)) {
    cache.set(
      path,
      fetch(dataUrl(path)).then((r) => {
        if (!r.ok) throw new Error(`Não foi possível carregar ${path} (HTTP ${r.status})`);
        return r.json();
      }),
    );
  }
  return cache.get(path) as Promise<T>;
}

export type Table = { cols: string[]; rows: unknown[][] };

export function rows<T = Record<string, unknown>>(t: Table | null | undefined): T[] {
  if (!t) return [];
  return t.rows.map((r) => Object.fromEntries(t.cols.map((c, i) => [c, r[i]])) as T);
}
