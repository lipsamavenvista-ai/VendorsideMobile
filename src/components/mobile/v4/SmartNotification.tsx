import React, { useMemo, useState } from 'react';
import {
  Bell,
  CalendarClock,
  CheckCheck,
  ChevronRight,
  ClipboardCheck,
  FileSpreadsheet,
  Gavel,
  MessageSquare,
  PackageCheck,
  Truck,
} from 'lucide-react';
import { useAccountContext } from '../../../context/AccountContext';
import { V3NotificationItem } from '../../../types/vendx';
import { AccountFilter } from './AccountFilter';

interface SmartNotificationProps {
  onSelectNotification: (item: V3NotificationItem) => void;
}

export const SmartNotification: React.FC<SmartNotificationProps> = ({
  onSelectNotification,
}) => {
  const {
    moduleFilters,
    setModuleFilter,
    getScopedNotifications,
    markAllNotificationsRead,
  } = useAccountContext();

  const [readFilter, setReadFilter] = useState<'all' | 'unread'>('all');
  const scopeFilter = moduleFilters.notifications;

  const allItems = useMemo(
    () => getScopedNotifications(scopeFilter),
    [getScopedNotifications, scopeFilter]
  );

  const visibleItems = useMemo(
    () => (readFilter === 'unread' ? allItems.filter((n) => n.unread) : allItems),
    [allItems, readFilter]
  );

  const unreadCount = allItems.filter((n) => n.unread).length;

  const getTypeIcon = (type: V3NotificationItem['type']) => {
    switch (type) {
      case 'RFQ':
        return <FileSpreadsheet className="w-4 h-4 text-[#1F3965] dark:text-blue-400" />;
      case 'PO':
        return <PackageCheck className="w-4 h-4 text-amber-600 dark:text-amber-400" />;
      case 'Delivery':
        return <CalendarClock className="w-4 h-4 text-rose-600 dark:text-rose-400" />;
      case 'ASN':
        return <Truck className="w-4 h-4 text-blue-600 dark:text-blue-400" />;
      case 'Inspection':
        return <ClipboardCheck className="w-4 h-4 text-slate-700 dark:text-slate-300" />;
      case 'Auction':
        return <Gavel className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />;
      case 'Message':
        return <MessageSquare className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />;
    }
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[#f8fafc] dark:bg-slate-950">
      <div className="shrink-0 bg-white dark:bg-slate-900 border-b border-[#e5e9f2] dark:border-slate-800 px-3.5 py-2.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <AccountFilter
            value={scopeFilter}
            onChange={(next) => setModuleFilter('notifications', next)}
            moduleScope="notifications"
            compact
          />
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={() => markAllNotificationsRead(scopeFilter)}
              className="min-h-[38px] px-2.5 rounded-lg text-[12px] font-semibold text-[#1F3965] dark:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1 shrink-0"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              Mark all read
            </button>
          )}
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-[#e5e9f2] dark:border-slate-700">
            <button
              type="button"
              onClick={() => setReadFilter('all')}
              className={`min-h-[36px] px-3 rounded-md text-[12px] font-semibold transition-colors tabular-nums ${
                readFilter === 'all'
                  ? 'bg-white dark:bg-slate-900 text-[#1F3965] dark:text-blue-400 shadow-xs'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              All ({allItems.length})
            </button>
            <button
              type="button"
              onClick={() => setReadFilter('unread')}
              className={`min-h-[36px] px-3 rounded-md text-[12px] font-semibold transition-colors tabular-nums ${
                readFilter === 'unread'
                  ? 'bg-white dark:bg-slate-900 text-[#1F3965] dark:text-blue-400 shadow-xs'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              Unread ({unreadCount})
            </button>
          </div>

          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            Tap alert to open work
          </span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto thin-scrollbar px-3.5 py-3 space-y-2 pb-8">
        {visibleItems.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-[#e5e9f2] dark:border-slate-800 rounded-xl p-6 text-center space-y-2 mt-2">
            <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto text-slate-400">
              <Bell className="w-5 h-5" />
            </div>
            <div className="text-[13px] font-bold text-slate-900 dark:text-slate-100">
              {readFilter === 'unread' ? 'All caught up' : 'No actionable alerts'}
            </div>
            <p className="text-[12px] text-slate-500 dark:text-slate-400">
              {readFilter === 'unread'
                ? 'No unread smart notifications remain for this account scope.'
                : 'No cross-account alerts match the selected filter.'}
            </p>
          </div>
        ) : (
          visibleItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectNotification(item)}
              className={`w-full text-left bg-white dark:bg-slate-900 border rounded-xl p-3.5 flex items-start gap-2.5 transition-colors hover:border-slate-300 dark:hover:border-slate-700 vendx-press ${
                item.unread
                  ? 'border-[#1F3965]/40 dark:border-blue-500/40'
                  : 'border-[#e5e9f2] dark:border-slate-800'
              }`}
            >
              <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0 mt-0.5">
                {getTypeIcon(item.type)}
              </div>

              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="flex items-center gap-1.5 min-w-0 truncate">
                    <span className="font-bold text-[#1F3965] dark:text-blue-400">
                      {item.type}
                    </span>
                    <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                      ·
                    </span>
                    <span className="font-mono font-semibold text-slate-700 dark:text-slate-300 tabular-nums truncate">
                      {item.transactionRef}
                    </span>
                    {item.unread && (
                      <>
                        <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                          ·
                        </span>
                        <span className="font-semibold text-[#1F3965] dark:text-blue-400">Unread</span>
                      </>
                    )}
                  </span>
                  <span className="text-slate-400 tabular-nums shrink-0">{item.timestamp}</span>
                </div>

                <div className="text-[13px] font-bold text-slate-900 dark:text-slate-100 leading-snug">
                  {item.title}
                </div>
                <div className="text-[12px] text-slate-600 dark:text-slate-300 line-clamp-2">
                  {item.description}
                </div>
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 pt-0.5 truncate">
                  {item.buyerOrgName} · <span className="font-mono">{item.accountCode}</span> ·{' '}
                  {item.plantLocation}
                </div>
              </div>

              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0 self-center" />
            </button>
          ))
        )}
      </div>
    </div>
  );
};
