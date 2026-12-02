import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Bell,
  ChevronRight,
  FileSpreadsheet,
  Gavel,
  Moon,
  PackageCheck,
  RefreshCw,
  Sun,
  Truck,
} from 'lucide-react';
import { useAccountContext } from '../../../context/AccountContext';
import {
  MobileScreenId,
  PrimaryModule,
  V3RecentActivityItem,
} from '../../../types/vendx';
import { AccountFilter } from '../v3/AccountFilter';

interface MinimalWorkspaceHomeProps {
  mobileDark: boolean;
  onToggleMobileDark: () => void;
  onNavigate: (screen: MobileScreenId, module?: PrimaryModule) => void;
  onOpenNotifications: () => void;
  onOpenProfile: () => void;
  onDeepLinkActivity?: (item: V3RecentActivityItem) => void;
}

export const MinimalWorkspaceHome: React.FC<MinimalWorkspaceHomeProps> = ({
  mobileDark,
  onToggleMobileDark,
  onNavigate,
  onOpenNotifications,
  onOpenProfile,
  onDeepLinkActivity,
}) => {
  const {
    userProfile,
    accounts,
    moduleFilters,
    setModuleFilter,
    getDashboardData,
    isLoading,
    isRefreshing,
    error,
    refreshAllBundles,
  } = useAccountContext();

  const homeFilter = moduleFilters.home;
  const dashboard = useMemo(
    () => getDashboardData(homeFilter),
    [getDashboardData, homeFilter]
  );

  const selectedAccount = useMemo(
    () => (homeFilter === 'all' ? null : accounts.find((a) => a.id === homeFilter) ?? null),
    [accounts, homeFilter]
  );

  // Pull-to-refresh
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const touchStartYRef = useRef<number | null>(null);
  const [pullOffset, setPullOffset] = useState(0);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (scrollRef.current && scrollRef.current.scrollTop === 0) {
      touchStartYRef.current = e.touches[0].clientY;
    } else {
      touchStartYRef.current = null;
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (touchStartYRef.current === null) return;
    const diff = e.touches[0].clientY - touchStartYRef.current;
    if (diff > 0) {
      setPullOffset(Math.min(diff * 0.45, 50));
    }
  };

  const handleTouchEnd = () => {
    if (pullOffset > 38 && !isRefreshing) {
      void refreshAllBundles();
    }
    setPullOffset(0);
    touchStartYRef.current = null;
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Minimal Header */}
      <header className="shrink-0 bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="font-extrabold text-[13px] tracking-tight text-[#1F3965] dark:text-blue-400">
              VENDX
            </span>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">|</span>
            <div className="min-w-0">
              <div className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight">
                Welcome back
              </div>
              <div className="text-[13px] font-semibold text-slate-900 dark:text-slate-100 leading-tight truncate">
                {userProfile.fullName}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onToggleMobileDark}
              aria-label={mobileDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              {mobileDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => void refreshAllBundles()}
              aria-label="Refresh workspace data"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            </button>

            <button
              type="button"
              onClick={onOpenNotifications}
              aria-label="Notifications"
              className="relative w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <Bell className="w-4 h-4" />
              {dashboard.unreadNotifications > 0 && (
                <span className="absolute 1.5 top-1.5 w-2 h-2 rounded-full bg-blue-600 dark:bg-blue-400" />
              )}
            </button>

            <button
              type="button"
              onClick={onOpenProfile}
              aria-label="User profile"
              className="w-8 h-8 rounded-lg bg-slate-900 dark:bg-slate-800 text-white text-[11px] font-bold flex items-center justify-center vendx-press"
            >
              {userProfile.initials}
            </button>
          </div>
        </div>

        {/* Minimal Contextual Account Filter */}
        <div className="flex items-center justify-between gap-2 pt-0.5">
          <AccountFilter
            value={homeFilter}
            onChange={(next) => setModuleFilter('home', next)}
            compact
          />
          <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums truncate">
            {selectedAccount
              ? `${selectedAccount.plantLocation}`
              : `${dashboard.activeAccountsCount} accounts`}
          </span>
        </div>
      </header>

      {/* Main Body */}
      <div
        ref={scrollRef}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        className="flex-1 overflow-y-auto thin-scrollbar px-4 py-4 space-y-5"
        style={{ transform: pullOffset > 0 ? `translateY(${pullOffset}px)` : undefined }}
      >
        {pullOffset > 0 && (
          <div className="flex items-center justify-center py-1 text-slate-400">
            <RefreshCw className={`w-4 h-4 ${pullOffset > 38 ? 'animate-spin text-blue-600' : ''}`} />
          </div>
        )}

        {error && (
          <div className="border border-rose-200 dark:border-rose-900 bg-rose-50/50 dark:bg-rose-950/30 rounded-xl p-3 flex items-center justify-between gap-2 text-[12px] text-rose-700 dark:text-rose-300">
            <span className="flex items-center gap-2 truncate">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span className="truncate">{error}</span>
            </span>
            <button
              type="button"
              onClick={() => void refreshAllBundles()}
              className="font-semibold text-rose-700 dark:text-rose-300 underline shrink-0"
            >
              Retry
            </button>
          </div>
        )}

        {isLoading && !dashboard ? (
          <div className="space-y-4 animate-pulse py-2">
            <div className="h-28 bg-slate-100 dark:bg-slate-900 rounded-xl" />
            <div className="h-48 bg-slate-100 dark:bg-slate-900 rounded-xl" />
            <div className="h-36 bg-slate-100 dark:bg-slate-900 rounded-xl" />
          </div>
        ) : (
          <>
            {/* 1. Business Overview: Four Typography-Based Statistics with Subtle Dividers */}
            <section aria-label="Business Overview" className="space-y-1.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-0.5">
                Business Overview
              </div>

          <div className="bg-slate-50/70 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 rounded-xl p-3">
            <div className="grid grid-cols-2 divide-x divide-y divide-slate-200/80 dark:divide-slate-800">
              {/* 1. Open RFQs */}
              <button
                type="button"
                onClick={() => {
                  setModuleFilter('register', homeFilter);
                  onNavigate('v6-register', 'esourcing');
                }}
                className="p-2.5 text-left hover:bg-white dark:hover:bg-slate-800/60 transition-colors vendx-press"
              >
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Open RFQs
                </div>
                <div className="text-[20px] font-bold text-[#0f172a] dark:text-slate-100 tabular-nums tracking-tight mt-0.5">
                  {dashboard.kpis.totalRfqs}
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                  {dashboard.kpis.pendingQuotations} pending quotes
                </div>
              </button>

              {/* 2. Pending POs */}
              <button
                type="button"
                onClick={() => {
                  setModuleFilter('otg', homeFilter);
                  onNavigate('v6-otg', 'otg');
                }}
                className="p-2.5 text-left hover:bg-white dark:hover:bg-slate-800/60 transition-colors vendx-press"
              >
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Pending POs
                </div>
                <div className="text-[20px] font-bold text-[#0f172a] dark:text-slate-100 tabular-nums tracking-tight mt-0.5">
                  {dashboard.kpis.pendingPurchaseOrders}
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Awaiting confirmation
                </div>
              </button>

              {/* 3. Active Auctions */}
              <button
                type="button"
                onClick={() => {
                  setModuleFilter('auctions', homeFilter);
                  onNavigate('v6-auction', 'auction');
                }}
                className="p-2.5 text-left hover:bg-white dark:hover:bg-slate-800/60 transition-colors vendx-press"
              >
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Active Auctions
                </div>
                <div className="text-[20px] font-bold text-[#0f172a] dark:text-slate-100 tabular-nums tracking-tight mt-0.5">
                  {dashboard.kpis.activeAuctions}
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Live bidding rooms
                </div>
              </button>

              {/* 4. Pending ASN */}
              <button
                type="button"
                onClick={() => {
                  setModuleFilter('otg', homeFilter);
                  onNavigate('v6-otg', 'otg');
                }}
                className="p-2.5 text-left hover:bg-white dark:hover:bg-slate-800/60 transition-colors vendx-press"
              >
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Pending ASN
                </div>
                <div className="text-[20px] font-bold text-[#0f172a] dark:text-slate-100 tabular-nums tracking-tight mt-0.5">
                  {dashboard.kpis.pendingAsn}
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                  {dashboard.kpis.overdueDeliverySchedules > 0
                    ? `${dashboard.kpis.overdueDeliverySchedules} overdue deliveries`
                    : 'Dispatches pending'}
                </div>
              </button>
            </div>
          </div>
        </section>

        {/* 2. Workspace Shortcuts: Apple Settings Style Clean List */}
        <section aria-label="Workspace Shortcuts" className="space-y-1.5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-0.5">
            Workspaces
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
            {/* Register */}
            <button
              type="button"
              onClick={() => {
                setModuleFilter('register', homeFilter);
                onNavigate('v6-register', 'esourcing');
              }}
              className="w-full px-3.5 py-3 text-left flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors vendx-press"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0 text-[#1F3965] dark:text-blue-400">
                  <FileSpreadsheet className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-[13px] font-semibold text-slate-900 dark:text-slate-100 leading-tight">
                    Register
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight truncate mt-0.5">
                    E-Sourcing · RFQs, quotations and technical inquiries
                  </div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
            </button>

            {/* Order to GRN */}
            <button
              type="button"
              onClick={() => {
                setModuleFilter('otg', homeFilter);
                onNavigate('v6-otg', 'otg');
              }}
              className="w-full px-3.5 py-3 text-left flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors vendx-press"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0 text-[#1F3965] dark:text-blue-400">
                  <PackageCheck className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-[13px] font-semibold text-slate-900 dark:text-slate-100 leading-tight">
                    Order to GRN
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight truncate mt-0.5">
                    Fulfillment · POs, delivery schedules, ASNs and QA
                  </div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
            </button>

            {/* Auctions */}
            <button
              type="button"
              onClick={() => {
                setModuleFilter('auctions', homeFilter);
                onNavigate('v6-auction', 'auction');
              }}
              className="w-full px-3.5 py-3 text-left flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors vendx-press"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0 text-[#1F3965] dark:text-blue-400">
                  <Gavel className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-[13px] font-semibold text-slate-900 dark:text-slate-100 leading-tight">
                    Auctions
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight truncate mt-0.5">
                    Live bidding · Forward & reverse electronic auctions
                  </div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
            </button>

            {/* Notifications */}
            <button
              type="button"
              onClick={onOpenNotifications}
              className="w-full px-3.5 py-3 text-left flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors vendx-press"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0 text-[#1F3965] dark:text-blue-400">
                  <Bell className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-[13px] font-semibold text-slate-900 dark:text-slate-100 leading-tight">
                    Notifications
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight truncate mt-0.5">
                    Alerts · Dispatch, quotation and order status notices
                  </div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
            </button>
          </div>
        </section>

        {/* 3. Recent Updates: Clean Chronological Information-First List */}
        <section aria-label="Recent Updates" className="space-y-1.5 pb-2">
          <div className="flex items-center justify-between px-0.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Recent Updates
            </div>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
              {dashboard.recentActivity.length} items
            </span>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
            {dashboard.recentActivity.length === 0 ? (
              <div className="p-4 text-center text-[12px] text-slate-500 dark:text-slate-400">
                No recent activity for this scope.
              </div>
            ) : (
              dashboard.recentActivity.slice(0, 6).map((item) => (
                <div
                  key={item.id}
                  onClick={() => onDeepLinkActivity && onDeepLinkActivity(item)}
                  className="px-3.5 py-2.5 text-left flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer select-none vendx-press"
                >
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {item.title}
                      </span>
                      <span className="text-[10px] text-slate-400 tabular-nums shrink-0">
                        {item.timestamp}
                      </span>
                    </div>

                    <div className="text-[11.5px] text-slate-600 dark:text-slate-300 truncate">
                      {item.detail}
                    </div>

                    <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                      <span className="font-mono">{item.accountCode}</span> · {item.buyerOrgName}
                    </div>
                  </div>

                  <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                </div>
              ))
            )}
          </div>
        </section>
          </>
        )}
      </div>
    </div>
  );
};
