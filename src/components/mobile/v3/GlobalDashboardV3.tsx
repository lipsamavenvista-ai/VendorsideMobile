import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Bell,
  CalendarClock,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  ClipboardCheck,
  Clock,
  FileCheck2,
  FileSpreadsheet,
  Gavel,
  PackageCheck,
  RefreshCw,
  Send,
  Truck,
} from 'lucide-react';
import { useAccountContext } from '../../../context/AccountContext';
import {
  MobileScreenId,
  PrimaryModule,
  V3PendingActionItem,
  V3RecentActivityItem,
} from '../../../types/vendx';
import { AccountFilter } from './AccountFilter';

interface GlobalDashboardV3Props {
  onNavigate: (screen: MobileScreenId, module?: PrimaryModule) => void;
  onOpenNotifications: () => void;
  onOpenProfile: () => void;
  onDeepLinkAction: (item: {
    accountId: string;
    targetScreen: MobileScreenId;
    targetModule: PrimaryModule;
    recordId?: string;
  }) => void;
}

interface CompactChartSegment {
  label: string;
  value: number;
  color: string;
}

const COMPACT_LIST_LIMIT = 5;

const MiniRingChartCard: React.FC<{
  title: string;
  total: number;
  segments: CompactChartSegment[];
  onClick?: () => void;
}> = ({ title, total, segments, onClick }) => {
  const radius = 20;
  const circumference = 2 * Math.PI * radius;
  const safeTotal = total > 0 ? total : 1;
  let cumulative = 0;

  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full text-left bg-white dark:bg-slate-900 border border-[#e5e9f2] dark:border-slate-800 rounded-xl p-2.5 flex flex-col gap-2 hover:border-slate-300 dark:hover:border-slate-700 transition-colors vendx-press"
    >
      <div className="flex items-center justify-between gap-1">
        <span className="text-[11.5px] font-bold text-slate-900 dark:text-slate-100 truncate">
          {title}
        </span>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
      </div>

      <div className="flex items-center gap-2">
        <svg
          viewBox="0 0 54 54"
          className="w-[46px] h-[46px] shrink-0"
          aria-label={`${title} total ${total}`}
        >
          <circle
            cx="27"
            cy="27"
            r={radius}
            fill="none"
            strokeWidth="6"
            className="stroke-slate-100 dark:stroke-slate-800"
          />
          {segments.map((seg) => {
            if (seg.value <= 0) return null;
            const fraction = seg.value / safeTotal;
            const dashArray = `${fraction * circumference} ${circumference}`;
            const dashOffset = -cumulative * circumference;
            cumulative += fraction;
            return (
              <circle
                key={seg.label}
                cx="27"
                cy="27"
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth="6"
                strokeDasharray={dashArray}
                strokeDashoffset={dashOffset}
                transform="rotate(-90 27 27)"
              />
            );
          })}
          <text
            x="27"
            y="30.5"
            textAnchor="middle"
            className="fill-slate-900 dark:fill-slate-100 text-[11px] font-bold tabular-nums"
          >
            {total}
          </text>
        </svg>

        <div className="flex-1 min-w-0 space-y-0.5">
          {segments.map((seg) => (
            <div key={seg.label} className="flex items-center justify-between gap-1 text-[10px] leading-tight">
              <span className="flex items-center gap-1 min-w-0 text-slate-600 dark:text-slate-300">
                <span
                  className="w-1.5 h-1.5 rounded-[2px] shrink-0"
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
      </div>
    </button>
  );
};

export const GlobalDashboardV3: React.FC<GlobalDashboardV3Props> = ({
  onNavigate,
  onOpenNotifications,
  onOpenProfile,
  onDeepLinkAction,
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

  const [showAllPending, setShowAllPending] = useState(false);
  const [showAllActivity, setShowAllActivity] = useState(false);

  useEffect(() => {
    setShowAllPending(false);
    setShowAllActivity(false);
  }, [homeFilter]);

  const visiblePendingActions = useMemo(
    () =>
      showAllPending
        ? dashboard.pendingActions
        : dashboard.pendingActions.slice(0, COMPACT_LIST_LIMIT),
    [dashboard.pendingActions, showAllPending]
  );

  const visibleRecentActivity = useMemo(
    () =>
      showAllActivity
        ? dashboard.recentActivity
        : dashboard.recentActivity.slice(0, COMPACT_LIST_LIMIT),
    [dashboard.recentActivity, showAllActivity]
  );

  const hiddenPendingCount = Math.max(0, dashboard.pendingActions.length - COMPACT_LIST_LIMIT);
  const hiddenActivityCount = Math.max(0, dashboard.recentActivity.length - COMPACT_LIST_LIMIT);

  const renderPendingIcon = (type: V3PendingActionItem['type']) => {
    switch (type) {
      case 'submit_quotation':
      case 'respond_rfq':
        return <FileSpreadsheet className="w-3.5 h-3.5 text-[#1F3965] dark:text-blue-400" />;
      case 'participate_auction':
        return <Gavel className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />;
      case 'accept_po':
        return <FileCheck2 className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />;
      case 'upload_invoice':
      case 'create_asn':
        return <Truck className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />;
      case 'complete_inspection':
        return <ClipboardCheck className="w-3.5 h-3.5 text-slate-700 dark:text-slate-300" />;
    }
  };

  const renderActivityIcon = (type: V3RecentActivityItem['type']) => {
    switch (type) {
      case 'new_rfq':
        return <FileSpreadsheet className="w-3.5 h-3.5 text-[#1F3965] dark:text-blue-400" />;
      case 'quotation_submitted':
        return <Send className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />;
      case 'po_updated':
        return <PackageCheck className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />;
      case 'asn_created':
        return <Truck className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />;
      case 'delivery_status_changed':
        return <CalendarClock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />;
      case 'inspection_scheduled':
        return <ClipboardCheck className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" />;
    }
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[#f8fafc] dark:bg-slate-950">
      {/* Header: Vend-X Branding, Welcome, Profile, Notification, Account Filter */}
      <header className="shrink-0 bg-white dark:bg-slate-900 border-b border-[#e5e9f2] dark:border-slate-800 px-3.5 pt-[max(0.625rem,env(safe-area-inset-top))] pb-2.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="px-2 py-1 rounded-md bg-[#1F3965] text-white text-[10.5px] font-extrabold tracking-tight shrink-0">
              VENDX
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400 leading-tight truncate">
                Welcome back
              </div>
              <div className="text-[13.5px] font-bold text-slate-900 dark:text-slate-100 leading-tight truncate">
                {userProfile.fullName}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => void refreshAllBundles()}
              aria-label="Refresh overview"
              className="w-9 h-9 rounded-lg border border-[#e5e9f2] dark:border-slate-700 bg-white dark:bg-slate-900 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 vendx-press"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onOpenNotifications}
              aria-label="Open notifications"
              className="relative w-9 h-9 rounded-lg border border-[#e5e9f2] dark:border-slate-700 bg-white dark:bg-slate-900 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 vendx-press"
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
              className="w-9 h-9 rounded-lg bg-[#1F3965] text-white text-[11px] font-bold flex items-center justify-center vendx-press"
            >
              {userProfile.initials}
            </button>
          </div>
        </div>

        {/* Compact Optional Account Filter (Defaults to All Accounts) */}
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
      <div className="flex-1 overflow-y-auto thin-scrollbar px-3.5 pt-3 pb-6 space-y-3.5">
        {error && (
          <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-xl p-2.5 flex items-center justify-between gap-2 text-[12px] text-rose-700 dark:text-rose-300">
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
          <div className="space-y-2.5">
            <div className="grid grid-cols-2 gap-2">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <div
                  key={i}
                  className="h-[52px] rounded-xl bg-white dark:bg-slate-900 border border-[#e5e9f2] dark:border-slate-800 p-2.5 skeleton-shimmer"
                />
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-[96px] rounded-xl bg-white dark:bg-slate-900 border border-[#e5e9f2] dark:border-slate-800 skeleton-shimmer"
                />
              ))}
            </div>
            <div className="h-[180px] rounded-xl bg-white dark:bg-slate-900 border border-[#e5e9f2] dark:border-slate-800 skeleton-shimmer" />
          </div>
        ) : (
          <>
            {/* Inactive / Suspended Account Notice when filtered explicitly */}
            {selectedAccount && selectedAccount.status !== 'Active' && (
              <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 rounded-xl p-2.5 flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <div className="text-[12px] font-bold text-slate-900 dark:text-slate-100">
                    {selectedAccount.buyerOrgName} · {selectedAccount.status}
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                    This vendor account is currently {selectedAccount.status.toLowerCase()}. Operational metrics are zeroed until reactivated.
                  </p>
                </div>
              </div>
            )}

            {/* 6 Compact Consolidated Dashboard KPIs */}
            <section aria-label="Procurement KPIs" className="space-y-1.5">
              <div className="flex items-center justify-between px-0.5">
                <h2 className="text-[11.5px] font-bold text-slate-600 dark:text-slate-300">
                  Procurement Overview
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
                  className="bg-white dark:bg-slate-900 border border-[#e5e9f2] dark:border-slate-800 rounded-xl px-3 py-2 min-h-[50px] flex items-center justify-between gap-2 text-left hover:border-slate-300 dark:hover:border-slate-700 transition-colors vendx-press"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <FileSpreadsheet className="w-3.5 h-3.5 text-[#1F3965] dark:text-blue-400 shrink-0" />
                    <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300 truncate">
                      Total RFQs
                    </span>
                  </div>
                  <span className="text-[17px] font-bold text-slate-900 dark:text-slate-100 tabular-nums shrink-0">
                    {dashboard.kpis.totalRfqs}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setModuleFilter('register', homeFilter);
                    onNavigate('transaction-register', 'esourcing');
                  }}
                  className="bg-white dark:bg-slate-900 border border-[#e5e9f2] dark:border-slate-800 rounded-xl px-3 py-2 min-h-[50px] flex items-center justify-between gap-2 text-left hover:border-slate-300 dark:hover:border-slate-700 transition-colors vendx-press"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                    <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300 truncate">
                      Pending Quotes
                    </span>
                  </div>
                  <span className="text-[17px] font-bold text-amber-600 dark:text-amber-400 tabular-nums shrink-0">
                    {dashboard.kpis.pendingQuotations}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setModuleFilter('auctions', homeFilter);
                    onNavigate('auction-list', 'auction');
                  }}
                  className="bg-white dark:bg-slate-900 border border-[#e5e9f2] dark:border-slate-800 rounded-xl px-3 py-2 min-h-[50px] flex items-center justify-between gap-2 text-left hover:border-slate-300 dark:hover:border-slate-700 transition-colors vendx-press"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Gavel className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300 truncate">
                      Active Auctions
                    </span>
                  </div>
                  <span className="text-[17px] font-bold text-emerald-600 dark:text-emerald-400 tabular-nums shrink-0">
                    {dashboard.kpis.activeAuctions}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setModuleFilter('otg', homeFilter);
                    onNavigate('otg-purchase-orders', 'otg');
                  }}
                  className="bg-white dark:bg-slate-900 border border-[#e5e9f2] dark:border-slate-800 rounded-xl px-3 py-2 min-h-[50px] flex items-center justify-between gap-2 text-left hover:border-slate-300 dark:hover:border-slate-700 transition-colors vendx-press"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <PackageCheck className="w-3.5 h-3.5 text-[#1F3965] dark:text-blue-400 shrink-0" />
                    <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300 truncate">
                      Pending POs
                    </span>
                  </div>
                  <span className="text-[17px] font-bold text-slate-900 dark:text-slate-100 tabular-nums shrink-0">
                    {dashboard.kpis.pendingPurchaseOrders}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setModuleFilter('otg', homeFilter);
                    onNavigate('otg-pending-asn', 'otg');
                  }}
                  className="bg-white dark:bg-slate-900 border border-[#e5e9f2] dark:border-slate-800 rounded-xl px-3 py-2 min-h-[50px] flex items-center justify-between gap-2 text-left hover:border-slate-300 dark:hover:border-slate-700 transition-colors vendx-press"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Truck className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                    <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300 truncate">
                      Pending ASN
                    </span>
                  </div>
                  <span className="text-[17px] font-bold text-blue-600 dark:text-blue-400 tabular-nums shrink-0">
                    {dashboard.kpis.pendingAsn}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setModuleFilter('otg', homeFilter);
                    onNavigate('otg-delivery-schedules', 'otg');
                  }}
                  className="bg-white dark:bg-slate-900 border border-[#e5e9f2] dark:border-slate-800 rounded-xl px-3 py-2 min-h-[50px] flex items-center justify-between gap-2 text-left hover:border-slate-300 dark:hover:border-slate-700 transition-colors vendx-press"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <CalendarClock className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0" />
                    <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300 truncate">
                      Overdue
                    </span>
                  </div>
                  <span className="text-[17px] font-bold text-rose-600 dark:text-rose-400 tabular-nums shrink-0">
                    {dashboard.kpis.overdueDeliverySchedules}
                  </span>
                </button>
              </div>
            </section>

            {/* 4 Compact Status Charts in 2x2 Grid */}
            <section aria-label="Status Visualizations" className="space-y-1.5">
              <h2 className="text-[11.5px] font-bold text-slate-600 dark:text-slate-300 px-0.5">
                Status Breakdown
              </h2>
              <div className="grid grid-cols-2 gap-2">
                <MiniRingChartCard
                  title="PO Status"
                  total={dashboard.charts.poStatus.total}
                  onClick={() => {
                    setModuleFilter('otg', homeFilter);
                    onNavigate('otg-purchase-orders', 'otg');
                  }}
                  segments={[
                    { label: 'Pending', value: dashboard.charts.poStatus.pending, color: '#F59E0B' },
                    { label: 'Accepted', value: dashboard.charts.poStatus.accepted, color: '#10B981' },
                    { label: 'Rejected', value: dashboard.charts.poStatus.rejected, color: '#EF4444' },
                  ]}
                />

                <MiniRingChartCard
                  title="RFQ Status"
                  total={dashboard.charts.rfqStatus.total}
                  onClick={() => {
                    setModuleFilter('register', homeFilter);
                    onNavigate('transaction-register', 'esourcing');
                  }}
                  segments={[
                    { label: 'Ongoing', value: dashboard.charts.rfqStatus.ongoing, color: '#1F3965' },
                    { label: 'Closed', value: dashboard.charts.rfqStatus.closed, color: '#10B981' },
                    { label: 'Expired', value: dashboard.charts.rfqStatus.expired, color: '#94A3B8' },
                  ]}
                />

                <MiniRingChartCard
                  title="Deliveries"
                  total={dashboard.charts.deliverySchedules.total}
                  onClick={() => {
                    setModuleFilter('otg', homeFilter);
                    onNavigate('otg-delivery-schedules', 'otg');
                  }}
                  segments={[
                    { label: 'Upcoming', value: dashboard.charts.deliverySchedules.upcoming, color: '#0EA5E9' },
                    { label: 'Due', value: dashboard.charts.deliverySchedules.due, color: '#16A34A' },
                    { label: 'Overdue', value: dashboard.charts.deliverySchedules.overdue, color: '#EF4444' },
                  ]}
                />

                <MiniRingChartCard
                  title="ASN Status"
                  total={dashboard.charts.asnStatus.total}
                  onClick={() => {
                    setModuleFilter('otg', homeFilter);
                    onNavigate('otg-asn', 'otg');
                  }}
                  segments={[
                    { label: 'Pending', value: dashboard.charts.asnStatus.pending, color: '#F59E0B' },
                    { label: 'Dispatched', value: dashboard.charts.asnStatus.dispatched, color: '#6366F1' },
                    { label: 'In Transit', value: dashboard.charts.asnStatus.inTransit, color: '#2563EB' },
                    { label: 'Completed', value: dashboard.charts.asnStatus.completed, color: '#10B981' },
                  ]}
                />
              </div>
            </section>

            {/* My Pending Actions — Compact Top 5 + Show more / Show less */}
            <section aria-label="My Pending Actions" className="space-y-1.5">
              <div className="flex items-center justify-between px-0.5">
                <h2 className="text-[11.5px] font-bold text-slate-600 dark:text-slate-300">
                  My Pending Actions
                </h2>
                <span className="text-[11px] font-semibold text-[#1F3965] dark:text-blue-400 tabular-nums">
                  {dashboard.pendingActions.length > COMPACT_LIST_LIMIT && !showAllPending
                    ? `${COMPACT_LIST_LIMIT} of ${dashboard.pendingActions.length} tasks`
                    : `${dashboard.pendingActions.length} tasks`}
                </span>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-[#e5e9f2] dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
                {dashboard.pendingActions.length === 0 ? (
                  <div className="p-4 text-center text-[12px] text-slate-500 dark:text-slate-400">
                    No pending procurement actions for this scope.
                  </div>
                ) : (
                  <>
                    {visiblePendingActions.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() =>
                          onDeepLinkAction({
                            accountId: item.accountId,
                            targetScreen: item.targetScreen,
                            targetModule: item.targetModule,
                            recordId: item.recordId,
                          })
                        }
                        className="w-full px-3 py-2 text-left flex items-center gap-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                      >
                        <div className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
                          {renderPendingIcon(item.type)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[12px] font-semibold text-slate-900 dark:text-slate-100 truncate">
                              {item.title}
                            </span>
                            <span
                              className={`text-[10.5px] font-semibold shrink-0 tabular-nums ${
                                item.priority === 'high'
                                  ? 'text-rose-600 dark:text-rose-400'
                                  : 'text-slate-500 dark:text-slate-400'
                              }`}
                            >
                              {item.dueLabel}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 text-[10.5px] text-slate-500 dark:text-slate-400 mt-0.5 min-w-0">
                            <span className="truncate">{item.subtitle}</span>
                            <span aria-hidden="true" className="shrink-0">·</span>
                            <span className="font-medium text-[#1F3965] dark:text-blue-400 shrink-0 font-mono">
                              {item.accountCode}
                            </span>
                          </div>
                        </div>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      </button>
                    ))}

                    {hiddenPendingCount > 0 && (
                      <button
                        type="button"
                        onClick={() => setShowAllPending((prev) => !prev)}
                        className="w-full min-h-[44px] px-3 py-2 bg-slate-50/70 dark:bg-slate-800/40 hover:bg-slate-100 dark:hover:bg-slate-800 text-[12px] font-semibold text-[#1F3965] dark:text-blue-400 flex items-center justify-center gap-1.5 transition-colors tabular-nums"
                      >
                        {showAllPending ? (
                          <>
                            <span>Show less</span>
                            <ChevronUp className="w-3.5 h-3.5" />
                          </>
                        ) : (
                          <>
                            <span>Show {hiddenPendingCount} more tasks</span>
                            <ChevronDown className="w-3.5 h-3.5" />
                          </>
                        )}
                      </button>
                    )}
                  </>
                )}
              </div>
            </section>

            {/* Recent Activity — Compact Top 5 + Show more / Show less */}
            <section aria-label="Recent Activity" className="space-y-1.5">
              <div className="flex items-center justify-between px-0.5">
                <h2 className="text-[11.5px] font-bold text-slate-600 dark:text-slate-300">
                  Recent Activity
                </h2>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  {dashboard.recentActivity.length > COMPACT_LIST_LIMIT && !showAllActivity
                    ? `${COMPACT_LIST_LIMIT} of ${dashboard.recentActivity.length} updates`
                    : `${dashboard.recentActivity.length} updates`}
                </span>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-[#e5e9f2] dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
                {dashboard.recentActivity.length === 0 ? (
                  <div className="p-4 text-center text-[12px] text-slate-500 dark:text-slate-400">
                    No recent activity recorded for this account filter.
                  </div>
                ) : (
                  <>
                    {visibleRecentActivity.map((act) => (
                      <button
                        key={act.id}
                        type="button"
                        onClick={() =>
                          onDeepLinkAction({
                            accountId: act.accountId,
                            targetScreen: act.targetScreen,
                            targetModule: act.targetModule,
                            recordId: act.recordId,
                          })
                        }
                        className="w-full px-3 py-2 text-left flex items-center gap-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                      >
                        <div className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
                          {renderActivityIcon(act.type)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[12px] font-semibold text-slate-900 dark:text-slate-100 truncate">
                              {act.title}
                            </span>
                            <span className="text-[10.5px] text-slate-400 tabular-nums shrink-0">
                              {act.timestamp}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 text-[10.5px] text-slate-500 dark:text-slate-400 mt-0.5 min-w-0">
                            <span className="truncate">{act.detail}</span>
                            <span aria-hidden="true" className="shrink-0">·</span>
                            <span className="font-mono shrink-0">{act.accountCode}</span>
                          </div>
                        </div>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      </button>
                    ))}

                    {hiddenActivityCount > 0 && (
                      <button
                        type="button"
                        onClick={() => setShowAllActivity((prev) => !prev)}
                        className="w-full min-h-[44px] px-3 py-2 bg-slate-50/70 dark:bg-slate-800/40 hover:bg-slate-100 dark:hover:bg-slate-800 text-[12px] font-semibold text-[#1F3965] dark:text-blue-400 flex items-center justify-center gap-1.5 transition-colors tabular-nums"
                      >
                        {showAllActivity ? (
                          <>
                            <span>Show less</span>
                            <ChevronUp className="w-3.5 h-3.5" />
                          </>
                        ) : (
                          <>
                            <span>Show {hiddenActivityCount} more updates</span>
                            <ChevronDown className="w-3.5 h-3.5" />
                          </>
                        )}
                      </button>
                    )}
                  </>
                )}
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
};
