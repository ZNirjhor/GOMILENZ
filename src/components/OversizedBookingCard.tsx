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
      className="rounded-xl border border-purple-200 bg-purple-50/40 p-4 space-y-3"
    >
      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-purple-800">
        <CalendarCheck className="w-4 h-4 text-purple-600 shrink-0" />
        <span>Oversized waste (粗大ごみ) — booking needed</span>
      </div>

      {contact ? (
        <div className="rounded-lg border border-purple-200/80 bg-white p-3.5 space-y-2.5 text-xs text-slate-700">
          <p className="font-semibold text-sm text-slate-900">{contact.centreJa}</p>

          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="inline-flex items-center gap-1.5 text-slate-700">
                <Phone className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                <a
                  href={`tel:${contact.phone.replace(/[^\d+]/g, '')}`}
                  className="font-semibold text-purple-700 hover:text-purple-900 underline underline-offset-2"
                >
                  {contact.phone}
                </a>
              </span>
              {contact.phoneAlt && (
                <span className="text-slate-600">
                  Alt:{' '}
                  <a
                    href={`tel:${contact.phoneAlt.replace(/[^\d+]/g, '')}`}
                    className="font-semibold text-purple-700 hover:text-purple-900 underline underline-offset-2"
                  >
                    {contact.phoneAlt}
                  </a>
                </span>
              )}
            </div>

            {contact.hours !== null && (
              <p className="flex items-center gap-1.5 text-slate-600">
                <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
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
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-semibold text-xs transition-colors shadow-2xs"
              >
                <span>Book online</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
            <a
              href={contact.wardPageUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-purple-50 text-purple-800 border border-purple-200 font-medium text-xs transition-colors"
            >
              <span>Ward page</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      ) : (
        <p className="text-xs font-medium text-purple-900 bg-white border border-purple-200/80 rounded-lg px-3.5 py-2.5">
          Check your ward&apos;s website
        </p>
      )}

      <ol className="list-decimal list-inside text-xs text-slate-700 space-y-1 pl-0.5">
        {BOOKING_STEPS.map((step, idx) => (
          <li key={idx} className="leading-relaxed">
            {step}
          </li>
        ))}
      </ol>

      {contact && (
        <>
          <div className="flex items-start gap-2 text-xs text-slate-700 bg-white/80 border border-purple-200/70 rounded-lg p-2.5">
            <Info className="w-3.5 h-3.5 text-purple-600 shrink-0 mt-0.5" />
            <span>
              TVs, air conditioners, fridges/freezers and washing machines/dryers are NOT accepted
              (home appliance recycling law).
            </span>
          </div>

          <p className="text-[11px] text-slate-500">
            Contact details checked {checkedLabel} — confirm on the ward page.
            {contact.source === 'mirror' ? ' (unofficial copy)' : ''}
          </p>
        </>
      )}
    </section>
  );
}
