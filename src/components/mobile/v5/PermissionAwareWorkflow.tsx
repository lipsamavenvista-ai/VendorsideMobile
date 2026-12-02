import React from 'react';
import {
  AlertCircle,
  Ban,
  ChevronDown,
  ChevronUp,
  FolderOpen,
  Lock,
  ShieldAlert,
} from 'lucide-react';
import { ModuleAvailabilityResult } from '../../../types/vendx';

interface PermissionAwareWorkflowProps {
  title: string;
  count: number;
  availability: ModuleAvailabilityResult;
  expanded: boolean;
  onToggleExpand: () => void;
  isLoading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  showResetToAll?: boolean;
  onResetFilter?: () => void;
  headerAction?: React.ReactNode;
  children: React.ReactNode;
}

export const PermissionAwareWorkflow: React.FC<PermissionAwareWorkflowProps> = ({
  title,
  count,
  availability,
  expanded,
  onToggleExpand,
  isLoading = false,
  error = null,
  onRetry,
  showResetToAll = false,
  onResetFilter,
  headerAction,
  children,
}) => {
  const isBlocked =
    availability.state === 'account_inactive' ||
    availability.state === 'not_enabled' ||
    availability.state === 'no_permission';

  const renderAvailabilityState = () => {
    const Icon =
      availability.state === 'account_inactive'
        ? Ban
        : availability.state === 'not_enabled'
          ? Lock
          : availability.state === 'no_permission'
            ? ShieldAlert
            : FolderOpen;

    const iconTone =
      availability.state === 'account_inactive' || availability.state === 'no_permission'
        ? 'text-rose-600 dark:text-rose-400'
        : availability.state === 'not_enabled'
          ? 'text-amber-600 dark:text-amber-400'
          : 'text-slate-400';

    return (
      <div className="px-3.5 py-4 text-center space-y-1.5 border-t border-slate-100 dark:border-slate-800">
        <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto">
          <Icon className={`w-4 h-4 ${iconTone}`} />
        </div>
        <div className="text-[12px] font-bold text-slate-900 dark:text-slate-100">
          {availability.title}
        </div>
        <p className="text-[11px] text-slate-500 dark:text-slate-400 max-w-[280px] mx-auto leading-relaxed">
          {availability.message}
        </p>
        {showResetToAll && onResetFilter && (
          <div className="pt-1">
            <button
              type="button"
              onClick={onResetFilter}
              className="min-h-[36px] px-3 rounded-lg bg-[#1F3965] dark:bg-blue-600 text-white text-[11px] font-semibold vendx-press"
            >
              View All Authorized Accounts
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <section className="bg-white dark:bg-slate-900 border border-[#e5e9f2] dark:border-slate-800 rounded-xl overflow-hidden">
      <div className="flex items-center justify-between gap-2 px-3.5 py-2.5">
        <button
          type="button"
          onClick={onToggleExpand}
          aria-expanded={expanded}
          className="flex-1 min-h-[40px] flex items-center justify-between gap-2 text-left"
        >
          <div className="flex items-center gap-2 min-w-0">
            <h3 className="text-[13px] font-bold text-slate-900 dark:text-slate-100 truncate">
              {title}
            </h3>
            <span className="text-[12px] font-bold text-[#1F3965] dark:text-blue-400 tabular-nums shrink-0">
              {isBlocked ? 'Locked' : count}
            </span>
          </div>
          {expanded ? (
            <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
          )}
        </button>
        {headerAction && !isBlocked && <div className="shrink-0">{headerAction}</div>}
      </div>

      {expanded && (
        <>
          {isLoading ? (
            <div className="p-3.5 space-y-2 border-t border-slate-100 dark:border-slate-800">
              <div className="h-[74px] rounded-xl bg-slate-100 dark:bg-slate-800 skeleton-shimmer" />
              <div className="h-[74px] rounded-xl bg-slate-100 dark:bg-slate-800 skeleton-shimmer" />
            </div>
          ) : error ? (
            <div className="p-3.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-[12px] text-rose-700 dark:text-rose-400">
              <span className="flex items-center gap-1.5 min-w-0">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span className="truncate">{error}</span>
              </span>
              {onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="font-semibold underline shrink-0"
                >
                  Retry
                </button>
              )}
            </div>
          ) : availability.state !== 'available' ? (
            renderAvailabilityState()
          ) : (
            <div className="p-3 pt-2.5 space-y-2.5 border-t border-slate-100 dark:border-slate-800 bg-[#f8fafc]/60 dark:bg-slate-950/40">
              {children}
            </div>
          )}
        </>
      )}
    </section>
  );
};
