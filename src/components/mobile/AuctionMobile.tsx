import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  BellOff,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  Download,
  FileText,
  Gavel,
  History,
  MessageSquare,
  RefreshCw,
  Send,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { RfqDateRangeCalendar } from './RfqDateRangeCalendar';
import {
  AuctionFilters,
  AuctionRecord,
  AuctionTab,
  DatasetMode,
  MobilePlatform,
} from '../../types/vendx';

interface AuctionMobileProps {
  platform: MobilePlatform;
  datasetMode: DatasetMode;
  auctions: AuctionRecord[];
  selectedAuction: AuctionRecord | null;
  isSyncingAuctions?: boolean;
  onSyncAuctions?: (dateRange?: string) => void;
  onSelectAuction: (auction: AuctionRecord | null) => void;
  onAcceptTerms: (auctionId: string) => Promise<void> | void;
  onToggleMute: (auctionId: string, mute: boolean) => Promise<void> | void;
  onSubmitBid: (
    auctionId: string,
    payload: {
      mode: 'lot' | 'itemize' | 'dutch' | 'knockout';
      amount: number;
      itemRates?: Record<string, number>;
    }
  ) => Promise<void> | void;
  onSendChatMessage: (
    auctionId: string,
    chatType: 10 | 20,
    message: string
  ) => Promise<void> | void;
  onNotify: (msg: string) => void;
  onSwitchToPreview: () => void;
}

const DEFAULT_AUCTION_FILTERS: AuctionFilters = {
  auctionNumber: '',
  auctionName: '',
  status: 'All',
  stageCode: 'All',
  categoryProduct: '',
  inquiryRfqNumber: '',
  r2aAuction: 'All',
  auctionCategory: 'All',
  basisOfAuction: 'All',
  dateRange: '30/11/2025 - 30/11/2026',
};

