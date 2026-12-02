import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Bell,
  CalendarClock,
  ChevronRight,
  FileSpreadsheet,
  Gavel,
  PackageCheck,
  RefreshCw,
  Truck,
} from 'lucide-react';
import { useAccountContext } from '../../../context/AccountContext';
import {
  MobileScreenId,
  PrimaryModule,
  V4OtgWorkflowTab,
  V4QuickActionCandidate,
  V4QuickActionType,
  V4SearchResultItem,
  V4WorkItem,
} from '../../../types/vendx';
import { AccountFilter } from './AccountFilter';
import { QuickActions } from './QuickActions';
import { TransactionCard } from './TransactionCard';
import { UniversalSearch } from './UniversalSearch';

interface MyWorkDashboardProps {
  onNavigate: (
    screen: MobileScreenId,
    module?: PrimaryModule,
    options?: { otgTab?: V4OtgWorkflowTab; otgGroup?: string }
  ) => void;
  onOpenNotifications: () => void;
  onOpenProfile: () => void;
  onOpenWorkItem: (item: V4WorkItem) => void;
  onOpenSearchResult: (result: V4SearchResultItem) => void;
  onQuickActionCandidate: (
    candidate: V4QuickActionCandidate,
    actionType: V4QuickActionType
  ) => void;
  onNoQuickActionCandidate: (actionType: V4QuickActionType) => void;
}

interface ChartSegment {
  label: string;
  value: number;
  color: string;
}

const CompactStatusCard: React.FC<{
  title: string;
  total: number;
  segments: ChartSegment[];
  onClick: () => void;
}> = ({ title, total, segments, onClick }) => {
  const safeTotal = total > 0 ? total : 1;

  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full text-left bg-white dark:bg-slate-900 border border-[#e5e9f2] dark:border-slate-800 rounded-xl p-3 flex flex-col gap-2 hover:border-slate-300 dark:hover:border-slate-700 transition-colors vendx-press"
    >
      <div className="flex items-center justify-between gap-1">
        <span className="text-[12px] font-bold text-slate-900 dark:text-slate-100 truncate">
          {title}
        </span>
        <span className="text-[12px] font-bold text-slate-900 dark:text-slate-100 tabular-nums shrink-0 inline-flex items-center gap-0.5">
          {total}
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        </span>
      </div>

      {/* Compact Horizontal Stacked Distribution Bar */}
      <div
        className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden flex"
        role="img"
        aria-label={`${title} breakdown total ${total}`}
      >
        {total > 0 &&
          segments.map((seg) => {
            if (seg.value <= 0) return null;
            const pct = (seg.value / safeTotal) * 100;
            return (
              <div
                key={seg.label}
                style={{ width: `${pct}%`, backgroundColor: seg.color }}
                className="h-full transition-all duration-300"
              />
            );
          })}
      </div>

      <div className="grid grid-cols-2 gap-x-2 gap-y-1">
        {segments.map((seg) => (
          <div
            key={seg.label}
            className="flex items-center justify-between gap-1 text-[11px] min-w-0"
          >
            <span className="flex items-center gap-1 min-w-0 text-slate-600 dark:text-slate-300">
              <span
                className="w-2 h-2 rounded-xs shrink-0"
                style={{ backgroundColor: seg.color }}
              />
              <span className="truncate">{seg.label}</span>
            </span>
            <span className="font-bold text-slate-900 dark:text-slate-100 tabular-nums shrink-0">
              {seg.value}
            </span>
          </div>
        ))}
      </div>
    </button>
  );
};

type WorkCategoryFilter = 'all' | 'rfq' | 'auction' | 'po' | 'dispatch' | 'quality';

