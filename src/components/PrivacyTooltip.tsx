import React, { useState, useRef, useEffect, useId } from 'react';
import { ShieldCheck } from 'lucide-react';

interface PrivacyTooltipProps {
  placement?: 'top' | 'bottom';
  align?: 'left' | 'right' | 'center';
}

export function PrivacyTooltip({
  placement = 'bottom',
  align = 'right',
}: PrivacyTooltipProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLSpanElement>(null);
  const tooltipId = useId();

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const positionClasses =
    placement === 'top' ? 'bottom-full mb-2' : 'top-full mt-2';

  const alignClasses =
    align === 'left'
      ? 'left-0'
      : align === 'center'
        ? 'left-1/2 -translate-x-1/2'
        : 'right-0';

  return (
    <span
      ref={containerRef}
      className="relative inline-flex items-center"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-describedby={open ? tooltipId : undefined}
        onClick={() => setOpen((prev) => !prev)}
        onFocus={() => setOpen(true)}
        onBlur={(e) => {
          if (!containerRef.current?.contains(e.relatedTarget as Node)) {
            setOpen(false);
          }
        }}
        className="inline-flex items-center gap-1 text-xs font-medium text-[#15803D] hover:text-[#166534] focus:text-[#166534] underline decoration-dotted decoration-[#15803D] hover:decoration-[#166534] dark:text-[#4ADE80] dark:hover:text-[#86EFAC] dark:focus:text-[#86EFAC] dark:decoration-[#4ADE80] dark:hover:decoration-[#86EFAC] underline-offset-4 transition-colors cursor-pointer rounded px-1 py-0.5 focus:outline-none focus:ring-2 focus:ring-[#FFC531]"
      >
        <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
        <span>Privacy</span>
      </button>

      {open && (
        <div
          id={tooltipId}
          role="tooltip"
          className={`absolute z-30 w-64 sm:w-72 p-3 rounded-[10px] bg-[#111318] text-slate-100 text-xs leading-relaxed border border-[#2C313C] text-left ${positionClasses} ${alignClasses}`}
        >
          <p className="font-bold text-[#FFC531] mb-1 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            <span>Your Privacy</span>
          </p>
          <p className="text-slate-200">
            Your information will not be stored, sold, or used anywhere else outside this app. Zip code lookup runs locally in your browser, and item inputs are only used to check sorting rules.
          </p>
        </div>
      )}
    </span>
  );
}
