import React from 'react';
import { History, Trash2 } from 'lucide-react';
import type { CategoryStyle, HistoryEntry, SortingResultPart } from '../App';

interface RecentLookupsProps {
  entries: HistoryEntry[];
  onSelect: (entry: HistoryEntry) => void;
  onClear: () => void;
  getCategoryStyles: (category: SortingResultPart['category']) => CategoryStyle;
}

/** Displays the most recent saved sorting lookups and allows restoring or clearing them. */
export function RecentLookups({
  entries,
  onSelect,
  onClear,
  getCategoryStyles,
}: RecentLookupsProps) {
  if (entries.length === 0) {
    return null;
  }

  return (
    <section
      aria-label="Recent lookups"
      className="mt-6 bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-3"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
          <History className="w-4 h-4 text-emerald-600" />
          <span>Recent lookups</span>
        </h2>
        <button
          type="button"
          onClick={onClear}
          className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-rose-700 hover:bg-rose-50 px-2.5 py-1 rounded-lg border border-transparent hover:border-rose-200 transition-colors cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Clear history</span>
        </button>
      </div>

      <ul className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
        {entries.map((entry) => {
          const mainCategory = entry.result.parts[0]?.category ?? 'unknown';
          const styles = getCategoryStyles(mainCategory);
          const displayName = entry.result.item_name || entry.item || 'Checked Item';

          return (
            <li key={entry.id}>
              <button
                type="button"
                onClick={() => onSelect(entry)}
                className="w-full px-3.5 py-2.5 bg-white hover:bg-slate-50 transition-colors flex flex-wrap items-center justify-between gap-2 text-left cursor-pointer"
              >
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <span className="text-sm font-semibold text-slate-800 capitalize truncate">
                    {displayName}
                  </span>
                  <span className="text-[11px] bg-emerald-50 text-emerald-800 border border-emerald-200 font-medium px-2 py-0.5 rounded-md shrink-0">
                    {entry.ward}
                  </span>
                </div>
                <span
                  className={`text-[11px] px-2.5 py-0.5 rounded-md font-semibold tracking-tight shrink-0 ${styles.badgeBg}`}
                >
                  {styles.badgeText}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
