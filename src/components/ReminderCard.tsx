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
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-2.5 sm:p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="reminder-modal-title"
        className="w-full max-w-lg max-h-[90vh] flex flex-col rounded-2xl border border-slate-200 bg-slate-50 shadow-xl overflow-hidden"
      >
        {/* Modal Header */}
        <div className="px-4 py-3.5 bg-white border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Bell className="w-4 h-4 text-emerald-600 shrink-0" />
            <h3
              id="reminder-modal-title"
              className="text-xs font-bold uppercase tracking-wider text-slate-800 truncate"
            >
              Remind me before collection day
            </h3>
            <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-200/80 text-slate-600 shrink-0">
              DEMO
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close reminder dialog"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Modal Body */}
        <div className="overflow-y-auto p-4 sm:p-5 space-y-3">
          <form onSubmit={handlePreview} noValidate className="space-y-3">
            <div>
              <label htmlFor="reminder-email" className="block text-xs font-semibold text-slate-700 mb-1">
                Email address
              </label>
              <div className="relative">
                <Mail className="w-3.5 h-3.5 text-slate-400 pointer-events-none absolute left-3 top-1/2 -translate-y-1/2" />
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
                  className={`w-full bg-white border rounded-lg pl-8 pr-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 outline-none transition-colors ${
                    emailError
                      ? 'border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-100'
                      : 'border-slate-300 hover:border-slate-400 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100'
                  }`}
                />
              </div>
              {emailError && (
                <p role="alert" className="mt-1 text-xs text-red-600 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{emailError}</span>
                </p>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-1">
                <span className="text-xs font-semibold text-slate-700">Collection day</span>
                <span className="text-[11px] text-slate-500">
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
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white border border-slate-200 rounded-lg px-3 py-2"
                    >
                      <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                        <span
                          className={`text-[11px] px-2 py-0.5 rounded-md font-semibold tracking-tight ${styles.badgeBg}`}
                        >
                          {styles.badgeText}
                        </span>
                        <span className="text-xs font-bold text-slate-700">{group.categoryJa}</span>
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
                        className="bg-slate-50 border border-slate-300 hover:border-slate-400 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-800 outline-none cursor-pointer sm:w-44"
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
                <p role="alert" className="text-xs text-red-600 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{dayError}</span>
                </p>
              )}
            </div>

            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs transition-colors shadow-2xs cursor-pointer"
            >
              <Bell className="w-3.5 h-3.5" />
              <span>Preview reminder</span>
            </button>
          </form>

          {showPreview && (
            <div className="pt-2 space-y-2.5">
              <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span className="font-medium">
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
                    className="rounded-lg border border-slate-200 bg-white p-3.5 space-y-2 text-xs text-slate-700"
                  >
                    <div className="space-y-0.5 pb-2 border-b border-slate-100">
                      <p>
                        <span className="font-semibold text-slate-500">To:</span>{' '}
                        <span className="text-slate-800">{email.trim()}</span>
                      </p>
                      <p>
                        <span className="font-semibold text-slate-500">Reminder time:</span>{' '}
                        <span className="text-slate-800 font-medium">
                          {reminderDateLabel} at 8:00 p.m. (Asia/Tokyo)
                        </span>{' '}
                        <span className="text-slate-500">(for {collectionDateLabel} pickup)</span>
                      </p>
                      <p>
                        <span className="font-semibold text-slate-500">Subject:</span>{' '}
                        <span className="font-bold text-slate-900">
                          GOMILENZ reminder: put out {categoryLabel} tomorrow
                        </span>
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <p className="font-semibold text-slate-900 capitalize">
                        Item: {result.item_name}
                      </p>
                      <ul className="space-y-1.5">
                        {group.parts.map((part, pIdx) => (
                          <li key={pIdx} className="bg-slate-50 rounded-md px-2.5 py-2 border border-slate-100">
                            <p className="font-semibold text-slate-800 capitalize">{part.part}</p>
                            {part.prep_steps && part.prep_steps.length > 0 && (
                              <ul className="list-disc list-inside text-slate-600 mt-0.5 space-y-0.5">
                                {part.prep_steps.map((step, sIdx) => (
                                  <li key={sIdx}>{step}</li>
                                ))}
                              </ul>
                            )}
                          </li>
                        ))}
                      </ul>
                      <p className="flex items-center gap-1.5 font-semibold text-emerald-700 pt-0.5">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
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
