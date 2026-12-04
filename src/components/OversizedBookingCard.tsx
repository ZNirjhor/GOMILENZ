import React from 'react';
import { CalendarCheck, Phone, Clock, ExternalLink, Info } from 'lucide-react';
import { getOversizedContact, CONTACTS_CHECKED } from '../oversizedContacts';

interface OversizedBookingCardProps {
  ward: string;
}

const MONTH_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

function formatCheckedDate(isoDate: string): string {
  const [year, month] = isoDate.split('-');
  const monthIdx = Number(month) - 1;
  if (year && monthIdx >= 0 && monthIdx < 12) {
    return `${MONTH_SHORT[monthIdx]} ${year}`;
  }
  return isoDate;
}

const BOOKING_STEPS = [
  'Book by phone or online',
  'Buy the fee sticker (有料粗大ごみ処理券) at a convenience store',
  'Write your name or booking number on it and attach it to the item',
  'Put it out by 8:00 a.m. on the pickup day at the place you were told',
];

/** Displays ward-specific oversized waste booking contacts and generic pickup steps. */
export function OversizedBookingCard({ ward }: OversizedBookingCardProps) {
  const contact = getOversizedContact(ward);
  const checkedLabel = formatCheckedDate(CONTACTS_CHECKED);

  return (
    <section
      aria-label="How to book oversized pickup"
      className="rounded-[10px] border border-[#D5D8DE] dark:border-[#2A2D35] border-l-[6px] border-l-purple-600 dark:border-l-purple-600 bg-white dark:bg-[#181A20] p-3.5 sm:p-4 space-y-2.5"
    >
      <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-purple-700 dark:text-purple-300">
        <CalendarCheck className="w-4 h-4 text-purple-600 dark:text-purple-400 shrink-0" />
        <span>Oversized waste (粗大ごみ) — booking needed</span>
      </div>

      {contact ? (
        <div className="rounded-[8px] border border-[#D5D8DE] dark:border-[#2A2D35] bg-[#F2F3F5]/60 dark:bg-[#1F2128] p-3 space-y-2 text-xs text-[#111318] dark:text-[#E6E8EC]">
          <p className="font-bold text-sm text-[#111318] dark:text-[#E6E8EC]">{contact.centreJa}</p>

          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="inline-flex items-center gap-1.5 text-[#111318] dark:text-[#E6E8EC]">
                <Phone className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400 shrink-0" />
                <a
                  href={`tel:${contact.phone.replace(/[^\d+]/g, '')}`}
                  className="font-bold text-purple-700 dark:text-purple-300 hover:text-purple-900 dark:hover:text-purple-200 underline underline-offset-2 focus:outline-none focus:ring-2 focus:ring-[#FFC531] rounded"
                >
                  {contact.phone}
                </a>
              </span>
              {contact.phoneAlt && (
                <span className="text-[#5C6270] dark:text-[#9CA3AF]">
                  Alt:{' '}
                  <a
                    href={`tel:${contact.phoneAlt.replace(/[^\d+]/g, '')}`}
                    className="font-bold text-purple-700 dark:text-purple-300 hover:text-purple-900 dark:hover:text-purple-200 underline underline-offset-2 focus:outline-none focus:ring-2 focus:ring-[#FFC531] rounded"
                  >
                    {contact.phoneAlt}
                  </a>
                </span>
              )}
            </div>

            {contact.hours !== null && (
              <p className="flex items-center gap-1.5 text-[#5C6270] dark:text-[#9CA3AF]">
                <Clock className="w-3.5 h-3.5 text-[#5C6270] dark:text-[#9CA3AF] shrink-0" />
                <span>{contact.hours}</span>
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            {contact.onlineUrl && (
              <a
                href={contact.onlineUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs transition-colors focus:outline-none focus:ring-2 focus:ring-[#FFC531]"
              >
                <span>Book online</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
            <a
              href={contact.wardPageUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] bg-white dark:bg-[#181A20] hover:bg-[#F2F3F5] dark:hover:bg-[#2A2D35] text-[#111318] dark:text-[#E6E8EC] border border-[#D5D8DE] dark:border-[#2A2D35] font-semibold text-xs transition-colors focus:outline-none focus:ring-2 focus:ring-[#FFC531]"
            >
              <span>Ward page</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      ) : (
        <p className="text-xs font-semibold text-[#111318] dark:text-[#E6E8EC] bg-[#F2F3F5] dark:bg-[#1F2128] border border-[#D5D8DE] dark:border-[#2A2D35] rounded-[8px] px-3 py-2">
          Check your ward&apos;s website
        </p>
      )}

      <ol className="list-decimal list-inside text-xs text-slate-700 dark:text-[#E6E8EC] space-y-1 pl-0.5">
        {BOOKING_STEPS.map((step, idx) => (
          <li key={idx} className="leading-relaxed">
            {step}
          </li>
        ))}
      </ol>

      {contact && (
        <>
          <div className="flex items-start gap-2 text-xs text-[#111318] dark:text-[#E6E8EC] bg-[#F2F3F5] dark:bg-[#1F2128] border border-[#D5D8DE] dark:border-[#2A2D35] rounded-[8px] p-2.5">
            <Info className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400 shrink-0 mt-0.5" />
            <span>
              TVs, air conditioners, fridges/freezers and washing machines/dryers are NOT accepted
              (home appliance recycling law).
            </span>
          </div>

          <p className="text-[11px] text-[#5C6270] dark:text-[#9CA3AF]">
            Contact details checked {checkedLabel} — confirm on the ward page.
            {contact.source === 'mirror' ? ' (unofficial copy)' : ''}
          </p>
        </>
      )}
    </section>
  );
}
