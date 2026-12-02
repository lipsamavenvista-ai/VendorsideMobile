import React, { useRef, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Building2,
  ClipboardCheck,
  FileSpreadsheet,
  Gavel,
  Info,
  Lock,
  MapPin,
  PackageCheck,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import {
  AccountDashboardMetrics,
  MobileScreenId,
  PrimaryModule,
  VendorAccount,
} from '../../types/vendx';
import { PermissionBadge } from './PermissionBadge';

interface AccountDashboardProps {
  account: VendorAccount;
  metrics: AccountDashboardMetrics;
  isLoading: boolean;
  onRefresh: () => Promise<void> | void;
  onNavigateModule: (screen: MobileScreenId, module?: PrimaryModule) => void;
  onOpenAccountSwitcher: () => void;
}

export const AccountDashboard: React.FC<AccountDashboardProps> = ({
  account,
  metrics,
  isLoading,
  onRefresh,
  onNavigateModule,
  onOpenAccountSwitcher,
}) => {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const touchStartY = useRef<number | null>(null);
  const [pullDistance, setPullDistance] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedSliceKey, setSelectedSliceKey] = useState<string | null>(null);

  const handleTriggerRefresh = async () => {
    if (isRefreshing || isLoading) return;
    setIsRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if ((scrollRef.current?.scrollTop ?? 0) <= 0) {
      touchStartY.current = e.touches[0].clientY;
    } else {
      touchStartY.current = null;
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartY.current === null) return;
    const delta = e.touches[0].clientY - touchStartY.current;
    if (delta > 0 && (scrollRef.current?.scrollTop ?? 0) <= 0) {
      setPullDistance(Math.min(delta * 0.45, 72));
    }
  };

  const handleTouchEnd = () => {
    if (pullDistance >= 52) {
      void handleTriggerRefresh();
    }
    touchStartY.current = null;
    setPullDistance(0);
  };

  const poTotal = Math.max(
    1,
    metrics.orderToGrn.pendingPos +
      metrics.orderToGrn.acceptedPos +
      metrics.orderToGrn.rejectedPos
  );
  const grnTotal = Math.max(
    1,
    metrics.orderToGrn.grnCreated + metrics.orderToGrn.grnPending
  );

  const hasAnyOperationalAccess =
    account.permissions.eSourcing ||
    account.permissions.orderToGrn ||
    account.permissions.auctions;

  const accountActionSlices = [
    ...(account.permissions.eSourcing
      ? [
          {
            key: 'quotes',
            label: 'Pending Quotes',
            hint: 'RFQs waiting for your price response',
            count: metrics.eSourcing.pendingQuotations,
            color: '#096bef',
            dotClass: 'bg-[#096bef]',
            screen: 'transaction-register' as MobileScreenId,
            module: 'esourcing' as PrimaryModule,
          },
        ]
      : []),
    ...(account.permissions.auctions
      ? [
          {
            key: 'auctions',
            label: 'Live Auctions',
            hint: 'Active bidding rooms you can enter now',
            count: metrics.auctions.ongoingAuctions,
            color: '#ff5547',
            dotClass: 'bg-[#ff5547]',
            screen: 'auction-list' as MobileScreenId,
            module: 'auction' as PrimaryModule,
          },
        ]
      : []),
    ...(account.permissions.orderToGrn
      ? [
          {
            key: 'pos',
            label: 'Pending POs',
            hint: 'Purchase orders awaiting acceptance',
            count: metrics.orderToGrn.pendingPos,
            color: '#f49e00',
            dotClass: 'bg-[#f49e00]',
            screen: 'otg-purchase-orders' as MobileScreenId,
            module: 'otg' as PrimaryModule,
          },
          {
            key: 'asns',
            label: 'Pending ASNs',
            hint: 'Approved orders ready for dispatch notice',
            count: metrics.orderToGrn.pendingAsn,
            color: '#14B042',
            dotClass: 'bg-[#14B042]',
            screen: 'otg-pending-asn' as MobileScreenId,
            module: 'otg' as PrimaryModule,
          },
          ...(metrics.quality.enabled
            ? [
                {
                  key: 'qa',
                  label: 'Pending QA',
                  hint: 'Internal inspections waiting review',
                  count: metrics.quality.pendingInternalQa,
                  color: '#64748b',
                  dotClass: 'bg-[#64748b]',
                  screen: 'otg-pending-internal-inspection' as MobileScreenId,
                  module: 'otg' as PrimaryModule,
                },
              ]
            : []),
        ]
      : []),
  ];

  const totalAccountOpenWork = accountActionSlices.reduce((sum, s) => sum + s.count, 0);
  const topPrioritySlice =
    [...accountActionSlices].sort((a, b) => b.count - a.count)[0] ?? null;
  const activeSlice =
    accountActionSlices.find((s) => s.key === selectedSliceKey) ?? null;

  const donutRadius = 38;
  const donutCircumference = 2 * Math.PI * donutRadius;
  let runningOffset = 0;
  const donutSegments = accountActionSlices
    .filter((s) => s.count > 0)
    .map((slice) => {
      const ratio = totalAccountOpenWork > 0 ? slice.count / totalAccountOpenWork : 0;
      const dashLength = Math.max(0, ratio * donutCircumference);
      const offset = runningOffset;
      runningOffset += dashLength;
      return {
        ...slice,
        percent: Math.round(ratio * 100),
        dashLength,
        offset,
      };
    });

  const rfqChartTotal = Math.max(
    1,
    metrics.eSourcing.ongoingRfqs +
      metrics.eSourcing.pendingQuotations +
      metrics.eSourcing.closedRfqs
  );
  const auctionChartTotal = Math.max(
    1,
    metrics.auctions.ongoingAuctions +
      metrics.auctions.upcomingAuctions +
      metrics.auctions.completedAuctions
  );
  const qaTotal = Math.max(
    1,
    metrics.quality.externalInspections +
      metrics.quality.pendingInternalQa +
      metrics.quality.jointQa
  );
  const qaSumRaw =
    metrics.quality.externalInspections +
    metrics.quality.pendingInternalQa +
    metrics.quality.jointQa;

  return (
    <div
      ref={scrollRef}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      className="flex-1 overflow-y-auto px-4 pt-3 pb-28 space-y-3 thin-scrollbar bg-[#EBEEF2] dark:bg-slate-950 text-[#405267] dark:text-slate-100 vendx-stagger"
    >
      {/* Pull-to-refresh feedback strip */}
      {(pullDistance > 8 || isRefreshing) && (
        <div
          style={{ height: isRefreshing ? 34 : Math.max(24, pullDistance * 0.5) }}
          className="flex items-center justify-center gap-1.5 text-[11px] font-semibold text-[#096bef] dark:text-blue-400 transition-all"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
          <span>
            {isRefreshing
              ? 'Refreshing account dashboard...'
              : pullDistance >= 52
                ? 'Release to refresh'
                : 'Pull to refresh'}
          </span>
        </div>
      )}

      {/* Selected Account Identity Banner */}
      <section className="bg-white dark:bg-slate-900 border border-[#e5e9f2] dark:border-slate-800 rounded-[16px] p-4 space-y-3 shadow-none">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-[10px] bg-[#e1edfd] dark:bg-blue-950 text-[#096bef] dark:text-blue-400 border border-[#b5d3fa] dark:border-blue-800 flex items-center justify-center shrink-0">
              <Building2 className="w-4 h-4" />
            </div>
            <div className="min-w-0 space-y-0.5">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h2 className="text-[14px] font-semibold text-[#1f2b3a] dark:text-slate-100 truncate">
                  {account.buyerOrgName}
                </h2>
                <span
                  className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-[6px] border whitespace-nowrap ${
                    account.status === 'Active'
                      ? 'bg-[#E4F8EC] dark:bg-emerald-950/60 text-[#14B042] dark:text-emerald-400 border-[#BDEECF] dark:border-emerald-800'
                      : 'bg-[#ffedf0] dark:bg-rose-950/60 text-[#ff5547] dark:text-rose-400 border-[#ffd2d7] dark:border-rose-800'
                  }`}
                >
                  {account.status}
                </span>
              </div>
              <div className="text-xs font-medium text-[#405267] dark:text-slate-300 truncate">
                {account.vendorCompanyName}
              </div>
              <div className="flex items-center gap-1 text-[11px] text-[#8091a7] dark:text-slate-400">
                <MapPin className="w-3 h-3 shrink-0" />
                <span className="truncate">{account.plantLocation}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void handleTriggerRefresh()}
            disabled={isRefreshing || isLoading}
            aria-label="Refresh account metrics"
            className="w-9 h-9 rounded-[10px] border border-[#e5e9f2] dark:border-slate-700 bg-white dark:bg-slate-800 flex items-center justify-center text-[#405267] dark:text-slate-300 hover:bg-[#F6F8FB] shrink-0 disabled:opacity-50 vendx-press"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing || isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-[#e5e9f2] dark:border-slate-800">
          <div className="text-[11px] font-mono text-[#8091a7] dark:text-slate-400 truncate">
            ID: <span className="font-semibold text-[#1f2b3a] dark:text-slate-200">{account.accountId}</span>
          </div>
          <button
            type="button"
            onClick={onOpenAccountSwitcher}
            className="min-h-[32px] px-2.5 rounded-[8px] border border-[#e5e9f2] dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px] font-semibold text-[#096bef] dark:text-blue-400 hover:bg-[#F6F8FB] whitespace-nowrap vendx-press"
          >
            Switch Account
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          {(['eSourcing', 'orderToGrn', 'auctions', 'notifications'] as const).map((mod) => (
            <PermissionBadge
              key={mod}
              moduleKey={mod}
              enabled={account.permissions[mod]}
              accessStatus={
                account.permissions[mod]
                  ? 'enabled'
                  : account.moduleAccessStatus?.[mod] ??
                    (account.reasonsNoAccess?.[mod] ? 'no_access' : undefined)
              }
            />
          ))}
        </div>
      </section>

      {/* Loading Skeleton State */}
      {isLoading && (
        <div className="space-y-3" aria-label="Loading account metrics">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="bg-white dark:bg-slate-900 border border-[#e5e9f2] dark:border-slate-800 rounded-[16px] p-4 space-y-2.5"
            >
              <div className="h-4 w-32 rounded skeleton-shimmer" />
              <div className="grid grid-cols-2 gap-2">
                <div className="h-14 rounded-[10px] skeleton-shimmer" />
                <div className="h-14 rounded-[10px] skeleton-shimmer" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Account Inactive / Suspended / Zero Modules Empty Explanation */}
      {!isLoading && !hasAnyOperationalAccess && (
        <section className="bg-white dark:bg-slate-900 border border-[#fbebb3] dark:border-amber-900/60 rounded-[16px] p-5 text-center space-y-2.5">
          <ShieldAlert className="w-6 h-6 text-[#f49e00] dark:text-amber-400 mx-auto" />
          <div className="text-sm font-semibold text-[#1f2b3a] dark:text-slate-100">
            No operational modules active on {account.accountId}
          </div>
          <p className="text-xs text-[#8091a7] dark:text-slate-400">
            {account.reasonsNoAccess?.eSourcing ??
              account.reasonsNoAccess?.auctions ??
              `This account is currently ${account.status.toLowerCase()}. Switch to an active buyer workspace to continue.`}
          </p>
          <button
            type="button"
            onClick={onOpenAccountSwitcher}
            className="min-h-[40px] px-4 rounded-[10px] bg-[#096bef] hover:bg-[#064aa7] text-white text-xs font-semibold"
          >
            Choose Active Account
          </button>
        </section>
      )}

      {/* Account-Level Visual Insights & Action Breakdown */}
      {!isLoading && hasAnyOperationalAccess && accountActionSlices.length > 0 && (
        <section
          aria-label="Account insights and workload breakdown"
          className="bg-white dark:bg-slate-900 border border-[#e5e9f2] dark:border-slate-800 rounded-[16px] p-4 space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <BarChart3 className="w-4 h-4 text-[#096bef] dark:text-blue-400 shrink-0" />
              <div className="min-w-0">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#1f2b3a] dark:text-slate-100 truncate">
                  Account Insights
                </h3>
                <p className="text-[11px] text-[#8091a7] dark:text-slate-400 truncate">
                  Open workload across permitted modules
                </p>
              </div>
            </div>
            <span className="text-[11px] font-bold tabular-nums text-[#1f2b3a] dark:text-slate-100 shrink-0">
              {totalAccountOpenWork} Open
            </span>
          </div>

          <div className="p-2.5 rounded-[10px] bg-[#F6F8FB] dark:bg-slate-800/60 border border-[#e5e9f2] dark:border-slate-800 flex items-start gap-2 text-[11px] text-[#405267] dark:text-slate-300 leading-relaxed">
            <Info className="w-3.5 h-3.5 text-[#096bef] dark:text-blue-400 shrink-0 mt-0.5" />
            <span>
              {totalAccountOpenWork === 0
                ? `All tasks for ${account.buyerOrgName} are up to date.`
                : account.permissions.auctions && metrics.auctions.ongoingAuctions > 0
                  ? `You have ${metrics.auctions.ongoingAuctions} live ${metrics.auctions.ongoingAuctions === 1 ? 'auction' : 'auctions'} open now, plus ${topPrioritySlice?.count ?? 0} ${(topPrioritySlice?.label ?? 'items').toLowerCase()}.`
                  : `Biggest queue right now: ${topPrioritySlice?.label ?? 'Open tasks'} (${topPrioritySlice?.count ?? 0} items). Tap any row below to jump straight there.`}
            </span>
          </div>

          {totalAccountOpenWork > 0 && (
            <div className="grid grid-cols-[100px_1fr] gap-3 items-center">
              <div className="relative w-[100px] h-[100px] mx-auto flex items-center justify-center">
                <svg
                  viewBox="0 0 96 96"
                  className="w-full h-full -rotate-90"
                  role="img"
                  aria-label={`Donut chart showing ${totalAccountOpenWork} open items for ${account.buyerOrgName}`}
                >
                  <circle
                    cx="48"
                    cy="48"
                    r={donutRadius}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="12"
                    className="text-[#EBEEF2] dark:text-slate-800"
                  />
                  {donutSegments.map((seg) => {
                    const isDimmed =
                      selectedSliceKey !== null && selectedSliceKey !== seg.key;
                    return (
                      <circle
                        key={seg.key}
                        cx="48"
                        cy="48"
                        r={donutRadius}
                        fill="none"
                        stroke={seg.color}
                        strokeWidth={selectedSliceKey === seg.key ? 14 : 12}
                        strokeDasharray={`${seg.dashLength} ${donutCircumference}`}
                        strokeDashoffset={-seg.offset}
                        onClick={() =>
                          setSelectedSliceKey((curr) => (curr === seg.key ? null : seg.key))
                        }
                        className="cursor-pointer transition-all duration-200"
                        style={{ opacity: isDimmed ? 0.35 : 1 }}
                      />
                    );
                  })}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-1">
                  <span className="text-[16px] font-bold leading-none tabular-nums text-[#1f2b3a] dark:text-slate-100">
                    {activeSlice ? activeSlice.count : totalAccountOpenWork}
                  </span>
                  <span className="text-[9px] font-medium text-[#8091a7] dark:text-slate-400 mt-1">
                    {activeSlice
                      ? `${Math.round((activeSlice.count / totalAccountOpenWork) * 100)}%`
                      : 'Open'}
                  </span>
                </div>
              </div>

              <div className="space-y-1 min-w-0">
                {accountActionSlices.map((slice) => {
                  const pct =
                    totalAccountOpenWork > 0
                      ? Math.round((slice.count / totalAccountOpenWork) * 100)
                      : 0;
                  const isFocused = selectedSliceKey === slice.key;
                  return (
                    <div
                      key={slice.key}
                      className={`px-2 py-1 rounded-[8px] border flex items-center justify-between gap-1.5 ${
                        isFocused
                          ? 'bg-[#e1edfd]/50 dark:bg-blue-950/50 border-[#b5d3fa] dark:border-blue-800'
                          : 'bg-[#F6F8FB]/70 dark:bg-slate-800/40 border-transparent'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedSliceKey((curr) =>
                            curr === slice.key ? null : slice.key
                          )
                        }
                        className="flex items-center gap-1.5 min-w-0 flex-1 text-left"
                      >
                        <span className={`w-2 h-2 rounded-xs shrink-0 ${slice.dotClass}`} />
                        <span className="text-[11px] font-medium text-[#1f2b3a] dark:text-slate-200 truncate">
                          {slice.label}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onNavigateModule(slice.screen, slice.module)}
                        className="inline-flex items-center gap-1 text-[11px] tabular-nums shrink-0 text-[#096bef] dark:text-blue-400 font-semibold vendx-press"
                      >
                        <span className="text-[#1f2b3a] dark:text-slate-100 font-bold">
                          {slice.count}
                        </span>
                        <span className="text-[10px] text-[#8091a7] font-normal">
                          ({pct}%)
                        </span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeSlice && (
            <div className="px-2.5 py-1.5 rounded-[8px] bg-[#e1edfd]/45 dark:bg-blue-950/40 border border-[#b5d3fa] dark:border-blue-800 flex items-center justify-between gap-2 text-[11px] vendx-expand-in">
              <span className="text-[#405267] dark:text-slate-300 truncate">
                <strong className="text-[#1f2b3a] dark:text-slate-100">{activeSlice.label}:</strong>{' '}
                {activeSlice.hint}
              </span>
              <button
                type="button"
                onClick={() => onNavigateModule(activeSlice.screen, activeSlice.module)}
                className="text-[11px] font-semibold text-[#096bef] dark:text-blue-400 shrink-0 whitespace-nowrap"
              >
                Open →
              </button>
            </div>
          )}
        </section>
      )}

      {/* 1. E-Sourcing Section */}
      {!isLoading && hasAnyOperationalAccess && (
        <section className="bg-white dark:bg-slate-900 border border-[#e5e9f2] dark:border-slate-800 rounded-[16px] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-[#096bef] dark:text-blue-400" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#1f2b3a] dark:text-slate-100">
                E-Sourcing
              </h3>
            </div>
            {account.permissions.eSourcing ? (
              <button
                type="button"
                onClick={() => onNavigateModule('transaction-register', 'esourcing')}
                className="text-[11px] font-semibold text-[#096bef] dark:text-blue-400 inline-flex items-center gap-1 whitespace-nowrap"
              >
                <span>Open Register</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <span className="text-[10px] font-medium text-[#8091a7] inline-flex items-center gap-1">
                <Lock className="w-3 h-3" />
                Not enabled
              </span>
            )}
          </div>

          {account.permissions.eSourcing ? (
            <div className="grid grid-cols-2 gap-2">
              <div className="p-2.5 rounded-[10px] bg-[#F6F8FB] dark:bg-slate-800/50 border border-[#e5e9f2] dark:border-slate-800">
                <div className="text-[11px] text-[#8091a7] dark:text-slate-400">Total RFQs</div>
                <div className="text-base font-bold tabular-nums text-[#1f2b3a] dark:text-slate-100 mt-0.5">
                  {metrics.eSourcing.totalRfqs}
                </div>
              </div>
              <div className="p-2.5 rounded-[10px] bg-[#F6F8FB] dark:bg-slate-800/50 border border-[#e5e9f2] dark:border-slate-800">
                <div className="text-[11px] text-[#8091a7] dark:text-slate-400">Ongoing RFQs</div>
                <div className="text-base font-bold tabular-nums text-[#096bef] dark:text-blue-400 mt-0.5">
                  {metrics.eSourcing.ongoingRfqs}
                </div>
              </div>
              <div className="p-2.5 rounded-[10px] bg-[#F6F8FB] dark:bg-slate-800/50 border border-[#e5e9f2] dark:border-slate-800">
                <div className="text-[11px] text-[#8091a7] dark:text-slate-400">Closed / Expired</div>
                <div className="text-base font-bold tabular-nums text-[#1f2b3a] dark:text-slate-100 mt-0.5">
                  {metrics.eSourcing.closedRfqs}
                </div>
              </div>
              <div className="p-2.5 rounded-[10px] bg-[#F6F8FB] dark:bg-slate-800/50 border border-[#e5e9f2] dark:border-slate-800">
                <div className="text-[11px] text-[#8091a7] dark:text-slate-400">Pending Quotations</div>
                <div className="text-base font-bold tabular-nums text-[#f49e00] dark:text-amber-400 mt-0.5">
                  {metrics.eSourcing.pendingQuotations}
                </div>
              </div>

              {/* Compact RFQ Pipeline Bar */}
              <div className="col-span-2 pt-2 border-t border-[#e5e9f2] dark:border-slate-800 space-y-1.5">
                <div className="flex items-center justify-between text-[10px] text-[#8091a7] dark:text-slate-400">
                  <span>RFQ Status Breakdown</span>
                  <span className="tabular-nums">
                    {metrics.eSourcing.pendingQuotations} quotes needed
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-[#EBEEF2] dark:bg-slate-800 overflow-hidden flex">
                  <div
                    style={{ width: `${(metrics.eSourcing.ongoingRfqs / rfqChartTotal) * 100}%` }}
                    className="bg-[#096bef] h-full vendx-bar-grow"
                  />
                  <div
                    style={{
                      width: `${(metrics.eSourcing.pendingQuotations / rfqChartTotal) * 100}%`,
                    }}
                    className="bg-[#f49e00] h-full vendx-bar-grow"
                  />
                  <div
                    style={{ width: `${(metrics.eSourcing.closedRfqs / rfqChartTotal) * 100}%` }}
                    className="bg-[#94a3b8] h-full vendx-bar-grow"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-[#405267] dark:text-slate-300 tabular-nums">
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2 h-2 rounded-xs bg-[#096bef]" />
                    Ongoing ({metrics.eSourcing.ongoingRfqs})
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2 h-2 rounded-xs bg-[#f49e00]" />
                    Pending Quote ({metrics.eSourcing.pendingQuotations})
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2 h-2 rounded-xs bg-[#94a3b8]" />
                    Closed ({metrics.eSourcing.closedRfqs})
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-3 rounded-[10px] bg-[#F6F8FB] dark:bg-slate-800/40 border border-[#e5e9f2] dark:border-slate-800 text-[11px] text-[#8091a7] dark:text-slate-400">
              {account.reasonsNoAccess?.eSourcing ??
                'E-Sourcing is not enabled for this vendor account.'}
            </div>
          )}
        </section>
      )}

      {/* 2. Auctions Section (Rendered ONLY when account has auction permission) */}
      {!isLoading && account.permissions.auctions && (
        <section className="bg-white dark:bg-slate-900 border border-[#b5d3fa] dark:border-blue-800/70 rounded-[16px] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Gavel className="w-4 h-4 text-[#096bef] dark:text-blue-400" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#1f2b3a] dark:text-slate-100">
                Auctions
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigateModule('auction-list', 'auction')}
              className="text-[11px] font-semibold text-[#096bef] dark:text-blue-400 inline-flex items-center gap-1 whitespace-nowrap"
            >
              <span>Live Bidding Access</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="p-2.5 rounded-[10px] bg-[#e1edfd]/50 dark:bg-blue-950/40 border border-[#b5d3fa] dark:border-blue-900/60">
              <div className="text-[10px] text-[#405267] dark:text-slate-400">Ongoing</div>
              <div className="text-base font-bold tabular-nums text-[#096bef] dark:text-blue-400 mt-0.5">
                {metrics.auctions.ongoingAuctions}
              </div>
            </div>
            <div className="p-2.5 rounded-[10px] bg-[#F6F8FB] dark:bg-slate-800/50 border border-[#e5e9f2] dark:border-slate-800">
              <div className="text-[10px] text-[#8091a7] dark:text-slate-400">Upcoming</div>
              <div className="text-base font-bold tabular-nums text-[#1f2b3a] dark:text-slate-100 mt-0.5">
                {metrics.auctions.upcomingAuctions}
              </div>
            </div>
            <div className="p-2.5 rounded-[10px] bg-[#F6F8FB] dark:bg-slate-800/50 border border-[#e5e9f2] dark:border-slate-800">
              <div className="text-[10px] text-[#8091a7] dark:text-slate-400">Completed</div>
              <div className="text-base font-bold tabular-nums text-[#1f2b3a] dark:text-slate-100 mt-0.5">
                {metrics.auctions.completedAuctions}
              </div>
            </div>
          </div>

          {/* Auction Stage Visual Bar */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[10px] text-[#8091a7] dark:text-slate-400">
              <span>Auction Activity Mix</span>
              <span className="tabular-nums">
                {metrics.auctions.ongoingAuctions +
                  metrics.auctions.upcomingAuctions +
                  metrics.auctions.completedAuctions}{' '}
                events total
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[#EBEEF2] dark:bg-slate-800 overflow-hidden flex">
              <div
                style={{
                  width: `${(metrics.auctions.ongoingAuctions / auctionChartTotal) * 100}%`,
                }}
                className="bg-[#ff5547] h-full vendx-bar-grow"
              />
              <div
                style={{
                  width: `${(metrics.auctions.upcomingAuctions / auctionChartTotal) * 100}%`,
                }}
                className="bg-[#096bef] h-full vendx-bar-grow"
              />
              <div
                style={{
                  width: `${(metrics.auctions.completedAuctions / auctionChartTotal) * 100}%`,
                }}
                className="bg-[#14B042] h-full vendx-bar-grow"
              />
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-[#405267] dark:text-slate-300 tabular-nums">
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-xs bg-[#ff5547]" />
                Ongoing ({metrics.auctions.ongoingAuctions})
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-xs bg-[#096bef]" />
                Upcoming ({metrics.auctions.upcomingAuctions})
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-xs bg-[#14B042]" />
                Completed ({metrics.auctions.completedAuctions})
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigateModule('auction-list', 'auction')}
            className="w-full min-h-[40px] px-3.5 rounded-[10px] bg-[#096bef] hover:bg-[#064aa7] dark:bg-blue-600 text-white text-xs font-semibold flex items-center justify-between vendx-press"
          >
            <span>
              {metrics.auctions.liveBiddingAccess
                ? `Enter Live Bidding (${metrics.auctions.ongoingAuctions} ongoing)`
                : 'View Scheduled & Completed Auctions'}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </section>
      )}

      {/* 3. Order to GRN Section */}
      {!isLoading && account.permissions.orderToGrn && (
        <section className="bg-white dark:bg-slate-900 border border-[#e5e9f2] dark:border-slate-800 rounded-[16px] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <PackageCheck className="w-4 h-4 text-[#096bef] dark:text-blue-400" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#1f2b3a] dark:text-slate-100">
                Order to GRN
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigateModule('otg-dashboard', 'otg')}
              className="text-[11px] font-semibold text-[#096bef] dark:text-blue-400 inline-flex items-center gap-1 whitespace-nowrap"
            >
              <span>OTG Cockpit</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => onNavigateModule('otg-purchase-orders', 'otg')}
              className="text-left p-2.5 rounded-[10px] bg-[#F6F8FB] dark:bg-slate-800/50 border border-[#e5e9f2] dark:border-slate-800 hover:border-[#b5d3fa] vendx-press"
            >
              <div className="text-[10px] text-[#8091a7] dark:text-slate-400">Pending POs</div>
              <div className="text-base font-bold tabular-nums text-[#f49e00] dark:text-amber-400 mt-0.5">
                {metrics.orderToGrn.pendingPos}
              </div>
            </button>
            <div className="p-2.5 rounded-[10px] bg-[#F6F8FB] dark:bg-slate-800/50 border border-[#e5e9f2] dark:border-slate-800">
              <div className="text-[10px] text-[#8091a7] dark:text-slate-400">Accepted POs</div>
              <div className="text-base font-bold tabular-nums text-[#14B042] dark:text-emerald-400 mt-0.5">
                {metrics.orderToGrn.acceptedPos}
              </div>
            </div>
            <div className="p-2.5 rounded-[10px] bg-[#F6F8FB] dark:bg-slate-800/50 border border-[#e5e9f2] dark:border-slate-800">
              <div className="text-[10px] text-[#8091a7] dark:text-slate-400">Rejected POs</div>
              <div className="text-base font-bold tabular-nums text-[#ff5547] dark:text-rose-400 mt-0.5">
                {metrics.orderToGrn.rejectedPos}
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigateModule('otg-delivery-schedules', 'otg')}
              className="text-left p-2.5 rounded-[10px] bg-[#F6F8FB] dark:bg-slate-800/50 border border-[#e5e9f2] dark:border-slate-800 hover:border-[#b5d3fa] vendx-press"
            >
              <div className="text-[10px] text-[#8091a7] dark:text-slate-400">Schedules</div>
              <div className="text-base font-bold tabular-nums text-[#1f2b3a] dark:text-slate-100 mt-0.5">
                {metrics.orderToGrn.deliverySchedules}
              </div>
            </button>
            <button
              type="button"
              onClick={() => onNavigateModule('otg-pending-asn', 'otg')}
              className="text-left p-2.5 rounded-[10px] bg-[#F6F8FB] dark:bg-slate-800/50 border border-[#e5e9f2] dark:border-slate-800 hover:border-[#b5d3fa] vendx-press"
            >
              <div className="text-[10px] text-[#8091a7] dark:text-slate-400">Pending ASN</div>
              <div className="text-base font-bold tabular-nums text-[#096bef] dark:text-blue-400 mt-0.5">
                {metrics.orderToGrn.pendingAsn}
              </div>
            </button>
            <button
              type="button"
              onClick={() => onNavigateModule('otg-asn', 'otg')}
              className="text-left p-2.5 rounded-[10px] bg-[#F6F8FB] dark:bg-slate-800/50 border border-[#e5e9f2] dark:border-slate-800 hover:border-[#b5d3fa] vendx-press"
            >
              <div className="text-[10px] text-[#8091a7] dark:text-slate-400">GRN Status</div>
              <div className="text-xs font-bold tabular-nums mt-1 text-[#14B042] dark:text-emerald-400">
                {metrics.orderToGrn.grnCreated} Done
              </div>
              <div className="text-[10px] text-[#8091a7] tabular-nums">
                {metrics.orderToGrn.grnPending} Pending
              </div>
            </button>
          </div>

          {/* Compact PO Stage & GRN Progress Visualizations */}
          <div className="pt-2 border-t border-[#e5e9f2] dark:border-slate-800 space-y-2.5">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[10px] text-[#8091a7] dark:text-slate-400">
                <span>PO Acknowledgement Split</span>
                <span className="tabular-nums">
                  {Math.round((metrics.orderToGrn.acceptedPos / poTotal) * 100)}% Accepted
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-[#EBEEF2] dark:bg-slate-800 overflow-hidden flex">
                <div
                  style={{ width: `${(metrics.orderToGrn.acceptedPos / poTotal) * 100}%` }}
                  className="bg-[#14B042] h-full vendx-bar-grow"
                />
                <div
                  style={{ width: `${(metrics.orderToGrn.pendingPos / poTotal) * 100}%` }}
                  className="bg-[#f49e00] h-full vendx-bar-grow"
                />
                <div
                  style={{ width: `${(metrics.orderToGrn.rejectedPos / poTotal) * 100}%` }}
                  className="bg-[#ff5547] h-full vendx-bar-grow"
                />
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-[#405267] dark:text-slate-300 tabular-nums">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-xs bg-[#14B042]" />
                  Accepted ({metrics.orderToGrn.acceptedPos})
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-xs bg-[#f49e00]" />
                  Pending ({metrics.orderToGrn.pendingPos})
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-xs bg-[#ff5547]" />
                  Rejected ({metrics.orderToGrn.rejectedPos})
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[10px] text-[#8091a7] dark:text-slate-400">
                <span>GRN Receipt Progress</span>
                <span className="tabular-nums">
                  {Math.round((metrics.orderToGrn.grnCreated / grnTotal) * 100)}% Done ({metrics.orderToGrn.grnCreated} of{' '}
                  {metrics.orderToGrn.grnCreated + metrics.orderToGrn.grnPending})
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-[#EBEEF2] dark:bg-slate-800 overflow-hidden flex">
                <div
                  style={{ width: `${(metrics.orderToGrn.grnCreated / grnTotal) * 100}%` }}
                  className="bg-[#096bef] h-full vendx-bar-grow"
                />
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 4. Quality Section */}
      {!isLoading && account.permissions.orderToGrn && (
        <section className="bg-white dark:bg-slate-900 border border-[#e5e9f2] dark:border-slate-800 rounded-[16px] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ClipboardCheck className="w-4 h-4 text-[#096bef] dark:text-blue-400" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#1f2b3a] dark:text-slate-100">
                Quality & Inspection
              </h3>
            </div>
            {metrics.quality.enabled && (
              <button
                type="button"
                onClick={() => onNavigateModule('otg-external-inspection', 'otg')}
                className="text-[11px] font-semibold text-[#096bef] dark:text-blue-400 inline-flex items-center gap-1 whitespace-nowrap"
              >
                <span>Open QA</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {metrics.quality.enabled ? (
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => onNavigateModule('otg-external-inspection', 'otg')}
                className="text-left p-2.5 rounded-[10px] bg-[#F6F8FB] dark:bg-slate-800/50 border border-[#e5e9f2] dark:border-slate-800 hover:border-[#b5d3fa] vendx-press"
              >
                <div className="text-[10px] text-[#8091a7] dark:text-slate-400">External QA</div>
                <div className="text-base font-bold tabular-nums text-[#1f2b3a] dark:text-slate-100 mt-0.5">
                  {metrics.quality.externalInspections}
                </div>
              </button>
              <button
                type="button"
                onClick={() => onNavigateModule('otg-pending-internal-inspection', 'otg')}
                className="text-left p-2.5 rounded-[10px] bg-[#F6F8FB] dark:bg-slate-800/50 border border-[#e5e9f2] dark:border-slate-800 hover:border-[#b5d3fa] vendx-press"
              >
                <div className="text-[10px] text-[#8091a7] dark:text-slate-400">Pending Int.</div>
                <div className="text-base font-bold tabular-nums text-[#1f2b3a] dark:text-slate-100 mt-0.5">
                  {metrics.quality.pendingInternalQa}
                </div>
              </button>
              <button
                type="button"
                onClick={() => onNavigateModule('otg-internal-joint-inspection', 'otg')}
                className="text-left p-2.5 rounded-[10px] bg-[#F6F8FB] dark:bg-slate-800/50 border border-[#e5e9f2] dark:border-slate-800 hover:border-[#b5d3fa] vendx-press"
              >
                <div className="text-[10px] text-[#8091a7] dark:text-slate-400">Joint QA</div>
                <div className="text-base font-bold tabular-nums text-[#1f2b3a] dark:text-slate-100 mt-0.5">
                  {metrics.quality.jointQa}
                </div>
              </button>

              {qaSumRaw > 0 && (
                <div className="col-span-3 pt-2 border-t border-[#e5e9f2] dark:border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between text-[10px] text-[#8091a7] dark:text-slate-400">
                    <span>Inspection Queue Mix</span>
                    <span className="tabular-nums">{qaSumRaw} total checks</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#EBEEF2] dark:bg-slate-800 overflow-hidden flex">
                    <div
                      style={{
                        width: `${(metrics.quality.externalInspections / qaTotal) * 100}%`,
                      }}
                      className="bg-[#096bef] h-full vendx-bar-grow"
                    />
                    <div
                      style={{
                        width: `${(metrics.quality.pendingInternalQa / qaTotal) * 100}%`,
                      }}
                      className="bg-[#f49e00] h-full vendx-bar-grow"
                    />
                    <div
                      style={{ width: `${(metrics.quality.jointQa / qaTotal) * 100}%` }}
                      className="bg-[#14B042] h-full vendx-bar-grow"
                    />
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="p-3 rounded-[10px] bg-[#F6F8FB] dark:bg-slate-800/40 border border-[#e5e9f2] dark:border-slate-800 text-[11px] text-[#8091a7] dark:text-slate-400">
              Quality inspection registers are not enabled for this buyer plant configuration.
            </div>
          )}
        </section>
      )}
    </div>
  );
};
