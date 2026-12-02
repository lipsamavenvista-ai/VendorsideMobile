import React, { useMemo, useRef, useState } from 'react';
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
  RefreshCw,
  Truck,
} from 'lucide-react';
import { useAccountContext } from '../../../context/AccountContext';
import { V5InboxItem, V5InboxTab } from '../../../types/vendx';
import { AccountFilter } from '../v3/AccountFilter';

interface UnifiedProcurementInboxProps {
  onSelectItem: (item: V5InboxItem) => void;
}

const INBOX_TABS: Array<{ id: V5InboxTab; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'action_required', label: 'Action Required' },
  { id: 'auctions', label: 'Auctions' },
  { id: 'orders', label: 'Orders' },
  { id: 'deliveries', label: 'Deliveries' },
  { id: 'messages', label: 'Messages' },
];

export const UnifiedProcurementInbox: React.FC<UnifiedProcurementInboxProps> = ({
  onSelectItem,
}) => {
  const {
    moduleFilters,
    setModuleFilter,
    getV5InboxItems,
    markAllNotificationsRead,
    isLoading,
    isRefreshing,
    refreshAllBundles,
  } = useAccountContext();

  const [activeTab, setActiveTab] = useState<V5InboxTab>('all');
  const scopeFilter = moduleFilters.notifications;

  // Pull-to-refresh touch tracking
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const touchStartYRef = useRef<number | null>(null);
  const [pullOffset, setPullOffset] = useState(0);

  const allItems = useMemo(
    () => getV5InboxItems(scopeFilter),
    [getV5InboxItems, scopeFilter]
  );

  const countsByTab = useMemo<Record<V5InboxTab, number>>(
    () => ({
      all: allItems.length,
      action_required: allItems.filter((i) => i.actionRequired).length,
      auctions: allItems.filter((i) => i.inboxCategory === 'auctions').length,
      orders: allItems.filter((i) => i.inboxCategory === 'orders').length,
      deliveries: allItems.filter((i) => i.inboxCategory === 'deliveries').length,
      messages: allItems.filter((i) => i.inboxCategory === 'messages').length,
    }),
    [allItems]
  );

  const visibleItems = useMemo(() => {
    if (activeTab === 'all') return allItems;
    if (activeTab === 'action_required') return allItems.filter((i) => i.actionRequired);
    return allItems.filter((i) => i.inboxCategory === activeTab);
  }, [activeTab, allItems]);

  const unreadCount = allItems.filter((i) => i.unread).length;

  const getTypeIcon = (type: V5InboxItem['type']) => {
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
          <div className="flex items-center gap-1.5 shrink-0">
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => markAllNotificationsRead(scopeFilter)}
                className="min-h-[38px] px-2.5 rounded-lg text-[12px] font-semibold text-[#1F3965] dark:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1 shrink-0"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                Mark read
              </button>
            )}
            <button
              type="button"
              onClick={() => void refreshAllBundles()}
              aria-label="Refresh inbox"
              className="w-9 h-9 rounded-lg border border-[#e5e9f2] dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 vendx-press"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Inbox Category Tabs */}
        <nav aria-label="Smart inbox categories" className="flex gap-1.5 overflow-x-auto thin-scrollbar">
          {INBOX_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[38px] px-3 rounded-lg border text-[12px] font-semibold whitespace-nowrap shrink-0 tabular-nums transition-colors ${
                  active
                    ? 'bg-[#1F3965] text-white border-[#1F3965] dark:bg-blue-600 dark:border-blue-500'
                    : 'bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-[#e5e9f2] dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {tab.label} ({countsByTab[tab.id]})
              </button>
            );
          })}
        </nav>
      </div>

      <div
        ref={scrollRef}
        onTouchStart={(e) => {
          if (scrollRef.current && scrollRef.current.scrollTop <= 0) {
            touchStartYRef.current = e.touches[0]?.clientY ?? null;
          }
        }}
        onTouchMove={(e) => {
          if (touchStartYRef.current === null) return;
          const delta = (e.touches[0]?.clientY ?? 0) - touchStartYRef.current;
          if (delta > 0 && scrollRef.current && scrollRef.current.scrollTop <= 0) {
            setPullOffset(Math.min(60, delta * 0.45));
          }
        }}
        onTouchEnd={() => {
          if (pullOffset > 44 && !isRefreshing) {
            void refreshAllBundles();
          }
          touchStartYRef.current = null;
          setPullOffset(0);
        }}
        className="flex-1 overflow-y-auto thin-scrollbar px-3.5 py-3 space-y-2 pb-8"
      >
        {(pullOffset > 12 || isRefreshing) && (
          <div className="text-center text-[11px] font-semibold text-[#1F3965] dark:text-blue-400 py-1">
            {isRefreshing ? 'Refreshing cross-account inbox...' : 'Release to refresh'}
          </div>
        )}

        {isLoading ? (
          <div className="space-y-2.5">
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="h-[88px] rounded-xl bg-white dark:bg-slate-900 border border-[#e5e9f2] dark:border-slate-800 skeleton-shimmer"
              />
            ))}
          </div>
        ) : visibleItems.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-[#e5e9f2] dark:border-slate-800 rounded-xl p-6 text-center space-y-2 mt-2">
            <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto text-slate-400">
              <Bell className="w-5 h-5" />
            </div>
            <div className="text-[13px] font-bold text-slate-900 dark:text-slate-100">
              No items in this inbox view
            </div>
            <p className="text-[12px] text-slate-500 dark:text-slate-400">
              Switch tabs or adjust the account filter to see updates across your other authorized accounts.
            </p>
          </div>
        ) : (
          visibleItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectItem(item)}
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
                    {item.actionRequired && (
                      <>
                        <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                          ·
                        </span>
                        <span className="font-semibold text-amber-700 dark:text-amber-400">
                          {item.actionLabel}
                        </span>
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
                <div className="text-[11px] text-slate-500 dark:text-slate-400 pt-0.5 truncate">
                  {item.vendorCompanyName} · {item.buyerOrgName} ·{' '}
                  <span className="font-mono tabular-nums">{item.accountCode}</span>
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
