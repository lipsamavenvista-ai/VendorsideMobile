import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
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

/** Soft card chrome — matches Delivery Schedules / mobile list white theme. */
const cardClass =
  'bg-white border border-[#e5e9f2] rounded-xl hover:border-[#d5dbe8] transition-colors';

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
      className={`w-full text-left ${cardClass} p-2.5 flex flex-col gap-2 vendx-press`}
    >
      <div className="flex items-center justify-between gap-1">
        <span className="text-[11.5px] font-bold text-[#1f2b3a] truncate">{title}</span>
        <ChevronRight className="w-3.5 h-3.5 text-[#8091a7] shrink-0" />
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
            className="stroke-[#e5e9f2]"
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
            className="fill-[#1f2b3a] text-[11px] font-bold tabular-nums"
          >
            {total}
          </text>
        </svg>

        <div className="flex-1 min-w-0 space-y-0.5">
          {segments.map((seg) => (
            <div key={seg.label} className="flex items-center justify-between gap-1 text-[10px] leading-tight">
              <span className="flex items-center gap-1 min-w-0 text-[#405267]">
                <span
                  className="w-1.5 h-1.5 rounded-[2px] shrink-0"
                  style={{ backgroundColor: seg.color }}
                />
                <span className="truncate">{seg.label}</span>
              </span>
              <span className="font-bold text-[#1f2b3a] tabular-nums shrink-0">{seg.value}</span>
            </div>
          ))}
        </div>
      </div>
    </button>
  );
};

