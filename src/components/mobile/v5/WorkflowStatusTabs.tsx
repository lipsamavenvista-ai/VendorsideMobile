import React from 'react';
import { V5OtgStatusTab } from '../../../types/vendx';

interface WorkflowStatusTabsProps {
  activeTab: V5OtgStatusTab;
  onChangeTab: (tab: V5OtgStatusTab) => void;
  counts: Record<V5OtgStatusTab, number>;
}

const STATUS_TABS: Array<{ id: V5OtgStatusTab; label: string }> = [
  { id: 'needs_action', label: 'Needs Action' },
  { id: 'in_progress', label: 'In Progress' },
  { id: 'waiting', label: 'Waiting' },
  { id: 'completed', label: 'Completed' },
];

export const WorkflowStatusTabs: React.FC<WorkflowStatusTabsProps> = ({
  activeTab,
  onChangeTab,
  counts,
}) => {
  return (
    <nav
      aria-label="Operational workflow status"
      className="flex gap-1.5 overflow-x-auto thin-scrollbar pt-0.5"
    >
      {STATUS_TABS.map((tab) => {
        const active = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChangeTab(tab.id)}
            aria-current={active ? 'page' : undefined}
            className={`min-h-[40px] px-3 rounded-lg border text-[12px] font-semibold whitespace-nowrap shrink-0 tabular-nums transition-colors vendx-press ${
              active
                ? 'bg-[#1F3965] text-white border-[#1F3965] dark:bg-blue-600 dark:border-blue-500'
                : 'bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-[#e5e9f2] dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {tab.label} ({counts[tab.id]})
          </button>
        );
      })}
    </nav>
  );
};
