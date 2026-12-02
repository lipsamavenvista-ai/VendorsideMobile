import React, { useMemo, useState } from 'react';
import {
  Box,
  Button,
  FormControl,
  IconButton,
  MenuItem,
  Paper,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { MOBILE_BORDER, mobileCancelBtnSx, mobilePrimaryBtnSx } from './mobileChromeSx';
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

  const navBtnSx = {
    minWidth: 38,
    minHeight: 38,
    borderRadius: '12px',
    border: 1,
    borderColor: MOBILE_BORDER,
    color: 'text.secondary',
  } as const;

  const selectSx = {
    height: 36,
    fontSize: 12,
    fontWeight: 600,
    bgcolor: (t: { palette: { mode: string } }) =>
      t.palette.mode === 'dark' ? 'rgba(30,41,59,1)' : 'rgba(248,250,252,1)',
    borderRadius: '8px',
    '& .MuiOutlinedInput-notchedOutline': { borderColor: MOBILE_BORDER },
    '& .MuiSelect-select': { py: 0.75, px: 1 },
  } as const;

  return (
    <Stack spacing={1.5}>
      {/* All Dates quick reset */}
      <Button
        type="button"
        onClick={() => {
          setStartDate(null);
          setEndDate(null);
          setFromInput('');
          setToInput('');
          onApply(UNFILTERED_RANGE);
        }}
        fullWidth
        sx={{
          minHeight: 46,
          px: 2,
          borderRadius: '12px',
          border: 1,
          justifyContent: 'space-between',
          textAlign: 'left',
          fontSize: 14,
          fontWeight: 500,
          textTransform: 'none',
          ...(isUnfiltered
            ? {
                borderColor: 'primary.main',
                bgcolor: (t: { palette: { mode: string } }) =>
                  t.palette.mode === 'dark' ? 'rgba(23, 37, 84, 0.5)' : 'rgba(239, 246, 255, 0.7)',
                color: 'primary.main',
              }
            : {
                borderColor: MOBILE_BORDER,
                color: 'text.primary',
                '&:hover': {
                  bgcolor: 'action.hover',
                },
              }),
        }}
      >
        <span>All Dates (Unfiltered)</span>
        {isUnfiltered && <Check style={{ width: 16, height: 16, flexShrink: 0 }} />}
      </Button>

      {/* Editable Start / End Inputs */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 1,
        }}
      >
        <TextField
          label="From Date"
          value={fromInput}
          onChange={(e) => handleFromInputChange(e.target.value)}
          placeholder="DD/MM/YYYY"
          inputProps={{
            inputMode: 'numeric',
            'aria-label': 'From Date (DD/MM/YYYY)',
            className: 'tabular-nums',
          }}
          InputLabelProps={{ shrink: true }}
          sx={{
            '& .MuiOutlinedInput-root': {
              borderRadius: '12px',
              bgcolor: (t) =>
                t.palette.mode === 'dark' ? 'rgba(30,41,59,0.5)' : 'rgba(248,250,252,0.7)',
            },
            '& .MuiInputLabel-root': { fontSize: 11 },
            '& .MuiInputBase-input': {
              fontWeight: 600,
              fontSize: 13,
              py: 1.25,
            },
          }}
        />
        <TextField
          label="To Date"
          value={toInput}
          onChange={(e) => handleToInputChange(e.target.value)}
          placeholder="DD/MM/YYYY"
          inputProps={{
            inputMode: 'numeric',
            'aria-label': 'To Date (DD/MM/YYYY)',
            className: 'tabular-nums',
          }}
          InputLabelProps={{ shrink: true }}
          sx={{
            '& .MuiOutlinedInput-root': {
              borderRadius: '12px',
              bgcolor: (t) =>
                t.palette.mode === 'dark' ? 'rgba(30,41,59,0.5)' : 'rgba(248,250,252,0.7)',
            },
            '& .MuiInputLabel-root': { fontSize: 11 },
            '& .MuiInputBase-input': {
              fontWeight: 600,
              fontSize: 13,
              py: 1.25,
            },
          }}
        />
      </Box>

      {/* Interactive React Calendar */}
      <Paper
        sx={{
          borderRadius: '16px',
          border: 1,
          borderColor: MOBILE_BORDER,
          bgcolor: 'background.paper',
          p: 1.5,
        }}
      >
        <Stack spacing={1.25}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
            <IconButton
              type="button"
              onClick={handlePrevMonth}
              aria-label="Previous month"
              sx={navBtnSx}
            >
              <ChevronLeft style={{ width: 16, height: 16 }} />
            </IconButton>

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
              <FormControl size="small">
                <Select
                  aria-label="Select month"
                  value={viewMonth}
                  onChange={(e) => setViewMonth(Number(e.target.value))}
                  sx={selectSx}
                >
                  {MONTH_NAMES.map((name, idx) => (
                    <MenuItem key={name} value={idx}>
                      {name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <FormControl size="small">
                <Select
                  aria-label="Select year"
                  value={viewYear}
                  onChange={(e) => setViewYear(Number(e.target.value))}
                  sx={{ ...selectSx }}
                  className="tabular-nums"
                >
                  {yearOptions.map((y) => (
                    <MenuItem key={y} value={y}>
                      {y}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Box>

            <IconButton
              type="button"
              onClick={handleNextMonth}
              aria-label="Next month"
              sx={navBtnSx}
            >
              <ChevronRight style={{ width: 16, height: 16 }} />
            </IconButton>
          </Box>

          {/* Weekday Headers */}
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: 'repeat(7, 1fr)',
              gap: 0.25,
              textAlign: 'center',
            }}
          >
            {WEEKDAYS.map((day) => (
              <Typography
                key={day}
                component="div"
                sx={{
                  py: 0.5,
                  fontSize: 11,
                  fontWeight: 600,
                  color: 'text.disabled',
                }}
              >
                {day}
              </Typography>
            ))}
          </Box>

          {/* Day Cells */}
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: 'repeat(7, 1fr)',
              rowGap: 0.5,
              textAlign: 'center',
            }}
          >
            {calendarCells.map(({ date, inCurrentMonth }) => {
              const key = toDayKey(date);
              const isStart = startKey !== null && key === startKey;
              const isEnd = endKey !== null && key === endKey;
              const isSelected = isStart || isEnd;
              const isInRange =
                startKey !== null && endKey !== null && key > startKey && key < endKey;
              const hasRfqOnDay = rfqDateKeys.has(key);

              return (
                <Button
                  key={key}
                  type="button"
                  onClick={() => handleDayClick(date, inCurrentMonth)}
                  className="tabular-nums"
                  sx={{
                    height: 36,
                    width: '100%',
                    minWidth: 0,
                    minHeight: 36,
                    fontSize: 12,
                    p: 0,
                    transition: 'background-color 0.15s, color 0.15s',
                    ...(isSelected
                      ? {
                          bgcolor: 'primary.dark',
                          color: '#fff',
                          fontWeight: 700,
                          borderRadius: '12px',
                          boxShadow: 1,
                          '&:hover': { bgcolor: 'primary.dark' },
                        }
                      : isInRange
                        ? {
                            bgcolor: (t) =>
                              t.palette.mode === 'dark'
                                ? 'rgba(23, 37, 84, 0.6)'
                                : 'rgba(239, 246, 255, 1)',
                            color: 'primary.main',
                            fontWeight: 600,
                            borderRadius: 0,
                            '&:hover': {
                              bgcolor: (t) =>
                                t.palette.mode === 'dark'
                                  ? 'rgba(23, 37, 84, 0.7)'
                                  : 'rgba(219, 234, 254, 1)',
                            },
                          }
                        : inCurrentMonth
                          ? {
                              color: 'text.primary',
                              fontWeight: 500,
                              borderRadius: '12px',
                              '&:hover': { bgcolor: 'action.hover' },
                            }
                          : {
                              color: 'text.disabled',
                              borderRadius: '12px',
                              '&:hover': { bgcolor: 'action.hover' },
                            }),
                    ...(hasRfqOnDay && !isSelected
                      ? {
                          textDecoration: 'underline',
                          textDecorationColor: 'primary.main',
                          textDecorationThickness: '2px',
                          textUnderlineOffset: '4px',
                        }
                      : {}),
                  }}
                >
                  {date.getDate()}
                </Button>
              );
            })}
          </Box>
        </Stack>
      </Paper>

      {/* Footer Apply / Clear */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 1.25,
          pt: 0.5,
        }}
      >
        <Button
          type="button"
          onClick={() => {
            setStartDate(null);
            setEndDate(null);
            setFromInput('');
            setToInput('');
            onApply(UNFILTERED_RANGE);
          }}
          variant="outlined"
          sx={{ ...mobileCancelBtnSx, minHeight: 44, borderRadius: '12px' }}
        >
          Clear Dates
        </Button>
        <Button
          type="button"
          onClick={() => onApply(formattedDraftRange)}
          variant="contained"
          sx={{ ...mobilePrimaryBtnSx, minHeight: 44, borderRadius: '12px' }}
        >
          Apply Range
        </Button>
      </Box>
    </Stack>
  );
};
