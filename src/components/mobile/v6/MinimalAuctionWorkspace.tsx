import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  Clock,
  Gavel,
  Moon,
  RefreshCw,
  Search,
  Sun,
  X,
} from 'lucide-react';
import { useAccountContext } from '../../../context/AccountContext';
import { AuctionRecord } from '../../../types/vendx';
import { AccountFilter } from '../v3/AccountFilter';
import { V6StatusTone, V6TransactionRow } from './V6TransactionRow';

interface MinimalAuctionWorkspaceProps {
  mobileDark: boolean;
  onToggleMobileDark: () => void;
  initialTab?: 'ongoing' | 'upcoming' | 'completed';
  onOpenAuction: (auction: AuctionRecord) => void;
  onAcceptTerms?: (auctionId: string) => void;
}

type AuctionTab = 'ongoing' | 'upcoming' | 'completed';

export const MinimalAuctionWorkspace: React.FC<MinimalAuctionWorkspaceProps> = ({
  mobileDark,
  onToggleMobileDark,
  initialTab = 'ongoing',
  onOpenAuction,
  onAcceptTerms,
}) => {
  const {
    accounts,
    moduleFilters,
    setModuleFilter,
    getScopedAuctions,
    isLoading,
    isRefreshing,
    refreshAllBundles,
    acceptAuctionTerms,
  } = useAccountContext();

  const auctionFilter = moduleFilters.auctions;
  const auctions = useMemo(
    () => getScopedAuctions(auctionFilter),
    [getScopedAuctions, auctionFilter]
  );

  const [activeTab, setActiveTab] = useState<AuctionTab>(initialTab);
  const [searchQuery, setSearchQuery] = useState('');

  // Tab counts
  const counts = useMemo(() => {
    let ongoing = 0;
    let upcoming = 0;
    let completed = 0;

    auctions.forEach((a) => {
      const isCompleted = a.stageCode >= 60 || a.status === 'Closed' || a.status === 'Awarded';
      const isUpcoming = a.status === 'Scheduled' || a.stageCode < 20;

      if (isCompleted) {
        completed++;
      } else if (isUpcoming) {
        upcoming++;
      } else {
        ongoing++;
      }
    });

    return { ongoing, upcoming, completed, total: auctions.length };
  }, [auctions]);

  // Filtered list
  const filteredList = useMemo(() => {
    return auctions.filter((a) => {
      const isCompleted = a.stageCode >= 60 || a.status === 'Closed' || a.status === 'Awarded';
      const isUpcoming = a.status === 'Scheduled' || a.stageCode < 20;

      const matchesTab =
        activeTab === 'ongoing'
          ? !isCompleted && !isUpcoming
          : activeTab === 'upcoming'
          ? isUpcoming && !isCompleted
          : isCompleted;

      if (!matchesTab) return false;

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        a.auctionNumber.toLowerCase().includes(q) ||
        a.auctionName.toLowerCase().includes(q) ||
        a.categoryProduct.toLowerCase().includes(q) ||
        (a.originBuyerName && a.originBuyerName.toLowerCase().includes(q)) ||
        (a.originPlant && a.originPlant.toLowerCase().includes(q))
      );
    });
  }, [auctions, activeTab, searchQuery]);

  const formatRemainingTime = (seconds: number) => {
    if (seconds <= 0) return 'Ended';
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    if (hrs > 0) return `${hrs}h ${mins}m`;
    return `${mins}m ${secs}s`;
  };

  const handleTermsAcceptance = (auc: AuctionRecord, e: React.MouseEvent) => {
    e.stopPropagation();
    const accountId = auc.originAccountId || accounts[0]?.id || '';
    if (onAcceptTerms) {
      onAcceptTerms(auc.id);
    } else {
      acceptAuctionTerms(accountId, auc.id);
    }
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Header */}
      <header className="shrink-0 bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="font-extrabold text-[13px] tracking-tight text-[#1F3965] dark:text-blue-400">
              VENDX
            </span>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">|</span>
            <div className="min-w-0">
              <h1 className="text-sm font-bold text-slate-900 dark:text-slate-50 tracking-tight leading-none truncate">
                Auctions
              </h1>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight mt-0.5">
                {counts.total} Events Registered
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => void refreshAllBundles()}
              disabled={isRefreshing}
              aria-label="Refresh Auctions"
              className="p-1.5 rounded text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 transition-colors"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-blue-600' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onToggleMobileDark}
              aria-label="Toggle theme"
              className="p-1.5 rounded text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 transition-colors"
            >
              {mobileDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Account Selector */}
        <div>
          <AccountFilter
            value={auctionFilter}
            onChange={(accId) => setModuleFilter('auctions', accId)}
            moduleScope="auctions"
            compact
            fullWidth
          />
        </div>

        {/* Minimal Underline Tabs */}
        <div className="flex items-center border-b border-slate-200 dark:border-slate-800 -mb-3 pt-1">
          <button
            type="button"
            onClick={() => setActiveTab('ongoing')}
            className={`flex-1 py-2 text-center text-[12px] font-semibold transition-colors relative ${
              activeTab === 'ongoing'
                ? 'text-[#1F3965] dark:text-blue-400'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            Ongoing ({counts.ongoing})
            {activeTab === 'ongoing' && (
              <span className="absolute bottom-0 left-2 right-2 h-0.5 bg-[#1F3965] dark:bg-blue-400 rounded-full" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('upcoming')}
            className={`flex-1 py-2 text-center text-[12px] font-semibold transition-colors relative ${
              activeTab === 'upcoming'
                ? 'text-[#1F3965] dark:text-blue-400'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            Upcoming ({counts.upcoming})
            {activeTab === 'upcoming' && (
              <span className="absolute bottom-0 left-2 right-2 h-0.5 bg-[#1F3965] dark:bg-blue-400 rounded-full" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('completed')}
            className={`flex-1 py-2 text-center text-[12px] font-semibold transition-colors relative ${
              activeTab === 'completed'
                ? 'text-[#1F3965] dark:text-blue-400'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            Completed ({counts.completed})
            {activeTab === 'completed' && (
              <span className="absolute bottom-0 left-2 right-2 h-0.5 bg-[#1F3965] dark:bg-blue-400 rounded-full" />
            )}
          </button>
        </div>
      </header>

      {/* Search Bar */}
      <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-900/60 border-b border-slate-100 dark:border-slate-800">
        <div className="relative flex items-center">
          <Search className="w-3.5 h-3.5 absolute left-3 text-slate-400 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search auction number, title, product, buyer..."
            className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded pl-8 pr-8 py-1.5 text-[12px] text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-blue-600 dark:focus:border-blue-500 transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 p-0.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Main List Body */}
      <div className="flex-1 overflow-y-auto overscroll-contain">
        {isLoading && auctions.length === 0 ? (
          <div className="p-4 space-y-3 animate-pulse">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="p-3 bg-slate-100 dark:bg-slate-900 rounded-lg space-y-2">
                <div className="flex justify-between">
                  <div className="w-28 h-3 bg-slate-200 dark:bg-slate-800 rounded" />
                  <div className="w-20 h-3 bg-slate-200 dark:bg-slate-800 rounded" />
                </div>
                <div className="w-3/4 h-4 bg-slate-200 dark:bg-slate-800 rounded" />
                <div className="w-1/2 h-3 bg-slate-200 dark:bg-slate-800 rounded" />
              </div>
            ))}
          </div>
        ) : filteredList.length === 0 ? (
          <div className="py-16 px-6 text-center text-slate-500 dark:text-slate-400 space-y-2">
            <Gavel className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600" />
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              No {activeTab} auctions found
            </p>
            <p className="text-[11px] text-slate-400 max-w-xs mx-auto">
              {searchQuery
                ? `No auctions match "${searchQuery}" under the selected account.`
                : `There are currently no ${activeTab} auctions for this account context.`}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {filteredList.map((auc) => {
              const isLive = auc.status === 'Live';
              const isScheduled = auc.status === 'Scheduled';
              const isClosed = auc.status === 'Closed' || auc.status === 'Awarded';

              const statusTone: V6StatusTone = isLive
                ? 'danger'
                : isScheduled
                ? 'warning'
                : isClosed
                ? 'neutral'
                : 'info';

              const bestBidStr = auc.bestBid
                ? `${auc.currency} ${auc.bestBid}`
                : auc.lowestOrHighestBid
                ? `${auc.currency} ${auc.lowestOrHighestBid.toLocaleString()}`
                : undefined;

              const tcPending = auc.tcStatus !== 20;

              return (
                <V6TransactionRow
                  key={auc.id}
                  reference={auc.auctionNumber}
                  title={auc.auctionName || auc.categoryProduct}
                  subtitle={`${auc.auctionCategory} · ${auc.rfqQuantity} · ${auc.basisOfAuction}`}
                  accountName={auc.originBuyerName || 'Buyer Account'}
                  buyerName={auc.originBuyerName}
                  plantLocation={auc.originPlant}
                  accountCode={auc.originAccountCode}
                  statusText={isLive ? 'LIVE NOW' : auc.status}
                  statusTone={statusTone}
                  dateLabel={isLive ? 'Ends in' : 'Start'}
                  dateText={isLive ? formatRemainingTime(auc.timeRemainingSeconds) : auc.qbStartDate || 'Scheduled'}
                  rightMetric={bestBidStr}
                  onClick={() => onOpenAuction(auc)}
                  actionsSlot={
                    <div className="flex items-center gap-2 pt-1 w-full">
                      {isLive && (
                        <button
                          type="button"
                          onClick={() => onOpenAuction(auc)}
                          className="px-2.5 py-1 text-[11px] font-semibold bg-rose-700 hover:bg-rose-800 text-white rounded transition-colors flex items-center gap-1"
                        >
                          <Gavel className="w-3 h-3" />
                          Enter Bidding Room
                        </button>
                      )}
                      {isScheduled && tcPending && (
                        <button
                          type="button"
                          onClick={(e) => handleTermsAcceptance(auc, e)}
                          className="px-2.5 py-1 text-[11px] font-semibold bg-[#1F3965] hover:bg-[#16294a] text-white rounded transition-colors"
                        >
                          Accept T&amp;C
                        </button>
                      )}
                      {auc.currentRank !== undefined && auc.currentRank > 0 && (
                        <span className="text-[11px] font-mono text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">
                          Rank #{auc.currentRank}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => onOpenAuction(auc)}
                        className="ml-auto text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-0.5"
                      >
                        Event Details
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  }
                />
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
