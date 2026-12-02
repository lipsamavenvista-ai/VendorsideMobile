import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  ChevronDown,
  ChevronUp,
  Info,
} from 'lucide-react';
import { VendorAccount } from '../../types/vendx';

interface WorkspaceAnalyticsCardProps {
  accounts: VendorAccount[];
  activeAccountId: string | null;
  isLoading: boolean;
  onOpenWorkspace: (account: VendorAccount) => void;
}

interface CategoryDatum {
  key: 'rfq' | 'auction' | 'po' | 'asn';
  label: string;
  plainDescription: string;
  count: number;
  color: string;
  dotClass: string;
  textClass: string;
}

export const WorkspaceAnalyticsCard: React.FC<WorkspaceAnalyticsCardProps> = ({
  accounts,
  activeAccountId,
  isLoading,
  onOpenWorkspace,
}) => {
  const [expanded, setExpanded] = useState(true);
  const [selectedCategoryKey, setSelectedCategoryKey] = useState<CategoryDatum['key'] | null>(null);

  const analytics = useMemo(() => {
    let rfqCount = 0;
    let auctionCount = 0;
    let poCount = 0;
    let asnCount = 0;

    for (const acc of accounts) {
      if (acc.permissions.eSourcing) rfqCount += acc.activity.pendingRfqs;
      if (acc.permissions.auctions) auctionCount += acc.activity.activeAuctions;
      if (acc.permissions.orderToGrn) {
        poCount += acc.activity.pendingPurchaseOrders;
        asnCount += acc.activity.pendingAsn;
      }
    }

    const rawCategories: CategoryDatum[] = [
      {
        key: 'rfq',
        label: 'RFQs to Quote',
        plainDescription: 'Buyer inquiries waiting for your quotation',
        count: rfqCount,
        color: '#096bef',
        dotClass: 'bg-[#096bef]',
        textClass: 'text-[#096bef] dark:text-blue-400',
      },
      {
        key: 'auction',
        label: 'Live Auctions',
        plainDescription: 'Active bidding events open right now',
        count: auctionCount,
        color: '#ff5547',
        dotClass: 'bg-[#ff5547]',
        textClass: 'text-[#ff5547] dark:text-rose-400',
      },
      {
        key: 'po',
        label: 'POs to Review',
        plainDescription: 'Purchase orders waiting for acceptance',
        count: poCount,
        color: '#f49e00',
        dotClass: 'bg-[#f49e00]',
        textClass: 'text-[#f49e00] dark:text-amber-400',
      },
      {
        key: 'asn',
        label: 'Ready for Dispatch',
        plainDescription: 'Approved orders awaiting ASN shipment notice',
        count: asnCount,
        color: '#14B042',
        dotClass: 'bg-[#14B042]',
        textClass: 'text-[#14B042] dark:text-emerald-400',
      },
    ];

    const totalOpenItems = rfqCount + auctionCount + poCount + asnCount;

    const rankedAccounts = [...accounts]
      .filter((acc) => {
        const hasAnyPermission = Object.values(acc.permissions).some(Boolean);
        return hasAnyPermission && acc.status !== 'Suspended';
      })
      .sort((a, b) => b.activity.pendingActions - a.activity.pendingActions);

    const maxAccountActions = Math.max(
      1,
      ...rankedAccounts.map((a) => a.activity.pendingActions)
    );

    const busiestAccount = rankedAccounts[0] ?? null;
    const dominantCategory = [...rawCategories].sort((a, b) => b.count - a.count)[0] ?? null;

    return {
      categories: rawCategories,
      totalOpenItems,
      rankedAccounts,
      maxAccountActions,
      busiestAccount,
      dominantCategory,
      auctionCount,
    };
  }, [accounts]);

  if (isLoading) {
    return (
      <section
        aria-label="Loading workspace analytics"
        className="bg-white dark:bg-slate-900 border border-[#e5e9f2] dark:border-slate-800 rounded-[16px] p-4 space-y-3"
      >
        <div className="flex items-center justify-between">
          <div className="h-4 w-40 rounded skeleton-shimmer" />
          <div className="h-7 w-20 rounded-[8px] skeleton-shimmer" />
        </div>
        <div className="h-12 rounded-[10px] skeleton-shimmer" />
        <div className="grid grid-cols-[108px_1fr] gap-3 items-center">
          <div className="w-[108px] h-[108px] rounded-full skeleton-shimmer" />
          <div className="space-y-2">
            <div className="h-6 rounded skeleton-shimmer" />
            <div className="h-6 rounded skeleton-shimmer" />
            <div className="h-6 rounded skeleton-shimmer" />
          </div>
        </div>
      </section>
    );
  }

  if (accounts.length === 0) {
    return null;
  }

  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const activeSegments = analytics.categories.filter((c) => c.count > 0);
  const selectedCategory =
    analytics.categories.find((c) => c.key === selectedCategoryKey) ?? null;

  let cumulativeOffset = 0;
  const donutSegments = activeSegments.map((cat) => {
    const ratio = analytics.totalOpenItems > 0 ? cat.count / analytics.totalOpenItems : 0;
    const dashLength = Math.max(0, ratio * circumference);
    const segmentOffset = cumulativeOffset;
    cumulativeOffset += dashLength;
    return {
      ...cat,
      ratio,
      percent: Math.round(ratio * 100),
      dashLength,
      segmentOffset,
    };
  });

  const summaryInsight = (() => {
    if (analytics.totalOpenItems === 0) {
      return 'All caught up. There are no pending RFQs, auctions, purchase orders, or ASNs across your workspaces.';
    }
    const topBuyer = analytics.busiestAccount;
    const topArea = analytics.dominantCategory;
    if (topBuyer && topBuyer.activity.pendingActions > 0) {
      const auctionNote =
        analytics.auctionCount > 0
          ? ` ${analytics.auctionCount} live ${analytics.auctionCount === 1 ? 'auction is' : 'auctions are'} open right now.`
          : '';
      const areaNote =
        topArea && topArea.count > 0
          ? ` Most items are ${topArea.label.toLowerCase()} (${topArea.count}).`
          : '';
      return `Start with ${topBuyer.buyerOrgName} (${topBuyer.activity.pendingActions} items).${areaNote}${auctionNote}`;
    }
    return `You have ${analytics.totalOpenItems} open items across your permitted buyer workspaces.`;
  })();

  return (
    <section
      aria-label="Workspace visual analysis"
      className="bg-white dark:bg-slate-900 border border-[#e5e9f2] dark:border-slate-800 rounded-[16px] p-4 space-y-3"
    >
      {/* Header + Collapse Control */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-[9px] bg-[#e1edfd] dark:bg-blue-950/70 text-[#096bef] dark:text-blue-400 border border-[#b5d3fa] dark:border-blue-800 flex items-center justify-center shrink-0">
            <BarChart3 className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h2 className="text-[13px] font-bold text-[#1f2b3a] dark:text-slate-100 truncate">
              Workspace Insights
            </h2>
            <p className="text-[11px] text-[#8091a7] dark:text-slate-400 truncate">
              Easy visual summary across your accounts
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          className="min-h-[34px] px-2.5 rounded-[8px] border border-[#e5e9f2] dark:border-slate-700 bg-[#F6F8FB] dark:bg-slate-800 text-[11px] font-semibold text-[#405267] dark:text-slate-200 inline-flex items-center gap-1 shrink-0 whitespace-nowrap vendx-press"
        >
          <span>{expanded ? 'Hide Charts' : 'Show Charts'}</span>
          {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* Plain-English Takeaway */}
      <div className="p-2.5 rounded-[10px] bg-[#F6F8FB] dark:bg-slate-800/60 border border-[#e5e9f2] dark:border-slate-800 flex items-start gap-2 text-[11px] text-[#405267] dark:text-slate-300 leading-relaxed">
        <Info className="w-3.5 h-3.5 text-[#096bef] dark:text-blue-400 shrink-0 mt-0.5" />
        <span>{summaryInsight}</span>
      </div>

      {expanded && (
        <div className="space-y-4 pt-1 vendx-expand-in">
          {/* 1. Interactive SVG Donut Chart: Pending Work by Category */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[#1f2b3a] dark:text-slate-200">
                1. What Needs Your Attention
              </span>
              <span className="text-[10px] text-[#8091a7] dark:text-slate-400 tabular-nums">
                Tap a category to inspect
              </span>
            </div>

            {analytics.totalOpenItems === 0 ? (
              <div className="py-4 px-3 rounded-[10px] bg-[#F6F8FB] dark:bg-slate-800/40 text-center text-[11px] text-[#8091a7] dark:text-slate-400">
                Zero pending items across your authorized modules.
              </div>
            ) : (
              <div className="grid grid-cols-[108px_1fr] gap-3 items-center">
                {/* Donut Ring */}
                <div className="relative w-[108px] h-[108px] mx-auto flex items-center justify-center">
                  <svg
                    viewBox="0 0 104 104"
                    className="w-full h-full -rotate-90"
                    role="img"
                    aria-label={`Donut chart showing ${analytics.totalOpenItems} total open items across RFQs, auctions, purchase orders, and ASNs`}
                  >
                    <circle
                      cx="52"
                      cy="52"
                      r={radius}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="13"
                      className="text-[#EBEEF2] dark:text-slate-800"
                    />
                    {donutSegments.map((seg) => {
                      const isDimmed =
                        selectedCategoryKey !== null && selectedCategoryKey !== seg.key;
                      return (
                        <circle
                          key={seg.key}
                          cx="52"
                          cy="52"
                          r={radius}
                          fill="none"
                          stroke={seg.color}
                          strokeWidth={selectedCategoryKey === seg.key ? 15 : 13}
                          strokeDasharray={`${seg.dashLength} ${circumference}`}
                          strokeDashoffset={-seg.segmentOffset}
                          strokeLinecap="butt"
                          onClick={() =>
                            setSelectedCategoryKey((curr) =>
                              curr === seg.key ? null : seg.key
                            )
                          }
                          className="cursor-pointer transition-all duration-200"
                          style={{ opacity: isDimmed ? 0.35 : 1 }}
                        />
                      );
                    })}
                  </svg>

                  {/* Center Readout */}
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-2">
                    <span className="text-[17px] font-bold leading-none tabular-nums text-[#1f2b3a] dark:text-slate-100">
                      {selectedCategory ? selectedCategory.count : analytics.totalOpenItems}
                    </span>
                    <span className="text-[9px] font-medium text-[#8091a7] dark:text-slate-400 mt-1 leading-tight">
                      {selectedCategory
                        ? `${Math.round((selectedCategory.count / analytics.totalOpenItems) * 100)}% share`
                        : 'Open items'}
                    </span>
                  </div>
                </div>

                {/* Interactive Legend Rows */}
                <div className="space-y-1 min-w-0">
                  {analytics.categories.map((cat) => {
                    const pct =
                      analytics.totalOpenItems > 0
                        ? Math.round((cat.count / analytics.totalOpenItems) * 100)
                        : 0;
                    const isSelected = selectedCategoryKey === cat.key;
                    return (
                      <button
                        key={cat.key}
                        type="button"
                        onClick={() =>
                          setSelectedCategoryKey((curr) =>
                            curr === cat.key ? null : cat.key
                          )
                        }
                        className={`w-full px-2 py-1.5 rounded-[8px] flex items-center justify-between gap-2 text-left border transition-colors vendx-press ${
                          isSelected
                            ? 'bg-[#e1edfd]/60 dark:bg-blue-950/50 border-[#b5d3fa] dark:border-blue-800'
                            : 'bg-[#F6F8FB]/70 dark:bg-slate-800/40 border-transparent hover:border-[#e5e9f2] dark:hover:border-slate-700'
                        }`}
                      >
                        <span className="flex items-center gap-1.5 min-w-0">
                          <span className={`w-2.5 h-2.5 rounded-xs shrink-0 ${cat.dotClass}`} />
                          <span className="text-[11px] font-medium text-[#1f2b3a] dark:text-slate-200 truncate">
                            {cat.label}
                          </span>
                        </span>
                        <span className="text-[11px] tabular-nums shrink-0 flex items-center gap-1">
                          <strong className="font-bold text-[#1f2b3a] dark:text-slate-100">
                            {cat.count}
                          </strong>
                          <span className="text-[10px] text-[#8091a7] dark:text-slate-400">
                            ({pct}%)
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Plain-English Detail for Tapped Slice */}
            {selectedCategory && analytics.totalOpenItems > 0 && (
              <div className="px-2.5 py-2 rounded-[8px] bg-[#e1edfd]/50 dark:bg-blue-950/40 border border-[#b5d3fa] dark:border-blue-800/70 flex items-center justify-between gap-2 text-[11px] vendx-expand-in">
                <div className="min-w-0">
                  <span className={`font-semibold ${selectedCategory.textClass}`}>
                    {selectedCategory.label}:
                  </span>{' '}
                  <span className="text-[#405267] dark:text-slate-300">
                    {selectedCategory.plainDescription} ({selectedCategory.count} of{' '}
                    {analytics.totalOpenItems} open items).
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedCategoryKey(null)}
                  className="text-[10px] font-semibold text-[#096bef] dark:text-blue-400 shrink-0"
                >
                  All
                </button>
              </div>
            )}
          </div>

          {/* 2. Stacked Bar Comparison: Workload by Buyer Account */}
          {analytics.rankedAccounts.length > 0 && (
            <div className="pt-3 border-t border-[#e5e9f2] dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-[#1f2b3a] dark:text-slate-200">
                  2. Work by Buyer Account
                </span>
                <span className="text-[10px] text-[#8091a7] dark:text-slate-400">
                  Tap a bar to open
                </span>
              </div>

              <div className="space-y-1.5">
                {analytics.rankedAccounts.map((acc) => {
                  const totalForAcc = acc.activity.pendingActions;
                  const rfqPart = acc.permissions.eSourcing ? acc.activity.pendingRfqs : 0;
                  const aucPart = acc.permissions.auctions ? acc.activity.activeAuctions : 0;
                  const poPart = acc.permissions.orderToGrn
                    ? acc.activity.pendingPurchaseOrders
                    : 0;
                  const asnPart = acc.permissions.orderToGrn ? acc.activity.pendingAsn : 0;
                  const partSum = Math.max(1, rfqPart + aucPart + poPart + asnPart);
                  const barWidthPct =
                    totalForAcc > 0
                      ? Math.max(8, Math.round((totalForAcc / analytics.maxAccountActions) * 100))
                      : 0;
                  const sharePct =
                    analytics.totalOpenItems > 0
                      ? Math.round((totalForAcc / analytics.totalOpenItems) * 100)
                      : 0;
                  const isCurrent = acc.id === activeAccountId;

                  return (
                    <button
                      key={acc.id}
                      type="button"
                      onClick={() => onOpenWorkspace(acc)}
                      className={`w-full p-2.5 rounded-[10px] border text-left space-y-1.5 transition-colors vendx-press ${
                        isCurrent
                          ? 'bg-[#e1edfd]/45 dark:bg-blue-950/30 border-[#b5d3fa] dark:border-blue-800'
                          : 'bg-[#F6F8FB] dark:bg-slate-800/40 border-[#e5e9f2] dark:border-slate-800 hover:border-[#b5d3fa]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-[11px] font-semibold text-[#1f2b3a] dark:text-slate-100 truncate">
                            {acc.buyerOrgName}
                          </div>
                          <div className="text-[10px] text-[#8091a7] dark:text-slate-400 truncate">
                            {acc.plantLocation} · {acc.accountId}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-[11px] font-bold tabular-nums text-[#1f2b3a] dark:text-slate-100">
                            {totalForAcc}
                          </span>
                          <span className="text-[10px] tabular-nums text-[#8091a7] dark:text-slate-400">
                            ({sharePct}%)
                          </span>
                          <ArrowRight className="w-3 h-3 text-[#096bef] dark:text-blue-400" />
                        </div>
                      </div>

                      {/* Proportional Stacked Bar */}
                      <div className="h-2 w-full rounded-full bg-white dark:bg-slate-900 border border-[#e5e9f2] dark:border-slate-700 overflow-hidden">
                        {barWidthPct > 0 && (
                          <div
                            style={{ width: `${barWidthPct}%` }}
                            className="h-full flex vendx-bar-grow"
                          >
                            {rfqPart > 0 && (
                              <div
                                style={{ width: `${(rfqPart / partSum) * 100}%` }}
                                className="h-full bg-[#096bef]"
                              />
                            )}
                            {aucPart > 0 && (
                              <div
                                style={{ width: `${(aucPart / partSum) * 100}%` }}
                                className="h-full bg-[#ff5547]"
                              />
                            )}
                            {poPart > 0 && (
                              <div
                                style={{ width: `${(poPart / partSum) * 100}%` }}
                                className="h-full bg-[#f49e00]"
                              />
                            )}
                            {asnPart > 0 && (
                              <div
                                style={{ width: `${(asnPart / partSum) * 100}%` }}
                                className="h-full bg-[#14B042]"
                              />
                            )}
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
