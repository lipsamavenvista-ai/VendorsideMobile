import React from 'react';

export interface ContextualNavTab {
  id: string;
  label: string;
  count?: number;
  disabled?: boolean;
}

interface ContextualSecondaryNavigationProps {
  tabs: ContextualNavTab[];
  activeId: string;
  onChange: (id: string) => void;
  /** underline = subtle blue active indicator; pill = filled navy chip */
  variant?: 'underline' | 'pill';
  ariaLabel?: string;
}

export const ContextualSecondaryNavigation: React.FC<ContextualSecondaryNavigationProps> = ({
  tabs,
  activeId,
  onChange,
  variant = 'underline',
  ariaLabel = 'Contextual secondary navigation',
}) => {
  if (tabs.length === 0) return null;

  return (
    <nav
      aria-label={ariaLabel}
      className="-mx-4 px-4 overflow-x-auto thin-scrollbar no-scrollbar"
    >
      <div
        className={`flex items-stretch gap-1 min-w-max ${
          variant === 'underline'
            ? 'border-b border-slate-200 dark:border-slate-800'
            : 'pb-0.5'
        }`}
      >
        {tabs.map((tab) => {
          const isActive = tab.id === activeId;
          const label =
            tab.count !== undefined ? `${tab.label} (${tab.count})` : tab.label;

          if (variant === 'pill') {
            return (
              <button
                key={tab.id}
                type="button"
                disabled={tab.disabled}
                onClick={() => onChange(tab.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`px-3 py-1.5 text-[12px] font-semibold whitespace-nowrap rounded-lg transition-colors shrink-0 disabled:opacity-40 disabled:pointer-events-none ${
                  isActive
                    ? 'bg-[#1F3965] text-white dark:bg-blue-600'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {label}
              </button>
            );
          }

          return (
            <button
              key={tab.id}
              type="button"
              disabled={tab.disabled}
              onClick={() => onChange(tab.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative px-3 py-2 text-[12px] font-semibold whitespace-nowrap shrink-0 transition-colors disabled:opacity-40 disabled:pointer-events-none ${
                isActive
                  ? 'text-[#1F3965] dark:text-blue-400'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              {label}
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute left-2 right-2 -bottom-px h-[2px] rounded-full bg-[#096bef]"
                />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};

interface PermissionAwareSubFilterProps {
  options: Array<{ id: string; label: string; count?: number }>;
  activeId: string;
  onChange: (id: string) => void;
}

/** Compact horizontally scrollable sub-filters under a contextual tab */
export const PermissionAwareSubFilter: React.FC<PermissionAwareSubFilterProps> = ({
  options,
  activeId,
  onChange,
}) => (
  <div className="flex items-center gap-1.5 overflow-x-auto thin-scrollbar pb-0.5">
    {options.map((opt) => {
      const isActive = opt.id === activeId;
      const label = opt.count !== undefined ? `${opt.label} (${opt.count})` : opt.label;
      return (
        <button
          key={opt.id}
          type="button"
          onClick={() => onChange(opt.id)}
          className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
            isActive
              ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
          }`}
        >
          {label}
        </button>
      );
    })}
  </div>
);
