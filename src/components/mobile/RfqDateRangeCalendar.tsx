import React, { useMemo, useState } from 'react';
import { Check, ChevronLeft, ChevronRight } from 'lucide-react';

interface RfqDateRangeCalendarProps {
  value: string;
  referenceDates?: string[];
  onApply: (nextRange: string) => void;
  onCancel?: () => void;
}

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const UNFILTERED_RANGE = 'DD/MM/YYYY - DD/MM/YYYY';

function parseDmyToDate(raw: string): Date | null {
  const match = raw.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return null;
  const day = Number(match[1]);
  const month = Number(match[2]) - 1;
  const year = Number(match[3]);
  const d = new Date(year, month, day);
  if (d.getFullYear() !== year || d.getMonth() !== month || d.getDate() !== day) {
    return null;
  }
  d.setHours(0, 0, 0, 0);
  return d;
}

function formatDateToDmy(d: Date): string {
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

function toDayKey(d: Date): number {
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
}

export const RfqDateRangeCalendar: React.FC<RfqDateRangeCalendarProps> = ({
  value,
  referenceDates = [],
  onApply,
}) => {
  const parsedInitial = useMemo(() => {
    if (!value || value === UNFILTERED_RANGE) {
      return { start: null as Date | null, end: null as Date | null };
    }
    const parts = value.split(' - ');
    if (parts.length !== 2) {
      return { start: null as Date | null, end: null as Date | null };
    }
    const start = parseDmyToDate(parts[0]);
    const end = parseDmyToDate(parts[1]);
    if (start && end && toDayKey(end) < toDayKey(start)) {
      return { start: end, end: start };
    }
    return { start, end };
  }, [value]);

  const initialViewDate = useMemo(() => {
    if (parsedInitial.start) {
      return new Date(parsedInitial.start.getFullYear(), parsedInitial.start.getMonth(), 1);
    }
    const validRefDates = referenceDates
      .map(parseDmyToDate)
      .filter((d): d is Date => d !== null)
      .sort((a, b) => b.getTime() - a.getTime());
    if (validRefDates.length > 0) {
      return new Date(validRefDates[0].getFullYear(), validRefDates[0].getMonth(), 1);
    }
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  }, [parsedInitial.start, referenceDates]);

  const [startDate, setStartDate] = useState<Date | null>(parsedInitial.start);
  const [endDate, setEndDate] = useState<Date | null>(parsedInitial.end);
  const [fromInput, setFromInput] = useState<string>(
    parsedInitial.start ? formatDateToDmy(parsedInitial.start) : ''
  );
  const [toInput, setToInput] = useState<string>(
    parsedInitial.end ? formatDateToDmy(parsedInitial.end) : ''
  );
  const [viewYear, setViewYear] = useState<number>(initialViewDate.getFullYear());
  const [viewMonth, setViewMonth] = useState<number>(initialViewDate.getMonth());

  const yearOptions = useMemo(() => {
    const years = new Set<number>([2024, 2025, 2026, 2027, 2028, viewYear]);
    if (startDate) years.add(startDate.getFullYear());
    if (endDate) years.add(endDate.getFullYear());
    referenceDates.forEach((raw) => {
      const d = parseDmyToDate(raw);
      if (d) years.add(d.getFullYear());
    });
    return Array.from(years).sort((a, b) => a - b);
  }, [viewYear, startDate, endDate, referenceDates]);

  const calendarCells = useMemo(() => {
    const firstDayOfMonth = new Date(viewYear, viewMonth, 1);
    const startWeekday = firstDayOfMonth.getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate();

    const cells: Array<{ date: Date; inCurrentMonth: boolean }> = [];

    for (let i = startWeekday - 1; i >= 0; i--) {
      cells.push({
        date: new Date(viewYear, viewMonth - 1, daysInPrevMonth - i),
        inCurrentMonth: false,
      });
    }

    for (let day = 1; day <= daysInMonth; day++) {
      cells.push({
        date: new Date(viewYear, viewMonth, day),
        inCurrentMonth: true,
      });
    }

    const remaining = 42 - cells.length;
    for (let day = 1; day <= remaining; day++) {
      cells.push({
        date: new Date(viewYear, viewMonth + 1, day),
        inCurrentMonth: false,
      });
    }

    return cells;
  }, [viewYear, viewMonth]);

  const rfqDateKeys = useMemo(() => {
    const keys = new Set<number>();
    referenceDates.forEach((raw) => {
      const d = parseDmyToDate(raw);
      if (d) keys.add(toDayKey(d));
    });
    return keys;
  }, [referenceDates]);

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleDayClick = (clicked: Date, inCurrentMonth: boolean) => {
    const normalized = new Date(clicked.getFullYear(), clicked.getMonth(), clicked.getDate());
    if (!inCurrentMonth) {
      setViewYear(normalized.getFullYear());
      setViewMonth(normalized.getMonth());
    }

    if (!startDate || (startDate && endDate)) {
      setStartDate(normalized);
      setEndDate(null);
      setFromInput(formatDateToDmy(normalized));
      setToInput('');
      return;
    }

    const clickedKey = toDayKey(normalized);
    const startKey = toDayKey(startDate);
    if (clickedKey < startKey) {
      setEndDate(startDate);
      setStartDate(normalized);
      setFromInput(formatDateToDmy(normalized));
      setToInput(formatDateToDmy(startDate));
    } else {
      setEndDate(normalized);
      setToInput(formatDateToDmy(normalized));
    }
  };

  const handleFromInputChange = (raw: string) => {
    setFromInput(raw);
    if (!raw.trim()) {
      setStartDate(null);
      return;
    }
    const parsed = parseDmyToDate(raw);
    if (parsed) {
      setStartDate(parsed);
      setViewYear(parsed.getFullYear());
      setViewMonth(parsed.getMonth());
      if (endDate && toDayKey(endDate) < toDayKey(parsed)) {
        setEndDate(parsed);
        setToInput(formatDateToDmy(parsed));
      }
    }
  };

  const handleToInputChange = (raw: string) => {
    setToInput(raw);
    if (!raw.trim()) {
      setEndDate(null);
      return;
    }
    const parsed = parseDmyToDate(raw);
    if (parsed) {
      if (startDate && toDayKey(parsed) < toDayKey(startDate)) {
        setEndDate(startDate);
        setStartDate(parsed);
        setFromInput(formatDateToDmy(parsed));
        setToInput(formatDateToDmy(startDate));
      } else {
        setEndDate(parsed);
      }
      setViewYear(parsed.getFullYear());
      setViewMonth(parsed.getMonth());
    }
  };

  const startKey = startDate ? toDayKey(startDate) : null;
  const endKey = endDate ? toDayKey(endDate) : null;
  const isUnfiltered = !startDate && !endDate;

  const formattedDraftRange = startDate
    ? `${formatDateToDmy(startDate)} - ${formatDateToDmy(endDate ?? startDate)}`
    : UNFILTERED_RANGE;

  return (
    <div className="space-y-3">
      {/* All Dates quick reset */}
      <button
        type="button"
        onClick={() => {
          setStartDate(null);
          setEndDate(null);
          setFromInput('');
          setToInput('');
          onApply(UNFILTERED_RANGE);
        }}
        className={`w-full min-h-[46px] px-4 rounded-xl border text-left text-sm font-medium flex items-center justify-between transition-colors ${
          isUnfiltered
            ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300'
            : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
        }`}
      >
        <span>All Dates (Unfiltered)</span>
        {isUnfiltered && <Check className="w-4 h-4 shrink-0" />}
      </button>

      {/* Editable Start / End Inputs */}
      <div className="grid grid-cols-2 gap-2 text-xs">
        <label className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 px-3 py-2 block focus-within:border-blue-600">
          <span className="text-[11px] text-slate-500 dark:text-slate-400 block">From Date</span>
          <input
            type="text"
            inputMode="numeric"
            value={fromInput}
            onChange={(e) => handleFromInputChange(e.target.value)}
            placeholder="DD/MM/YYYY"
            aria-label="From Date (DD/MM/YYYY)"
            className="w-full bg-transparent font-semibold text-slate-900 dark:text-slate-100 mt-0.5 tabular-nums focus:outline-none placeholder:text-slate-400 placeholder:font-normal"
          />
        </label>
        <label className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 px-3 py-2 block focus-within:border-blue-600">
          <span className="text-[11px] text-slate-500 dark:text-slate-400 block">To Date</span>
          <input
            type="text"
            inputMode="numeric"
            value={toInput}
            onChange={(e) => handleToInputChange(e.target.value)}
            placeholder="DD/MM/YYYY"
            aria-label="To Date (DD/MM/YYYY)"
            className="w-full bg-transparent font-semibold text-slate-900 dark:text-slate-100 mt-0.5 tabular-nums focus:outline-none placeholder:text-slate-400 placeholder:font-normal"
          />
        </label>
      </div>

      {/* Interactive React Calendar */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handlePrevMonth}
            aria-label="Previous month"
            className="min-w-[38px] min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-1.5">
            <select
              aria-label="Select month"
              value={viewMonth}
              onChange={(e) => setViewMonth(Number(e.target.value))}
              className="h-9 px-2 rounded-lg text-xs font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
            >
              {MONTH_NAMES.map((name, idx) => (
                <option key={name} value={idx}>
                  {name}
                </option>
              ))}
            </select>

            <select
              aria-label="Select year"
              value={viewYear}
              onChange={(e) => setViewYear(Number(e.target.value))}
              className="h-9 px-2 rounded-lg text-xs font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 tabular-nums"
            >
              {yearOptions.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleNextMonth}
            aria-label="Next month"
            className="min-w-[38px] min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Weekday Headers */}
        <div className="grid grid-cols-7 gap-0.5 text-center">
          {WEEKDAYS.map((day) => (
            <div
              key={day}
              className="py-1 text-[11px] font-semibold text-slate-400 dark:text-slate-500"
            >
              {day}
            </div>
          ))}
        </div>

        {/* Day Cells */}
        <div className="grid grid-cols-7 gap-y-1 text-center">
          {calendarCells.map(({ date, inCurrentMonth }) => {
            const key = toDayKey(date);
            const isStart = startKey !== null && key === startKey;
            const isEnd = endKey !== null && key === endKey;
            const isSelected = isStart || isEnd;
            const isInRange =
              startKey !== null && endKey !== null && key > startKey && key < endKey;
            const hasRfqOnDay = rfqDateKeys.has(key);

            return (
              <button
                key={key}
                type="button"
                onClick={() => handleDayClick(date, inCurrentMonth)}
                className={`h-9 w-full text-xs tabular-nums flex items-center justify-center transition-colors ${
                  isSelected
                    ? 'bg-blue-700 text-white font-bold rounded-xl shadow-xs'
                    : isInRange
                    ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-semibold'
                    : inCurrentMonth
                    ? 'text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl font-medium'
                    : 'text-slate-300 dark:text-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800/40 rounded-xl'
                } ${
                  hasRfqOnDay && !isSelected
                    ? 'underline decoration-blue-600 dark:decoration-blue-400 decoration-2 underline-offset-4'
                    : ''
                }`}
              >
                {date.getDate()}
              </button>
            );
          })}
        </div>
      </div>

      {/* Footer Apply / Clear */}
      <div className="grid grid-cols-2 gap-2.5 pt-1">
        <button
          type="button"
          onClick={() => {
            setStartDate(null);
            setEndDate(null);
            setFromInput('');
            setToInput('');
            onApply(UNFILTERED_RANGE);
          }}
          className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200"
        >
          Clear Dates
        </button>
        <button
          type="button"
          onClick={() => onApply(formattedDraftRange)}
          className="min-h-[44px] rounded-xl bg-blue-700 text-white text-xs font-semibold"
        >
          Apply Range
        </button>
      </div>
    </div>
  );
};