export const MyWorkDashboard: React.FC<MyWorkDashboardProps> = ({
  onNavigate,
  onOpenNotifications,
  onOpenProfile,
  onOpenWorkItem,
  onOpenSearchResult,
  onQuickActionCandidate,
  onNoQuickActionCandidate,
}) => {
  const {
    userProfile,
    accounts,
    moduleFilters,
    setModuleFilter,
    getDashboardData,
    getV4WorkQueue,
    isLoading,
    isRefreshing,
    error,
    refreshAllBundles,
  } = useAccountContext();

  const [workFilter, setWorkFilter] = useState<WorkCategoryFilter>('all');
  const homeFilter = moduleFilters.home;

  const dashboard = useMemo(
    () => getDashboardData(homeFilter),
    [getDashboardData, homeFilter]
  );

  const workQueue = useMemo(
    () => getV4WorkQueue(homeFilter),
    [getV4WorkQueue, homeFilter]
  );

  const filteredWork = useMemo(() => {
    if (workFilter === 'all') return workQueue;
    if (workFilter === 'rfq') {
      return workQueue.filter((w) => w.type === 'submit_quotation' || w.type === 'respond_rfq');
    }
    if (workFilter === 'auction') {
      return workQueue.filter((w) => w.type === 'participate_auction');
    }
    if (workFilter === 'po') {
      return workQueue.filter((w) => w.type === 'accept_po');
    }
    if (workFilter === 'dispatch') {
      return workQueue.filter((w) => w.type === 'create_asn' || w.type === 'upload_invoice');
    }
    return workQueue.filter((w) => w.type === 'complete_inspection');
  }, [workFilter, workQueue]);

  const selectedAccount = useMemo(
    () => (homeFilter === 'all' ? null : accounts.find((a) => a.id === homeFilter) ?? null),
    [accounts, homeFilter]
  );

  const workTabs: Array<{ id: WorkCategoryFilter; label: string; count: number }> = [
    { id: 'all', label: 'All Work', count: workQueue.length },
    {
      id: 'rfq',
      label: 'RFQs',
      count: workQueue.filter((w) => w.type === 'submit_quotation' || w.type === 'respond_rfq').length,
    },
    {
      id: 'po',
      label: 'POs',
      count: workQueue.filter((w) => w.type === 'accept_po').length,
    },
    {
      id: 'dispatch',
      label: 'Dispatch',
      count: workQueue.filter((w) => w.type === 'create_asn' || w.type === 'upload_invoice').length,
    },
    {
      id: 'auction',
      label: 'Auctions',
      count: workQueue.filter((w) => w.type === 'participate_auction').length,
    },
    {
      id: 'quality',
      label: 'Quality',
      count: workQueue.filter((w) => w.type === 'complete_inspection').length,
    },
  ];

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[#f8fafc] dark:bg-slate-950">
      {/* Header: Welcome, Vendor Profile, Notifications, Global Search */}
      <header className="shrink-0 bg-white dark:bg-slate-900 border-b border-[#e5e9f2] dark:border-slate-800 px-3.5 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="px-2 py-1 rounded-md bg-[#1F3965] dark:bg-blue-600 text-white text-[11px] font-extrabold tracking-tight shrink-0">
              VENDX
            </div>
            <div className="min-w-0">
              <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight truncate">
                Welcome back
              </div>
              <div className="text-[15px] font-bold text-slate-900 dark:text-slate-100 leading-tight truncate">
                {userProfile.fullName}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => void refreshAllBundles()}
              aria-label="Sync all accounts"
              className="w-10 h-10 rounded-lg border border-[#e5e9f2] dark:border-slate-700 bg-white dark:bg-slate-900 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 vendx-press"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onOpenNotifications}
              aria-label="Open smart notifications"
              className="relative w-10 h-10 rounded-lg border border-[#e5e9f2] dark:border-slate-700 bg-white dark:bg-slate-900 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 vendx-press"
            >
              <Bell className="w-4 h-4" />
              {dashboard.unreadNotifications > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-[#1F3965] dark:bg-blue-500 text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                  {dashboard.unreadNotifications > 99 ? '99+' : dashboard.unreadNotifications}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={onOpenProfile}
              aria-label="Vendor profile"
              className="w-10 h-10 rounded-lg bg-[#1F3965] dark:bg-blue-600 text-white text-[12px] font-bold flex items-center justify-center vendx-press"
            >
              {userProfile.initials}
            </button>
          </div>
        </div>

        {/* Universal Global Search */}
        <UniversalSearch onSelectResult={onOpenSearchResult} />

        {/* Subtle Optional Account Scope Filter */}
        <div className="flex items-center justify-between gap-2">
          <AccountFilter
            value={homeFilter}
            onChange={(next) => setModuleFilter('home', next)}
            compact
          />
          <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums truncate">
            {selectedAccount
              ? `${selectedAccount.plantLocation}`
              : `${dashboard.activeAccountsCount} active accounts`}
          </span>
        </div>
      </header>

      {/* Main Scrollable Content */}
      <div className="flex-1 overflow-y-auto thin-scrollbar px-3.5 pt-3.5 pb-6 space-y-4">
        {error && (
          <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-xl p-3 flex items-center justify-between gap-2 text-[12px] text-rose-700 dark:text-rose-300">
            <span className="flex items-center gap-2 min-w-0">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span className="truncate">{error}</span>
            </span>
            <button
              type="button"
              onClick={() => void refreshAllBundles()}
              className="font-semibold underline shrink-0"
            >
              Retry
            </button>
          </div>
        )}

        {isLoading ? (
          <div className="space-y-3">
            <div className="h-[88px] rounded-xl bg-white dark:bg-slate-900 border border-[#e5e9f2] dark:border-slate-800 skeleton-shimmer" />
            <div className="grid grid-cols-2 gap-2.5">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-[88px] rounded-xl bg-white dark:bg-slate-900 border border-[#e5e9f2] dark:border-slate-800 skeleton-shimmer"
                />
              ))}
            </div>
            <div className="h-[112px] rounded-xl bg-white dark:bg-slate-900 border border-[#e5e9f2] dark:border-slate-800 skeleton-shimmer" />
          </div>
        ) : (
          <>
            {selectedAccount && selectedAccount.status !== 'Active' && (
              <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 rounded-xl p-3 flex items-start justify-between gap-2.5">
                <div className="flex items-start gap-2.5 min-w-0">
                  <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <div className="text-[12px] font-bold text-slate-900 dark:text-slate-100">
                      {selectedAccount.buyerOrgName} · {selectedAccount.status}
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                      This account is currently {selectedAccount.status.toLowerCase()}. No active work can be executed under it.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setModuleFilter('home', 'all')}
                  className="text-[11px] font-semibold text-[#1F3965] dark:text-blue-400 shrink-0"
                >
                  All Accounts
                </button>
              </div>
            )}

            {/* Quick Actions */}
            <QuickActions
              onSelectCandidate={onQuickActionCandidate}
              onNoCandidate={onNoQuickActionCandidate}
            />

            {/* My Work: Action-First Pending Queue */}
            <section aria-label="My Work" className="space-y-2.5">
              <div className="flex items-center justify-between px-0.5">
                <div>
                  <h2 className="text-[14px] font-bold text-slate-900 dark:text-slate-100">
                    My Work
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Prioritized by urgency & deadlines across authorized accounts
                  </p>
                </div>
                <span className="text-[12px] font-bold text-[#1F3965] dark:text-blue-400 tabular-nums">
                  {filteredWork.length} due
                </span>
              </div>

              {/* Clean interactive work filter tabs */}
              <div className="flex gap-1.5 overflow-x-auto thin-scrollbar pb-0.5">
                {workTabs.map((tab) => {
                  const active = workFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setWorkFilter(tab.id)}
                      className={`min-h-[36px] px-3 rounded-lg border text-[12px] font-semibold whitespace-nowrap shrink-0 tabular-nums transition-colors ${
                        active
                          ? 'bg-[#1F3965] text-white border-[#1F3965] dark:bg-blue-600 dark:border-blue-500'
                          : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-[#e5e9f2] dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      {tab.label} ({tab.count})
                    </button>
                  );
                })}
              </div>

              {filteredWork.length === 0 ? (
                <div className="bg-white dark:bg-slate-900 border border-[#e5e9f2] dark:border-slate-800 rounded-xl p-5 text-center space-y-1.5">
                  <div className="text-[13px] font-bold text-slate-900 dark:text-slate-100">
                    No pending actions in this queue
                  </div>
                  <p className="text-[12px] text-slate-500 dark:text-slate-400">
                    {workFilter !== 'all'
                      ? 'Switch back to All Work or use Global Search to inspect completed records.'
                      : 'All actionable items across your authorized accounts are up to date.'}
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {filteredWork.map((item) => (
                    <TransactionCard
                      key={item.id}
                      title={item.title}
                      subtitle={item.subtitle}
                      referenceNo={item.referenceNo}
                      accountName={item.vendorCompanyName}
                      accountCode={item.accountCode}
                      buyerName={item.buyerOrgName}
                      plantLocation={item.plantLocation}
                      deadlineText={item.deadlineText}
                      priorityLabel={item.priorityLabel}
                      primaryActionLabel={item.actionLabel}
                      onPrimaryAction={() => onOpenWorkItem(item)}
                      onClick={() => onOpenWorkItem(item)}
                    />
                  ))}
                </div>
              )}
            </section>

            {/* Business Summary (5 Key Metrics) */}
            <section aria-label="Business Summary" className="space-y-2">
              <div className="flex items-center justify-between px-0.5">
                <h2 className="text-[13px] font-bold text-slate-900 dark:text-slate-100">
                  Business Summary
                </h2>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  {selectedAccount ? selectedAccount.accountId : 'All Accounts'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setModuleFilter('register', homeFilter);
                    onNavigate('transaction-register', 'esourcing');
                  }}
                  className="bg-white dark:bg-slate-900 border border-[#e5e9f2] dark:border-slate-800 rounded-xl p-3 text-left hover:border-slate-300 dark:hover:border-slate-700 transition-colors vendx-press"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      Total RFQs
                    </span>
                    <FileSpreadsheet className="w-3.5 h-3.5 text-[#1F3965] dark:text-blue-400" />
                  </div>
                  <div className="text-[20px] font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-1 leading-none">
                    {dashboard.kpis.totalRfqs}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setModuleFilter('auctions', homeFilter);
                    onNavigate('auction-list', 'auction');
                  }}
                  className="bg-white dark:bg-slate-900 border border-[#e5e9f2] dark:border-slate-800 rounded-xl p-3 text-left hover:border-slate-300 dark:hover:border-slate-700 transition-colors vendx-press"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      Active Auctions
                    </span>
                    <Gavel className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <div className="text-[20px] font-bold text-emerald-700 dark:text-emerald-400 tabular-nums mt-1 leading-none">
                    {dashboard.kpis.activeAuctions}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setModuleFilter('otg', homeFilter);
                    onNavigate('v4-otg', 'otg', { otgTab: 'po', otgGroup: 'Pending' });
                  }}
                  className="bg-white dark:bg-slate-900 border border-[#e5e9f2] dark:border-slate-800 rounded-xl p-3 text-left hover:border-slate-300 dark:hover:border-slate-700 transition-colors vendx-press"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      Pending POs
                    </span>
                    <PackageCheck className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                  </div>
                  <div className="text-[20px] font-bold text-amber-700 dark:text-amber-400 tabular-nums mt-1 leading-none">
                    {dashboard.kpis.pendingPurchaseOrders}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setModuleFilter('otg', homeFilter);
                    onNavigate('v4-otg', 'otg', { otgTab: 'asn', otgGroup: 'Pending' });
                  }}
                  className="bg-white dark:bg-slate-900 border border-[#e5e9f2] dark:border-slate-800 rounded-xl p-3 text-left hover:border-slate-300 dark:hover:border-slate-700 transition-colors vendx-press"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      Pending ASN
                    </span>
                    <Truck className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div className="text-[20px] font-bold text-blue-700 dark:text-blue-400 tabular-nums mt-1 leading-none">
                    {dashboard.kpis.pendingAsn}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setModuleFilter('otg', homeFilter);
                    onNavigate('v4-otg', 'otg', { otgTab: 'ds', otgGroup: 'Overdue' });
                  }}
                  className="col-span-2 bg-white dark:bg-slate-900 border border-[#e5e9f2] dark:border-slate-800 rounded-xl p-3 text-left flex items-center justify-between hover:border-slate-300 dark:hover:border-slate-700 transition-colors vendx-press"
                >
                  <div>
                    <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      Overdue Deliveries
                    </div>
                    <div className="text-[20px] font-bold text-rose-700 dark:text-rose-400 tabular-nums mt-0.5 leading-none">
                      {dashboard.kpis.overdueDeliverySchedules}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 text-[12px] font-semibold text-rose-700 dark:text-rose-400">
                    <CalendarClock className="w-4 h-4" />
                    <span>Review Schedules</span>
                    <ChevronRight className="w-4 h-4" />
                  </div>
                </button>
              </div>
            </section>

            {/* 4 Compact Status Charts */}
            <section aria-label="Status Overview Charts" className="space-y-2">
              <h2 className="text-[13px] font-bold text-slate-900 dark:text-slate-100 px-0.5">
                Workflow Status
              </h2>
              <div className="grid grid-cols-1 gap-2">
                <CompactStatusCard
                  title="RFQ Status"
                  total={dashboard.charts.rfqStatus.total}
                  onClick={() => {
                    setModuleFilter('register', homeFilter);
                    onNavigate('transaction-register', 'esourcing');
                  }}
                  segments={[
                    { label: 'Ongoing', value: dashboard.charts.rfqStatus.ongoing, color: '#2563EB' },
                    { label: 'Closed', value: dashboard.charts.rfqStatus.closed, color: '#16A34A' },
                    { label: 'Expired', value: dashboard.charts.rfqStatus.expired, color: '#94A3B8' },
                  ]}
                />
                <CompactStatusCard
                  title="PO Status"
                  total={dashboard.charts.poStatus.total}
                  onClick={() => {
                    setModuleFilter('otg', homeFilter);
                    onNavigate('v4-otg', 'otg', { otgTab: 'po', otgGroup: 'Pending' });
                  }}
                  segments={[
                    { label: 'Pending', value: dashboard.charts.poStatus.pending, color: '#D97706' },
                    { label: 'Accepted', value: dashboard.charts.poStatus.accepted, color: '#16A34A' },
                    { label: 'Rejected', value: dashboard.charts.poStatus.rejected, color: '#DC2626' },
                  ]}
                />
                <CompactStatusCard
                  title="Delivery Status"
                  total={dashboard.charts.deliverySchedules.total}
                  onClick={() => {
                    setModuleFilter('otg', homeFilter);
                    onNavigate('v4-otg', 'otg', { otgTab: 'ds', otgGroup: 'Overdue' });
                  }}
                  segments={[
                    { label: 'Upcoming', value: dashboard.charts.deliverySchedules.upcoming, color: '#0EA5E9' },
                    { label: 'Due', value: dashboard.charts.deliverySchedules.due, color: '#16A34A' },
                    { label: 'Overdue', value: dashboard.charts.deliverySchedules.overdue, color: '#DC2626' },
                  ]}
                />
                <CompactStatusCard
                  title="ASN Status"
                  total={dashboard.charts.asnStatus.total}
                  onClick={() => {
                    setModuleFilter('otg', homeFilter);
                    onNavigate('v4-otg', 'otg', { otgTab: 'asn', otgGroup: 'Pending' });
                  }}
                  segments={[
                    { label: 'Pending', value: dashboard.charts.asnStatus.pending, color: '#D97706' },
                    { label: 'Dispatched', value: dashboard.charts.asnStatus.dispatched, color: '#6366F1' },
                    { label: 'In Transit', value: dashboard.charts.asnStatus.inTransit, color: '#096BEF' },
                    { label: 'Completed', value: dashboard.charts.asnStatus.completed, color: '#16A34A' },
                  ]}
                />
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
};
