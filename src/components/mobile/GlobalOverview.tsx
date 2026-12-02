import React from 'react';
import {
  Building2,
  FileSpreadsheet,
  Gavel,
  PackageCheck,
  Truck,
} from 'lucide-react';
import { VendorAccount } from '../../types/vendx';

interface GlobalOverviewProps {
  accounts: VendorAccount[];
  isLoading: boolean;
  onQuickOpenAccount?: (account: VendorAccount) => void;
}

export const GlobalOverview: React.FC<GlobalOverviewProps> = ({
  accounts,
  isLoading,
  onQuickOpenAccount,
}) => {
  const totalAccounts = accounts.length;
  const activeAccounts = accounts.filter((a) => a.status === 'Active');

  const totalPendingRfqs = accounts.reduce(
    (sum, acc) => sum + (acc.permissions.eSourcing ? acc.activity.pendingRfqs : 0),
    0
  );
  const totalActiveAuctions = accounts.reduce(
    (sum, acc) => sum + (acc.permissions.auctions ? acc.activity.activeAuctions : 0),
    0
  );
  const totalPendingPos = accounts.reduce(
    (sum, acc) => sum + (acc.permissions.orderToGrn ? acc.activity.pendingPurchaseOrders : 0),
    0
  );
  const totalPendingAsn = accounts.reduce(
    (sum, acc) => sum + (acc.permissions.orderToGrn ? acc.activity.pendingAsn : 0),
    0
  );

  const auctionEnabledAccounts = accounts.filter(
    (a) => a.permissions.auctions && a.activity.activeAuctions > 0
  );
  const rfqAccountsCount = accounts.filter(
    (a) => a.permissions.eSourcing && a.activity.pendingRfqs > 0
  ).length;
  const otgAccountsCount = accounts.filter((a) => a.permissions.orderToGrn).length;

  const totalPendingActionsAll = Math.max(
    1,
    activeAccounts.reduce((sum, a) => sum + a.activity.pendingActions, 0)
  );

  if (isLoading) {
    return (
      <section className="space-y-2.5" aria-label="Loading global overview">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 space-y-3">
          <div className="h-4 w-40 rounded skeleton-shimmer" />
          <div className="grid grid-cols-2 gap-2">
            {[1, 2, 3, 4].map((idx) => (
              <div key={idx} className="h-14 rounded-lg skeleton-shimmer" />
            ))}
          </div>
          <div className="h-12 rounded-lg skeleton-shimmer" />
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-2.5" aria-label="Global account overview">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 space-y-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        {/* Top Row: Total Vendor Accounts + Active Auctions attribution */}
        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#1F3965] dark:bg-blue-600 text-white flex items-center justify-center shrink-0">
              <Building2 className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Total Vendor Accounts
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-xl font-bold tabular-nums text-[#0f172a] dark:text-slate-100">
                  {totalAccounts}
                </span>
                <span className="text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold tabular-nums">
                  {activeAccounts.length} Active
                </span>
              </div>
            </div>
          </div>

          {auctionEnabledAccounts.length > 0 && onQuickOpenAccount && (
            <button
              type="button"
              onClick={() => onQuickOpenAccount(auctionEnabledAccounts[0])}
              className="min-h-[36px] px-2.5 py-1.5 rounded-lg bg-[#1F3965]/8 dark:bg-blue-950/60 border border-[#1F3965]/20 dark:border-blue-800 text-left shrink-0 hover:bg-[#1F3965]/12 vendx-press"
            >
              <div className="flex items-center gap-1 text-[10px] font-bold text-[#1F3965] dark:text-blue-300">
                <Gavel className="w-3 h-3" />
                <span>Live Bidding</span>
              </div>
              <div className="text-[10px] text-slate-600 dark:text-slate-300 truncate max-w-[116px]">
                {auctionEnabledAccounts[0].buyerOrgName}
              </div>
            </button>
          )}
        </div>

        {/* Aggregated 4-Metric Grid */}
        <div className="grid grid-cols-2 gap-2 vendx-stagger">
          <div className="p-2.5 rounded-lg bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800 space-y-0.5">
            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
              <span>Pending RFQs</span>
              <FileSpreadsheet className="w-3.5 h-3.5 text-slate-400" />
            </div>
            <div className="text-lg font-bold tabular-nums text-[#0f172a] dark:text-slate-100">
              {totalPendingRfqs}
            </div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate tabular-nums">
              Across {rfqAccountsCount} active {rfqAccountsCount === 1 ? 'account' : 'accounts'}
            </div>
          </div>

          <div className="p-2.5 rounded-lg bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800 space-y-0.5">
            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
              <span>Active Auctions</span>
              <Gavel className="w-3.5 h-3.5 text-[#1F3965] dark:text-blue-400" />
            </div>
            <div className="text-lg font-bold tabular-nums text-[#1F3965] dark:text-blue-400">
              {totalActiveAuctions}
            </div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate tabular-nums">
              {auctionEnabledAccounts.length > 0
                ? `${auctionEnabledAccounts.map((a) => a.accountId).join(', ')}`
                : 'No live auctions enabled'}
            </div>
          </div>

          <div className="p-2.5 rounded-lg bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800 space-y-0.5">
            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
              <span>Pending POs</span>
              <PackageCheck className="w-3.5 h-3.5 text-slate-400" />
            </div>
            <div className="text-lg font-bold tabular-nums text-[#0f172a] dark:text-slate-100">
              {totalPendingPos}
            </div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate tabular-nums">
              Across {otgAccountsCount} OTG {otgAccountsCount === 1 ? 'account' : 'accounts'}
            </div>
          </div>

          <div className="p-2.5 rounded-lg bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800 space-y-0.5">
            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
              <span>Pending ASN</span>
              <Truck className="w-3.5 h-3.5 text-slate-400" />
            </div>
            <div className="text-lg font-bold tabular-nums text-[#0f172a] dark:text-slate-100">
              {totalPendingAsn}
            </div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
              Dispatch queue across plants
            </div>
          </div>
        </div>

        {/* Compact Account Workload Distribution Visualization */}
        {activeAccounts.length > 0 && (
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <span>Action Distribution by Account</span>
              <span className="tabular-nums">
                {activeAccounts.reduce((s, a) => s + a.activity.pendingActions, 0)} Total Actions
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden flex gap-0.5">
              {activeAccounts.map((acc, index) => {
                const share = (acc.activity.pendingActions / totalPendingActionsAll) * 100;
                const barColors = [
                  'bg-[#1F3965] dark:bg-blue-500',
                  'bg-sky-600 dark:bg-sky-400',
                  'bg-slate-400 dark:bg-slate-500',
                  'bg-emerald-600 dark:bg-emerald-500',
                ];
                return (
                  <div
                    key={acc.id}
                    style={{ width: `${Math.max(share, 4)}%` }}
                    title={`${acc.buyerOrgName} (${acc.accountId}): ${acc.activity.pendingActions} actions`}
                    className={`h-full vendx-bar-grow ${barColors[index % barColors.length]}`}
                  />
                );
              })}
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5">
              {activeAccounts.map((acc, index) => {
                const dotColors = [
                  'bg-[#1F3965] dark:bg-blue-500',
                  'bg-sky-600 dark:bg-sky-400',
                  'bg-slate-400 dark:bg-slate-500',
                  'bg-emerald-600 dark:bg-emerald-500',
                ];
                const pct = Math.round(
                  (acc.activity.pendingActions / totalPendingActionsAll) * 100
                );
                return (
                  <div
                    key={acc.id}
                    className="flex items-center gap-1.5 text-[10px] text-slate-600 dark:text-slate-300"
                  >
                    <span className={`w-2 h-2 rounded-xs ${dotColors[index % dotColors.length]}`} />
                    <span className="font-mono">{acc.accountId}</span>
                    <span className="font-semibold tabular-nums text-slate-800 dark:text-slate-100">
                      {acc.activity.pendingActions}
                    </span>
                    <span className="text-slate-400 tabular-nums">({pct}%)</span>
                  </div>
                );
              })}
            </div>
            {(() => {
              const top = [...activeAccounts].sort(
                (a, b) => b.activity.pendingActions - a.activity.pendingActions
              )[0];
              if (!top || top.activity.pendingActions === 0) return null;
              return (
                <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug">
                  Most open tasks are in{' '}
                  <strong className="text-slate-900 dark:text-slate-100">
                    {top.buyerOrgName}
                  </strong>{' '}
                  ({top.activity.pendingActions} items
                  {auctionEnabledAccounts.length > 0
                    ? `, with ${totalActiveAuctions} live ${totalActiveAuctions === 1 ? 'auction' : 'auctions'}`
                    : ''}
                  ).
                </p>
              );
            })()}
          </div>
        )}
      </div>
    </section>
  );
};
