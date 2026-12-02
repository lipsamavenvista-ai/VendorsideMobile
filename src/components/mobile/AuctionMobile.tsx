import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  Button,
  IconButton,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useReportOverlayOpen } from './MobileChromeContext';
import {
  MOBILE_BORDER,
  mobileCardSx,
  mobileFilterTabSx,
  mobileHairlineTopSx,
  mobileListScrollSx,
  mobileMutedSx,
  mobilePrimaryBtnSx,
  mobileTitleSx,
  SHELL_OVERLAY_SX,
} from './mobileChromeSx';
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

const iconSm = { width: 16, height: 16 } as const;
const iconXs = { width: 14, height: 14 } as const;
const iconMd = { width: 20, height: 20 } as const;
const iconTiny = { width: 12, height: 12 } as const;

const cardSx = {
  ...mobileCardSx,
} as const;

const primaryBtnSx = mobilePrimaryBtnSx;

const fieldInputSx = {
  height: 44,
  borderRadius: '12px',
  fontSize: 14,
  bgcolor: (theme: { palette: { mode: string } }) =>
    theme.palette.mode === 'dark' ? '#1e293b' : '#f8fafc',
};

const segmentTrackSx = {
  display: 'grid',
  gridTemplateColumns: '1fr 1fr',
  p: 0.5,
  borderRadius: '999px',
  bgcolor: 'grey.100',
  border: '1px solid',
  borderColor: MOBILE_BORDER,
};

const segmentBtnSx = (active: boolean) => ({
  ...mobileFilterTabSx(active),
  minHeight: 36,
  width: '100%',
  borderRadius: '999px',
  borderColor: active ? 'primary.100' : 'transparent',
  bgcolor: active ? 'background.paper' : 'transparent',
  color: active ? 'primary.main' : 'text.secondary',
  boxShadow: active ? '0 1px 2px rgba(31, 43, 58, 0.06)' : 'none',
});

