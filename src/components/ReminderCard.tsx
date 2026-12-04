import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Bell, Mail, AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import type { CategoryStyle, SortingResult, SortingResultPart } from '../App';

interface ReminderCardProps {
  isOpen: boolean;
  onClose: () => void;
  result: SortingResult;
  getCategoryStyles: (category: SortingResultPart['category']) => CategoryStyle;
}

type WeekdayCode = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat';

const WEEKDAYS: { code: WeekdayCode; label: string; dow: number }[] = [
  { code: 'Mon', label: 'Mon (Monday)', dow: 1 },
  { code: 'Tue', label: 'Tue (Tuesday)', dow: 2 },
  { code: 'Wed', label: 'Wed (Wednesday)', dow: 3 },
  { code: 'Thu', label: 'Thu (Thursday)', dow: 4 },
  { code: 'Fri', label: 'Fri (Friday)', dow: 5 },
  { code: 'Sat', label: 'Sat (Saturday)', dow: 6 },
];

const NON_COLLECTABLE_CATEGORIES = new Set<SortingResultPart['category']>([
  'oversized',
  'drop_off',
  'not_collected',
  'unknown',
]);

export function hasCollectableParts(parts: SortingResultPart[]): boolean {
  return parts.some((part) => !NON_COLLECTABLE_CATEGORIES.has(part.category));
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const TOKYO_PARTS_FORMATTER = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Tokyo',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  hourCycle: 'h23',
});

const DATE_DISPLAY_FORMATTER = new Intl.DateTimeFormat('en-US', {
  timeZone: 'UTC',
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});

function getNextReminderSchedule(weekday: WeekdayCode, now = new Date()): {
  collectionDateLabel: string;
  reminderDateLabel: string;
} {
  const parts = TOKYO_PARTS_FORMATTER.formatToParts(now);
  const getPart = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((p) => p.type === type)?.value ?? 0);

  const year = getPart('year');
  const month = getPart('month');
  const day = getPart('day');
  const hour = getPart('hour');

  const todayDow = new Date(Date.UTC(year, month - 1, day, 12, 0, 0)).getUTCDay();
  const targetDow = WEEKDAYS.find((w) => w.code === weekday)?.dow ?? 1;

  let daysAhead = (targetDow - todayDow + 7) % 7;
  // Evening-before 8:00 p.m. JST has already passed if collection is today or tomorrow >= 20:00 JST.
  if (daysAhead === 0 || (daysAhead === 1 && hour >= 20)) {
    daysAhead += 7;
  }

  const collectionDate = new Date(Date.UTC(year, month - 1, day + daysAhead, 12, 0, 0));
  const reminderDate = new Date(Date.UTC(year, month - 1, day + daysAhead - 1, 12, 0, 0));

  return {
    collectionDateLabel: DATE_DISPLAY_FORMATTER.format(collectionDate),
    reminderDateLabel: DATE_DISPLAY_FORMATTER.format(reminderDate),
  };
}

interface CategoryGroup {
  category: SortingResultPart['category'];
  categoryJa: string;
  parts: SortingResultPart[];
}