export const GlobalDashboardV3: React.FC<GlobalDashboardV3Props> = ({
  onNavigate,
  onOpenNotifications: _onOpenNotifications,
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
        return <FileSpreadsheet className="w-3.5 h-3.5 text-[#1F3965]" />;
      case 'participate_auction':
        return <Gavel className="w-3.5 h-3.5 text-emerald-600" />;
      case 'accept_po':
        return <FileCheck2 className="w-3.5 h-3.5 text-amber-600" />;
      case 'upload_invoice':
      case 'create_asn':
        return <Truck className="w-3.5 h-3.5 text-blue-600" />;
      case 'complete_inspection':
        return <ClipboardCheck className="w-3.5 h-3.5 text-slate-700" />;
    }
  };

  const renderActivityIcon = (type: V3RecentActivityItem['type']) => {
    switch (type) {
      case 'new_rfq':
        return <FileSpreadsheet className="w-3.5 h-3.5 text-[#1F3965]" />;
      case 'quotation_submitted':
        return <Send className="w-3.5 h-3.5 text-emerald-600" />;
      case 'po_updated':
        return <PackageCheck className="w-3.5 h-3.5 text-blue-600" />;
      case 'asn_created':
        return <Truck className="w-3.5 h-3.5 text-indigo-600" />;
      case 'delivery_status_changed':
        return <CalendarClock className="w-3.5 h-3.5 text-amber-600" />;
      case 'inspection_scheduled':
        return <ClipboardCheck className="w-3.5 h-3.5 text-slate-600" />;
    }
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[#EBEEF2]">
      {/* Header: welcome + account switcher beside avatar */}
      <header className="shrink-0 bg-white border-b border-[#e5e9f2] px-3.5 pt-[max(0.625rem,env(safe-area-inset-top))] pb-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[10px] font-medium text-[#8091a7] leading-tight truncate">
              Welcome back
            </div>
            <div className="text-[13.5px] font-bold text-[#1f2b3a] leading-tight truncate">
              {userProfile.fullName}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 min-w-0">
            <AccountFilter
              value={homeFilter}
              onChange={(next) => setModuleFilter('home', next)}
              compact
            />
            <button
              type="button"
              onClick={onOpenProfile}
              aria-label="Vendor profile"
              className="w-9 h-9 rounded-lg bg-[#1F3965] text-white text-[11px] font-bold flex items-center justify-center vendx-press shrink-0"
            >
              {userProfile.initials}
            </button>
          </div>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto thin-scrollbar px-3.5 pt-3 pb-6 space-y-3.5">
        {error && (
          <div className="bg-rose-50 border border-rose-200 rounded-xl p-2.5 flex items-center justify-between gap-2 text-[12px] text-rose-700">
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
                  className="h-[52px] rounded-xl bg-white border border-[#e5e9f2] p-2.5 skeleton-shimmer"
                />
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-[96px] rounded-xl bg-white border border-[#e5e9f2] skeleton-shimmer"
                />
              ))}
            </div>
            <div className="h-[180px] rounded-xl bg-white border border-[#e5e9f2] skeleton-shimmer" />
          </div>
        ) : (
          <>
            {selectedAccount && selectedAccount.status !== 'Active' && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-2.5 flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <div className="text-[12px] font-bold text-[#1f2b3a]">
                    {selectedAccount.buyerOrgName} · {selectedAccount.status}
                  </div>
                  <p className="text-[11px] text-[#405267] mt-0.5">
                    This vendor account is currently {selectedAccount.status.toLowerCase()}.
                    Operational metrics are zeroed until reactivated.
                  </p>
                </div>
              </div>
            )}

            <section aria-label="Procurement KPIs" className="space-y-1.5">
              <div className="flex items-center justify-between px-0.5">
                <h2 className="text-[11.5px] font-bold text-[#405267]">Procurement Overview</h2>
                <span className="text-[11px] text-[#8091a7] truncate max-w-[45%]">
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
                  className={`${cardClass} px-3 py-2 min-h-[50px] flex items-center justify-between gap-2 text-left vendx-press`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <FileSpreadsheet className="w-3.5 h-3.5 text-[#1F3965] shrink-0" />
                    <span className="text-[11px] font-medium text-[#405267] truncate">Total RFQs</span>
                  </div>
                  <span className="text-[17px] font-bold text-[#1f2b3a] tabular-nums shrink-0">
                    {dashboard.kpis.totalRfqs}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setModuleFilter('register', homeFilter);
                    onNavigate('transaction-register', 'esourcing');
                  }}
                  className={`${cardClass} px-3 py-2 min-h-[50px] flex items-center justify-between gap-2 text-left vendx-press`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <span className="text-[11px] font-medium text-[#405267] truncate">
                      Pending Quotes
                    </span>
                  </div>
                  <span className="text-[17px] font-bold text-amber-600 tabular-nums shrink-0">
                    {dashboard.kpis.pendingQuotations}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setModuleFilter('auctions', homeFilter);
                    onNavigate('auction-list', 'auction');
                  }}
                  className={`${cardClass} px-3 py-2 min-h-[50px] flex items-center justify-between gap-2 text-left vendx-press`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Gavel className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span className="text-[11px] font-medium text-[#405267] truncate">
                      Active Auctions
                    </span>
                  </div>
                  <span className="text-[17px] font-bold text-emerald-600 tabular-nums shrink-0">
                    {dashboard.kpis.activeAuctions}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setModuleFilter('otg', homeFilter);
                    onNavigate('otg-purchase-orders', 'otg');
                  }}
                  className={`${cardClass} px-3 py-2 min-h-[50px] flex items-center justify-between gap-2 text-left vendx-press`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <PackageCheck className="w-3.5 h-3.5 text-[#1F3965] shrink-0" />
                    <span className="text-[11px] font-medium text-[#405267] truncate">Pending POs</span>
                  </div>
                  <span className="text-[17px] font-bold text-[#1f2b3a] tabular-nums shrink-0">
                    {dashboard.kpis.pendingPurchaseOrders}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setModuleFilter('otg', homeFilter);
                    onNavigate('otg-pending-asn', 'otg');
                  }}
                  className={`${cardClass} px-3 py-2 min-h-[50px] flex items-center justify-between gap-2 text-left vendx-press`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Truck className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    <span className="text-[11px] font-medium text-[#405267] truncate">Pending ASN</span>
                  </div>
                  <span className="text-[17px] font-bold text-blue-600 tabular-nums shrink-0">
                    {dashboard.kpis.pendingAsn}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setModuleFilter('otg', homeFilter);
                    onNavigate('otg-delivery-schedules', 'otg');
                  }}
                  className={`${cardClass} px-3 py-2 min-h-[50px] flex items-center justify-between gap-2 text-left vendx-press`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <CalendarClock className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                    <span className="text-[11px] font-medium text-[#405267] truncate">Overdue</span>
                  </div>
                  <span className="text-[17px] font-bold text-rose-600 tabular-nums shrink-0">
                    {dashboard.kpis.overdueDeliverySchedules}
                  </span>
                </button>
              </div>
            </section>

            <section aria-label="Status Visualizations" className="space-y-1.5">
              <h2 className="text-[11.5px] font-bold text-[#405267] px-0.5">Status Breakdown</h2>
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
                    {
                      label: 'Upcoming',
                      value: dashboard.charts.deliverySchedules.upcoming,
                      color: '#0EA5E9',
                    },
                    { label: 'Due', value: dashboard.charts.deliverySchedules.due, color: '#16A34A' },
                    {
                      label: 'Overdue',
                      value: dashboard.charts.deliverySchedules.overdue,
                      color: '#EF4444',
                    },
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
                    {
                      label: 'Dispatched',
                      value: dashboard.charts.asnStatus.dispatched,
                      color: '#6366F1',
                    },
                    {
                      label: 'In Transit',
                      value: dashboard.charts.asnStatus.inTransit,
                      color: '#2563EB',
                    },
                    {
                      label: 'Completed',
                      value: dashboard.charts.asnStatus.completed,
                      color: '#10B981',
                    },
                  ]}
                />
              </div>
            </section>

            <section aria-label="My Pending Actions" className="space-y-1.5">
              <div className="flex items-center justify-between px-0.5">
                <h2 className="text-[11.5px] font-bold text-[#405267]">My Pending Actions</h2>
                <span className="text-[11px] font-semibold text-[#1F3965] tabular-nums">
                  {dashboard.pendingActions.length > COMPACT_LIST_LIMIT && !showAllPending
                    ? `${COMPACT_LIST_LIMIT} of ${dashboard.pendingActions.length} tasks`
                    : `${dashboard.pendingActions.length} tasks`}
                </span>
              </div>

              <div className="bg-white border border-[#e5e9f2] rounded-xl divide-y divide-[#e5e9f2] overflow-hidden">
                {dashboard.pendingActions.length === 0 ? (
                  <div className="p-4 text-center text-[12px] text-[#8091a7]">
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
                        className="w-full px-3 py-2 text-left flex items-center gap-2.5 hover:bg-[#f4f6f9] transition-colors"
                      >
                        <div className="w-7 h-7 rounded-lg bg-[#EBEEF2] flex items-center justify-center shrink-0">
                          {renderPendingIcon(item.type)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[12px] font-semibold text-[#1f2b3a] truncate">
                              {item.title}
                            </span>
                            <span
                              className={`text-[10.5px] font-semibold shrink-0 tabular-nums ${
                                item.priority === 'high' ? 'text-rose-600' : 'text-[#8091a7]'
                              }`}
                            >
                              {item.dueLabel}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 text-[10.5px] text-[#8091a7] mt-0.5 min-w-0">
                            <span className="truncate">{item.subtitle}</span>
                            <span aria-hidden="true" className="shrink-0">
                              ·
                            </span>
                            <span className="font-medium text-[#1F3965] shrink-0 font-mono">
                              {item.accountCode}
                            </span>
                          </div>
                        </div>
                        <ChevronRight className="w-3.5 h-3.5 text-[#8091a7] shrink-0" />
                      </button>
                    ))}

                    {hiddenPendingCount > 0 && (
                      <button
                        type="button"
                        onClick={() => setShowAllPending((prev) => !prev)}
                        className="w-full min-h-[44px] px-3 py-2 bg-[#f4f6f9] hover:bg-[#EBEEF2] text-[12px] font-semibold text-[#1F3965] flex items-center justify-center gap-1.5 transition-colors tabular-nums"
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

            <section aria-label="Recent Activity" className="space-y-1.5">
              <div className="flex items-center justify-between px-0.5">
                <h2 className="text-[11.5px] font-bold text-[#405267]">Recent Activity</h2>
                <span className="text-[11px] text-[#8091a7] tabular-nums">
                  {dashboard.recentActivity.length > COMPACT_LIST_LIMIT && !showAllActivity
                    ? `${COMPACT_LIST_LIMIT} of ${dashboard.recentActivity.length} updates`
                    : `${dashboard.recentActivity.length} updates`}
                </span>
              </div>

              <div className="bg-white border border-[#e5e9f2] rounded-xl divide-y divide-[#e5e9f2] overflow-hidden">
                {dashboard.recentActivity.length === 0 ? (
                  <div className="p-4 text-center text-[12px] text-[#8091a7]">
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
                        className="w-full px-3 py-2 text-left flex items-center gap-2.5 hover:bg-[#f4f6f9] transition-colors"
                      >
                        <div className="w-7 h-7 rounded-lg bg-[#EBEEF2] flex items-center justify-center shrink-0">
                          {renderActivityIcon(act.type)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[12px] font-semibold text-[#1f2b3a] truncate">
                              {act.title}
                            </span>
                            <span className="text-[10.5px] text-[#8091a7] tabular-nums shrink-0">
                              {act.timestamp}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 text-[10.5px] text-[#8091a7] mt-0.5 min-w-0">
                            <span className="truncate">{act.detail}</span>
                            <span aria-hidden="true" className="shrink-0">
                              ·
                            </span>
                            <span className="font-mono shrink-0">{act.accountCode}</span>
                          </div>
                        </div>
                        <ChevronRight className="w-3.5 h-3.5 text-[#8091a7] shrink-0" />
                      </button>
                    ))}

                    {hiddenActivityCount > 0 && (
                      <button
                        type="button"
                        onClick={() => setShowAllActivity((prev) => !prev)}
                        className="w-full min-h-[44px] px-3 py-2 bg-[#f4f6f9] hover:bg-[#EBEEF2] text-[12px] font-semibold text-[#1F3965] flex items-center justify-center gap-1.5 transition-colors tabular-nums"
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
