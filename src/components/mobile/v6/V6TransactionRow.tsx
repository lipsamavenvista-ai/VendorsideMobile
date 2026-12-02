import React from 'react';
import { ChevronRight } from 'lucide-react';

export type V6StatusTone = 'neutral' | 'success' | 'warning' | 'danger' | 'info';

interface V6TransactionRowProps {
  reference: string;
  title: string;
  subtitle?: string;
  accountName: string;
  buyerName?: string;
  plantLocation?: string;
  accountCode?: string;
  statusText?: string;
  statusTone?: V6StatusTone;
  dateText?: string;
  dateLabel?: string;
  onClick?: () => void;
  actionsSlot?: React.ReactNode;
  rightMetric?: string;
}

export const V6TransactionRow: React.FC<V6TransactionRowProps> = ({
  reference,
  title,
  subtitle,
  accountName,
  buyerName,
  plantLocation,
  accountCode,
  statusText,
  statusTone = 'neutral',
  dateText,
  dateLabel,
  onClick,
  actionsSlot,
  rightMetric,
}) => {
  const getStatusColor = (tone: V6StatusTone) => {
    switch (tone) {
      case 'success':
        return 'text-emerald-700 dark:text-emerald-400 font-semibold';
      case 'warning':
        return 'text-amber-700 dark:text-amber-400 font-semibold';
      case 'danger':
        return 'text-rose-700 dark:text-rose-400 font-semibold';
      case 'info':
        return 'text-blue-700 dark:text-blue-400 font-semibold';
      default:
        return 'text-slate-600 dark:text-slate-300 font-medium';
    }
  };

  const accountMeta = [
    accountName,
    buyerName && buyerName !== accountName ? buyerName : null,
    plantLocation,
    accountCode ? accountCode : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <div className="group transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
      <div
        role={onClick ? 'button' : undefined}
        tabIndex={onClick ? 0 : undefined}
        onClick={onClick}
        onKeyDown={(e) => {
          if (onClick && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            onClick();
          }
        }}
        className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-3 ${
          onClick ? 'cursor-pointer select-none vendx-press' : ''
        }`}
      >
        <div className="min-w-0 flex-1 space-y-1">
          {/* Top Line: Reference + Status & Date */}
          <div className="flex items-center justify-between gap-2 text-[11px] leading-tight">
            <span className="font-mono font-bold text-slate-900 dark:text-slate-100 tracking-tight truncate">
              {reference}
            </span>
            <div className="flex items-center gap-2 shrink-0 tabular-nums">
              {dateText && (
                <span className="text-slate-500 dark:text-slate-400">
                  {dateLabel ? `${dateLabel}: ` : ''}
                  {dateText}
                </span>
              )}
              {statusText && (
                <>
                  {dateText && <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>}
                  <span className={getStatusColor(statusTone)}>
                    {statusText}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Middle Line: Description / Item Title */}
          <div className="text-[12.5px] font-medium text-slate-800 dark:text-slate-200 truncate leading-snug">
            {title}
          </div>

          {/* Subtitle / Line items if available */}
          {subtitle && (
            <div className="text-[11px] text-slate-600 dark:text-slate-400 truncate">
              {subtitle}
            </div>
          )}

          {/* Bottom Line: Account · Buyer · Plant · AccountCode */}
          <div className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
            {accountMeta}
          </div>
        </div>

        {/* Right Metric and/or Chevron */}
        <div className="flex items-center gap-2 shrink-0 pl-1">
          {rightMetric && (
            <span className="text-[12px] font-bold text-slate-900 dark:text-slate-100 tabular-nums font-mono">
              {rightMetric}
            </span>
          )}
          {onClick && (
            <ChevronRight className="w-4 h-4 text-slate-400 dark:text-slate-500 group-hover:text-slate-600 dark:group-hover:text-slate-300 transition-colors" />
          )}
        </div>
      </div>

      {/* Optional Inline Actions Slot */}
      {actionsSlot && (
        <div className="px-3.5 pb-2.5 pt-0.5 flex items-center gap-2">
          {actionsSlot}
        </div>
      )}
    </div>
  );
};
