import React, { useState } from 'react';
import { V5AttentionBucket, V5AttentionTask } from '../../../types/vendx';
import { AccountAwareTransactionCard } from './AccountAwareTransactionCard';

interface NeedsAttentionProps {
  urgent: V5AttentionTask[];
  dueToday: V5AttentionTask[];
  upcoming: V5AttentionTask[];
  onOpenTask: (task: V5AttentionTask) => void;
}

type AttentionFilter = 'all' | V5AttentionBucket;

const GROUP_META: Array<{
  key: V5AttentionBucket;
  label: string;
  tone: 'danger' | 'warning' | 'info';
  headingClass: string;
}> = [
  {
    key: 'urgent',
    label: 'Urgent',
    tone: 'danger',
    headingClass: 'text-rose-700 dark:text-rose-400',
  },
  {
    key: 'due_today',
    label: 'Due Today',
    tone: 'warning',
    headingClass: 'text-amber-700 dark:text-amber-400',
  },
  {
    key: 'upcoming',
    label: 'Upcoming',
    tone: 'info',
    headingClass: 'text-[#1F3965] dark:text-blue-400',
  },
];

export const NeedsAttention: React.FC<NeedsAttentionProps> = ({
  urgent,
  dueToday,
  upcoming,
  onOpenTask,
}) => {
  const [filter, setFilter] = useState<AttentionFilter>('all');
  const [expandedBuckets, setExpandedBuckets] = useState<Record<V5AttentionBucket, boolean>>({
    urgent: false,
    due_today: false,
    upcoming: false,
  });

  const bucketMap: Record<V5AttentionBucket, V5AttentionTask[]> = {
    urgent,
    due_today: dueToday,
    upcoming,
  };

  const totalCount = urgent.length + dueToday.length + upcoming.length;

  const filterButtons: Array<{ id: AttentionFilter; label: string; count: number }> = [
    { id: 'all', label: 'All', count: totalCount },
    { id: 'urgent', label: 'Urgent', count: urgent.length },
    { id: 'due_today', label: 'Due Today', count: dueToday.length },
    { id: 'upcoming', label: 'Upcoming', count: upcoming.length },
  ];

  const visibleGroups =
    filter === 'all' ? GROUP_META : GROUP_META.filter((g) => g.key === filter);

  return (
    <section aria-label="Needs Attention" className="space-y-2.5">
      <div className="flex items-center justify-between px-0.5">
        <div>
          <h2 className="text-[14px] font-bold text-slate-900 dark:text-slate-100">
            Needs Attention
          </h2>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Pending work organized by real urgency & schedule across accounts
          </p>
        </div>
        <span className="text-[12px] font-bold text-[#1F3965] dark:text-blue-400 tabular-nums shrink-0">
          {totalCount} open
        </span>
      </div>

      {/* Interactive Bucket Filter Tabs */}
      <div className="flex gap-1.5 overflow-x-auto thin-scrollbar pb-0.5">
        {filterButtons.map((btn) => {
          const active = filter === btn.id;
          return (
            <button
              key={btn.id}
              type="button"
              onClick={() => setFilter(btn.id)}
              className={`min-h-[38px] px-3 rounded-lg border text-[12px] font-semibold whitespace-nowrap shrink-0 tabular-nums transition-colors ${
                active
                  ? 'bg-[#1F3965] text-white border-[#1F3965] dark:bg-blue-600 dark:border-blue-500'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-[#e5e9f2] dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {btn.label} ({btn.count})
            </button>
          );
        })}
      </div>

      {totalCount === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-[#e5e9f2] dark:border-slate-800 rounded-xl p-5 text-center space-y-1">
          <div className="text-[13px] font-bold text-slate-900 dark:text-slate-100">
            All caught up across accounts
          </div>
          <p className="text-[12px] text-slate-500 dark:text-slate-400">
            No pending quotations, POs, auctions, deliveries, or inspections require action.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {visibleGroups.map((group) => {
            const list = bucketMap[group.key];
            if (list.length === 0) {
              if (filter === 'all') return null;
              return (
                <div
                  key={group.key}
                  className="bg-white dark:bg-slate-900 border border-[#e5e9f2] dark:border-slate-800 rounded-xl p-4 text-center"
                >
                  <div className="text-[12px] font-semibold text-slate-700 dark:text-slate-300">
                    No {group.label.toLowerCase()} tasks
                  </div>
                </div>
              );
            }

            const isExpanded = expandedBuckets[group.key] || filter !== 'all';
            const shown = isExpanded ? list : list.slice(0, 3);
            const remaining = list.length - shown.length;

            return (
              <div key={group.key} className="space-y-2">
                <div className="flex items-center justify-between px-0.5">
                  <span className={`text-[12px] font-bold ${group.headingClass}`}>
                    {group.label}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                    {list.length} {list.length === 1 ? 'task' : 'tasks'}
                  </span>
                </div>

                <div className="space-y-2">
                  {shown.map((task) => (
                    <AccountAwareTransactionCard
                      key={task.id}
                      transactionRef={task.referenceNo}
                      title={task.title}
                      subtitle={task.subtitle}
                      accountName={task.vendorCompanyName}
                      accountCode={task.accountCode}
                      buyerName={task.buyerOrgName}
                      plantLocation={task.plantLocation}
                      deadlineText={task.deadlineText}
                      urgencyLabel={group.label}
                      statusTone={group.tone}
                      actionLabel={task.actionLabel}
                      onAction={() => onOpenTask(task)}
                      onClick={() => onOpenTask(task)}
                    />
                  ))}
                </div>

                {remaining > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedBuckets((prev) => ({ ...prev, [group.key]: true }))
                    }
                    className="w-full min-h-[40px] rounded-xl border border-[#e5e9f2] dark:border-slate-800 bg-white dark:bg-slate-900 text-[12px] font-semibold text-[#1F3965] dark:text-blue-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors vendx-press"
                  >
                    Show {remaining} more {group.label.toLowerCase()} {remaining === 1 ? 'task' : 'tasks'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
