import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Bell,
  ChevronRight,
  Moon,
  RefreshCw,
  Sun,
} from 'lucide-react';
import { useAccountContext } from '../../../context/AccountContext';
import {
  MobileScreenId,
  PrimaryModule,
  V4SearchResultItem,
  V5ActivityTimelineItem,
  V5AttentionTask,
  V5JourneyStage,
  V5OtgStatusTab,
  V5OtgWorkflowSectionKey,
} from '../../../types/vendx';
import { AccountFilter } from '../v3/AccountFilter';
import { UniversalSearch } from '../v4/UniversalSearch';
import { ActivityTimeline } from './ActivityTimeline';
import { NeedsAttention } from './NeedsAttention';
import { ProcurementJourney } from './ProcurementJourney';

interface ControlCenterHomeProps {
  mobileDark: boolean;
  onToggleMobileDark: () => void;
  onNavigate: (
    screen: MobileScreenId,
    module?: PrimaryModule,
    options?: {
      v5OtgStatusTab?: V5OtgStatusTab;
      v5OtgWorkflow?: V5OtgWorkflowSectionKey;
    }
  ) => void;
  onOpenInbox: () => void;
  onOpenProfile: () => void;
  onOpenTask: (task: V5AttentionTask) => void;
  onOpenSearchResult: (result: V4SearchResultItem) => void;
  onSelectJourneyStage: (stage: V5JourneyStage) => void;
  onOpenActivity: (item: V5ActivityTimelineItem) => void;
}

interface CompactBarRowProps {
  label: string;
  total: number;
  segments: Array<{ label: string; value: number; color: string }>;
  onClick: () => void;
}

const CompactBarRow: React.FC<CompactBarRowProps> = ({
  label,
  total,
  segments,
  onClick,
}) => {
  const safeTotal = total > 0 ? total : 1;
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full text-left py-2 px-2.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors space-y-1.5 vendx-press"
    >
      <div className="flex items-center justify-between gap-2 text-[12px]">
        <span className="font-semibold text-slate-800 dark:text-slate-200">{label}</span>
        <span className="inline-flex items-center gap-1 font-bold text-slate-900 dark:text-slate-100 tabular-nums">
          {total}
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        </span>
      </div>
      <div
        className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden flex"
        role="img"
        aria-label={`${label} distribution total ${total}`}
      >
        {total > 0 &&
          segments.map((seg) =>
            seg.value > 0 ? (
              <div
                key={seg.label}
                style={{ width: `${(seg.value / safeTotal) * 100}%`, backgroundColor: seg.color }}
                className="h-full transition-all duration-300"
              />
            ) : null
          )}
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] tabular-nums">
        {segments.map((seg) => (
          <span
            key={seg.label}
            className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300"
          >
            <span
              className="w-2 h-2 rounded-xs shrink-0"
              style={{ backgroundColor: seg.color }}
            />
            <span>{seg.label}</span>
            <span className="font-bold text-slate-900 dark:text-slate-100">{seg.value}</span>
          </span>
        ))}
      </div>
    </button>
  );
};

