import React from 'react';
import { Moon, RefreshCw, Sun } from 'lucide-react';

interface WorkspaceHeaderProps {
  title: string;
  subtitle?: string;
  mobileDark: boolean;
  onToggleMobileDark: () => void;
  onRefresh?: () => void;
  isRefreshing?: boolean;
  trailing?: React.ReactNode;
  children?: React.ReactNode;
}

export const WorkspaceHeader: React.FC<WorkspaceHeaderProps> = ({
  title,
  subtitle,
  mobileDark,
  onToggleMobileDark,
  onRefresh,
  isRefreshing = false,
  trailing,
  children,
}) => (
  <header className="shrink-0 bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 space-y-3">
    <div className="flex items-center justify-between gap-2">
      <div className="flex items-center gap-2.5 min-w-0">
        <span className="font-extrabold text-[13px] tracking-tight text-[#1F3965] dark:text-blue-400">
          VENDX
        </span>
        <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
          |
        </span>
        <div className="min-w-0">
          <h1 className="text-sm font-bold text-slate-900 dark:text-slate-50 tracking-tight leading-none truncate">
            {title}
          </h1>
          {subtitle ? (
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight mt-0.5 truncate">
              {subtitle}
            </p>
          ) : null}
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        {trailing}
        {onRefresh ? (
          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            aria-label="Refresh"
            className="p-1.5 rounded text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-blue-600' : ''}`} />
          </button>
        ) : null}
        <button
          type="button"
          onClick={onToggleMobileDark}
          aria-label="Toggle theme"
          className="p-1.5 rounded text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 transition-colors"
        >
          {mobileDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </div>
    </div>
    {children}
  </header>
);