const sheetRadius = (platform: MobilePlatform) =>
  platform === 'android' ? '28px' : '24px';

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
  topHeaderSlot?: React.ReactNode;
  showOriginAccount?: boolean;
  enableUpcomingTab?: boolean;
  unifiedSurface?: boolean;
  unavailableState?: { title: string; message: string } | null;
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
  topHeaderSlot,
  showOriginAccount = false,
  enableUpcomingTab = false,
  unifiedSurface = false,
  unavailableState = null,
}) => {
  const [activeTab, setActiveTab] = useState<AuctionTab | 'upcoming'>('ongoing');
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

  useReportOverlayOpen(showFilterSheet || showDateSheet || showTermsModal);

  const [chatType, setChatType] = useState<10 | 20>(20);
  const [chatInput, setChatInput] = useState('');
  const [expandedAuctionIds, setExpandedAuctionIds] = useState<Record<string, boolean>>({});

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
      const isUpcoming =
        enableUpcomingTab &&
        !isCompleted &&
        (a.status === 'Scheduled' ||
          a.status === 'Paused' ||
          a.stageCode === 10 ||
          a.stageCode === 20 ||
          a.stageCode === 40);
      if (activeTab === 'ongoing' && (isCompleted || isUpcoming)) return false;
      if (activeTab === 'upcoming' && !isUpcoming) return false;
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
  }, [datasetMode, auctions, activeTab, filters, enableUpcomingTab]);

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
          setBidError(
            `Reverse bid must be lower than current L1 (${formatMoney(best, selectedAuction.currency)}).`
          );
          return;
        }
        if (isForward && amt <= best) {
          setBidError(
            `Forward bid must exceed current H1 (${formatMoney(best, selectedAuction.currency)}).`
          );
          return;
        }
      }
      setBidError(null);
      await onSubmitBid(selectedAuction.id, { mode: 'lot', amount: amt });
      setBidAmount('');
    };

    return (
      <Box sx={{ position: 'relative', flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
        <Box
          sx={{
            flexShrink: 0,
            px: 2,
            pt: 1.25,
            pb: 1,
            bgcolor: 'background.paper',
            borderBottom: 1,
            borderColor: MOBILE_BORDER,
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: 0.5,
            fontSize: 11,
          }}
        >
          {(
            [
              { id: 'overview' as const, label: 'Bid Room' },
              { id: 'history' as const, label: `History (${selectedAuction.bidHistory?.length ?? 0})` },
              { id: 'items' as const, label: `Specs (${selectedAuction.specs?.length ?? 0})` },
              { id: 'chat' as const, label: `Chat (${selectedAuction.chatMessages?.length ?? 0})` },
            ]
          ).map((t) => (
            <Button
              key={t.id}
              type="button"
              onClick={() => setRoomTab(t.id)}
              sx={{
                ...mobileFilterTabSx(roomTab === t.id),
                minHeight: 32,
                fontSize: 11,
              }}
            >
              {t.label}
            </Button>
          ))}
        </Box>

        <Box
          className="thin-scrollbar"
          sx={{
            flex: 1,
            overflowY: 'auto',
            px: 2,
            pt: 1.75,
            pb: 14,
            display: 'flex',
            flexDirection: 'column',
            gap: 1.75,
          }}
        >
          <Paper elevation={0} sx={{ ...cardSx, p: 2, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            <Stack direction="row" alignItems="flex-start" justifyContent="space-between" spacing={1}>
              <Box sx={{ minWidth: 0 }}>
                {showOriginAccount && selectedAuction.originBuyerName && (
                  <Typography sx={{ fontSize: 11, fontWeight: 600, color: 'primary.main', mb: 0.25 }}>
                    {selectedAuction.originBuyerName} · {selectedAuction.originAccountCode}
                    {selectedAuction.originPlant ? ` · ${selectedAuction.originPlant}` : ''}
                  </Typography>
                )}
                <Typography className="tabular-nums" sx={{ fontSize: 12, color: 'text.secondary' }}>
                  {selectedAuction.auctionNumber} · {selectedAuction.auctionCategory} ·{' '}
                  {isForward ? 'Forward (H1)' : 'Reverse (L1)'}
                  {isPractice ? ' · Practice' : ''}
                </Typography>
                <Typography sx={{ fontSize: 16, fontWeight: 700, mt: 0.25, lineHeight: 1.375 }}>
                  {selectedAuction.auctionName}
                </Typography>
              </Box>
              <IconButton
                type="button"
                onClick={() => onToggleMute(selectedAuction.id, !selectedAuction.muteNotifications)}
                aria-label={
                  selectedAuction.muteNotifications
                    ? 'Unmute auction notifications'
                    : 'Mute auction notifications'
                }
                sx={{
                  width: 40,
                  height: 40,
                  borderRadius: '12px',
                  border: 1,
                  borderColor: MOBILE_BORDER,
                  flexShrink: 0,
                }}
              >
                {selectedAuction.muteNotifications ? (
                  <BellOff style={{ ...iconSm, color: '#94a3b8' }} />
                ) : (
                  <Box component="span" sx={{ color: (t) => (t.palette.mode === 'dark' ? 'primary.light' : 'primary.main'), display: 'inline-flex' }}>
                    <Bell style={iconSm} />
                  </Box>
                )}
              </IconButton>
            </Stack>

            <Stack
              direction="row"
              alignItems="center"
              justifyContent="space-between"
              spacing={1}
              sx={{
                p: 1.5,
                borderRadius: '12px',
                bgcolor: (theme) =>
                  theme.palette.mode === 'dark' ? 'rgba(30, 41, 59, 0.7)' : '#f8fafc',
              }}
            >
              <Box>
                <Typography sx={{ fontSize: 11, color: 'text.secondary' }}>
                  {selectedAuction.stageLabel}
                </Typography>
                <Typography sx={{ fontSize: 12, fontWeight: 600, color: (t) => (t.palette.mode === 'dark' ? 'primary.light' : 'primary.dark'), mt: 0.25 }}>
                  {selectedAuction.basisOfAuction} · {selectedAuction.rfqQuantity}
                </Typography>
              </Box>
              <Box sx={{ textAlign: 'right' }}>
                <Typography sx={{ fontSize: 10, color: 'text.disabled' }}>Server-Synced Clock</Typography>
                <Typography className="font-mono tabular-nums" sx={{ fontSize: 14, fontWeight: 700 }}>
                  {isBiddingStage ? formatCountdown(remaining) : selectedAuction.stageLabel}
                </Typography>
              </Box>
            </Stack>

            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr 1fr',
                gap: 1,
                pt: 0.5,
                borderTop: 1,
                borderColor: MOBILE_BORDER,
                fontSize: 12,
              }}
            >
              <Box>
                <Typography sx={{ fontSize: 11, color: 'text.secondary' }}>My Rank</Typography>
                <Typography className="tabular-nums" sx={{ fontSize: 14, fontWeight: 700, mt: 0.25 }}>
                  {selectedAuction.currentRank ? `#${selectedAuction.currentRank}` : '—'}
                </Typography>
              </Box>
              <Box>
                <Typography sx={{ fontSize: 11, color: 'text.secondary' }}>
                  {isForward ? 'Current H1' : 'Current L1'}
                </Typography>
                <Typography className="tabular-nums" noWrap sx={{ fontSize: 14, fontWeight: 700, mt: 0.25 }}>
                  {selectedAuction.lowestOrHighestBid !== undefined
                    ? formatMoney(selectedAuction.lowestOrHighestBid, selectedAuction.currency)
                    : selectedAuction.bestBid ?? 'Hidden'}
                </Typography>
              </Box>
              <Box>
                <Typography sx={{ fontSize: 11, color: 'text.secondary' }}>My Last Bid</Typography>
                <Typography className="tabular-nums" noWrap sx={{ fontSize: 14, fontWeight: 700, mt: 0.25 }}>
                  {formatMoney(selectedAuction.myLastBid, selectedAuction.currency)}
                </Typography>
              </Box>
            </Box>
          </Paper>

          {roomTab === 'overview' && (
            <>
              {disqualified && (
                <Paper
                  elevation={0}
                  sx={{
                    bgcolor: (theme) =>
                      theme.palette.mode === 'dark' ? 'rgba(69, 10, 10, 0.4)' : '#fef2f2',
                    border: 1,
                    borderColor: (theme) =>
                      theme.palette.mode === 'dark' ? '#7f1d1d' : '#fecaca',
                    borderRadius: '16px',
                    p: 2,
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 1.25,
                    fontSize: 12,
                    color: 'error.dark',
                  }}
                >
                  <AlertTriangle style={{ ...iconSm, flexShrink: 0, marginTop: 2 }} />
                  <Box>
                    <Typography sx={{ fontWeight: 700, fontSize: 12 }}>Bid Submission Blocked</Typography>
                    <Typography sx={{ mt: 0.25, fontSize: 12 }}>
                      {selectedAuction.disqualifiedMessage ??
                        'Sorry, You have been disqualified for bid submission for this Auction!'}
                    </Typography>
                  </Box>
                </Paper>
              )}

              {!disqualified && isBiddingStage && termsPending && (
                <Paper
                  elevation={0}
                  sx={{
                    bgcolor: (theme) =>
                      theme.palette.mode === 'dark'
                        ? 'rgba(69, 26, 3, 0.35)'
                        : 'rgba(255, 251, 235, 0.9)',
                    border: 1,
                    borderColor: (theme) =>
                      theme.palette.mode === 'dark' ? '#92400e' : '#fde68a',
                    borderRadius: '16px',
                    p: 2,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 1.5,
                  }}
                >
                  <Stack direction="row" alignItems="flex-start" spacing={1.25} sx={{ fontSize: 12 }}>
                    <ShieldCheck
                      style={{ ...iconSm, flexShrink: 0, marginTop: 2, color: '#b45309' }}
                    />
                    <Box>
                      <Typography sx={{ fontWeight: 700, fontSize: 12 }}>
                        Terms & Conditions Acceptance Required
                      </Typography>
                      <Typography sx={{ mt: 0.25, fontSize: 12, color: 'warning.dark' }}>
                        Accept auction terms (tc_status = 20) before placing your{' '}
                        {selectedAuction.stageCode === 30 ? 'Qualifying Bid' : 'live bid'}.
                      </Typography>
                    </Box>
                  </Stack>
                  <Button
                    type="button"
                    onClick={() => setShowTermsModal(true)}
                    sx={{ ...primaryBtnSx, width: '100%', minHeight: 46 }}
                  >
                    Review & Accept T&C
                  </Button>
                </Paper>
              )}

              {!disqualified && !termsPending && isBiddingStage && (
                <Paper elevation={0} sx={{ ...cardSx, p: 2, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                  <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ fontSize: 12 }}>
                    <Typography sx={{ fontWeight: 700 }}>
                      {isDutch
                        ? 'Dutch Ongoing Offer'
                        : isKnockOut
                          ? 'Knock Out Interval Offer'
                          : selectedAuction.stageCode === 30
                            ? 'Qualifying Bid (QB)'
                            : 'Live Auction Bid'}
                    </Typography>
                    <Typography sx={{ fontSize: 11, color: 'text.secondary' }}>
                      {selectedAuction.stageCode === 30 ? 'Stage 30' : 'Stage 50'}
                    </Typography>
                  </Stack>

                  {isDutch ? (
                    <Box
                      sx={{
                        p: 1.5,
                        borderRadius: '12px',
                        bgcolor: (theme) =>
                          theme.palette.mode === 'dark' ? 'rgba(30, 41, 59, 0.7)' : '#f8fafc',
                      }}
                    >
                      <Typography sx={{ fontSize: 11, color: 'text.secondary' }}>
                        Current Dutch Price (Accept closes lot immediately)
                      </Typography>
                      <Typography className="tabular-nums" sx={{ fontSize: 18, fontWeight: 700 }}>
                        {formatMoney(
                          selectedAuction.dutchOngoingPrice ?? selectedAuction.lowestOrHighestBid,
                          selectedAuction.currency
                        )}
                      </Typography>
                    </Box>
                  ) : isKnockOut ? (
                    <Box
                      sx={{
                        p: 1.5,
                        borderRadius: '12px',
                        bgcolor: (theme) =>
                          theme.palette.mode === 'dark' ? 'rgba(30, 41, 59, 0.7)' : '#f8fafc',
                      }}
                    >
                      <Typography sx={{ fontSize: 11, color: 'text.secondary' }}>
                        Current Knock Out Bid Amount
                      </Typography>
                      <Typography className="tabular-nums" sx={{ fontSize: 18, fontWeight: 700 }}>
                        {formatMoney(
                          selectedAuction.koOngoingPrice ?? selectedAuction.lowestOrHighestBid,
                          selectedAuction.currency
                        )}
                      </Typography>
                    </Box>
                  ) : isItemize && selectedAuction.items && selectedAuction.items.length > 0 ? (
                    <Stack spacing={1.25}>
                      {selectedAuction.items.map((item) => (
                        <Box
                          key={item.mappingId}
                          sx={{
                            p: 1.5,
                            borderRadius: '12px',
                            bgcolor: (theme) =>
                              theme.palette.mode === 'dark' ? 'rgba(30, 41, 59, 0.6)' : '#f8fafc',
                            border: 1,
                            borderColor: MOBILE_BORDER,
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 1,
                            fontSize: 12,
                          }}
                        >
                          <Stack direction="row" alignItems="flex-start" justifyContent="space-between" spacing={1}>
                            <Box sx={{ minWidth: 0 }}>
                              <Typography noWrap sx={{ fontWeight: 600, fontSize: 12 }}>
                                {item.itemName}
                              </Typography>
                              <Typography className="tabular-nums" sx={{ fontSize: 11, color: 'text.secondary' }}>
                                {item.qty} {item.uom} · Best{' '}
                                {formatMoney(item.currentBestRate, selectedAuction.currency)}
                              </Typography>
                            </Box>
                            <Typography
                              className="tabular-nums"
                              sx={{ fontSize: 11, fontWeight: 700, color: (t) => (t.palette.mode === 'dark' ? 'primary.light' : 'primary.dark'), flexShrink: 0 }}
                            >
                              {item.myRank ? `Rank #${item.myRank}` : 'Unranked'}
                            </Typography>
                          </Stack>
                          <Stack direction="row" alignItems="center" spacing={1}>
                            <TextField
                              fullWidth
                              type="number"
                              value={itemRateDrafts[item.mappingId] ?? ''}
                              onChange={(e) =>
                                setItemRateDrafts((prev) => ({
                                  ...prev,
                                  [item.mappingId]: e.target.value,
                                }))
                              }
                              placeholder={`Unit rate (${selectedAuction.currency})`}
                              className="tabular-nums"
                              slotProps={{
                                input: {
                                  sx: {
                                    height: 40,
                                    borderRadius: '12px',
                                    fontSize: 12,
                                    bgcolor: 'background.paper',
                                  },
                                },
                              }}
                            />
                            <Typography
                              className="tabular-nums"
                              sx={{ fontSize: 11, color: 'text.secondary', flexShrink: 0 }}
                            >
                              /{item.uom}
                            </Typography>
                          </Stack>
                        </Box>
                      ))}
                      <Stack
                        direction="row"
                        alignItems="center"
                        justifyContent="space-between"
                        className="tabular-nums"
                        sx={{ fontSize: 12, pt: 0.5, px: 0.5 }}
                      >
                        <Typography sx={{ color: 'text.secondary', fontSize: 12 }}>Landed Lot Total</Typography>
                        <Typography sx={{ fontSize: 14, fontWeight: 700 }}>
                          {formatMoney(itemizeTotal, selectedAuction.currency)}
                        </Typography>
                      </Stack>
                    </Stack>
                  ) : (
                    <Stack spacing={1}>
                      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ fontSize: 12 }}>
                        <Typography component="label" sx={{ fontWeight: 600, fontSize: 12 }}>
                          Enter {selectedAuction.stageCode === 30 ? 'Qualifying' : 'Unit'} Bid (
                          {selectedAuction.currency})
                        </Typography>
                        {selectedAuction.lowestOrHighestBid !== undefined &&
                          selectedAuction.lowestOrHighestBid !== null && (
                            <Button
                              type="button"
                              onClick={handleQuickStep}
                              sx={{
                                fontSize: 12,
                                fontWeight: 600,
                                color: (t) => (t.palette.mode === 'dark' ? 'primary.light' : 'primary.dark'),
                                textTransform: 'none',
                                minWidth: 0,
                                p: 0,
                              }}
                            >
                              Quick Bid ({isForward ? '+' : '-'}
                              {selectedAuction.minStep ?? 1})
                            </Button>
                          )}
                      </Stack>
                      <TextField
                        fullWidth
                        type="number"
                        value={bidAmount}
                        onChange={(e) => {
                          setBidAmount(e.target.value);
                          setBidError(null);
                        }}
                        placeholder={isForward ? 'Must be higher than H1' : 'Must be lower than L1'}
                        className="tabular-nums"
                        slotProps={{
                          input: {
                            sx: {
                              height: 44,
                              borderRadius: '12px',
                              fontSize: 14,
                              bgcolor: (theme) =>
                                theme.palette.mode === 'dark' ? '#1e293b' : '#f8fafc',
                            },
                          },
                        }}
                      />
                    </Stack>
                  )}

                  {bidError && (
                    <Box
                      sx={{
                        p: 1.25,
                        borderRadius: '12px',
                        bgcolor: (theme) =>
                          theme.palette.mode === 'dark' ? 'rgba(69, 10, 10, 0.4)' : '#fef2f2',
                        color: 'error.dark',
                        fontSize: 12,
                        fontWeight: 500,
                      }}
                    >
                      {bidError}
                    </Box>
                  )}

                  <Button type="button" onClick={handlePlaceBid} sx={{ ...primaryBtnSx, width: '100%', minHeight: 48 }}>
                    <CheckCircle2 style={iconSm} />
                    {isDutch
                      ? 'Accept Dutch Price'
                      : isKnockOut
                        ? 'Accept Knock Out Bid'
                        : selectedAuction.stageCode === 30
                          ? 'Submit Qualifying Bid'
                          : 'Submit Bid'}
                  </Button>
                </Paper>
              )}

              {selectedAuction.pendingSequences && selectedAuction.pendingSequences.length > 0 && (
                <Paper elevation={0} sx={{ ...cardSx, p: 2, display: 'flex', flexDirection: 'column', gap: 1.25 }}>
                  <Typography sx={{ fontSize: 12, fontWeight: 600, color: 'text.secondary' }}>
                    Sequential Auction Schedule
                  </Typography>
                  <Stack spacing={1}>
                    {selectedAuction.pendingSequences.map((seq) => (
                      <Stack
                        key={seq.sequenceNo}
                        direction="row"
                        alignItems="center"
                        justifyContent="space-between"
                        spacing={1}
                        sx={{
                          p: 1.25,
                          borderRadius: '12px',
                          bgcolor: (theme) =>
                            theme.palette.mode === 'dark' ? 'rgba(30, 41, 59, 0.6)' : '#f8fafc',
                          fontSize: 12,
                        }}
                      >
                        <Box sx={{ minWidth: 0 }}>
                          <Typography noWrap sx={{ fontWeight: 600, fontSize: 12 }}>
                            Seq {seq.sequenceNo} · {seq.itemName}
                          </Typography>
                          <Typography className="tabular-nums" sx={{ fontSize: 11, color: 'text.secondary' }}>
                            {seq.qtyDisplay} · {seq.windowText}
                          </Typography>
                        </Box>
                        <Typography
                          sx={{
                            fontSize: 11,
                            fontWeight: 600,
                            flexShrink: 0,
                            color:
                              seq.stage === 20
                                ? 'success.dark'
                                : seq.stage === 30
                                  ? 'text.disabled'
                                  : 'warning.dark',
                          }}
                        >
                          {seq.stage === 20 ? 'Ongoing' : seq.stage === 30 ? 'Done' : 'Pending'}
                        </Typography>
                      </Stack>
                    ))}
                  </Stack>
                </Paper>
              )}

              <Paper
                elevation={0}
                sx={{
                  ...cardSx,
                  p: 2,
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 1.5,
                  fontSize: 12,
                }}
              >
                <Box>
                  <Typography sx={{ color: 'text.secondary', fontSize: 12 }}>Inquiry RFQ</Typography>
                  <Typography className="tabular-nums" sx={{ fontWeight: 600, mt: 0.25, fontSize: 12 }}>
                    {selectedAuction.inquiryRfqNumber}
                  </Typography>
                </Box>
                <Box>
                  <Typography sx={{ color: 'text.secondary', fontSize: 12 }}>R2A Auction</Typography>
                  <Typography sx={{ fontWeight: 500, mt: 0.25, fontSize: 12 }}>
                    {selectedAuction.r2aAuction}
                  </Typography>
                </Box>
                {selectedAuction.auctionStartDate && (
                  <Box sx={{ gridColumn: '1 / -1' }}>
                    <Typography sx={{ color: 'text.secondary', fontSize: 12 }}>Auction Window</Typography>
                    <Typography className="tabular-nums" sx={{ fontWeight: 500, mt: 0.25, fontSize: 12 }}>
                      {selectedAuction.auctionStartDate} — {selectedAuction.auctionEndDate}
                    </Typography>
                  </Box>
                )}
              </Paper>
            </>
          )}

          {roomTab === 'history' && (
            <Stack spacing={1.25}>
              {(selectedAuction.bidHistory ?? []).length === 0 ? (
                <Paper
                  elevation={0}
                  sx={{
                    ...cardSx,
                    p: 3,
                    textAlign: 'center',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 1,
                    alignItems: 'center',
                  }}
                >
                  <History style={{ ...iconMd, width: 24, height: 24, color: '#94a3b8' }} />
                  <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
                    No bids placed by your account yet.
                  </Typography>
                </Paper>
              ) : (
                selectedAuction.bidHistory!.map((bh) => (
                  <Paper
                    key={bh.id}
                    elevation={0}
                    sx={{ ...cardSx, p: 1.75, display: 'flex', flexDirection: 'column', gap: 0.5, fontSize: 12 }}
                  >
                    <Stack direction="row" alignItems="center" justifyContent="space-between">
                      <Typography className="tabular-nums" sx={{ fontWeight: 700, fontSize: 12 }}>
                        {formatMoney(bh.amount, bh.currency)}
                      </Typography>
                      <Typography sx={{ fontSize: 11, fontWeight: 600, color: (t) => (t.palette.mode === 'dark' ? 'primary.light' : 'primary.dark') }}>
                        {bh.rankAfterBid ? `Rank #${bh.rankAfterBid}` : bh.status}
                      </Typography>
                    </Stack>
                    <Stack
                      direction="row"
                      alignItems="center"
                      justifyContent="space-between"
                      className="tabular-nums"
                      sx={{ fontSize: 11, color: 'text.secondary' }}
                    >
                      <span>
                        {bh.bidType} · {bh.bidCategory}
                      </span>
                      <span>{bh.submittedAt}</span>
                    </Stack>
                  </Paper>
                ))
              )}
            </Stack>
          )}

          {roomTab === 'items' && (
            <Stack spacing={1.5}>
              {selectedAuction.items && selectedAuction.items.length > 0 && (
                <Paper elevation={0} sx={{ ...cardSx, p: 2, display: 'flex', flexDirection: 'column', gap: 1.25 }}>
                  <Typography sx={{ fontSize: 12, fontWeight: 600, color: 'text.secondary' }}>
                    Item Rank Breakdown
                  </Typography>
                  {selectedAuction.items.map((item) => (
                    <Stack
                      key={item.mappingId}
                      direction="row"
                      alignItems="center"
                      justifyContent="space-between"
                      spacing={1}
                      sx={{
                        p: 1.25,
                        borderRadius: '12px',
                        bgcolor: (theme) =>
                          theme.palette.mode === 'dark' ? 'rgba(30, 41, 59, 0.6)' : '#f8fafc',
                        fontSize: 12,
                      }}
                    >
                      <Box sx={{ minWidth: 0 }}>
                        <Typography noWrap sx={{ fontWeight: 600, fontSize: 12 }}>
                          {item.itemName}
                        </Typography>
                        <Typography className="tabular-nums" sx={{ fontSize: 11, color: 'text.secondary' }}>
                          {item.materialCode} · {item.qty} {item.uom}
                        </Typography>
                      </Box>
                      <Box className="tabular-nums" sx={{ textAlign: 'right', flexShrink: 0 }}>
                        <Typography sx={{ fontWeight: 700, fontSize: 12 }}>
                          {formatMoney(item.myRate ?? item.currentBestRate, selectedAuction.currency)}
                        </Typography>
                        <Typography sx={{ fontSize: 11, color: (t) => (t.palette.mode === 'dark' ? 'primary.light' : 'primary.dark') }}>
                          Rank #{item.myRank ?? '—'}
                        </Typography>
                      </Box>
                    </Stack>
                  ))}
                </Paper>
              )}

              <Paper elevation={0} sx={{ ...cardSx, p: 2, display: 'flex', flexDirection: 'column', gap: 1.25 }}>
                <Typography sx={{ fontSize: 12, fontWeight: 600, color: 'text.secondary' }}>
                  Specifications & Attachments
                </Typography>
                {(selectedAuction.specs ?? []).length === 0 ? (
                  <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
                    No specification documents attached.
                  </Typography>
                ) : (
                  selectedAuction.specs!.map((spec) => (
                    <Button
                      key={spec.fileId}
                      type="button"
                      onClick={() => onNotify(`Downloading ${spec.fileName}`)}
                      sx={{
                        width: '100%',
                        minHeight: 44,
                        px: 1.5,
                        borderRadius: '12px',
                        bgcolor: (theme) =>
                          theme.palette.mode === 'dark' ? 'rgba(30, 41, 59, 0.6)' : '#f8fafc',
                        justifyContent: 'space-between',
                        fontSize: 12,
                        fontWeight: 500,
                        textTransform: 'none',
                        color: 'text.primary',
                      }}
                    >
                      <Stack direction="row" alignItems="center" spacing={1} sx={{ minWidth: 0 }}>
                        <Box component="span" sx={{ color: (t) => (t.palette.mode === 'dark' ? 'primary.light' : 'primary.main'), display: 'inline-flex', flexShrink: 0 }}>
                          <FileText style={iconSm} />
                        </Box>
                        <Typography noWrap sx={{ fontSize: 12, fontWeight: 500 }}>
                          {spec.fileName}
                        </Typography>
                      </Stack>
                      <Download style={{ ...iconSm, color: '#94a3b8', flexShrink: 0 }} />
                    </Button>
                  ))
                )}

                <Button
                  type="button"
                  onClick={() => setShowTermsModal(true)}
                  sx={{
                    width: '100%',
                    minHeight: 40,
                    borderRadius: '12px',
                    border: 1,
                    borderColor: MOBILE_BORDER,
                    fontSize: 12,
                    fontWeight: 600,
                    textTransform: 'none',
                    color: 'text.primary',
                    mt: 0.5,
                  }}
                >
                  View Auction Terms & Conditions
                </Button>
              </Paper>
            </Stack>
          )}

          {roomTab === 'chat' && (
            <Stack spacing={1.5}>
              <Box sx={segmentTrackSx}>
                <Button type="button" onClick={() => setChatType(10)} sx={segmentBtnSx(chatType === 10)}>
                  1:1 Buyer Chat
                </Button>
                <Button type="button" onClick={() => setChatType(20)} sx={segmentBtnSx(chatType === 20)}>
                  Broadcast Log
                </Button>
              </Box>

              <Stack spacing={1}>
                {(selectedAuction.chatMessages ?? []).filter((m) => m.chatType === chatType).length === 0 ? (
                  <Paper
                    elevation={0}
                    sx={{
                      ...cardSx,
                      p: 3,
                      textAlign: 'center',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 0.75,
                      alignItems: 'center',
                      fontSize: 12,
                      color: 'text.secondary',
                    }}
                  >
                    <MessageSquare style={{ ...iconMd, color: '#94a3b8' }} />
                    <Box>No messages in this channel yet.</Box>
                  </Paper>
                ) : (
                  (selectedAuction.chatMessages ?? [])
                    .filter((m) => m.chatType === chatType)
                    .map((msg) => (
                      <Box
                        key={msg.id}
                        sx={{
                          p: 1.5,
                          borderRadius: '16px',
                          fontSize: 12,
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 0.5,
                          ...(msg.isSelf
                            ? { bgcolor: 'primary.dark', color: '#fff', ml: 3 }
                            : { ...cardSx, mr: 3 }),
                        }}
                      >
                        <Stack
                          direction="row"
                          alignItems="center"
                          justifyContent="space-between"
                          spacing={1}
                          sx={{ fontSize: 10, opacity: 0.8 }}
                        >
                          <Typography sx={{ fontWeight: 600, fontSize: 10 }}>{msg.sender}</Typography>
                          <Typography className="tabular-nums" sx={{ fontSize: 10 }}>
                            {msg.timestamp}
                          </Typography>
                        </Stack>
                        <Typography sx={{ lineHeight: 1.6, fontSize: 12 }}>{msg.message}</Typography>
                      </Box>
                    ))
                )}
              </Stack>

              <Stack direction="row" alignItems="center" spacing={1} sx={{ pt: 0.5 }}>
                <TextField
                  fullWidth
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Message buyer..."
                  slotProps={{
                    input: {
                      sx: {
                        height: 44,
                        borderRadius: '12px',
                        fontSize: 12,
                        bgcolor: 'background.paper',
                      },
                    },
                  }}
                />
                <IconButton
                  type="button"
                  onClick={async () => {
                    if (!chatInput.trim()) return;
                    await onSendChatMessage(selectedAuction.id, chatType, chatInput.trim());
                    setChatInput('');
                  }}
                  aria-label="Send chat message"
                  sx={{
                    width: 44,
                    height: 44,
                    borderRadius: '12px',
                    bgcolor: 'primary.main',
                    color: '#fff',
                    flexShrink: 0,
                    boxShadow: 'none',
                    '&:hover': { bgcolor: 'primary.dark', boxShadow: 'none' },
                  }}
                >
                  <Send style={iconSm} />
                </IconButton>
              </Stack>
            </Stack>
          )}
        </Box>

        {showTermsModal && (
          <Box
            className="vendx-backdrop-in"
            sx={{
              ...SHELL_OVERLAY_SX,
              bgcolor: 'rgba(2, 6, 23, 0.55)',
              backdropFilter: 'blur(2px)',
              justifyContent: 'center',
            }}
          >
            <Paper
              className="vendx-sheet-up"
              elevation={8}
              sx={{
                width: '100%',
                maxHeight: '80%',
                bgcolor: 'background.paper',
                borderTopLeftRadius: '26px',
                borderTopRightRadius: '26px',
                borderTop: 1,
                borderColor: MOBILE_BORDER,
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <Stack
                direction="row"
                alignItems="center"
                justifyContent="space-between"
                sx={{ px: 2, py: 1.75, borderBottom: 1, borderColor: MOBILE_BORDER }}
              >
                <Typography sx={{ fontSize: 14, fontWeight: 700 }}>Auction Terms & Conditions</Typography>
                <IconButton
                  type="button"
                  onClick={() => setShowTermsModal(false)}
                  aria-label="Close terms"
                  sx={{ width: 44, height: 44, color: 'text.secondary' }}
                >
                  <X style={iconSm} />
                </IconButton>
              </Stack>
              <Box
                className="thin-scrollbar"
                sx={{
                  flex: 1,
                  overflowY: 'auto',
                  px: 2,
                  py: 1.75,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 1.5,
                  fontSize: 12,
                  color: 'text.secondary',
                  lineHeight: 1.6,
                }}
              >
                <Typography sx={{ fontSize: 12 }}>
                  {selectedAuction.termsHtml ??
                    'By participating in this electronic auction, the vendor agrees to maintain strict price validity, comply with all technical specifications, and honor the final awarded quantity and delivery schedule.'}
                </Typography>
                {(selectedAuction.specs ?? []).length > 0 && (
                  <Stack spacing={0.75} sx={{ pt: 1, borderTop: 1, borderColor: MOBILE_BORDER }}>
                    <Typography sx={{ fontSize: 11, fontWeight: 600, color: 'text.secondary' }}>
                      Attached Specs
                    </Typography>
                    {selectedAuction.specs!.map((s) => (
                      <Typography key={s.fileId} sx={{ color: (t) => (t.palette.mode === 'dark' ? 'primary.light' : 'primary.dark'), fontWeight: 500, fontSize: 12 }}>
                        {s.fileName}
                      </Typography>
                    ))}
                  </Stack>
                )}
              </Box>
              <Box
                sx={{
                  px: 2,
                  py: 1.5,
                  borderTop: 1,
                  borderColor: MOBILE_BORDER,
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 1.25,
                }}
              >
                <Button
                  type="button"
                  onClick={() => setShowTermsModal(false)}
                  sx={{
                    minHeight: 46,
                    borderRadius: '12px',
                    border: 1,
                    borderColor: MOBILE_BORDER,
                    fontSize: 12,
                    fontWeight: 600,
                    textTransform: 'none',
                    color: 'text.primary',
                  }}
                >
                  Close
                </Button>
                <Button
                  type="button"
                  onClick={async () => {
                    await onAcceptTerms(selectedAuction.id);
                    setShowTermsModal(false);
                  }}
                  sx={{ ...primaryBtnSx, minHeight: 46 }}
                >
                  {selectedAuction.tcStatus === 20 ? 'Already Accepted' : 'Accept T&C'}
                </Button>
              </Box>
            </Paper>
          </Box>
        )}
      </Box>
    );
  }

  return (
    <Box sx={{ position: 'relative', flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <Stack spacing={1.25} sx={{ flexShrink: 0, px: 2, pt: 1.5, pb: 1.25, bgcolor: unifiedSurface ? 'background.paper' : undefined, borderBottom: 1, borderColor: MOBILE_BORDER }}>
        {topHeaderSlot}
        <Box
          sx={{
            ...segmentTrackSx,
            gridTemplateColumns: enableUpcomingTab ? '1fr 1fr 1fr' : '1fr 1fr',
          }}
        >
          {(enableUpcomingTab
            ? (['ongoing', 'upcoming', 'completed'] as const)
            : (['ongoing', 'completed'] as const)
          ).map((tab) => (
            <Button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              sx={{ ...segmentBtnSx(activeTab === tab), textTransform: 'capitalize' }}
            >
              {enableUpcomingTab ? tab : `${tab} Auction`}
            </Button>
          ))}
        </Box>

        <Stack direction="row" alignItems="center" spacing={1}>
          <Button
            type="button"
            onClick={() => setShowDateSheet(true)}
            aria-label="Edit auction date range"
            className="tabular-nums"
            sx={{
              flex: 1,
              minWidth: 0,
              minHeight: 44,
              px: 1.5,
              borderRadius: '12px',
              border: 1,
              justifyContent: 'flex-start',
              gap: 1,
              fontSize: 12,
              textTransform: 'none',
              textAlign: 'left',
              ...(filters.dateRange !== DEFAULT_AUCTION_FILTERS.dateRange
                ? {
                    borderColor: 'primary.main',
                    bgcolor: (theme) =>
                      theme.palette.mode === 'dark'
                        ? 'rgba(23, 37, 84, 0.4)'
                        : 'rgba(239, 246, 255, 0.7)',
                    color: (t) => (t.palette.mode === 'dark' ? 'primary.light' : 'primary.dark'),
                    fontWeight: 600,
                  }
                : {
                    bgcolor: 'background.paper',
                    borderColor: MOBILE_BORDER,
                    color: 'text.primary',
                  }),
            }}
          >
            <Box component="span" sx={{ color: (t) => (t.palette.mode === 'dark' ? 'primary.light' : 'primary.main'), display: 'inline-flex', flexShrink: 0 }}>
              <Calendar style={iconXs} />
            </Box>
            <Typography noWrap sx={{ fontSize: 12 }}>
              {filters.dateRange === 'DD/MM/YYYY - DD/MM/YYYY'
                ? 'All Dates (Tap to select)'
                : filters.dateRange}
            </Typography>
          </Button>
          <Button
            type="button"
            onClick={() => {
              setDraftFilters(filters);
              setShowFilterSheet(true);
            }}
            sx={{
              minHeight: 44,
              px: 1.5,
              borderRadius: '12px',
              border: 1,
              fontSize: 12,
              fontWeight: 600,
              textTransform: 'none',
              gap: 0.75,
              flexShrink: 0,
              ...(activeFilterCount > 0
                ? {
                    bgcolor: 'primary.main',
                    color: '#fff',
                    borderColor: 'primary.main',
                    boxShadow: 'none',
                    '&:hover': { bgcolor: 'primary.dark', boxShadow: 'none' },
                  }
                : {
                    bgcolor: 'background.paper',
                    borderColor: MOBILE_BORDER,
                    color: 'text.primary',
                  }),
            }}
          >
            <SlidersHorizontal style={iconXs} />
            Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
          </Button>
          <IconButton
            type="button"
            onClick={() => {
              if (onSyncAuctions) {
                onSyncAuctions(filters.dateRange);
              } else {
                onNotify('Auction list refreshed');
              }
            }}
            aria-label="Refresh auctions"
            sx={{
              width: 44,
              height: 44,
              borderRadius: '12px',
              bgcolor: 'background.paper',
              border: 1,
              borderColor: MOBILE_BORDER,
              flexShrink: 0,
            }}
          >
            <RefreshCw
              style={iconXs}
              className={isSyncingAuctions ? 'animate-spin' : undefined}
            />
          </IconButton>
        </Stack>
      </Stack>

      <Box
        ref={listScrollRef}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={finishPull}
        onMouseDown={handleMouseDown}
        className="thin-scrollbar vendx-stagger"
        sx={{
          ...mobileListScrollSx,
          opacity: contentPulse ? 0.95 : 1,
          transition: 'opacity 300ms',
        }}
      >
        {(pullDistance > 0 ||
          refreshPhase === 'syncing' ||
          refreshPhase === 'updated' ||
          isSyncingAuctions) && (
          <Box
            sx={{
              height: Math.max(
                pullDistance,
                refreshPhase === 'syncing' || isSyncingAuctions ? 44 : 0
              ),
              transition: isDraggingPull ? 'none' : 'height 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
              overflow: 'hidden',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Stack direction="row" alignItems="center" spacing={1} sx={{ fontSize: 12, fontWeight: 500, color: (t) => (t.palette.mode === 'dark' ? 'primary.light' : 'primary.dark'), py: 0.5 }}>
              <RefreshCw
                style={iconSm}
                className={
                  refreshPhase === 'syncing' || isSyncingAuctions || refreshing
                    ? 'animate-spin'
                    : undefined
                }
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
            </Stack>
          </Box>
        )}

        {unavailableState ? (
          <Paper
            elevation={0}
            sx={{
              ...cardSx,
              p: 3,
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              gap: 1.25,
              my: 2,
              alignItems: 'center',
            }}
          >
            <Box
              sx={{
                width: 44,
                height: 44,
                borderRadius: '16px',
                bgcolor: (theme) => (theme.palette.mode === 'dark' ? '#1e293b' : '#f1f5f9'),
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'warning.main',
              }}
            >
              <AlertTriangle style={iconMd} />
            </Box>
            <Box>
              <Typography sx={{ fontSize: 14, fontWeight: 700 }}>{unavailableState.title}</Typography>
              <Typography sx={{ fontSize: 12, color: 'text.secondary', mt: 0.5, lineHeight: 1.5 }}>
                {unavailableState.message}
              </Typography>
            </Box>
          </Paper>
        ) : isSyncingAuctions ? (
          <Stack spacing={1.5} aria-busy="true">
            {[0, 1, 2].map((i) => (
              <Paper
                key={i}
                elevation={0}
                sx={{ ...cardSx, p: 2, display: 'flex', flexDirection: 'column', gap: 1.25 }}
              >
                <Box className="skeleton-shimmer" sx={{ height: 14, width: 128, borderRadius: '8px' }} />
                <Box className="skeleton-shimmer" sx={{ height: 16, width: '80%', borderRadius: '8px' }} />
                <Box className="skeleton-shimmer" sx={{ height: 12, width: '50%', borderRadius: '8px' }} />
              </Paper>
            ))}
          </Stack>
        ) : filteredAuctions.length === 0 ? (
          <Paper
            elevation={0}
            sx={{
              ...cardSx,
              p: 3,
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              gap: 1.5,
              my: 2,
              alignItems: 'center',
            }}
          >
            <Box
              sx={{
                width: 44,
                height: 44,
                borderRadius: '16px',
                bgcolor: (theme) => (theme.palette.mode === 'dark' ? '#1e293b' : '#f1f5f9'),
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'text.secondary',
              }}
            >
              <Gavel style={iconMd} />
            </Box>
            <Box>
              <Typography sx={{ fontSize: 14, fontWeight: 600 }}>No {activeTab} auctions</Typography>
              <Typography sx={{ fontSize: 12, color: 'text.secondary', mt: 0.5 }}>
                {datasetMode === 'captured'
                  ? `Matches captured Auction screenshot (${filters.dateRange}, Page 0 of 0).`
                  : 'Try clearing active auction filters.'}
              </Typography>
            </Box>
            {datasetMode === 'captured' ? (
              <Button
                type="button"
                onClick={onSwitchToPreview}
                sx={{ ...primaryBtnSx, width: '100%', minHeight: 44 }}
              >
                Load Preview Auctions
              </Button>
            ) : (
              <Button
                type="button"
                onClick={() => setFilters(DEFAULT_AUCTION_FILTERS)}
                sx={{ ...primaryBtnSx, width: '100%', minHeight: 44 }}
              >
                Reset Filters
              </Button>
            )}
          </Paper>
        ) : (
          filteredAuctions.map((auc) => {
            const remaining = Math.max(0, auc.timeRemainingSeconds - tick);
            const expanded = Boolean(expandedAuctionIds[auc.id]);
            const isBidding = auc.stageCode === 30 || auc.stageCode === 50;
            return (
              <Paper key={auc.id} elevation={0} sx={{ ...cardSx, overflow: 'hidden' }}>
                <Box sx={{ p: 1.5, display: 'flex', flexDirection: 'column', gap: 1.25 }}>
                  <Stack direction="row" alignItems="flex-start" justifyContent="space-between" spacing={0.75}>
                    <Typography
                      className="tabular-nums"
                      sx={{
                        ...mobileMutedSx,
                        flex: 1,
                        minWidth: 0,
                      }}
                    >
                      {auc.auctionNumber} · {auc.auctionCategory}
                      {auc.practiceCode === 10 ? ' · Practice' : ''}
                    </Typography>
                    <Stack direction="row" alignItems="center" spacing={0.5} sx={{ flexShrink: 0 }}>
                      <Typography
                        sx={{
                          fontSize: 11,
                          fontWeight: 600,
                          lineHeight: 1.3,
                          maxWidth: 120,
                          textAlign: 'right',
                          color: isBidding
                            ? 'success.dark'
                            : auc.stageCode === 40 || auc.stageCode === 20
                              ? 'primary.main'
                              : 'text.secondary',
                        }}
                      >
                        {auc.stageLabel}
                      </Typography>
                      <IconButton
                        type="button"
                        onClick={() =>
                          setExpandedAuctionIds((prev) => ({
                            ...prev,
                            [auc.id]: !prev[auc.id],
                          }))
                        }
                        aria-label={
                          expanded ? `Collapse ${auc.auctionNumber}` : `Expand ${auc.auctionNumber}`
                        }
                        aria-expanded={expanded}
                        sx={{ width: 28, height: 28, color: 'text.secondary', mt: -0.5 }}
                      >
                        {expanded ? <ChevronUp style={iconSm} /> : <ChevronDown style={iconSm} />}
                      </IconButton>
                    </Stack>
                  </Stack>

                  <Box
                    component="button"
                    type="button"
                    onClick={() => onSelectAuction(auc)}
                    sx={{
                      width: '100%',
                      textAlign: 'left',
                      border: 0,
                      bgcolor: 'transparent',
                      cursor: 'pointer',
                      p: 0,
                      minWidth: 0,
                    }}
                  >
                    <Typography
                      sx={{
                        ...mobileTitleSx,
                        width: '100%',
                        display: 'block',
                        whiteSpace: 'normal',
                        overflowWrap: 'break-word',
                        wordBreak: 'normal',
                      }}
                    >
                      {auc.auctionName}
                    </Typography>
                    {showOriginAccount && auc.originBuyerName && (
                      <Typography sx={{ fontSize: 11, fontWeight: 600, color: 'primary.main', mt: 0.5 }}>
                        {auc.originBuyerName} · {auc.originAccountCode}
                        {auc.originPlant ? ` · ${auc.originPlant}` : ''}
                      </Typography>
                    )}
                  </Box>

                  <Box
                    component="button"
                    type="button"
                    onClick={() => onSelectAuction(auc)}
                    className="tabular-nums"
                    sx={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 1,
                      pt: 1.25,
                      border: 0,
                      borderTop: '1px solid',
                      borderColor: MOBILE_BORDER,
                      bgcolor: 'transparent',
                      cursor: 'pointer',
                    }}
                  >
                    <Stack direction="row" alignItems="center" spacing={0.5} sx={mobileMutedSx}>
                      <Clock style={{ ...iconTiny, color: '#8091a7' }} />
                      {isBidding ? formatCountdown(remaining) : auc.stageLabel}
                      {auc.currentRank ? ` · Rank #${auc.currentRank}` : ''}
                    </Stack>
                    <Stack
                      direction="row"
                      alignItems="center"
                      spacing={0.35}
                      sx={{ fontSize: 11, fontWeight: 600, color: 'primary.main', flexShrink: 0 }}
                    >
                      {isBidding ? 'Enter Room' : 'Details'}
                      <ChevronRight style={iconXs} />
                    </Stack>
                  </Box>
                </Box>

                {expanded && (
                  <Box
                    sx={{
                      ...mobileHairlineTopSx,
                      px: 1.5,
                      py: 1.5,
                      bgcolor: (theme) =>
                        theme.palette.mode === 'dark'
                          ? 'rgba(30, 41, 59, 0.4)'
                          : 'grey.50',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 1.25,
                    }}
                  >
                    <Typography sx={{ ...mobileMutedSx, fontWeight: 500, color: 'text.primary' }}>
                      {auc.categoryProduct}
                    </Typography>
                    <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.25 }}>
                      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.35, minWidth: 0 }}>
                        <Typography sx={mobileMutedSx}>Inquiry RFQ</Typography>
                        <Typography className="tabular-nums" sx={{ ...mobileTitleSx, fontSize: 12 }}>
                          {auc.inquiryRfqNumber}
                        </Typography>
                      </Box>
                      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.35, minWidth: 0 }}>
                        <Typography sx={mobileMutedSx}>Quantity · Basis</Typography>
                        <Typography className="tabular-nums" sx={{ ...mobileTitleSx, fontSize: 12 }}>
                          {auc.rfqQuantity} · {auc.basisOfAuction}
                        </Typography>
                      </Box>
                    </Box>
                    <Button
                      type="button"
                      onClick={() => onSelectAuction(auc)}
                      sx={{ ...primaryBtnSx, width: '100%' }}
                    >
                      Open Auction Dashboard
                    </Button>
                  </Box>
                )}
              </Paper>
            );
          })
        )}
      </Box>

      {showFilterSheet && (
        <Box
          className="vendx-backdrop-in"
          sx={{
            ...SHELL_OVERLAY_SX,
            bgcolor: 'rgba(2, 6, 23, 0.5)',
          }}
        >
          <Paper
            className="vendx-sheet-up"
            elevation={0}
            sx={{
              width: '100%',
              maxHeight: '84%',
              display: 'flex',
              flexDirection: 'column',
              bgcolor: 'background.paper',
              borderTop: 1,
              borderColor: MOBILE_BORDER,
              borderTopLeftRadius: sheetRadius(platform),
              borderTopRightRadius: sheetRadius(platform),
            }}
          >
            <Box sx={{ pt: 1.25, pb: 1, px: 2, borderBottom: 1, borderColor: MOBILE_BORDER }}>
              <Box
                sx={{
                  width: 40,
                  height: 4,
                  borderRadius: 999,
                  bgcolor: (theme) => (theme.palette.mode === 'dark' ? '#334155' : '#cbd5e1'),
                  mx: 'auto',
                  mb: 1.25,
                }}
              />
              <Stack direction="row" alignItems="center" justifyContent="space-between">
                <Typography sx={{ fontSize: 14, fontWeight: 700 }}>Filter Auctions</Typography>
                <IconButton
                  type="button"
                  onClick={() => setShowFilterSheet(false)}
                  aria-label="Close auction filters"
                  sx={{ width: 40, height: 40, color: 'text.secondary' }}
                >
                  <X style={iconSm} />
                </IconButton>
              </Stack>
            </Box>

            <Box
              className="thin-scrollbar"
              sx={{ flex: 1, overflowY: 'auto', p: 2, display: 'flex', flexDirection: 'column', gap: 1.5 }}
            >
              <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.25 }}>
                <Stack spacing={0.5}>
                  <Typography sx={{ fontSize: 12, fontWeight: 600 }}>Auction Number</Typography>
                  <TextField
                    fullWidth
                    value={draftFilters.auctionNumber}
                    onChange={(e) =>
                      setDraftFilters((p) => ({ ...p, auctionNumber: e.target.value }))
                    }
                    placeholder="AUC-2026..."
                    slotProps={{ input: { sx: fieldInputSx } }}
                  />
                </Stack>
                <Stack spacing={0.5}>
                  <Typography sx={{ fontSize: 12, fontWeight: 600 }}>Inquiry RFQ No.</Typography>
                  <TextField
                    fullWidth
                    value={draftFilters.inquiryRfqNumber}
                    onChange={(e) =>
                      setDraftFilters((p) => ({ ...p, inquiryRfqNumber: e.target.value }))
                    }
                    placeholder="RFQ-2026..."
                    slotProps={{ input: { sx: fieldInputSx } }}
                  />
                </Stack>
              </Box>

              <Stack spacing={0.5}>
                <Typography sx={{ fontSize: 12, fontWeight: 600 }}>Auction Name</Typography>
                <TextField
                  fullWidth
                  value={draftFilters.auctionName}
                  onChange={(e) => setDraftFilters((p) => ({ ...p, auctionName: e.target.value }))}
                  placeholder="Search auction title..."
                  slotProps={{ input: { sx: fieldInputSx } }}
                />
              </Stack>

              <Stack spacing={0.5}>
                <Typography sx={{ fontSize: 12, fontWeight: 600 }}>Category / Product</Typography>
                <TextField
                  fullWidth
                  value={draftFilters.categoryProduct}
                  onChange={(e) =>
                    setDraftFilters((p) => ({ ...p, categoryProduct: e.target.value }))
                  }
                  placeholder="Packaging, Metals..."
                  slotProps={{ input: { sx: fieldInputSx } }}
                />
              </Stack>

              <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.25 }}>
                <Stack spacing={0.5}>
                  <Typography sx={{ fontSize: 12, fontWeight: 600 }}>Auction Stage</Typography>
                  <TextField
                    select
                    fullWidth
                    value={draftFilters.stageCode}
                    onChange={(e) => setDraftFilters((p) => ({ ...p, stageCode: e.target.value }))}
                    slotProps={{ input: { sx: fieldInputSx } }}
                  >
                    <MenuItem value="All">All Stages</MenuItem>
                    <MenuItem value="20">20 · Waiting for QB Start</MenuItem>
                    <MenuItem value="30">30 · QB Ongoing</MenuItem>
                    <MenuItem value="40">40 · Waiting For Start</MenuItem>
                    <MenuItem value="50">50 · Auction Started</MenuItem>
                    <MenuItem value="60">60 · Auction Ended</MenuItem>
                    <MenuItem value="70">70 · Terminated</MenuItem>
                  </TextField>
                </Stack>
                <Stack spacing={0.5}>
                  <Typography sx={{ fontSize: 12, fontWeight: 600 }}>R2A Auction</Typography>
                  <TextField
                    select
                    fullWidth
                    value={draftFilters.r2aAuction}
                    onChange={(e) => setDraftFilters((p) => ({ ...p, r2aAuction: e.target.value }))}
                    slotProps={{ input: { sx: fieldInputSx } }}
                  >
                    <MenuItem value="All">All</MenuItem>
                    <MenuItem value="Yes">Yes</MenuItem>
                    <MenuItem value="No">No</MenuItem>
                  </TextField>
                </Stack>
              </Box>

              <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.25 }}>
                <Stack spacing={0.5}>
                  <Typography sx={{ fontSize: 12, fontWeight: 600 }}>Auction Category</Typography>
                  <TextField
                    select
                    fullWidth
                    value={draftFilters.auctionCategory}
                    onChange={(e) =>
                      setDraftFilters((p) => ({ ...p, auctionCategory: e.target.value }))
                    }
                    slotProps={{ input: { sx: fieldInputSx } }}
                  >
                    <MenuItem value="All">All</MenuItem>
                    <MenuItem value="Reverse Auction">Reverse Auction</MenuItem>
                    <MenuItem value="Forward Auction">Forward Auction</MenuItem>
                    <MenuItem value="Dutch Auction">Dutch Auction</MenuItem>
                    <MenuItem value="Knock Out">Knock Out</MenuItem>
                  </TextField>
                </Stack>
                <Stack spacing={0.5}>
                  <Typography sx={{ fontSize: 12, fontWeight: 600 }}>Basis of Auction</Typography>
                  <TextField
                    select
                    fullWidth
                    value={draftFilters.basisOfAuction}
                    onChange={(e) =>
                      setDraftFilters((p) => ({ ...p, basisOfAuction: e.target.value }))
                    }
                    slotProps={{ input: { sx: fieldInputSx } }}
                  >
                    <MenuItem value="All">All</MenuItem>
                    <MenuItem value="Item Wise">Item Wise</MenuItem>
                    <MenuItem value="Lot Wise">Lot Wise</MenuItem>
                    <MenuItem value="Total Value">Total Value</MenuItem>
                  </TextField>
                </Stack>
              </Box>

              <Stack spacing={0.5}>
                <Typography sx={{ fontSize: 12, fontWeight: 600 }}>
                  Date Range (DD/MM/YYYY - DD/MM/YYYY)
                </Typography>
                <Stack direction="row" alignItems="center" spacing={1}>
                  <TextField
                    fullWidth
                    value={draftFilters.dateRange}
                    onChange={(e) => setDraftFilters((p) => ({ ...p, dateRange: e.target.value }))}
                    placeholder="DD/MM/YYYY - DD/MM/YYYY"
                    className="tabular-nums"
                    slotProps={{ input: { sx: fieldInputSx } }}
                  />
                  <IconButton
                    type="button"
                    onClick={() => {
                      setShowFilterSheet(false);
                      setShowDateSheet(true);
                    }}
                    aria-label="Open calendar date picker"
                    sx={{
                      width: 44,
                      height: 44,
                      borderRadius: '12px',
                      border: 1,
                      borderColor: MOBILE_BORDER,
                      color: (t) => (t.palette.mode === 'dark' ? 'primary.light' : 'primary.dark'),
                      flexShrink: 0,
                    }}
                  >
                    <Calendar style={iconSm} />
                  </IconButton>
                </Stack>
              </Stack>
            </Box>

            <Box
              sx={{
                flexShrink: 0,
                p: 2,
                borderTop: 1,
                borderColor: MOBILE_BORDER,
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 1.25,
              }}
            >
              <Button
                type="button"
                onClick={() => {
                  setDraftFilters(DEFAULT_AUCTION_FILTERS);
                  setFilters(DEFAULT_AUCTION_FILTERS);
                  setShowFilterSheet(false);
                }}
                sx={{
                  minHeight: 46,
                  borderRadius: '12px',
                  border: 1,
                  borderColor: MOBILE_BORDER,
                  fontSize: 12,
                  fontWeight: 600,
                  textTransform: 'none',
                  color: 'text.primary',
                }}
              >
                Clear All
              </Button>
              <Button
                type="button"
                onClick={() => {
                  setFilters(draftFilters);
                  setShowFilterSheet(false);
                }}
                sx={{ ...primaryBtnSx, minHeight: 46 }}
              >
                Apply Filters
              </Button>
            </Box>
          </Paper>
        </Box>
      )}

      {showDateSheet && (
        <Box
          className="vendx-backdrop-in"
          sx={{
            ...SHELL_OVERLAY_SX,
            bgcolor: 'rgba(2, 6, 23, 0.5)',
          }}
          onClick={() => setShowDateSheet(false)}
        >
          <Paper
            className="vendx-sheet-up"
            elevation={0}
            onClick={(e) => e.stopPropagation()}
            sx={{
              width: '100%',
              maxHeight: '84%',
              display: 'flex',
              flexDirection: 'column',
              bgcolor: 'background.paper',
              borderTop: 1,
              borderColor: MOBILE_BORDER,
              borderTopLeftRadius: sheetRadius(platform),
              borderTopRightRadius: sheetRadius(platform),
            }}
          >
            <Box sx={{ pt: 1.25, pb: 1, px: 2, borderBottom: 1, borderColor: MOBILE_BORDER }}>
              <Box
                sx={{
                  width: 40,
                  height: 4,
                  borderRadius: 999,
                  bgcolor: (theme) => (theme.palette.mode === 'dark' ? '#334155' : '#cbd5e1'),
                  mx: 'auto',
                  mb: 1.25,
                }}
              />
              <Stack direction="row" alignItems="center" justifyContent="space-between">
                <Typography sx={{ fontSize: 14, fontWeight: 700 }}>Auction Date Range</Typography>
                <IconButton
                  type="button"
                  onClick={() => setShowDateSheet(false)}
                  aria-label="Close auction date calendar"
                  sx={{ width: 44, height: 44, color: 'text.secondary' }}
                >
                  <X style={iconSm} />
                </IconButton>
              </Stack>
            </Box>
            <Box className="thin-scrollbar" sx={{ flex: 1, overflowY: 'auto', p: 2 }}>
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
            </Box>
          </Paper>
        </Box>
      )}
    </Box>
  );
};
