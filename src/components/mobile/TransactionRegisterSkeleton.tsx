import React from 'react';

interface TransactionRegisterSkeletonProps {
  count?: number;
}

const WIDTH_PRESETS = [
  { rfq: 'w-44', dest: 'w-4/5', meta: 'w-2/5' },
  { rfq: 'w-48', dest: 'w-3/4', meta: 'w-1/2' },
  { rfq: 'w-40', dest: 'w-5/6', meta: 'w-1/3' },
  { rfq: 'w-44', dest: 'w-2/3', meta: 'w-2/5' },
  { rfq: 'w-48', dest: 'w-4/5', meta: 'w-1/2' },
];

export const TransactionRegisterSkeleton: React.FC<TransactionRegisterSkeletonProps> = ({
  count = 5,
}) => {
  return (
    <div
      aria-busy="true"
      aria-label="Loading Transaction Register"
      className="space-y-2.5"
    >
      {Array.from({ length: count }).map((_, idx) => {
        const preset = WIDTH_PRESETS[idx % WIDTH_PRESETS.length];
        return (
          <div
            key={idx}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 space-y-2.5"
          >
            {/* Header Row: Checkbox + RFQ No + Status */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-4 h-4 rounded skeleton-shimmer shrink-0" />
                <div className={`h-4 ${preset.rfq} max-w-full rounded-md skeleton-shimmer`} />
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <div className="h-3.5 w-14 rounded-md skeleton-shimmer" />
                <div className="w-3.5 h-4 rounded skeleton-shimmer" />
              </div>
            </div>

            {/* Summary Body: Destination + Meta + Dates/Action */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <div className="flex items-center gap-2">
                <div className="w-3.5 h-3.5 rounded-full skeleton-shimmer shrink-0" />
                <div className={`h-3.5 ${preset.dest} rounded-md skeleton-shimmer`} />
              </div>

              <div className={`h-3 ${preset.meta} rounded-md skeleton-shimmer`} />

              <div className="flex items-center justify-between gap-2 pt-0.5">
                <div className="h-3 w-36 rounded-md skeleton-shimmer" />
                <div className="h-3 w-20 rounded-md skeleton-shimmer" />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
