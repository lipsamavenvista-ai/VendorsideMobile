import React from 'react';
import { ChevronRight } from 'lucide-react';

interface AccountAwareTransactionCardProps {
  transactionRef: string;
  title: string;
  subtitle?: string;
  accountName?: string;
  accountCode?: string;
  buyerName?: string;
  plantLocation?: string;
  deadlineText?: string;
  statusText?: string;
  statusTone?: 'default' | 'success' | 'warning' | 'danger' | 'info';
  urgencyLabel?: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
  onClick?: () => void;
}

const toneClass: Record<NonNullable<AccountAwareTransactionCardProps['statusTone']>, string> = {
  default: 'text-slate-600 dark:text-slate-300',
  success: 'text-emerald-700 dark:text-emerald-400',
  warning: 'text-amber-700 dark:text-amber-400',
  danger: 'text-rose-700 dark:text-rose-400',
  info: 'text-[#1F3965] dark:text-blue-400',
};

export const AccountAwareTransactionCard: React.FC<AccountAwareTransactionCardProps> = ({
  transactionRef,
  title,
  subtitle,
  accountName,
  accountCode,
  buyerName,
  plantLocation,
  deadlineText,
  statusText,
  statusTone = 'default',
  urgencyLabel,
  actionLabel,
  onAction,
  secondaryActionLabel,
  onSecondaryAction,
  onClick,
}) => {
  const hasFooter = Boolean(actionLabel || secondaryActionLabel);

  const attributionParts = [
    accountName,
    buyerName,
    plantLocation,
    accountCode,
  ].filter(Boolean) as string[];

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
        className={`p-3.5 space-y-1.5 ${
          onClick ? 'cursor-pointer active:bg-slate-50 dark:active:bg-slate-800/40' : ''
        }`}
      >
        {/* Top unboxed metadata row: TX_REF · Status · Deadline */}
        <div className="flex items-center justify-between gap-2 text-[11px] leading-tight">
          <div className="flex items-center gap-1.5 min-w-0 truncate">
            {urgencyLabel && (
              <>
                <span className={`font-bold shrink-0 ${toneClass[statusTone]}`}>
                  {urgencyLabel}
                </span>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                  ·
                </span>
              </>
            )}
            <span className="font-mono font-bold text-slate-800 dark:text-slate-200 tabular-nums truncate">
              {transactionRef}
            </span>
            {statusText && (
              <>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                  ·
                </span>
                <span className={`font-semibold truncate ${toneClass[statusTone]}`}>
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

        {/* Title & Detail */}
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1 space-y-0.5">
            <h4 className="text-[13px] font-bold text-slate-900 dark:text-slate-100 leading-snug">
              {title}
            </h4>
            {subtitle && (
              <p className="text-[12px] text-slate-600 dark:text-slate-300 leading-snug line-clamp-2">
                {subtitle}
              </p>
            )}
          </div>
          {onClick && !hasFooter && (
            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
          )}
        </div>

        {/* Single-line compact attribution: Vendor Name · Buyer · Plant · AccountCode */}
        {attributionParts.length > 0 && (
          <div className="pt-0.5 text-[11px] text-slate-500 dark:text-slate-400 truncate">
            {accountName && (
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                {accountName}
              </span>
            )}
            {buyerName && (
              <>
                {accountName && (
                  <span aria-hidden="true" className="mx-1 text-slate-300 dark:text-slate-600">
                    ·
                  </span>
                )}
                <span className="font-semibold text-[#1F3965] dark:text-blue-400">
                  {buyerName}
                </span>
              </>
            )}
            {plantLocation && (
              <>
                {(accountName || buyerName) && (
                  <span aria-hidden="true" className="mx-1 text-slate-300 dark:text-slate-600">
                    ·
                  </span>
                )}
                <span>{plantLocation}</span>
              </>
            )}
            {accountCode && (
              <>
                <span aria-hidden="true" className="mx-1 text-slate-300 dark:text-slate-600">
                  ·
                </span>
                <span className="font-mono tabular-nums">{accountCode}</span>
              </>
            )}
          </div>
        )}
      </div>

      {hasFooter && (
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
          {actionLabel && onAction && (
            <button
              type="button"
              onClick={onAction}
              className="min-h-[40px] px-4 rounded-lg bg-[#1F3965] hover:bg-[#172c50] dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-[12px] font-semibold transition-colors whitespace-nowrap shrink-0 vendx-press"
            >
              {actionLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
};