/** Demo-only reminder modal; keeps email solely in component state and never sends or saves it. */
export function ReminderCard({ isOpen, onClose, result, getCategoryStyles }: ReminderCardProps) {
  const [email, setEmail] = useState<string>('');
  const [selectedDays, setSelectedDays] = useState<
    Partial<Record<SortingResultPart['category'], WeekdayCode>>
  >({});
  const [emailError, setEmailError] = useState<string>('');
  const [dayError, setDayError] = useState<string>('');
  const [showPreview, setShowPreview] = useState<boolean>(false);

  const emailInputRef = useRef<HTMLInputElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const categoryGroups = useMemo<CategoryGroup[]>(() => {
    const groups = new Map<SortingResultPart['category'], CategoryGroup>();
    for (const part of result.parts) {
      if (NON_COLLECTABLE_CATEGORIES.has(part.category)) {
        continue;
      }
      const existing = groups.get(part.category);
      if (existing) {
        existing.parts.push(part);
      } else {
        groups.set(part.category, {
          category: part.category,
          categoryJa: part.category_ja,
          parts: [part],
        });
      }
    }
    return Array.from(groups.values());
  }, [result.parts]);

  const hasGroups = categoryGroups.length > 0;

  useEffect(() => {
    if (!isOpen || !hasGroups) {
      return;
    }

    emailInputRef.current?.focus();

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onCloseRef.current();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, hasGroups]);

  if (!isOpen || !hasGroups) {
    return null;
  }

  const handlePreview = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedEmail = email.trim();
    let hasError = false;

    if (!EMAIL_RE.test(trimmedEmail)) {
      setEmailError('Please enter a valid email address.');
      hasError = true;
    } else {
      setEmailError('');
    }

    const missingDay = categoryGroups.some((g) => !selectedDays[g.category]);
    if (missingDay) {
      setDayError('Please pick a collection day for every category.');
      hasError = true;
    } else {
      setDayError('');
    }

    setShowPreview(!hasError);
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
      className="fixed inset-0 z-50 bg-[#111318]/75 flex items-center justify-center p-2.5 sm:p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="reminder-modal-title"
        className="w-full max-w-lg max-h-[90vh] flex flex-col rounded-[10px] border border-[#D5D8DE] dark:border-[#2A2D35] bg-[#F2F3F5] dark:bg-[#0B0C0F] overflow-hidden"
      >
        {/* Modal Header */}
        <div className="px-4 py-3 bg-[#111318] border-b border-[#252932] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Bell className="w-4 h-4 text-[#FFC531] shrink-0" />
            <h3
              id="reminder-modal-title"
              className="text-xs font-extrabold uppercase tracking-wider text-white truncate"
            >
              Remind me before collection day
            </h3>
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#FFC531] text-[#111318] shrink-0">
              DEMO
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close reminder dialog"
            className="p-1.5 rounded-[8px] text-slate-300 hover:text-white hover:bg-[#252932] transition-colors cursor-pointer shrink-0 focus:outline-none focus:ring-2 focus:ring-[#FFC531]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Modal Body */}
        <div className="overflow-y-auto p-3.5 sm:p-4 space-y-3">
          <form onSubmit={handlePreview} noValidate className="space-y-3">
            <div>
              <label htmlFor="reminder-email" className="block text-xs font-bold text-[#111318] dark:text-[#E6E8EC] mb-1">
                Email address
              </label>
              <div className="relative">
                <Mail className="w-3.5 h-3.5 text-[#5C6270] dark:text-[#9CA3AF] pointer-events-none absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  ref={emailInputRef}
                  id="reminder-email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (emailError) setEmailError('');
                    if (showPreview) setShowPreview(false);
                  }}
                  placeholder="you@example.com"
                  aria-invalid={Boolean(emailError)}
                  className={`w-full bg-white dark:bg-[#1F2128] border rounded-[8px] pl-8 pr-3 py-2 text-xs text-[#111318] dark:text-[#E6E8EC] placeholder:text-slate-400 dark:placeholder:text-[#9CA3AF] outline-none transition-colors ${
                    emailError
                      ? 'border-red-500 focus:border-red-600 focus:ring-2 focus:ring-red-100 dark:focus:ring-red-900/40'
                      : 'border-[#D5D8DE] dark:border-[#2A2D35] hover:border-slate-400 dark:hover:border-slate-500 focus:border-[#FFC531] focus:ring-2 focus:ring-[#FFC531]/40'
                  }`}
                />
              </div>
              {emailError && (
                <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400 flex items-center gap-1 font-medium">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{emailError}</span>
                </p>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-1">
                <span className="text-xs font-bold text-[#111318] dark:text-[#E6E8EC]">Collection day</span>
                <span className="text-[11px] text-[#5C6270] dark:text-[#9CA3AF]">
                  Check your ward&apos;s collection calendar for your area&apos;s day.
                </span>
              </div>

              <div className="space-y-2">
                {categoryGroups.map((group) => {
                  const styles = getCategoryStyles(group.category);
                  const selectedDay = selectedDays[group.category] ?? '';

                  return (
                    <div
                      key={group.category}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white dark:bg-[#181A20] border border-[#D5D8DE] dark:border-[#2A2D35] rounded-[8px] px-3 py-2"
                    >
                      <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                        <span
                          className={`text-xs px-2.5 py-0.5 rounded-[6px] font-bold tracking-tight ${styles.badgeBg}`}
                        >
                          {styles.badgeText}
                        </span>
                        <span className="text-xs font-bold text-[#111318] dark:text-[#E6E8EC]">{group.categoryJa}</span>
                      </div>

                      <select
                        aria-label={`Collection day for ${styles.badgeText}`}
                        value={selectedDay}
                        onChange={(e) => {
                          const val = e.target.value as WeekdayCode | '';
                          setSelectedDays((prev) => ({
                            ...prev,
                            [group.category]: val || undefined,
                          }));
                          if (dayError) setDayError('');
                          if (showPreview) setShowPreview(false);
                        }}
                        className="bg-[#F2F3F5] dark:bg-[#1F2128] border border-[#D5D8DE] dark:border-[#2A2D35] hover:border-slate-400 dark:hover:border-slate-500 focus:border-[#FFC531] focus:ring-2 focus:ring-[#FFC531]/40 rounded-[8px] px-2.5 py-1.5 text-xs font-semibold text-[#111318] dark:text-[#E6E8EC] outline-none cursor-pointer sm:w-44"
                      >
                        <option value="">Pick a day</option>
                        {WEEKDAYS.map((w) => (
                          <option key={w.code} value={w.code}>
                            {w.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  );
                })}
              </div>

              {dayError && (
                <p role="alert" className="text-xs text-red-600 dark:text-red-400 flex items-center gap-1 font-medium">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{dayError}</span>
                </p>
              )}
            </div>

            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-[8px] bg-[#FFC531] hover:bg-[#F0B418] text-[#111318] font-bold text-xs transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#FFC531] focus:ring-offset-1 dark:focus:ring-offset-[#0B0C0F]"
            >
              <Bell className="w-3.5 h-3.5" />
              <span>Preview reminder</span>
            </button>
          </form>

          {showPreview && (
            <div className="pt-2 space-y-2.5">
              <div className="flex items-start gap-2 rounded-[8px] border border-[#111318] dark:border-[#FFC531]/50 bg-[#111318] dark:bg-[#1F2128] px-3 py-2 text-xs text-[#FFC531]">
                <Info className="w-4 h-4 text-[#FFC531] shrink-0 mt-0.5" />
                <span className="font-semibold">
                  Demo only — no email was sent and your address was not saved.
                </span>
              </div>

              {categoryGroups.map((group) => {
                const styles = getCategoryStyles(group.category);
                const day = selectedDays[group.category]!;
                const { collectionDateLabel, reminderDateLabel } = getNextReminderSchedule(day);
                const categoryLabel = `${styles.badgeText} (${group.categoryJa})`;

                return (
                  <div
                    key={group.category}
                    className="rounded-[8px] border border-[#D5D8DE] dark:border-[#2A2D35] bg-white dark:bg-[#181A20] p-3.5 space-y-2 text-xs text-slate-700 dark:text-[#E6E8EC]"
                  >
                    <div className="space-y-0.5 pb-2 border-b border-[#E6E8EC] dark:border-[#2A2D35]">
                      <p>
                        <span className="font-semibold text-[#5C6270] dark:text-[#9CA3AF]">To:</span>{' '}
                        <span className="text-[#111318] dark:text-[#E6E8EC] font-medium">{email.trim()}</span>
                      </p>
                      <p>
                        <span className="font-semibold text-[#5C6270] dark:text-[#9CA3AF]">Reminder time:</span>{' '}
                        <span className="text-[#111318] dark:text-[#E6E8EC] font-bold">
                          {reminderDateLabel} at 8:00 p.m. (Asia/Tokyo)
                        </span>{' '}
                        <span className="text-[#5C6270] dark:text-[#9CA3AF]">(for {collectionDateLabel} pickup)</span>
                      </p>
                      <p>
                        <span className="font-semibold text-[#5C6270] dark:text-[#9CA3AF]">Subject:</span>{' '}
                        <span className="font-bold text-[#111318] dark:text-[#E6E8EC]">
                          GOMILENZ reminder: put out {categoryLabel} tomorrow
                        </span>
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <p className="font-bold text-[#111318] dark:text-[#E6E8EC] capitalize">
                        Item: {result.item_name}
                      </p>
                      <ul className="space-y-1.5">
                        {group.parts.map((part, pIdx) => (
                          <li key={pIdx} className="bg-[#F2F3F5] dark:bg-[#1F2128] rounded-[6px] px-2.5 py-2 border border-[#D5D8DE] dark:border-[#2A2D35]">
                            <p className="font-bold text-[#111318] dark:text-[#E6E8EC] capitalize">{part.part}</p>
                            {part.prep_steps && part.prep_steps.length > 0 && (
                              <ul className="list-disc list-inside text-slate-700 dark:text-[#9CA3AF] mt-0.5 space-y-0.5">
                                {part.prep_steps.map((step, sIdx) => (
                                  <li key={sIdx}>{step}</li>
                                ))}
                              </ul>
                            )}
                          </li>
                        ))}
                      </ul>
                      <p className="flex items-center gap-1.5 font-bold text-[#111318] dark:text-[#E6E8EC] pt-0.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        <span>Put it out by 8:00 a.m.</span>
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
