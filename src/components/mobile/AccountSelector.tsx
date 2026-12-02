import React, { useMemo, useState } from 'react';
import { AlertTriangle, Building2, Gavel, RefreshCw, Search, X } from 'lucide-react';
import { VendorAccount } from '../../types/vendx';
import { AccountSummaryCard } from './AccountSummaryCard';

interface AccountSelectorProps {
  accounts: VendorAccount[];
  activeAccountId: string | null;
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
  onSelectAccount: (account: VendorAccount) => void;
}

type AccountFilterTab = 'all' | 'auctions' | 'active';

export const AccountSelector: React.FC<AccountSelectorProps> = ({
  accounts,
  activeAccountId,
  isLoading,
  error,
  onRetry,
  onSelectAccount,
}) => {
  const [query, setQuery] = useState('');
  const [filterTab, setFilterTab] = useState<AccountFilterTab>('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return accounts.filter((acc) => {
      const matchesText =
        !q ||
        acc.buyerOrgName.toLowerCase().includes(q) ||
        acc.vendorCompanyName.toLowerCase().includes(q) ||
        acc.plantLocation.toLowerCase().includes(q) ||
        acc.accountId.toLowerCase().includes(q);
      const matchesTab =
        filterTab === 'all'
          ? true
          : filterTab === 'auctions'
            ? acc.permissions.auctions
            : acc.status === 'Active';
      return matchesText && matchesTab;
    });
  }, [accounts, query, filterTab]);

  return (
    <section className="space-y-2.5" aria-label="My Accounts">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-[#0f172a] dark:text-slate-100">My Accounts</h2>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Tap any account to open its dedicated operational dashboard
          </p>
        </div>
        <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
          {filtered.length} of {accounts.length}
        </span>
      </div>

      {/* Compact Filter Controls */}
      <div className="space-y-2">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by buyer, plant, or account ID..."
            aria-label="Filter linked accounts"
            className="w-full h-10 pl-8 pr-8 rounded-lg text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[#0f172a] dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#1F3965] dark:focus:border-blue-500"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear filter"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center text-slate-400"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {(
            [
              { id: 'all', label: 'All Accounts' },
              { id: 'auctions', label: 'Auction Enabled', icon: Gavel },
              { id: 'active', label: 'Active Only' },
            ] as const
          ).map((tab) => {
            const active = filterTab === tab.id;
            const Icon = 'icon' in tab ? tab.icon : undefined;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterTab(tab.id)}
                className={`min-h-[32px] px-2.5 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 vendx-press ${
                  active
                    ? 'bg-[#1F3965] text-white border-[#1F3965] dark:bg-blue-600 dark:border-blue-500'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {Icon && <Icon className="w-3 h-3" />}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Loading Skeletons */}
      {isLoading && (
        <div className="space-y-2.5">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 space-y-2.5"
            >
              <div className="flex gap-2.5">
                <div className="w-9 h-9 rounded-lg skeleton-shimmer shrink-0" />
                <div className="flex-1 space-y-1.5">
                  <div className="h-3.5 w-2/3 rounded skeleton-shimmer" />
                  <div className="h-3 w-1/2 rounded skeleton-shimmer" />
                </div>
              </div>
              <div className="h-8 rounded-lg skeleton-shimmer" />
            </div>
          ))}
        </div>
      )}

      {/* Error State */}
      {!isLoading && error && (
        <div className="bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-900/60 rounded-xl p-4 text-center space-y-2.5">
          <AlertTriangle className="w-5 h-5 text-rose-600 mx-auto" />
          <div className="text-xs font-bold text-[#0f172a] dark:text-slate-100">
            Could not load associated accounts
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="min-h-[38px] px-4 rounded-lg bg-[#1F3965] text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* Empty State */}
      {!isLoading && !error && filtered.length === 0 && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 text-center space-y-2">
          <Building2 className="w-5 h-5 text-slate-400 mx-auto" />
          <div className="text-xs font-bold text-[#0f172a] dark:text-slate-100">
            {accounts.length === 0
              ? 'No vendor accounts associated'
              : 'No matching accounts found'}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {accounts.length === 0
              ? 'Your login has not been mapped to any buyer plant accounts yet.'
              : 'Adjust your search query or filter tab to inspect other linked accounts.'}
          </p>
          {accounts.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setFilterTab('all');
              }}
              className="min-h-[36px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold"
            >
              Show All Accounts
            </button>
          )}
        </div>
      )}

      {/* Vertical List of Account Summary Cards */}
      {!isLoading && !error && filtered.length > 0 && (
        <div className="space-y-2.5 vendx-stagger">
          {filtered.map((acc) => (
            <AccountSummaryCard
              key={acc.id}
              account={acc}
              isSelected={acc.id === activeAccountId}
              onSelect={onSelectAccount}
            />
          ))}
        </div>
      )}
    </section>
  );
};