export const ControlCenterHome: React.FC<ControlCenterHomeProps> = ({
  mobileDark,
  onToggleMobileDark,
  onNavigate,
  onOpenInbox,
  onOpenProfile,
  onOpenTask,
  onOpenSearchResult,
  onSelectJourneyStage,
  onOpenActivity,
}) => {
  const {
    userProfile,
    accounts,
    moduleFilters,
    setModuleFilter,
    getV5ControlCenterData,
    isLoading,
    isRefreshing,
    error,
    refreshAllBundles,
  } = useAccountContext();

  const homeFilter = moduleFilters.home;

  const data = useMemo(
    () => getV5ControlCenterData(homeFilter),
    [getV5ControlCenterData, homeFilter]
  );

  const selectedAccount = useMemo(
    () => (homeFilter === 'all' ? null : accounts.find((a) => a.id === homeFilter) ?? null),
    [accounts, homeFilter]
  );

  // Pull-to-refresh touch tracking inside scrollable pane
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const touchStartYRef = useRef<number | null>(null);
  const [pullOffset, setPullOffset] = useState(0);

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[#f8fafc] dark:bg-slate-950">
      {/* Unified Control Center Header */}
      <header className="shrink-0 bg-white dark:bg-slate-900 border-b border-[#e5e9f2] dark:border-slate-800 px-3.5 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="px-2 py-1 rounded-md bg-[#1F3965] dark:bg-blue-600 text-white text-[11px] font-extrabold tracking-tight shrink-0">
              VENDX
            </div>
            <div className="min-w-0">
              <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight truncate">
                Control Center
              </div>
              <div className="text-[15px] font-bold text-slate-900 dark:text-slate-100 leading-tight truncate">
                {userProfile.fullName}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onToggleMobileDark}
              aria-label={mobileDark ? 'Switch to light theme' : 'Switch to dark theme'}
              className="w-10 h-10 rounded-lg border border-[#e5e9f2] dark:border-slate-700 bg-white dark:bg-slate-900 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 vendx-press"
            >
              {mobileDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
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
              onClick={onOpenInbox}
              aria-label="Open smart inbox"
              className="relative w-10 h-10 rounded-lg border border-[#e5e9f2] dark:border-slate-700 bg-white dark:bg-slate-900 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 vendx-press"
            >
              <Bell className="w-4 h-4" />
              {data.unreadInboxCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-[#1F3965] dark:bg-blue-500 text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                  {data.unreadInboxCount > 99 ? '99+' : data.unreadInboxCount}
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

        {/* Universal Smart Search */}
        <UniversalSearch onSelectResult={onOpenSearchResult} />

        {/* Optional Account Scope Filter */}
        <div className="flex items-center justify-between gap-2">
          <AccountFilter
            value={homeFilter}
            onChange={(next) => setModuleFilter('home', next)}
            compact
          />
          <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums truncate">
            {selectedAccount
              ? `${selectedAccount.plantLocation}`
              : `${data.activeAccountsCount} active accounts`}
          </span>
        </div>
      </header>

      {/* Main Scrollable Control Center */}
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
        className="flex-1 overflow-y-auto thin-scrollbar px-3.5 pt-3.5 pb-6 space-y-5"
      >
        {(pullOffset > 12 || isRefreshing) && (
          <div className="text-center text-[11px] font-semibold text-[#1F3965] dark:text-blue-400">
            {isRefreshing ? 'Syncing authorized accounts...' : 'Release to refresh'}
          </div>
        )}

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
            <div className="h-[220px] rounded-xl bg-white dark:bg-slate-900 border border-[#e5e9f2] dark:border-slate-800 skeleton-shimmer" />
            <div className="h-[140px] rounded-xl bg-white dark:bg-slate-900 border border-[#e5e9f2] dark:border-slate-800 skeleton-shimmer" />
            <div className="h-[160px] rounded-xl bg-white dark:bg-slate-900 border border-[#e5e9f2] dark:border-slate-800 skeleton-shimmer" />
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
                      This workspace is {selectedAccount.status.toLowerCase()}. Select All Accounts to operate across active accounts.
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

            {/* Section A: Business Overview (Compact Chart-First Summary) */}
            <section aria-label="Business Overview" className="space-y-2">
              <div className="flex items-center justify-between px-0.5">
                <div>
                  <h2 className="text-[14px] font-bold text-slate-900 dark:text-slate-100">
                    Business Overview
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {selectedAccount
                      ? `${selectedAccount.buyerOrgName} (${selectedAccount.accountId})`
                      : `Consolidated telemetry · ${data.activeAccountsCount} of ${data.totalAccountsCount} accounts`}
                  </p>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-[#e5e9f2] dark:border-slate-800 rounded-xl p-2.5 space-y-2">
                {/* Compact 6-metric tabular strip inside single overview card */}
                <div className="grid grid-cols-3 divide-x divide-slate-100 dark:divide-slate-800 border-b border-slate-100 dark:border-slate-800 pb-2">
                  <button
                    type="button"
                    onClick={() => {
                      setModuleFilter('register', homeFilter);
                      onNavigate('transaction-register', 'esourcing');
                    }}
                    className="px-2 py-1 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 rounded-lg transition-colors"
                  >
                    <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400 truncate">
                      Total RFQs
                    </div>
                    <div className="text-[17px] font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-0.5">
                      {data.overview.totalRfqs}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setModuleFilter('register', homeFilter);
                      onNavigate('transaction-register', 'esourcing');
                    }}
                    className="px-2 py-1 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 rounded-lg transition-colors"
                  >
                    <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400 truncate">
                      Pend. Quotes
                    </div>
                    <div className="text-[17px] font-bold text-amber-700 dark:text-amber-400 tabular-nums mt-0.5">
                      {data.overview.pendingQuotations}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setModuleFilter('auctions', homeFilter);
                      onNavigate('auction-list', 'auction');
                    }}
                    className="px-2 py-1 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 rounded-lg transition-colors"
                  >
                    <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400 truncate">
                      Active Auctions
                    </div>
                    <div className="text-[17px] font-bold text-emerald-700 dark:text-emerald-400 tabular-nums mt-0.5">
                      {data.overview.activeAuctions}
                    </div>
                  </button>
                </div>

                <div className="grid grid-cols-3 divide-x divide-slate-100 dark:divide-slate-800 border-b border-slate-100 dark:border-slate-800 pb-2">
                  <button
                    type="button"
                    onClick={() => {
                      setModuleFilter('otg', homeFilter);
                      onNavigate('v5-otg', 'otg', {
                        v5OtgStatusTab: 'needs_action',
                        v5OtgWorkflow: 'po',
                      });
                    }}
                    className="px-2 py-1 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 rounded-lg transition-colors"
                  >
                    <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400 truncate">
                      Pending POs
                    </div>
                    <div className="text-[17px] font-bold text-amber-700 dark:text-amber-400 tabular-nums mt-0.5">
                      {data.overview.pendingPos}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setModuleFilter('otg', homeFilter);
                      onNavigate('v5-otg', 'otg', {
                        v5OtgStatusTab: 'needs_action',
                        v5OtgWorkflow: 'asn',
                      });
                    }}
                    className="px-2 py-1 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 rounded-lg transition-colors"
                  >
                    <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400 truncate">
                      Pending ASN
                    </div>
                    <div className="text-[17px] font-bold text-[#1F3965] dark:text-blue-400 tabular-nums mt-0.5">
                      {data.overview.pendingAsn}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setModuleFilter('otg', homeFilter);
                      onNavigate('v5-otg', 'otg', {
                        v5OtgStatusTab: 'needs_action',
                        v5OtgWorkflow: 'ds',
                      });
                    }}
                    className="px-2 py-1 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 rounded-lg transition-colors"
                  >
                    <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400 truncate">
                      Overdue Deliv.
                    </div>
                    <div className="text-[17px] font-bold text-rose-700 dark:text-rose-400 tabular-nums mt-0.5">
                      {data.overview.overdueDeliveries}
                    </div>
                  </button>
                </div>

                {/* Compact Stacked Visual Distribution Charts */}
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  <CompactBarRow
                    label="RFQ Pipeline"
                    total={data.overview.charts.rfqStatus.total}
                    onClick={() => {
                      setModuleFilter('register', homeFilter);
                      onNavigate('transaction-register', 'esourcing');
                    }}
                    segments={[
                      {
                        label: 'Ongoing',
                        value: data.overview.charts.rfqStatus.ongoing,
                        color: '#2563EB',
                      },
                      {
                        label: 'Closed',
                        value: data.overview.charts.rfqStatus.closed,
                        color: '#16A34A',
                      },
                      {
                        label: 'Expired',
                        value: data.overview.charts.rfqStatus.expired,
                        color: '#94A3B8',
                      },
                    ]}
                  />
                  <CompactBarRow
                    label="Purchase Orders"
                    total={data.overview.charts.poStatus.total}
                    onClick={() => {
                      setModuleFilter('otg', homeFilter);
                      onNavigate('v5-otg', 'otg', {
                        v5OtgStatusTab: 'needs_action',
                        v5OtgWorkflow: 'po',
                      });
                    }}
                    segments={[
                      {
                        label: 'Pending',
                        value: data.overview.charts.poStatus.pending,
                        color: '#D97706',
                      },
                      {
                        label: 'Accepted',
                        value: data.overview.charts.poStatus.accepted,
                        color: '#16A34A',
                      },
                      {
                        label: 'Rejected',
                        value: data.overview.charts.poStatus.rejected,
                        color: '#DC2626',
                      },
                    ]}
                  />
                  <CompactBarRow
                    label="Delivery & ASN Fulfillment"
                    total={
                      data.overview.charts.deliverySchedules.total +
                      data.overview.charts.asnStatus.total
                    }
                    onClick={() => {
                      setModuleFilter('otg', homeFilter);
                      onNavigate('v5-otg', 'otg', {
                        v5OtgStatusTab: 'needs_action',
                        v5OtgWorkflow: 'ds',
                      });
                    }}
                    segments={[
                      {
                        label: 'Overdue',
                        value: data.overview.charts.deliverySchedules.overdue,
                        color: '#DC2626',
                      },
                      {
                        label: 'Due/Pend ASN',
                        value:
                          data.overview.charts.deliverySchedules.due +
                          data.overview.charts.asnStatus.pending,
                        color: '#D97706',
                      },
                      {
                        label: 'In Transit',
                        value:
                          data.overview.charts.asnStatus.inTransit +
                          data.overview.charts.asnStatus.dispatched,
                        color: '#2563EB',
                      },
                      {
                        label: 'GRN Done',
                        value: data.overview.charts.asnStatus.completed,
                        color: '#16A34A',
                      },
                    ]}
                  />
                </div>
              </div>
            </section>

            {/* Section B: Needs Attention (Urgent / Due Today / Upcoming) */}
            <NeedsAttention
              urgent={data.needsAttention.urgent}
              dueToday={data.needsAttention.dueToday}
              upcoming={data.needsAttention.upcoming}
              onOpenTask={onOpenTask}
            />

            {/* Section C: Procurement Journey (5 Connected Stages) */}
            <ProcurementJourney
              stages={data.journey}
              onSelectStage={onSelectJourneyStage}
            />

            {/* Section D: Recent Activity Timeline */}
            <ActivityTimeline
              items={data.recentActivity}
              onOpenActivity={onOpenActivity}
            />
          </>
        )}
      </div>
    </div>
  );
};
