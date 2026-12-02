import React from 'react';
import { ChevronRight } from 'lucide-react';

interface TransactionCardProps {
  title: string;
  subtitle?: string;
  referenceNo?: string;
  accountName?: string;
  accountCode?: string;
  buyerName?: string;
  plantLocation?: string;
  deadlineText?: string;
  statusText?: string;
  statusTone?: 'default' | 'success' | 'warning' | 'danger' | 'info';
  priorityLabel?: 'Urgent' | 'High' | 'Normal';
  metaLine?: string;
  primaryActionLabel?: string;
  onPrimaryAction?: () => void;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
  onClick?: () => void;
}

const statusToneClass: Record<NonNullable<TransactionCardProps['statusTone']>, string> = {
  default: 'text-slate-600 dark:text-slate-300',
  success: 'text-emerald-700 dark:text-emerald-400',
  warning: 'text-amber-700 dark:text-amber-400',
  danger: 'text-rose-700 dark:text-rose-400',
  info: 'text-[#1F3965] dark:text-blue-400',
};

const priorityToneClass: Record<NonNullable<TransactionCardProps['priorityLabel']>, string> = {
  Urgent: 'text-rose-700 dark:text-rose-400',
  High: 'text-amber-700 dark:text-amber-400',
  Normal: 'text-slate-600 dark:text-slate-300',
};

export const TransactionCard: React.FC<TransactionCardProps> = ({
  title,
  subtitle,
  referenceNo,
  accountName,
  accountCode,
  buyerName,
  plantLocation,
  deadlineText,
  statusText,
  statusTone = 'default',
  priorityLabel,
  metaLine,
  primaryActionLabel,
  onPrimaryAction,
  secondaryActionLabel,
  onSecondaryAction,
  onClick,
}) => {
  const hasFooterActions = Boolean(primaryActionLabel || secondaryActionLabel);

  return (
    <div className="bg-white dark:bg-slate-900 border border-[#e5e9f2] dark:border-slate-800 rounded-xl overflow-hidden transition-colors hover:border-slate-300 dark:hover:border-slate-700">
      <div
        role={onClick ? 'button' : undefined}
        tabIndex={onClick ? 0 : undefined}
        onClick={onClick}
        onKeyDown={
          onClick
            ? (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onClick();
                }
              }
            : undefined
        }
        className={`p-3.5 space-y-2 ${
          onClick ? 'cursor-pointer active:bg-slate-50 dark:active:bg-slate-800/40' : ''
        }`}
      >
        {/* Top quiet metadata line: Priority · Reference · Deadline */}
        {(priorityLabel || referenceNo || statusText) && (
          <div className="flex items-center justify-between gap-2 text-[11px] leading-tight">
            <div className="flex items-center gap-1.5 min-w-0 truncate">
              {priorityLabel && (
                <span className={`font-bold shrink-0 ${priorityToneClass[priorityLabel]}`}>
                  {priorityLabel}
                </span>
              )}
              {priorityLabel && (referenceNo || statusText) && (
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                  ·
                </span>
              )}
              {referenceNo && (
                <span className="font-mono font-semibold text-slate-700 dark:text-slate-200 tabular-nums truncate">
                  {referenceNo}
                </span>
              )}
              {statusText && (
                <>
                  {referenceNo && (
                    <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                      ·
                    </span>
                  )}
                  <span className={`font-semibold truncate ${statusToneClass[statusTone]}`}>
                    {statusText}
                  </span>
                </>
              )}
            </div>
            {deadlineText && (
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                {deadlineText}
              </span>
            )}
          </div>
        )}

        {/* Primary Title & Subtitle */}
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1 space-y-0.5">
            <h3 className="text-[13px] font-bold text-slate-900 dark:text-slate-100 leading-snug">
              {title}
            </h3>
            {subtitle && (
              <p className="text-[12px] text-slate-600 dark:text-slate-300 leading-snug line-clamp-2">
                {subtitle}
              </p>
            )}
          </div>
          {onClick && !hasFooterActions && (
            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
          )}
        </div>

        {/* Account & Buyer Attribution Line */}
        {(buyerName || accountName || accountCode || plantLocation || metaLine) && (
          <div className="pt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            {buyerName && (
              <span className="font-semibold text-[#1F3965] dark:text-blue-400">
                {buyerName}
              </span>
            )}
            {buyerName && (accountName || accountCode) && (
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                ·
              </span>
            )}
            {accountName && <span className="truncate max-w-[180px]">{accountName}</span>}
            {accountCode && (
              <span className="font-mono text-slate-600 dark:text-slate-300 tabular-nums">
                ({accountCode})
              </span>
            )}
            {plantLocation && (
              <>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                  ·
                </span>
                <span className="truncate max-w-[200px]">{plantLocation}</span>
              </>
            )}
            {metaLine && (
              <>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                  ·
                </span>
                <span className="tabular-nums">{metaLine}</span>
              </>
            )}
          </div>
        )}
      </div>

      {/* Direct Action Footer */}
      {hasFooterActions && (
        <div className="px-3.5 py-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2 bg-slate-50/60 dark:bg-slate-900/60">
          {secondaryActionLabel && onSecondaryAction && (
            <button
              type="button"
              onClick={onSecondaryAction}
              className="min-h-[40px] px-3.5 rounded-lg border border-[#e5e9f2] dark:border-slate-700 bg-white dark:bg-slate-800 text-[12px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 vendx-press"
            >
              {secondaryActionLabel}
            </button>
          )}
          {primaryActionLabel && onPrimaryAction && (
            <button
              type="button"
              onClick={onPrimaryAction}
              className="min-h-[40px] px-4 rounded-lg bg-[#1F3965] hover:bg-[#172c50] dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-[12px] font-semibold transition-colors whitespace-nowrap shrink-0 vendx-press"
            >
              {primaryActionLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
};
