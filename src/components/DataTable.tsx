import { useMemo, useState } from "react";
import {
  flexRender, getCoreRowModel, getPaginationRowModel, getSortedRowModel, useReactTable,
  type ColumnDef, type SortingState,
} from "@tanstack/react-table";

type Col<T> = { key: keyof T & string; label: string; fmt?: (v: any, row: T) => string; num?: boolean };

export function DataTable<T extends Record<string, any>>({ data, cols, pageSize = 25, caption }: {
  data: T[]; cols: Col<T>[]; pageSize?: number; caption: string;
}) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const columns = useMemo<ColumnDef<T>[]>(() => cols.map((c) => ({
    accessorKey: c.key,
    header: c.label,
    sortingFn: c.num ? "basic" : "alphanumeric",
    sortUndefined: "last",
    cell: (info) => (c.fmt ? c.fmt(info.getValue(), info.row.original) : String(info.getValue() ?? "—")),
    meta: { num: c.num },
  })), [cols]);
  const table = useReactTable({
    data, columns, state: { sorting }, onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(), getSortedRowModel: getSortedRowModel(), getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize } },
  });
  return (
    <div>
      <div className="tablewrap">
        <table className="data">
          <caption className="meta" style={{ textAlign: "left", padding: "0.4rem 0" }}>{caption}</caption>
          <thead>
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id}>
                {hg.headers.map((h) => {
                  const num = (h.column.columnDef.meta as any)?.num;
                  const s = h.column.getIsSorted();
                  return (
                    <th key={h.id} className={num ? "r" : ""} aria-sort={s === "asc" ? "ascending" : s === "desc" ? "descending" : "none"}>
                      <button onClick={h.column.getToggleSortingHandler()} style={{ background: "none", border: 0, color: "inherit", font: "inherit", cursor: "pointer", padding: 0 }}>
                        {flexRender(h.column.columnDef.header, h.getContext())}{s === "asc" ? " ▲" : s === "desc" ? " ▼" : ""}
                      </button>
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((r) => (
              <tr key={r.id}>
                {r.getVisibleCells().map((c) => (
                  <td key={c.id} className={(c.column.columnDef.meta as any)?.num ? "r num" : ""}>{flexRender(c.column.columnDef.cell, c.getContext())}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {table.getPageCount() > 1 && (
        <div className="controls" style={{ marginTop: "0.6rem" }}>
          <button className="iconbtn" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()}>Anterior</button>
          <span className="meta">Página {table.getState().pagination.pageIndex + 1} de {table.getPageCount()} ({data.length} linhas)</span>
          <button className="iconbtn" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}>Próxima</button>
        </div>
      )}
    </div>
  );
}
