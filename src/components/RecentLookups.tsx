import React, { useState } from 'react';
import { History, Trash2, ChevronDown, ChevronRight } from 'lucide-react';
import type { CategoryStyle, HistoryEntry, SortingResultPart } from '../App';

interface RecentLookupsProps {
  entries: HistoryEntry[];
  onSelect: (entry: HistoryEntry) => void;
  onClear: () => void;
  getCategoryStyles: (category: SortingResultPart['category']) => CategoryStyle;
}

const INITIAL_VISIBLE_COUNT = 5;

/** Displays a collapsible list of recent saved lookups and allows restoring or clearing them. */
export function RecentLookups({
  entries,
  onSelect,
  onClear,
  getCategoryStyles,
}: RecentLookupsProps) {
  const [expanded, setExpanded] = useState<boolean>(false);
  const [showAll, setShowAll] = useState<boolean>(false);

  if (entries.length === 0) {
    return null;
  }

  const hasMore = entries.length > INITIAL_VISIBLE_COUNT;
  const visibleEntries = showAll && hasMore ? entries : entries.slice(0, INITIAL_VISIBLE_COUNT);

  return (
    <section
      aria-label="Recent lookups"
      className="mt-4 rounded-[10px] border border-[#D5D8DE] dark:border-[#2A2D35] bg-[#F2F3F5] dark:bg-[#1F2128] overflow-hidden"
    >
      <div className="flex items-center justify-between bg-[#F2F3F5] dark:bg-[#1F2128]">
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          className="flex-1 px-4 py-2.5 flex items-center gap-2 text-xs font-bold text-[#111318] dark:text-[#E6E8EC] hover:bg-[#E6E8EC] dark:hover:bg-[#2A2D35] transition-colors cursor-pointer text-left focus:outline-none focus:ring-2 focus:ring-inset focus:ring-[#FFC531]"
        >
          <History className="w-4 h-4 text-[#111318] dark:text-[#E6E8EC] shrink-0" />
          <span>Recent lookups</span>
          <span className="text-[11px] font-medium text-[#5C6270] dark:text-[#9CA3AF]">({entries.length})</span>
          {expanded ? (
            <ChevronDown className="w-4 h-4 text-[#5C6270] dark:text-[#9CA3AF] ml-auto shrink-0" />
          ) : (
            <ChevronRight className="w-4 h-4 text-[#5C6270] dark:text-[#9CA3AF] ml-auto shrink-0" />
          )}
        </button>

        <div className="pr-2 pl-1 shrink-0 border-l border-[#D5D8DE]/70 dark:border-[#2A2D35]">
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#5C6270] dark:text-[#9CA3AF] hover:text-rose-700 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 px-2.5 py-1.5 rounded-[8px] border border-transparent hover:border-rose-200 dark:hover:border-rose-800 transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#FFC531]"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear history</span>
          </button>
        </div>
      </div>

      {expanded && (
        <div className="border-t border-[#D5D8DE] dark:border-[#2A2D35] bg-white dark:bg-[#181A20]">
          <ul className="divide-y divide-[#E6E8EC] dark:divide-[#2A2D35]">
            {visibleEntries.map((entry) => {
              const mainCategory = entry.result.parts[0]?.category ?? 'unknown';
              const styles = getCategoryStyles(mainCategory);
              const displayName = entry.result.item_name || entry.item || 'Checked Item';

              return (
                <li key={entry.id}>
                  <button
                    type="button"
                    onClick={() => onSelect(entry)}
                    className="w-full px-4 py-2.5 bg-white dark:bg-[#181A20] hover:bg-[#F2F3F5] dark:hover:bg-[#1F2128] transition-colors flex flex-wrap items-center justify-between gap-2 text-left cursor-pointer focus:outline-none focus:ring-2 focus:ring-inset focus:ring-[#FFC531]"
                  >
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      <span className="text-sm font-bold text-[#111318] dark:text-[#E6E8EC] capitalize truncate">
                        {displayName}
                      </span>
                      <span className="text-[11px] bg-[#F2F3F5] dark:bg-[#1F2128] text-[#111318] dark:text-[#E6E8EC] border border-[#D5D8DE] dark:border-[#2A2D35] font-semibold px-2 py-0.5 rounded-[6px] shrink-0">
                        {entry.ward}
                      </span>
                    </div>
                    <span
                      className={`text-xs px-2.5 py-1 rounded-[6px] font-bold tracking-tight shrink-0 ${styles.badgeBg}`}
                    >
                      {styles.badgeText}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>

          {hasMore && (
            <div className="px-4 py-2 border-t border-[#E6E8EC] dark:border-[#2A2D35] bg-[#F2F3F5]/50 dark:bg-[#1F2128] text-center">
              <button
                type="button"
                onClick={() => setShowAll((prev) => !prev)}
                className="text-xs font-bold text-[#111318] dark:text-[#E6E8EC] hover:underline underline-offset-4 px-2 py-1 rounded-[6px] cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#FFC531]"
              >
                {showAll ? 'Show less' : `Show all (${entries.length})`}
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
