import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  CalendarClock,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  ChevronUp,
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

interface CrossAccountNotificationsV3Props {
  onSelectNotification: (item: V3NotificationItem) => void;
}

const COMPACT_NOTIFICATION_LIMIT = 5;

export const CrossAccountNotificationsV3: React.FC<CrossAccountNotificationsV3Props> = ({
  onSelectNotification,
}) => {
  const {
    moduleFilters,
    setModuleFilter,
    getScopedNotifications,
    markAllNotificationsRead,
  } = useAccountContext();

  const [readFilter, setReadFilter] = useState<'all' | 'unread'>('all');
  const [showAll, setShowAll] = useState(false);
  const scopeFilter = moduleFilters.notifications;

  const allItems = useMemo(
    () => getScopedNotifications(scopeFilter),
    [getScopedNotifications, scopeFilter]
  );

  const filteredItems = useMemo(
    () => (readFilter === 'unread' ? allItems.filter((n) => n.unread) : allItems),
    [allItems, readFilter]
  );

  useEffect(() => {
    setShowAll(false);
  }, [readFilter, scopeFilter]);

  const visibleItems = useMemo(
    () =>
      showAll ? filteredItems : filteredItems.slice(0, COMPACT_NOTIFICATION_LIMIT),
    [filteredItems, showAll]
  );

  const hiddenCount = Math.max(0, filteredItems.length - COMPACT_NOTIFICATION_LIMIT);
  const unreadCount = allItems.filter((n) => n.unread).length;

  const getTypeIcon = (type: V3NotificationItem['type']) => {
    switch (type) {
      case 'RFQ':
        return <FileSpreadsheet className="w-3.5 h-3.5 text-[#1F3965] dark:text-blue-400" />;
      case 'PO':
        return <PackageCheck className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />;
      case 'Delivery':
        return <CalendarClock className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />;
      case 'ASN':
        return <Truck className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />;
      case 'Inspection':
        return <ClipboardCheck className="w-3.5 h-3.5 text-slate-700 dark:text-slate-300" />;
      case 'Auction':
        return <Gavel className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />;
      case 'Message':
        return <MessageSquare className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />;
    }
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[#f8fafc] dark:bg-slate-950">
      <div className="shrink-0 bg-white dark:bg-slate-900 border-b border-[#e5e9f2] dark:border-slate-800 px-3.5 py-2.5 space-y-2">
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
              className="min-h-[34px] px-2.5 rounded-lg text-[11px] font-semibold text-[#1F3965] dark:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1 shrink-0"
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
              className={`min-h-[30px] px-3 rounded-md text-[11px] font-semibold transition-colors tabular-nums ${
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
              className={`min-h-[30px] px-3 rounded-md text-[11px] font-semibold transition-colors tabular-nums ${
                readFilter === 'unread'
                  ? 'bg-white dark:bg-slate-900 text-[#1F3965] dark:text-blue-400 shadow-xs'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              Unread ({unreadCount})
            </button>
          </div>

          <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
            {filteredItems.length > COMPACT_NOTIFICATION_LIMIT && !showAll
              ? `${COMPACT_NOTIFICATION_LIMIT} of ${filteredItems.length}`
              : `${filteredItems.length} alerts`}
          </span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto thin-scrollbar px-3.5 py-3 pb-8">
        {filteredItems.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-[#e5e9f2] dark:border-slate-800 rounded-xl p-6 text-center space-y-2 mt-2">
            <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto text-slate-400">
              <Bell className="w-5 h-5" />
            </div>
            <div className="text-[13px] font-semibold text-slate-900 dark:text-slate-100">
              {readFilter === 'unread' ? 'All caught up' : 'No notifications found'}
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {readFilter === 'unread'
                ? 'There are no unread notifications for this account filter.'
                : 'No cross-account operational alerts match the selected filter.'}
            </p>
          </div>
        ) : (
          <div className="bg-white dark:bg-slate-900 border border-[#e5e9f2] dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
            {visibleItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectNotification(item)}
                className={`w-full text-left px-3 py-2.5 flex items-center gap-2.5 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50 ${
                  item.unread ? 'bg-[#1F3965]/[0.025] dark:bg-blue-500/[0.04]' : ''
                }`}
              >
                <div className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
                  {getTypeIcon(item.type)}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1 text-[10.5px] min-w-0 truncate">
                      <span className="font-bold text-[#1F3965] dark:text-blue-400 shrink-0">
                        {item.type}
                      </span>
                      <span aria-hidden="true" className="text-slate-400">·</span>
                      <span className="font-mono text-slate-500 dark:text-slate-400 truncate">
                        {item.transactionRef}
                      </span>
                      {item.unread && (
                        <>
                          <span aria-hidden="true" className="text-slate-400">·</span>
                          <span className="font-semibold text-blue-600 dark:text-blue-400 shrink-0">
                            Unread
                          </span>
                        </>
                      )}
                    </span>
                    <span className="text-[10.5px] text-slate-400 tabular-nums shrink-0">
                      {item.timestamp}
                    </span>
                  </div>

                  <div className="text-[12px] font-semibold text-slate-900 dark:text-slate-100 truncate mt-0.5">
                    {item.title}
                  </div>
                  <div className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    {item.description} · <span className="font-mono">{item.accountCode}</span>
                  </div>
                </div>

                <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              </button>
            ))}

            {hiddenCount > 0 && (
              <button
                type="button"
                onClick={() => setShowAll((prev) => !prev)}
                className="w-full min-h-[44px] px-3 py-2 bg-slate-50/70 dark:bg-slate-800/40 hover:bg-slate-100 dark:hover:bg-slate-800 text-[12px] font-semibold text-[#1F3965] dark:text-blue-400 flex items-center justify-center gap-1.5 transition-colors tabular-nums"
              >
                {showAll ? (
                  <>
                    <span>Show less</span>
                    <ChevronUp className="w-3.5 h-3.5" />
                  </>
                ) : (
                  <>
                    <span>Show {hiddenCount} more notifications</span>
                    <ChevronDown className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