function formatCountdown(seconds: number): string {
  if (seconds <= 0) return 'Ended';
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  return `${String(hrs).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
}

function formatMoney(amount: number | null | undefined, currency = 'INR'): string {
  if (amount === null || amount === undefined || !Number.isFinite(amount)) return '—';
  return `${currency} ${amount.toLocaleString('en-IN', {
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

function extractDmy(raw?: string): string | null {
  if (!raw) return null;
  const m = raw.match(/(\d{2}\/\d{2}\/\d{4})/);
  return m ? m[1] : null;
}

function parseDmyNumber(dmy: string): number {
  const parts = dmy.split('/');
  if (parts.length !== 3) return 0;
  return Number(`${parts[2]}${parts[1]}${parts[0]}`) || 0;
}

export const AuctionMobile: React.FC<AuctionMobileProps> = ({
  platform,
  datasetMode,
  auctions,
  selectedAuction,
  isSyncingAuctions = false,
  onSyncAuctions,
  onSelectAuction,
  onAcceptTerms,
  onToggleMute,
  onSubmitBid,
  onSendChatMessage,
  onNotify,
  onSwitchToPreview,
}) => {
  const [activeTab, setActiveTab] = useState<AuctionTab>('ongoing');
  const [roomTab, setRoomTab] = useState<'overview' | 'history' | 'items' | 'chat'>('overview');
  const [filters, setFilters] = useState<AuctionFilters>(DEFAULT_AUCTION_FILTERS);
  const [draftFilters, setDraftFilters] = useState<AuctionFilters>(DEFAULT_AUCTION_FILTERS);
  const [showFilterSheet, setShowFilterSheet] = useState(false);
  const [showDateSheet, setShowDateSheet] = useState(false);
  const [tick, setTick] = useState(0);
  const [bidAmount, setBidAmount] = useState('');
  const [itemRateDrafts, setItemRateDrafts] = useState<Record<string, string>>({});
  const [bidError, setBidError] = useState<string | null>(null);
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [chatType, setChatType] = useState<10 | 20>(20);
  const [chatInput, setChatInput] = useState('');
  const [expandedAuctionIds, setExpandedAuctionIds] = useState<Record<string, boolean>>({});

  // Pull-to-refresh gesture & visual feedback state
  const PULL_THRESHOLD = 56;
  const MAX_PULL = 88;
  const listScrollRef = useRef<HTMLDivElement | null>(null);
  const pullStartYRef = useRef<number>(0);
  const isTrackingPullRef = useRef<boolean>(false);
  const pullDistanceRef = useRef<number>(0);
  const suppressNextClickRef = useRef<boolean>(false);
  const updatedResetTimerRef = useRef<number | null>(null);
  const [pullDistance, setPullDistance] = useState<number>(0);
  const [isDraggingPull, setIsDraggingPull] = useState<boolean>(false);
  const [refreshPhase, setRefreshPhase] = useState<'idle' | 'syncing' | 'updated'>('idle');
  const [lastUpdatedLabel, setLastUpdatedLabel] = useState<string | null>(null);
  const [contentPulse, setContentPulse] = useState<boolean>(false);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    return () => {
      if (updatedResetTimerRef.current !== null) {
        window.clearTimeout(updatedResetTimerRef.current);
      }
    };
  }, []);

  const handleRefresh = async () => {
    if (refreshing || isSyncingAuctions || refreshPhase === 'syncing') return;

    if (updatedResetTimerRef.current !== null) {
      window.clearTimeout(updatedResetTimerRef.current);
      updatedResetTimerRef.current = null;
    }

    setRefreshing(true);
    setRefreshPhase('syncing');
    const startedAt = Date.now();

    try {
      if (onSyncAuctions) {
        await onSyncAuctions(filters.dateRange);
      } else {
        onNotify('Auctions synced');
      }
    } finally {
      const elapsed = Date.now() - startedAt;
      const minSpinMs = 450;
      if (elapsed < minSpinMs) {
        await new Promise((resolve) => window.setTimeout(resolve, minSpinMs - elapsed));
      }

      const now = new Date();
      const timeLabel = now.toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
      setRefreshing(false);
      setRefreshPhase('updated');
      setLastUpdatedLabel(`Updated ${timeLabel}`);
      setContentPulse(true);

      updatedResetTimerRef.current = window.setTimeout(() => {
        setRefreshPhase('idle');
        setContentPulse(false);
      }, 1400);
    }
  };

  const updatePull = (nextDistance: number) => {
    pullDistanceRef.current = nextDistance;
    setPullDistance(nextDistance);
  };

  const finishPull = () => {
    if (!isTrackingPullRef.current) return;
    isTrackingPullRef.current = false;
    setIsDraggingPull(false);
    const shouldRefresh = pullDistanceRef.current >= PULL_THRESHOLD;
    updatePull(0);
    if (shouldRefresh) {
      void handleRefresh();
    }
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (refreshPhase === 'syncing' || isSyncingAuctions || e.touches.length !== 1) return;
    const scrollTop = listScrollRef.current?.scrollTop ?? 0;
    if (scrollTop > 0) return;
    pullStartYRef.current = e.touches[0].clientY;
    isTrackingPullRef.current = true;
    setIsDraggingPull(true);
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!isTrackingPullRef.current || e.touches.length !== 1) return;
    const scrollTop = listScrollRef.current?.scrollTop ?? 0;
    if (scrollTop > 0) {
      isTrackingPullRef.current = false;
      setIsDraggingPull(false);
      updatePull(0);
      return;
    }
    const delta = e.touches[0].clientY - pullStartYRef.current;
    if (delta > 0) {
      if (delta > 8) {
        suppressNextClickRef.current = true;
      }
      const damped = Math.min(MAX_PULL, Math.round(delta * 0.48));
      updatePull(damped);
    } else {
      updatePull(0);
    }
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0 || refreshPhase === 'syncing' || isSyncingAuctions) return;
    const scrollTop = listScrollRef.current?.scrollTop ?? 0;
    if (scrollTop > 0) return;

    pullStartYRef.current = e.clientY;
    isTrackingPullRef.current = true;
    setIsDraggingPull(true);

    const onWindowMouseMove = (moveEvt: MouseEvent) => {
      if (!isTrackingPullRef.current) return;
      const delta = moveEvt.clientY - pullStartYRef.current;
      if (delta > 0) {
        if (delta > 8) {
          suppressNextClickRef.current = true;
        }
        const damped = Math.min(MAX_PULL, Math.round(delta * 0.48));
        updatePull(damped);
      } else {
        updatePull(0);
      }
    };

    const onWindowMouseUp = () => {
      window.removeEventListener('mousemove', onWindowMouseMove);
      window.removeEventListener('mouseup', onWindowMouseUp);
      finishPull();
      if (suppressNextClickRef.current) {
        window.setTimeout(() => {
          suppressNextClickRef.current = false;
        }, 0);
      }
    };

    window.addEventListener('mousemove', onWindowMouseMove);
    window.addEventListener('mouseup', onWindowMouseUp);
  };

  useEffect(() => {
    const timer = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    setRoomTab('overview');
    setBidAmount('');
    setBidError(null);
    setShowTermsModal(false);
    if (selectedAuction?.items) {
      const next: Record<string, string> = {};
      selectedAuction.items.forEach((it) => {
        next[it.mappingId] = String(it.myRate ?? it.currentBestRate ?? '');
      });
      setItemRateDrafts(next);
    } else {
      setItemRateDrafts({});
    }
  }, [selectedAuction?.id]);

  const activeFilterCount = useMemo(() => {
    let c = 0;
    if (filters.auctionNumber) c++;
    if (filters.auctionName) c++;
    if (filters.status !== 'All') c++;
    if (filters.stageCode !== 'All') c++;
    if (filters.categoryProduct) c++;
    if (filters.inquiryRfqNumber) c++;
    if (filters.r2aAuction !== 'All') c++;
    if (filters.auctionCategory !== 'All') c++;
    if (filters.basisOfAuction !== 'All') c++;
    if (filters.dateRange !== DEFAULT_AUCTION_FILTERS.dateRange) c++;
    return c;
  }, [filters]);

  const filteredAuctions = useMemo(() => {
    const base = datasetMode === 'captured' ? [] : auctions;
    return base.filter((a) => {
      const isCompleted = a.stageCode >= 60 || a.status === 'Closed' || a.status === 'Awarded';
      if (activeTab === 'ongoing' && isCompleted) return false;
      if (activeTab === 'completed' && !isCompleted) return false;
      if (
        filters.auctionNumber &&
        !a.auctionNumber.toLowerCase().includes(filters.auctionNumber.toLowerCase())
      )
        return false;
      if (
        filters.auctionName &&
        !a.auctionName.toLowerCase().includes(filters.auctionName.toLowerCase())
      )
        return false;
      if (filters.status !== 'All' && a.status !== filters.status) return false;
      if (filters.stageCode !== 'All' && String(a.stageCode) !== filters.stageCode) return false;
      if (
        filters.categoryProduct &&
        !a.categoryProduct.toLowerCase().includes(filters.categoryProduct.toLowerCase())
      )
        return false;
      if (
        filters.inquiryRfqNumber &&
        !a.inquiryRfqNumber.toLowerCase().includes(filters.inquiryRfqNumber.toLowerCase())
      )
        return false;
      if (filters.r2aAuction !== 'All' && a.r2aAuction !== filters.r2aAuction) return false;
      if (filters.auctionCategory !== 'All' && a.auctionCategory !== filters.auctionCategory)
        return false;
      if (filters.basisOfAuction !== 'All' && a.basisOfAuction !== filters.basisOfAuction)
        return false;
      if (filters.dateRange && filters.dateRange !== 'DD/MM/YYYY - DD/MM/YYYY') {
        const parts = filters.dateRange.split(' - ');
        if (parts.length === 2) {
          const startNum = parseDmyNumber(parts[0].trim());
          const endNum = parseDmyNumber(parts[1].trim());
          const aucDmy =
            extractDmy(a.auctionStartDate) ??
            extractDmy(a.qbStartDate) ??
            extractDmy(a.bidHistory?.[0]?.submittedAt);
          if (startNum > 0 && endNum > 0 && aucDmy) {
            const aucNum = parseDmyNumber(aucDmy);
            const minNum = Math.min(startNum, endNum);
            const maxNum = Math.max(startNum, endNum);
            if (aucNum < minNum || aucNum > maxNum) return false;
          }
        }
      }
      return true;
    });
  }, [datasetMode, auctions, activeTab, filters]);

  if (selectedAuction) {
    const remaining = Math.max(0, selectedAuction.timeRemainingSeconds - tick);
    const isBiddingStage = selectedAuction.stageCode === 30 || selectedAuction.stageCode === 50;
    const isForward = selectedAuction.auctionTypeCode === 10;
    const isDutch = selectedAuction.categoryCode === 30;
    const isKnockOut = selectedAuction.categoryCode === 40;
    const isItemize = selectedAuction.productTypeCode === 30;
    const isPractice = selectedAuction.practiceCode === 10;
    const termsPending = selectedAuction.tcStatus === 10;
    const disqualified = selectedAuction.vendorStatus === 20;

    const itemizeTotal = (selectedAuction.items ?? []).reduce((sum, item) => {
      const rate = Number(itemRateDrafts[item.mappingId] ?? 0);
      return sum + (Number.isFinite(rate) ? rate * item.qty : 0);
    }, 0);

    const handleQuickStep = () => {
      const ref = selectedAuction.lowestOrHighestBid ?? selectedAuction.myLastBid;
      const step = selectedAuction.minStep ?? 1;
      if (ref === null || ref === undefined) return;
      const nextVal = isForward ? ref + step : Math.max(0.01, ref - step);
      setBidAmount(String(Number(nextVal.toFixed(2))));
      setBidError(null);
    };

    const handlePlaceBid = async () => {
      if (isDutch) {
        const dutchPrice = selectedAuction.dutchOngoingPrice ?? selectedAuction.lowestOrHighestBid ?? 0;
        await onSubmitBid(selectedAuction.id, { mode: 'dutch', amount: dutchPrice });
        return;
      }
      if (isKnockOut) {
        const koPrice = selectedAuction.koOngoingPrice ?? selectedAuction.lowestOrHighestBid ?? 0;
        await onSubmitBid(selectedAuction.id, { mode: 'knockout', amount: koPrice });
        return;
      }
      if (isItemize && selectedAuction.items && selectedAuction.items.length > 0) {
        const parsedRates: Record<string, number> = {};
        for (const item of selectedAuction.items) {
          const val = Number(itemRateDrafts[item.mappingId]);
          if (!Number.isFinite(val) || val <= 0) {
            setBidError(`Enter a valid rate for ${item.itemName}.`);
            return;
          }
          parsedRates[item.mappingId] = val;
        }
        setBidError(null);
        await onSubmitBid(selectedAuction.id, {
          mode: 'itemize',
          amount: itemizeTotal,
          itemRates: parsedRates,
        });
        return;
      }

      const amt = Number(bidAmount);
      if (!Number.isFinite(amt) || amt <= 0) {
        setBidError('Enter a valid bid amount greater than zero.');
        return;
      }
      const best = selectedAuction.lowestOrHighestBid;
      if (best !== null && best !== undefined && selectedAuction.stageCode === 50) {
        if (!isForward && amt >= best) {
          setBidError(`Reverse bid must be lower than current L1 (${formatMoney(best, selectedAuction.currency)}).`);
          return;
        }
        if (isForward && amt <= best) {
          setBidError(`Forward bid must exceed current H1 (${formatMoney(best, selectedAuction.currency)}).`);
          return;
        }
      }
      setBidError(null);
      await onSubmitBid(selectedAuction.id, { mode: 'lot', amount: amt });
      setBidAmount('');
    };

    return (
      <div className="relative flex-1 flex flex-col min-h-0">
        {/* Room Segmented Sub-Tabs */}
        <div className="shrink-0 px-4 pt-2.5 pb-2 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 grid grid-cols-4 gap-1 text-[11px]">
          {(
            [
              { id: 'overview', label: 'Bid Room' },
              { id: 'history', label: `History (${selectedAuction.bidHistory?.length ?? 0})` },
              { id: 'items', label: `Specs (${selectedAuction.specs?.length ?? 0})` },
              { id: 'chat', label: `Chat (${selectedAuction.chatMessages?.length ?? 0})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setRoomTab(t.id)}
              className={`min-h-[36px] rounded-xl font-semibold transition-colors ${
                roomTab === t.id
                  ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                  : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto px-4 pt-3.5 pb-28 space-y-3.5 thin-scrollbar">
          {/* Header KPI Card */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {selectedAuction.auctionNumber} · {selectedAuction.auctionCategory} ·{' '}
                  {isForward ? 'Forward (H1)' : 'Reverse (L1)'}
                  {isPractice ? ' · Practice' : ''}
                </div>
                <h2 className="text-base font-bold mt-0.5 leading-snug">
                  {selectedAuction.auctionName}
                </h2>
              </div>
              <button
                type="button"
                onClick={() =>
                  onToggleMute(selectedAuction.id, !selectedAuction.muteNotifications)
                }
                aria-label={
                  selectedAuction.muteNotifications
                    ? 'Unmute auction notifications'
                    : 'Mute auction notifications'
                }
                className="min-w-[40px] min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 shrink-0"
              >
                {selectedAuction.muteNotifications ? (
                  <BellOff className="w-4 h-4 text-slate-400" />
                ) : (
                  <Bell className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                )}
              </button>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 flex items-center justify-between gap-2">
              <div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {selectedAuction.stageLabel}
                </div>
                <div className="text-xs font-semibold text-blue-700 dark:text-blue-400 mt-0.5">
                  {selectedAuction.basisOfAuction} · {selectedAuction.rfqQuantity}
                </div>
              </div>
              <div className="text-right">
                <div className="text-[10px] text-slate-400">Server-Synced Clock</div>
                <span className="text-sm font-bold font-mono tabular-nums">
                  {isBiddingStage ? formatCountdown(remaining) : selectedAuction.stageLabel}
                </span>
              </div>
            </div>

            {/* 3-Metric Summary */}
            <div className="grid grid-cols-3 gap-2 pt-1 border-t border-slate-100 dark:border-slate-800 text-xs">
              <div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">My Rank</div>
                <div className="text-sm font-bold tabular-nums mt-0.5">
                  {selectedAuction.currentRank ? `#${selectedAuction.currentRank}` : '—'}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {isForward ? 'Current H1' : 'Current L1'}
                </div>
                <div className="text-sm font-bold tabular-nums mt-0.5 truncate">
                  {selectedAuction.lowestOrHighestBid !== undefined
                    ? formatMoney(selectedAuction.lowestOrHighestBid, selectedAuction.currency)
                    : selectedAuction.bestBid ?? 'Hidden'}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">My Last Bid</div>
                <div className="text-sm font-bold tabular-nums mt-0.5 truncate">
                  {formatMoney(selectedAuction.myLastBid, selectedAuction.currency)}
                </div>
              </div>
            </div>
          </div>

          {roomTab === 'overview' && (
            <>
              {/* Disqualified Blocking State */}
              {disqualified && (
                <div className="bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-2xl p-4 flex items-start gap-2.5 text-xs text-red-700 dark:text-red-300">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold">Bid Submission Blocked</div>
                    <p className="mt-0.5">
                      {selectedAuction.disqualifiedMessage ??
                        'Sorry, You have been disqualified for bid submission for this Auction!'}
                    </p>
                  </div>
                </div>
              )}

              {/* T&C Required Blocking Gate */}
              {!disqualified && isBiddingStage && termsPending && (
                <div className="bg-amber-50/90 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800 rounded-2xl p-4 space-y-3">
                  <div className="flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
                    <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-amber-700 dark:text-amber-400" />
                    <div>
                      <div className="font-bold">Terms & Conditions Acceptance Required</div>
                      <p className="mt-0.5 text-amber-800 dark:text-amber-300">
                        Accept auction terms (tc_status = 20) before placing your{' '}
                        {selectedAuction.stageCode === 30 ? 'Qualifying Bid' : 'live bid'}.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowTermsModal(true)}
                    className="w-full min-h-[46px] rounded-xl bg-blue-700 text-white text-xs font-semibold"
                  >
                    Review & Accept T&C
                  </button>
                </div>
              )}

              {/* Active Bid Form (when T&C Accepted & Stage is 30 or 50) */}
              {!disqualified && !termsPending && isBiddingStage && (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-900 dark:text-slate-100">
                      {isDutch
                        ? 'Dutch Ongoing Offer'
                        : isKnockOut
                        ? 'Knock Out Interval Offer'
                        : selectedAuction.stageCode === 30
                        ? 'Qualifying Bid (QB)'
                        : 'Live Auction Bid'}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      {selectedAuction.stageCode === 30 ? 'Stage 30' : 'Stage 50'}
                    </span>
                  </div>

                  {isDutch ? (
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 space-y-1">
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        Current Dutch Price (Accept closes lot immediately)
                      </div>
                      <div className="text-lg font-bold tabular-nums">
                        {formatMoney(
                          selectedAuction.dutchOngoingPrice ?? selectedAuction.lowestOrHighestBid,
                          selectedAuction.currency
                        )}
                      </div>
                    </div>
                  ) : isKnockOut ? (
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 space-y-1">
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        Current Knock Out Bid Amount
                      </div>
                      <div className="text-lg font-bold tabular-nums">
                        {formatMoney(
                          selectedAuction.koOngoingPrice ?? selectedAuction.lowestOrHighestBid,
                          selectedAuction.currency
                        )}
                      </div>
                    </div>
                  ) : isItemize && selectedAuction.items && selectedAuction.items.length > 0 ? (
                    <div className="space-y-2.5">
                      {selectedAuction.items.map((item) => (
                        <div
                          key={item.mappingId}
                          className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70 space-y-2 text-xs"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="font-semibold truncate">{item.itemName}</div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                                {item.qty} {item.uom} · Best{' '}
                                {formatMoney(item.currentBestRate, selectedAuction.currency)}
                              </div>
                            </div>
                            <span className="text-[11px] font-bold text-blue-700 dark:text-blue-400 shrink-0 tabular-nums">
                              {item.myRank ? `Rank #${item.myRank}` : 'Unranked'}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <input
                              type="number"
                              value={itemRateDrafts[item.mappingId] ?? ''}
                              onChange={(e) =>
                                setItemRateDrafts((prev) => ({
                                  ...prev,
                                  [item.mappingId]: e.target.value,
                                }))
                              }
                              placeholder={`Unit rate (${selectedAuction.currency})`}
                              className="flex-1 h-10 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs tabular-nums"
                            />
                            <span className="text-[11px] text-slate-500 dark:text-slate-400 shrink-0 tabular-nums">
                              /{item.uom}
                            </span>
                          </div>
                        </div>
                      ))}
                      <div className="flex items-center justify-between text-xs pt-1 px-1 tabular-nums">
                        <span className="text-slate-500 dark:text-slate-400">Landed Lot Total</span>
                        <span className="text-sm font-bold">
                          {formatMoney(itemizeTotal, selectedAuction.currency)}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <label className="font-semibold">
                          Enter {selectedAuction.stageCode === 30 ? 'Qualifying' : 'Unit'} Bid (
                          {selectedAuction.currency})
                        </label>
                        {selectedAuction.lowestOrHighestBid !== undefined &&
                          selectedAuction.lowestOrHighestBid !== null && (
                            <button
                              type="button"
                              onClick={handleQuickStep}
                              className="text-xs font-semibold text-blue-700 dark:text-blue-400"
                            >
                              Quick Bid ({isForward ? '+' : '-'}
                              {selectedAuction.minStep ?? 1})
                            </button>
                          )}
                      </div>
                      <input
                        type="number"
                        value={bidAmount}
                        onChange={(e) => {
                          setBidAmount(e.target.value);
                          setBidError(null);
                        }}
                        placeholder={
                          isForward ? 'Must be higher than H1' : 'Must be lower than L1'
                        }
                        className="w-full h-11 px-3 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 tabular-nums"
                      />
                    </div>
                  )}

                  {bidError && (
                    <div className="p-2.5 rounded-xl bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 text-xs font-medium">
                      {bidError}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={handlePlaceBid}
                    className="w-full min-h-[48px] rounded-xl bg-blue-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    {isDutch
                      ? 'Accept Dutch Price'
                      : isKnockOut
                      ? 'Accept Knock Out Bid'
                      : selectedAuction.stageCode === 30
                      ? 'Submit Qualifying Bid'
                      : 'Submit Bid'}
                  </button>
                </div>
              )}

              {/* Pending Sequential Auction Lots */}
              {selectedAuction.pendingSequences && selectedAuction.pendingSequences.length > 0 && (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-2.5">
                  <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Sequential Auction Schedule
                  </div>
                  <div className="space-y-2">
                    {selectedAuction.pendingSequences.map((seq) => (
                      <div
                        key={seq.sequenceNo}
                        className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold truncate">
                            Seq {seq.sequenceNo} · {seq.itemName}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                            {seq.qtyDisplay} · {seq.windowText}
                          </div>
                        </div>
                        <span
                          className={`text-[11px] font-semibold shrink-0 ${
                            seq.stage === 20
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : seq.stage === 30
                              ? 'text-slate-400'
                              : 'text-amber-700 dark:text-amber-400'
                          }`}
                        >
                          {seq.stage === 20 ? 'Ongoing' : seq.stage === 30 ? 'Done' : 'Pending'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Metadata & Windows */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <div className="text-slate-500 dark:text-slate-400">Inquiry RFQ</div>
                  <div className="font-semibold tabular-nums mt-0.5">
                    {selectedAuction.inquiryRfqNumber}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 dark:text-slate-400">R2A Auction</div>
                  <div className="font-medium mt-0.5">{selectedAuction.r2aAuction}</div>
                </div>
                {selectedAuction.auctionStartDate && (
                  <div className="col-span-2">
                    <div className="text-slate-500 dark:text-slate-400">Auction Window</div>
                    <div className="font-medium tabular-nums mt-0.5">
                      {selectedAuction.auctionStartDate} — {selectedAuction.auctionEndDate}
                    </div>
                  </div>
                )}
              </div>
            </>
          )}

          {roomTab === 'history' && (
            <div className="space-y-2.5">
              {(selectedAuction.bidHistory ?? []).length === 0 ? (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 text-center space-y-2">
                  <History className="w-6 h-6 text-slate-400 mx-auto" />
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    No bids placed by your account yet.
                  </div>
                </div>
              ) : (
                selectedAuction.bidHistory!.map((bh) => (
                  <div
                    key={bh.id}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 space-y-1 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold tabular-nums">
                        {formatMoney(bh.amount, bh.currency)}
                      </span>
                      <span className="text-[11px] font-semibold text-blue-700 dark:text-blue-400">
                        {bh.rankAfterBid ? `Rank #${bh.rankAfterBid}` : bh.status}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                      <span>
                        {bh.bidType} · {bh.bidCategory}
                      </span>
                      <span>{bh.submittedAt}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {roomTab === 'items' && (
            <div className="space-y-3">
              {selectedAuction.items && selectedAuction.items.length > 0 && (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-2.5">
                  <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Item Rank Breakdown
                  </div>
                  {selectedAuction.items.map((item) => (
                    <div
                      key={item.mappingId}
                      className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold truncate">{item.itemName}</div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                          {item.materialCode} · {item.qty} {item.uom}
                        </div>
                      </div>
                      <div className="text-right shrink-0 tabular-nums">
                        <div className="font-bold">
                          {formatMoney(item.myRate ?? item.currentBestRate, selectedAuction.currency)}
                        </div>
                        <div className="text-[11px] text-blue-700 dark:text-blue-400">
                          Rank #{item.myRank ?? '—'}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-2.5">
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Specifications & Attachments
                </div>
                {(selectedAuction.specs ?? []).length === 0 ? (
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    No specification documents attached.
                  </div>
                ) : (
                  selectedAuction.specs!.map((spec) => (
                    <button
                      key={spec.fileId}
                      type="button"
                      onClick={() => onNotify(`Downloading ${spec.fileName}`)}
                      className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between gap-2 text-xs font-medium"
                    >
                      <span className="flex items-center gap-2 truncate">
                        <FileText className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" />
                        <span className="truncate">{spec.fileName}</span>
                      </span>
                      <Download className="w-4 h-4 text-slate-400 shrink-0" />
                    </button>
                  ))
                )}

                <button
                  type="button"
                  onClick={() => setShowTermsModal(true)}
                  className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold mt-1"
                >
                  View Auction Terms & Conditions
                </button>
              </div>
            </div>
          )}

          {roomTab === 'chat' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => setChatType(10)}
                  className={`min-h-[36px] rounded-lg text-xs font-semibold ${
                    chatType === 10
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-500'
                  }`}
                >
                  1:1 Buyer Chat
                </button>
                <button
                  type="button"
                  onClick={() => setChatType(20)}
                  className={`min-h-[36px] rounded-lg text-xs font-semibold ${
                    chatType === 20
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-500'
                  }`}
                >
                  Broadcast Log
                </button>
              </div>

              <div className="space-y-2">
                {(selectedAuction.chatMessages ?? []).filter((m) => m.chatType === chatType).length ===
                0 ? (
                  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 text-center space-y-1.5 text-xs text-slate-500 dark:text-slate-400">
                    <MessageSquare className="w-5 h-5 mx-auto text-slate-400" />
                    <div>No messages in this channel yet.</div>
                  </div>
                ) : (
                  (selectedAuction.chatMessages ?? [])
                    .filter((m) => m.chatType === chatType)
                    .map((msg) => (
                      <div
                        key={msg.id}
                        className={`p-3 rounded-2xl text-xs space-y-1 ${
                          msg.isSelf
                            ? 'bg-blue-700 text-white ml-6'
                            : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 mr-6'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-[10px] opacity-80">
                          <span className="font-semibold">{msg.sender}</span>
                          <span className="tabular-nums">{msg.timestamp}</span>
                        </div>
                        <p className="leading-relaxed">{msg.message}</p>
                      </div>
                    ))
                )}
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Message buyer..."
                  className="flex-1 h-11 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs"
                />
                <button
                  type="button"
                  onClick={async () => {
                    if (!chatInput.trim()) return;
                    await onSendChatMessage(selectedAuction.id, chatType, chatInput.trim());
                    setChatInput('');
                  }}
                  aria-label="Send chat message"
                  className="min-w-[44px] min-h-[44px] rounded-xl bg-blue-700 text-white flex items-center justify-center shrink-0"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Terms & Conditions Modal */}
        {showTermsModal && (
          <div className="absolute inset-0 z-50 bg-slate-950/55 backdrop-blur-[2px] flex items-end justify-center">
            <div className="w-full max-h-[80%] bg-white dark:bg-slate-900 rounded-t-[26px] border-t border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col">
              <div className="px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <div className="text-sm font-bold">Auction Terms & Conditions</div>
                <button
                  type="button"
                  onClick={() => setShowTermsModal(false)}
                  aria-label="Close terms"
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-400"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-3 text-xs text-slate-600 dark:text-slate-300 thin-scrollbar leading-relaxed">
                <p>
                  {selectedAuction.termsHtml ??
                    'By participating in this electronic auction, the vendor agrees to maintain strict price validity, comply with all technical specifications, and honor the final awarded quantity and delivery schedule.'}
                </p>
                {(selectedAuction.specs ?? []).length > 0 && (
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                    <div className="text-[11px] font-semibold text-slate-500">Attached Specs</div>
                    {selectedAuction.specs!.map((s) => (
                      <div key={s.fileId} className="text-blue-700 dark:text-blue-400 font-medium">
                        {s.fileName}
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowTermsModal(false)}
                  className="min-h-[46px] rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await onAcceptTerms(selectedAuction.id);
                    setShowTermsModal(false);
                  }}
                  className="min-h-[46px] rounded-xl bg-blue-700 text-white text-xs font-semibold"
                >
                  {selectedAuction.tcStatus === 20 ? 'Already Accepted' : 'Accept T&C'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="relative flex-1 flex flex-col min-h-0">
      {/* Top Controls */}
      <div className="shrink-0 px-4 pt-3 pb-2.5 space-y-2.5 border-b border-slate-200 dark:border-slate-800">
        <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800">
          {(['ongoing', 'completed'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`min-h-[38px] rounded-lg text-xs font-semibold capitalize transition-colors ${
                activeTab === tab
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {tab} Auction
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowDateSheet(true)}
            aria-label="Edit auction date range"
            className={`flex-1 min-w-0 min-h-[44px] px-3 rounded-xl border flex items-center gap-2 text-xs tabular-nums text-left transition-colors ${
              filters.dateRange !== DEFAULT_AUCTION_FILTERS.dateRange
                ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 font-semibold'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
            }`}
          >
            <Calendar className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400 shrink-0" />
            <span className="truncate">
              {filters.dateRange === 'DD/MM/YYYY - DD/MM/YYYY'
                ? 'All Dates (Tap to select)'
                : filters.dateRange}
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              setDraftFilters(filters);
              setShowFilterSheet(true);
            }}
            className={`min-h-[44px] px-3 rounded-xl border text-xs font-semibold flex items-center gap-1.5 shrink-0 ${
              activeFilterCount > 0
                ? 'bg-blue-700 text-white border-blue-700'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
          </button>
          <button
            type="button"
            onClick={() => {
              if (onSyncAuctions) {
                onSyncAuctions(filters.dateRange);
              } else {
                onNotify('Auction list refreshed');
              }
            }}
            aria-label="Refresh auctions"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncingAuctions ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Auction Cards */}
      <div
        ref={listScrollRef}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={finishPull}
        onMouseDown={handleMouseDown}
        className={`flex-1 overflow-y-auto px-4 pt-3 pb-28 space-y-3 thin-scrollbar transition-opacity duration-300 ${
          contentPulse ? 'opacity-95' : 'opacity-100'
        }`}
      >
        {/* Pull to refresh visual indicator */}
        {(pullDistance > 0 || refreshPhase === 'syncing' || refreshPhase === 'updated' || isSyncingAuctions) && (
          <div
            style={{
              height: `${Math.max(pullDistance, refreshPhase === 'syncing' || isSyncingAuctions ? 44 : 0)}px`,
              transition: isDraggingPull ? 'none' : 'height 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
            }}
            className="overflow-hidden flex items-center justify-center shrink-0"
          >
            <div className="flex items-center gap-2 text-xs font-medium text-blue-700 dark:text-blue-400 py-1">
              <RefreshCw
                className={`w-4 h-4 ${
                  refreshPhase === 'syncing' || isSyncingAuctions || refreshing ? 'animate-spin' : ''
                }`}
              />
              <span>
                {refreshPhase === 'syncing' || isSyncingAuctions || refreshing
                  ? 'Syncing live auctions...'
                  : refreshPhase === 'updated' && lastUpdatedLabel
                  ? lastUpdatedLabel
                  : pullDistance >= PULL_THRESHOLD
                  ? 'Release to refresh'
                  : 'Pull down to refresh'}
              </span>
            </div>
          </div>
        )}

        {isSyncingAuctions ? (
          <div className="space-y-3" aria-busy="true">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-2.5"
              >
                <div className="h-3.5 w-32 rounded-lg skeleton-shimmer" />
                <div className="h-4 w-4/5 rounded-lg skeleton-shimmer" />
                <div className="h-3 w-1/2 rounded-lg skeleton-shimmer" />
              </div>
            ))}
          </div>
        ) : filteredAuctions.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 text-center space-y-3 my-4">
            <div className="w-11 h-11 rounded-2xl bg-slate-100 dark:bg-slate-800 mx-auto flex items-center justify-center text-slate-500">
              <Gavel className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <div className="text-sm font-semibold">No {activeTab} auctions</div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {datasetMode === 'captured'
                  ? `Matches captured Auction screenshot (${filters.dateRange}, Page 0 of 0).`
                  : 'Try clearing active auction filters.'}
              </p>
            </div>
            {datasetMode === 'captured' ? (
              <button
                type="button"
                onClick={onSwitchToPreview}
                className="min-h-[44px] w-full rounded-xl bg-blue-700 text-white text-xs font-semibold"
              >
                Load Preview Auctions
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setFilters(DEFAULT_AUCTION_FILTERS)}
                className="min-h-[44px] w-full rounded-xl bg-blue-700 text-white text-xs font-semibold"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          filteredAuctions.map((auc) => {
            const remaining = Math.max(0, auc.timeRemainingSeconds - tick);
            const expanded = Boolean(expandedAuctionIds[auc.id]);
            const isBidding = auc.stageCode === 30 || auc.stageCode === 50;
            return (
              <div
                key={auc.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden"
              >
                <div className="p-3.5 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectAuction(auc)}
                      className="text-left min-w-0 flex-1"
                    >
                      <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {auc.auctionNumber} · {auc.auctionCategory}
                        {auc.practiceCode === 10 ? ' · Practice' : ''}
                      </div>
                      <div className="text-sm font-bold leading-snug mt-0.5">{auc.auctionName}</div>
                    </button>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span
                        className={`text-xs font-semibold ${
                          isBidding
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : auc.stageCode === 40 || auc.stageCode === 20
                            ? 'text-blue-700 dark:text-blue-400'
                            : 'text-slate-500'
                        }`}
                      >
                        {auc.stageLabel}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedAuctionIds((prev) => ({
                            ...prev,
                            [auc.id]: !prev[auc.id],
                          }))
                        }
                        aria-label={expanded ? `Collapse ${auc.auctionNumber}` : `Expand ${auc.auctionNumber}`}
                        aria-expanded={expanded}
                        className="min-w-[32px] min-h-[32px] flex items-center justify-center text-slate-400"
                      >
                        {expanded ? (
                          <ChevronUp className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectAuction(auc)}
                    className="w-full flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800 tabular-nums"
                  >
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {isBidding ? formatCountdown(remaining) : auc.stageLabel}
                      {auc.currentRank ? ` · Rank #${auc.currentRank}` : ''}
                    </span>
                    <span className="flex items-center gap-1 font-medium text-blue-700 dark:text-blue-400">
                      {isBidding ? 'Enter Room' : 'Details'}
                      <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </button>
                </div>

                {expanded && (
                  <div className="px-3.5 pb-3.5 pt-2.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-2 text-xs">
                    <div className="font-medium text-slate-700 dark:text-slate-200">
                      {auc.categoryProduct}
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      <div>
                        <span className="text-slate-500 dark:text-slate-400">Inquiry RFQ</span>
                        <div className="font-semibold tabular-nums">{auc.inquiryRfqNumber}</div>
                      </div>
                      <div>
                        <span className="text-slate-500 dark:text-slate-400">Quantity · Basis</span>
                        <div className="font-semibold tabular-nums">
                          {auc.rfqQuantity} · {auc.basisOfAuction}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectAuction(auc)}
                      className="w-full min-h-[38px] rounded-xl bg-blue-700 text-white text-xs font-semibold"
                    >
                      Open Auction Dashboard
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Auction Filter Sheet */}
      {showFilterSheet && (
        <div className="absolute inset-0 z-40 bg-slate-950/50 flex items-end">
          <div
            className={`w-full max-h-[84%] flex flex-col bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 ${
              platform === 'android' ? 'rounded-t-[28px]' : 'rounded-t-3xl'
            }`}
          >
            <div className="pt-2.5 pb-2 px-4 border-b border-slate-100 dark:border-slate-800">
              <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-700 mx-auto mb-2.5" />
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold">Filter Auctions</h3>
                <button
                  type="button"
                  onClick={() => setShowFilterSheet(false)}
                  aria-label="Close auction filters"
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center text-slate-400"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 thin-scrollbar">
              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="text-xs font-semibold">Auction Number</label>
                  <input
                    type="text"
                    value={draftFilters.auctionNumber}
                    onChange={(e) =>
                      setDraftFilters((p) => ({ ...p, auctionNumber: e.target.value }))
                    }
                    placeholder="AUC-2026..."
                    className="w-full h-11 px-3 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold">Inquiry RFQ No.</label>
                  <input
                    type="text"
                    value={draftFilters.inquiryRfqNumber}
                    onChange={(e) =>
                      setDraftFilters((p) => ({ ...p, inquiryRfqNumber: e.target.value }))
                    }
                    placeholder="RFQ-2026..."
                    className="w-full h-11 px-3 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold">Auction Name</label>
                <input
                  type="text"
                  value={draftFilters.auctionName}
                  onChange={(e) =>
                    setDraftFilters((p) => ({ ...p, auctionName: e.target.value }))
                  }
                  placeholder="Search auction title..."
                  className="w-full h-11 px-3 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold">Category / Product</label>
                <input
                  type="text"
                  value={draftFilters.categoryProduct}
                  onChange={(e) =>
                    setDraftFilters((p) => ({ ...p, categoryProduct: e.target.value }))
                  }
                  placeholder="Packaging, Metals..."
                  className="w-full h-11 px-3 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="text-xs font-semibold">Auction Stage</label>
                  <select
                    value={draftFilters.stageCode}
                    onChange={(e) =>
                      setDraftFilters((p) => ({ ...p, stageCode: e.target.value }))
                    }
                    className="w-full h-11 px-3 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  >
                    <option value="All">All Stages</option>
                    <option value="20">20 · Waiting for QB Start</option>
                    <option value="30">30 · QB Ongoing</option>
                    <option value="40">40 · Waiting For Start</option>
                    <option value="50">50 · Auction Started</option>
                    <option value="60">60 · Auction Ended</option>
                    <option value="70">70 · Terminated</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold">R2A Auction</label>
                  <select
                    value={draftFilters.r2aAuction}
                    onChange={(e) =>
                      setDraftFilters((p) => ({ ...p, r2aAuction: e.target.value }))
                    }
                    className="w-full h-11 px-3 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  >
                    <option value="All">All</option>
                    <option value="Yes">Yes</option>
                    <option value="No">No</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="text-xs font-semibold">Auction Category</label>
                  <select
                    value={draftFilters.auctionCategory}
                    onChange={(e) =>
                      setDraftFilters((p) => ({ ...p, auctionCategory: e.target.value }))
                    }
                    className="w-full h-11 px-3 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  >
                    <option value="All">All</option>
                    <option value="Reverse Auction">Reverse Auction</option>
                    <option value="Forward Auction">Forward Auction</option>
                    <option value="Dutch Auction">Dutch Auction</option>
                    <option value="Knock Out">Knock Out</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold">Basis of Auction</label>
                  <select
                    value={draftFilters.basisOfAuction}
                    onChange={(e) =>
                      setDraftFilters((p) => ({ ...p, basisOfAuction: e.target.value }))
                    }
                    className="w-full h-11 px-3 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  >
                    <option value="All">All</option>
                    <option value="Item Wise">Item Wise</option>
                    <option value="Lot Wise">Lot Wise</option>
                    <option value="Total Value">Total Value</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold">Date Range (DD/MM/YYYY - DD/MM/YYYY)</label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={draftFilters.dateRange}
                    onChange={(e) =>
                      setDraftFilters((p) => ({ ...p, dateRange: e.target.value }))
                    }
                    placeholder="DD/MM/YYYY - DD/MM/YYYY"
                    className="flex-1 h-11 px-3 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setShowFilterSheet(false);
                      setShowDateSheet(true);
                    }}
                    aria-label="Open calendar date picker"
                    className="min-w-[44px] min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center text-blue-700 dark:text-blue-400 shrink-0"
                  >
                    <Calendar className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            <div className="shrink-0 p-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setDraftFilters(DEFAULT_AUCTION_FILTERS);
                  setFilters(DEFAULT_AUCTION_FILTERS);
                  setShowFilterSheet(false);
                }}
                className="min-h-[46px] rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold"
              >
                Clear All
              </button>
              <button
                type="button"
                onClick={() => {
                  setFilters(draftFilters);
                  setShowFilterSheet(false);
                }}
                className="min-h-[46px] rounded-xl bg-blue-700 text-white text-xs font-semibold"
              >
                Apply Filters
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Auction Date Range Calendar Sheet */}
      {showDateSheet && (
        <div
          className="absolute inset-0 z-40 bg-slate-950/50 flex items-end"
          onClick={() => setShowDateSheet(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-h-[84%] flex flex-col bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 ${
              platform === 'android' ? 'rounded-t-[28px]' : 'rounded-t-3xl'
            }`}
          >
            <div className="pt-2.5 pb-2 px-4 border-b border-slate-100 dark:border-slate-800">
              <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-700 mx-auto mb-2.5" />
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold">Auction Date Range</h3>
                <button
                  type="button"
                  onClick={() => setShowDateSheet(false)}
                  aria-label="Close auction date calendar"
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-400"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-4 thin-scrollbar">
              <RfqDateRangeCalendar
                value={filters.dateRange}
                referenceDates={auctions
                  .map(
                    (a) =>
                      extractDmy(a.auctionStartDate) ??
                      extractDmy(a.qbStartDate) ??
                      extractDmy(a.bidHistory?.[0]?.submittedAt)
                  )
                  .filter((d): d is string => Boolean(d))}
                onApply={(nextRange) => {
                  setFilters((p) => ({ ...p, dateRange: nextRange }));
                  setDraftFilters((p) => ({ ...p, dateRange: nextRange }));
                  setShowDateSheet(false);
                  onNotify(
                    nextRange === 'DD/MM/YYYY - DD/MM/YYYY'
                      ? 'Auction date filter cleared'
                      : `Auction dates: ${nextRange}`
                  );
                }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
