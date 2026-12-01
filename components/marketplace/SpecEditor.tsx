"use client";

import { useState } from "react";

import type { Spec } from "@/lib/data/types";

const BLANK: Spec = ["", "", ""];

export function SpecEditor({ initial }: { initial: Spec[] }) {
  const [rows, setRows] = useState<Spec[]>(initial.length > 0 ? initial : [BLANK]);

  function update(index: number, cell: number, value: string) {
    setRows((current) =>
      current.map((row, rowIndex) => {
        if (rowIndex !== index) return row;
        const next = [...row] as Spec;
        next[cell] = value;
        return next;
      }),
    );
  }

  function addRow() {
    setRows((current) => [...current, BLANK]);
  }

  function removeRow(index: number) {
    setRows((current) => (current.length === 1 ? [BLANK] : current.filter((_, i) => i !== index)));
  }

  return (
    <div>
      <input type="hidden" name="specs" value={JSON.stringify(rows)} />

      <div className="hidden gap-2 pb-1 sm:grid sm:grid-cols-[0.85fr_1fr_1.35fr_auto]">
        <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-mist-400">Group</span>
        <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-mist-400">Label</span>
        <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-mist-400">Value</span>
        <span className="w-9" aria-hidden="true" />
      </div>

      <div className="grid gap-2">
        {rows.map((row, index) => (
          <div key={index} className="grid gap-2 sm:grid-cols-[0.85fr_1fr_1.35fr_auto]">
            <input
              value={row[0]}
              onChange={(event) => update(index, 0, event.target.value)}
              className="field"
              placeholder="Processor"
              aria-label={`Specification group, row ${index + 1}`}
            />
            <input
              value={row[1]}
              onChange={(event) => update(index, 1, event.target.value)}
              className="field"
              placeholder="CPU"
              aria-label={`Specification label, row ${index + 1}`}
            />
            <input
              value={row[2]}
              onChange={(event) => update(index, 2, event.target.value)}
              className="field"
              placeholder="Intel Core i7-1355U"
              aria-label={`Specification value, row ${index + 1}`}
            />
            <button
              type="button"
              onClick={() => removeRow(index)}
              className="grid h-11 w-9 place-items-center rounded-lg border border-mist-200 text-mist-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
              aria-label={`Remove specification row ${index + 1}`}
            >
              <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" aria-hidden="true">
                <path d="M3.5 8h9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        ))}
      </div>

      <button type="button" onClick={addRow} className="btn btn-outline btn-sm mt-3">
        Add specification row
      </button>
    </div>
  );
}
