import React, { useState } from 'react';
import {
  CalendarClock,
  ChevronRight,
  ClipboardCheck,
  FileSpreadsheet,
  Gavel,
  PackageCheck,
  Send,
  Truck,
} from 'lucide-react';
import { V5ActivityEventType, V5ActivityTimelineItem } from '../../../types/vendx';

interface ActivityTimelineProps {
  items: V5ActivityTimelineItem[];
  onOpenActivity: (item: V5ActivityTimelineItem) => void;
}

const EVENT_ICON: Record<V5ActivityEventType, React.ComponentType<{ className?: string }>> = {
  rfq_received: FileSpreadsheet,
  quotation_submitted: Send,
  auction_started: Gavel,
  po_received: PackageCheck,
  asn_dispatched: Truck,
  inspection_completed: ClipboardCheck,
  delivery_updated: CalendarClock,
};

const EVENT_TONE: Record<V5ActivityEventType, string> = {
  rfq_received: 'text-[#1F3965] dark:text-blue-400',
  quotation_submitted: 'text-emerald-600 dark:text-emerald-400',
  auction_started: 'text-emerald-600 dark:text-emerald-400',
  po_received: 'text-amber-600 dark:text-amber-400',
  asn_dispatched: 'text-blue-600 dark:text-blue-400',
  inspection_completed: 'text-slate-700 dark:text-slate-300',
  delivery_updated: 'text-rose-600 dark:text-rose-400',
};

export const ActivityTimeline: React.FC<ActivityTimelineProps> = ({
  items,
  onOpenActivity,
}) => {
  const [showAll, setShowAll] = useState(false);
  const visible = showAll ? items : items.slice(0, 6);

  return (
    <section aria-label="Recent Activity" className="space-y-2">
      <div className="flex items-center justify-between px-0.5">
        <div>
          <h2 className="text-[14px] font-bold text-slate-900 dark:text-slate-100">
            Recent Activity
          </h2>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Chronological procurement timeline across accounts
          </p>
        </div>
        <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
          {items.length} events
        </span>
      </div>

      {items.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-[#e5e9f2] dark:border-slate-800 rounded-xl p-5 text-center">
          <div className="text-[12px] font-semibold text-slate-700 dark:text-slate-300">
            No recent cross-account activity
          </div>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-[#e5e9f2] dark:border-slate-800 rounded-xl overflow-hidden divide-y divide-slate-100 dark:divide-slate-800">
          {visible.map((item) => {
            const Icon = EVENT_ICON[item.type];
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onOpenActivity(item)}
                className="w-full min-h-[56px] px-3.5 py-2.5 flex items-start gap-2.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
              >
                <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className={`w-4 h-4 ${EVENT_TONE[item.type]}`} />
                </div>

                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center justify-between gap-2 text-[12px]">
                    <span className="font-bold text-slate-900 dark:text-slate-100 truncate">
                      {item.title}
                    </span>
                    <span className="text-[11px] text-slate-400 tabular-nums shrink-0">
                      {item.timestamp}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
                    {item.detail}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {item.vendorCompanyName} · {item.buyerOrgName} ·{' '}
                    <span className="font-mono tabular-nums">{item.accountCode}</span>
                  </div>
                </div>

                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0 self-center" />
              </button>
            );
          })}

          {items.length > 6 && (
            <button
              type="button"
              onClick={() => setShowAll((v) => !v)}
              className="w-full min-h-[42px] px-3.5 text-[12px] font-semibold text-[#1F3965] dark:text-blue-400 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
            >
              {showAll ? 'Show Fewer Events' : `View All ${items.length} Events`}
            </button>
          )}
        </div>
      )}
    </section>
  );
};
