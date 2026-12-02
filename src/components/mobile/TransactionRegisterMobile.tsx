import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUpDown,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  Columns3,
  Download,
  Eye,
  FileText,
  FileUp,
  Globe,
  LayoutList,
  ListFilter,
  Mail,
  MapPin,
  MoreVertical,
  Paperclip,
  Phone,
  RefreshCw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Table2,
  User,
  Wrench,
  X,
} from 'lucide-react';
import {
  Box,
  Button,
  Collapse,
  IconButton,
  MenuItem,
  Paper,
  Select,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import type { SxProps, Theme } from '@mui/material/styles';
import { HorizontalStrip } from './HorizontalStrip';
import { useReportOverlayOpen } from './MobileChromeContext';
import {
  MOBILE_BORDER,
  mobileAttachBtnSx,
  mobileCardSx,
  mobileChipBtnSx,
  mobileCancelBtnSx,
  mobileHairlineTopSx,
  mobileMutedSx,
  mobilePrimaryBtnSx,
  mobileQuotationBtnSx,
  mobileRegretBtnSx,
  mobileRegretConfirmBtnSx,
  mobileRfqActionFooterSx,
  mobileTitleSx,
  mobileToolbarSx,
  mobileUnderlineTabsSx,
  SHELL_OVERLAY_SX,
} from './mobileChromeSx';
import { RfqDateRangeCalendar } from './RfqDateRangeCalendar';
import { TransactionRegisterSkeleton } from './TransactionRegisterSkeleton';
import {
  DatasetMode,
  MobilePlatform,
  SortDirection,
  TransactionFilters,
  TransactionRecord,
  TransactionSortField,
} from '../../types/vendx';

interface TransactionRegisterMobileProps {
  platform: MobilePlatform;
  datasetMode: DatasetMode;
  records: TransactionRecord[];
  selectedRecord: TransactionRecord | null;
  onSelectRecord: (record: TransactionRecord | null) => void;
  onNotify: (msg: string) => void;
  onSwitchToPreview: () => void;
  onSyncLive?: () => Promise<void>;
  isSyncingLive?: boolean;
  topToolbarSlot?: React.ReactNode;
  showOriginAccount?: boolean;
  unifiedSurface?: boolean;
  unavailableState?: { title: string; message: string; badge?: string } | null;
  onSubmitQuotationAction?: (rec: TransactionRecord, quoteRef: string) => void;
  onSubmitRegretAction?: (rec: TransactionRecord, justification: string) => void;
}

const DEFAULT_FILTERS: TransactionFilters = {
  search: '',
  itemNameCode: '',
  dateRange: 'DD/MM/YYYY - DD/MM/YYYY',
  rfqVariation: 'All',
  rfqNo: '',
  groupRfqNo: '',
  transactionStatus: 'All',
  rfqDate: '',
  validityDate: '',
  lastAction: 'All',
  lastActionDate: '',
  destinationName: '',
  destinationCode: '',
  quotationValidityDate: '',
  quotationRefNo: '',
  category: '',
  itemizeOnly: false,
};

const ALL_COLUMNS = [
  { key: 'rfqNo', label: 'RFQ No.' },
  { key: 'groupRfqNo', label: 'Group RFQ No.' },
  { key: 'transactionStatus', label: 'Transaction Status' },
  { key: 'rfqDate', label: 'RFQ Date' },
  { key: 'validityDate', label: 'Validity Date' },
  { key: 'lastAction', label: 'Last Action' },
  { key: 'lastActionDate', label: 'Last Action Date' },
  { key: 'destinationName', label: 'Destination' },
  { key: 'destinationCode', label: 'Destination Code' },
  { key: 'quotationValidityDate', label: 'Quotation Validity' },
  { key: 'quotationRefNo', label: 'Quotation Ref No.' },
  { key: 'category', label: 'Category' },
  { key: 'variantFlags', label: 'RFQ Variant Flags' },
  { key: 'itemize', label: 'Itemize' },
] as const;

type RfqFormTab = 'rfq-details' | 'item-details' | 'additional-info';

const VendxConnectIcon: React.FC = () => (
  <Box
    component="span"
    aria-hidden="true"
    sx={{
      width: 28,
      height: 28,
      borderRadius: '8px',
      background: 'linear-gradient(to bottom right, #38bdf8, #2563eb)',
      color: '#fff',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
      boxShadow: 1,
    }}
  >
    <svg viewBox="0 0 20 20" fill="none" style={{ width: 16, height: 16 }}>
      <path
        d="M5 7.5h9.5m0 0-2.5-2.5m2.5 2.5-2.5 2.5M15 12.5H5.5m0 0 2.5-2.5m-2.5 2.5 2.5 2.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  </Box>
);

const TransactionThreadIcon: React.FC = () => (
  <Box
    component="svg"
    viewBox="0 0 20 20"
    fill="none"
    aria-hidden="true"
    sx={{
      width: 16,
      height: 16,
      color: (t) => (t.palette.mode === 'dark' ? '#e2e8f0' : '#334155'),
    }}
  >
    <rect x="3" y="3" width="14" height="14" rx="2" stroke="currentColor" strokeWidth="1.6" />
    <path d="M8 7h6M7 10h6M6 13h5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
  </Box>
);

export const TransactionRegisterMobile: React.FC<TransactionRegisterMobileProps> = ({
  platform,
  datasetMode,
  records,
  selectedRecord,
  onSelectRecord,
  onNotify,
  onSwitchToPreview,
  onSyncLive,
  isSyncingLive = false,
  topToolbarSlot,
  showOriginAccount = false,
  unifiedSurface = false,
  unavailableState = null,
  onSubmitQuotationAction,
  onSubmitRegretAction,
}) => {
  const [filters, setFilters] = useState<TransactionFilters>(DEFAULT_FILTERS);
  const [draftFilters, setDraftFilters] = useState<TransactionFilters>(DEFAULT_FILTERS);
  const [selectedPlant, setSelectedPlant] = useState<string>('All');
  const [searchPopoverOpen, setSearchPopoverOpen] = useState(false);
  const [draftItemNameCode, setDraftItemNameCode] = useState('');
  const [sortField, setSortField] = useState<TransactionSortField>('rfqDate');
  const [sortDir, setSortDir] = useState<SortDirection>('desc');
  const [rowsPerPage, setRowsPerPage] = useState<number>(25);
  const [visibleColumns, setVisibleColumns] = useState<string[]>(ALL_COLUMNS.map((c) => c.key));
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [activeSheet, setActiveSheet] = useState<
    null | 'filters' | 'sort' | 'columns' | 'export' | 'date'
  >(null);
  const [actionRecord, setActionRecord] = useState<TransactionRecord | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (!actionRecord) return;
    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && target.closest('[data-tr-action-dropdown]')) return;
      setActionRecord(null);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setActionRecord(null);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [actionRecord]);

  const [localRecords, setLocalRecords] = useState<TransactionRecord[]>(records);
  useEffect(() => {
    setLocalRecords(records);
  }, [records]);

  // Quotation, Regret & Terms Modal states
  const [quotationModalRecord, setQuotationModalRecord] = useState<TransactionRecord | null>(null);
  const [regretModalRecord, setRegretModalRecord] = useState<TransactionRecord | null>(null);
  const [termsModalRecord, setTermsModalRecord] = useState<TransactionRecord | null>(null);


  // Quotation Form Field States
  const [quoteRef, setQuoteRef] = useState('');
  const [quoteValidity, setQuoteValidity] = useState('30 Days');
  const [quotePaymentTerms, setQuotePaymentTerms] = useState('30 Days Net');
  const [quoteRemarks, setQuoteRemarks] = useState('');
  const [quoteHasAttachment, setQuoteHasAttachment] = useState(true);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [quoteItems, setQuoteItems] = useState<
    Array<{
      id: string;
      name: string;
      code: string;
      qty: string;
      rate: string;
      discount: string;
      gst: string;
      leadDays: string;
    }>
  >([]);

  // Regret Form States
  const [regretReason, setRegretReason] = useState('Unable to meet technical specification');
  const [regretRemarks, setRegretRemarks] = useState('');

  const handleOpenQuotation = (rec: TransactionRecord) => {
    const defaultRef = `QT-2026-${rec.rfqNo.replace(/[^0-9]/g, '').slice(-4) || '9042'}-${Math.floor(100 + Math.random() * 899)}`;
    setQuoteRef(defaultRef);
    setQuoteValidity('30 Days');
    setQuotePaymentTerms(rec.rfqForm?.additionalInfo.paymentTerms || '30 Days Net');
    setQuoteRemarks('Quoted prices are firm and valid for 30 days.');
    setQuoteHasAttachment(true);
    setQuoteError(null);

    const items =
      rec.rfqForm?.items && rec.rfqForm.items.length > 0
        ? rec.rfqForm.items.map((it, idx) => ({
            id: it.id,
            name: it.itemName,
            code: it.itemCode,
            qty: it.proposedOrderQuantity || '100 NOS',
            rate: idx === 0 ? '2450.00' : '1820.00',
            discount: '0',
            gst: '18',
            leadDays: '15',
          }))
        : [
            {
              id: 'item-default-1',
              name: rec.categoryName || 'Material Supply',
              code: rec.destinationCode || 'MAT-001',
              qty: '100 NOS',
              rate: '1500.00',
              discount: '0',
              gst: '18',
              leadDays: '15',
            },
          ];
    setQuoteItems(items);
    setQuotationModalRecord(rec);
  };

  /** Single entry point — every Regret control must call this (any detail path / status). */
  const handleOpenRegret = (rec: TransactionRecord) => {
    setRegretReason('Unable to meet technical specification');
    setRegretRemarks('');
    setRegretModalRecord(rec);
  };

  const renderRfqActionFooter = (record: TransactionRecord) => (
    <Box sx={mobileRfqActionFooterSx}>
      <Stack spacing={1.25}>
        <Button
          type="button"
          onClick={() => setTermsModalRecord(record)}
          sx={{
            alignSelf: 'flex-start',
            p: 0,
            minWidth: 0,
            fontSize: 12,
            fontWeight: 600,
            color: 'primary.main',
            textTransform: 'none',
            '&:hover': { textDecoration: 'underline', bgcolor: 'transparent' },
          }}
        >
          View Terms and Conditions
        </Button>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
          <Button
            type="button"
            onClick={() => handleOpenRegret(record)}
            variant="contained"
            sx={mobileRegretBtnSx}
          >
            REGRET
          </Button>
          <Button
            type="button"
            onClick={() => handleOpenQuotation(record)}
            variant="contained"
            sx={mobileQuotationBtnSx}
          >
            QUOTATION
          </Button>
        </Box>
      </Stack>
    </Box>
  );

  const handleSubmitQuotation = () => {
    if (!quotationModalRecord) return;
    for (const it of quoteItems) {
      if (!it.rate || Number(it.rate) <= 0) {
        setQuoteError(`Please enter a valid rate for ${it.name}`);
        return;
      }
    }
    const rfqId = quotationModalRecord.id;
    const finalRef = quoteRef.trim() || `QT-2026-${Date.now().toString().slice(-5)}`;

    setLocalRecords((prev) =>
      prev.map((r) =>
        r.id === rfqId
          ? {
              ...r,
              lastAction: 'Off. Quoted',
              quotationRefNo: finalRef,
              transactionStatus: 'Ongoing',
            }
          : r
      )
    );

    if (selectedRecord && selectedRecord.id === rfqId) {
      onSelectRecord({
        ...selectedRecord,
        lastAction: 'Off. Quoted',
        quotationRefNo: finalRef,
        transactionStatus: 'Ongoing',
      });
    }

    onSubmitQuotationAction?.(quotationModalRecord, finalRef);
    onNotify(`Quotation ${finalRef} submitted for ${quotationModalRecord.rfqNo}`);
    setQuotationModalRecord(null);
  };

  const handleConfirmRegret = () => {
    if (!regretModalRecord) return;
    const rfqId = regretModalRecord.id;
    const justification = regretRemarks ? `${regretReason}: ${regretRemarks}` : regretReason;

    setLocalRecords((prev) =>
      prev.map((r) =>
        r.id === rfqId
          ? {
              ...r,
              lastAction: 'Regretted',
              quotationJustification: justification,
            }
          : r
      )
    );

    if (selectedRecord && selectedRecord.id === rfqId) {
      onSelectRecord({
        ...selectedRecord,
        lastAction: 'Regretted',
        quotationJustification: justification,
      });
    }

    onSubmitRegretAction?.(regretModalRecord, justification);
    onNotify(`Regret submitted for ${regretModalRecord.rfqNo}`);
    setRegretModalRecord(null);
  };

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

  useEffect(() => {
    return () => {
      if (updatedResetTimerRef.current !== null) {
        window.clearTimeout(updatedResetTimerRef.current);
      }
    };
  }, []);

  // View RFQ Form states
  const [rfqTab, setRfqTab] = useState<RfqFormTab>('rfq-details');
  const [vendorExpanded, setVendorExpanded] = useState(false);
  const [buyerExpanded, setBuyerExpanded] = useState(false);
  const [threadOpen, setThreadOpen] = useState(false);
  const [itemViewMode, setItemViewMode] = useState<'cards' | 'table'>('cards');
  const [expandedItemIds, setExpandedItemIds] = useState<Record<string, boolean>>({});
  const [selectedLanguage, setSelectedLanguage] = useState('Select Language');

  useReportOverlayOpen(
    Boolean(
      activeSheet ||
        quotationModalRecord ||
        regretModalRecord ||
        termsModalRecord ||
        searchPopoverOpen ||
        actionRecord ||
        threadOpen
    )
  );

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.itemNameCode.trim()) count++;
    if (filters.rfqNo.trim()) count++;
    if (filters.groupRfqNo.trim()) count++;
    if (filters.transactionStatus !== 'All') count++;
    if (filters.rfqDate.trim()) count++;
    if (filters.validityDate.trim()) count++;
    if (filters.lastAction !== 'All') count++;
    if (filters.lastActionDate.trim()) count++;
    if (filters.destinationName.trim()) count++;
    if (filters.destinationCode.trim()) count++;
    if (filters.quotationValidityDate.trim()) count++;
    if (filters.quotationRefNo.trim()) count++;
    if (filters.category.trim()) count++;
    if (filters.itemizeOnly) count++;
    if (filters.dateRange !== 'DD/MM/YYYY - DD/MM/YYYY') count++;
    return count;
  }, [filters]);

  const parseDmy = (val: string): number => {
    const parts = val.split('/');
    if (parts.length !== 3) return 0;
    return Number(`${parts[2]}${parts[1]}${parts[0]}`) || 0;
  };

  const plantOptions = useMemo(() => {
    const set = new Set<string>();
    for (const r of localRecords) {
      const label = r.originPlant || r.destinationName;
      if (label) set.add(label);
    }
    return ['All', ...Array.from(set)];
  }, [localRecords]);

  useEffect(() => {
    if (selectedPlant !== 'All' && !plantOptions.includes(selectedPlant)) {
      setSelectedPlant('All');
    }
  }, [plantOptions, selectedPlant]);

  const filteredRecords = useMemo(() => {
    const base = datasetMode === 'captured' ? [] : localRecords;
    const q = filters.search.trim().toLowerCase();

    return base
      .filter((r) => {
        const itemsText =
          r.rfqForm?.items
            .map((it) => `${it.itemName} ${it.itemCode} ${it.hsn} ${it.longText}`)
            .join(' ') ?? '';
        const catText = `${r.categoryName ?? ''} ${r.categoryCode ?? ''}`;
        const flagsText = (r.rfqVariantFlags ?? []).join(' ');

        if (selectedPlant !== 'All') {
          const recPlant = r.originPlant || r.destinationName;
          if (recPlant !== selectedPlant) return false;
        }

        if (q) {
          const hay =
            `${r.rfqNo} ${r.groupRfqNo} ${r.transactionStatus} ${r.lastAction} ${r.destinationName} ${r.destinationCode} ${r.quotationRefNo} ${catText} ${flagsText} ${itemsText} ${r.originBuyerName ?? ''} ${r.originAccountCode ?? ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        if (
          filters.itemNameCode.trim() &&
          !`${itemsText} ${catText}`.toLowerCase().includes(filters.itemNameCode.trim().toLowerCase())
        ) {
          return false;
        }
        if (filters.rfqNo && !r.rfqNo.toLowerCase().includes(filters.rfqNo.toLowerCase())) return false;
        if (filters.groupRfqNo && !r.groupRfqNo.toLowerCase().includes(filters.groupRfqNo.toLowerCase()))
          return false;
        if (
          filters.transactionStatus !== 'All' &&
          r.transactionStatus.toLowerCase() !== filters.transactionStatus.toLowerCase()
        )
          return false;
        if (filters.rfqDate && !r.rfqDate.includes(filters.rfqDate)) return false;
        if (filters.validityDate && !r.validityDate.includes(filters.validityDate)) return false;
        if (filters.lastAction !== 'All' && r.lastAction !== filters.lastAction) return false;
        if (filters.lastActionDate && !r.lastActionDate.includes(filters.lastActionDate))
          return false;
        if (
          filters.destinationName &&
          !r.destinationName.toLowerCase().includes(filters.destinationName.toLowerCase())
        )
          return false;
        if (
          filters.destinationCode &&
          !r.destinationCode.toLowerCase().includes(filters.destinationCode.toLowerCase())
        )
          return false;
        if (
          filters.quotationValidityDate &&
          !r.quotationValidityDate.includes(filters.quotationValidityDate)
        )
          return false;
        if (
          filters.quotationRefNo &&
          !r.quotationRefNo.toLowerCase().includes(filters.quotationRefNo.toLowerCase())
        )
          return false;
        if (
          filters.category.trim() &&
          !catText.toLowerCase().includes(filters.category.trim().toLowerCase())
        )
          return false;
        if (filters.itemizeOnly && r.itemizeFlag !== 'Y') return false;
        if (filters.dateRange && filters.dateRange !== 'DD/MM/YYYY - DD/MM/YYYY') {
          const parts = filters.dateRange.split(' - ');
          if (parts.length === 2) {
            const startNum = parseDmy(parts[0].trim());
            const endNum = parseDmy(parts[1].trim());
            const recNum = parseDmy(r.rfqDate);
            if (startNum > 0 && endNum > 0 && recNum > 0) {
              const minNum = Math.min(startNum, endNum);
              const maxNum = Math.max(startNum, endNum);
              if (recNum < minNum || recNum > maxNum) return false;
            }
          }
        }
        return true;
      })
      .sort((a, b) => {
        if (sortField === 'rfqDate' || sortField === 'validityDate' || sortField === 'lastActionDate') {
          const cmp = parseDmy(a[sortField]) - parseDmy(b[sortField]);
          return sortDir === 'asc' ? cmp : -cmp;
        }
        const cmp = String(a[sortField]).localeCompare(String(b[sortField]));
        return sortDir === 'asc' ? cmp : -cmp;
      });
  }, [datasetMode, localRecords, filters, sortField, sortDir, selectedPlant]);

  const statusToneSx = (status: TransactionRecord['transactionStatus']): SxProps<Theme> => {
    switch (status) {
      case 'Ongoing':
        return { color: 'primary.main' };
      case 'Closed':
        return { color: 'success.dark' };
      case 'Expired':
      case 'EXPIRED':
        return { color: 'error.main' };
      default:
        return { color: 'text.secondary' };
    }
  };

  const lastActionToneSx = (action: string): SxProps<Theme> => {
    if (action === 'Pending') {
      return { color: 'warning.main' };
    }
    if (action === 'Off. Requoted' || action === 'Off. Quoted' || action === 'Requoted') {
      return { color: 'success.main' };
    }
    return { color: 'text.secondary' };
  };

  /** Soft list chrome border — lighter than themeBorder (bluegrey[500]) for minimal cards */
  const borderSubtle = MOBILE_BORDER;

  const openRecordDetail = (rec: TransactionRecord) => {
    setRfqTab('rfq-details');
    setVendorExpanded(false);
    setBuyerExpanded(false);
    setExpandedItemIds({});
    setThreadOpen(false);
    onSelectRecord(rec);
  };

  const handleRefresh = async () => {
    if (refreshing || isSyncingLive || refreshPhase === 'syncing') return;

    if (updatedResetTimerRef.current !== null) {
      window.clearTimeout(updatedResetTimerRef.current);
      updatedResetTimerRef.current = null;
    }

    setRefreshing(true);
    setRefreshPhase('syncing');
    const startedAt = Date.now();

    try {
      if (onSyncLive) {
        await onSyncLive();
      } else {
        onNotify('Transaction Register synced');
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
    if (refreshPhase === 'syncing' || isSyncingLive || e.touches.length !== 1) return;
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
    if (e.button !== 0 || refreshPhase === 'syncing' || isSyncingLive) return;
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

  const sheetRadius = platform === 'android' ? '28px' : '24px';
  const fieldSx = {
    '& .MuiOutlinedInput-root': {
      borderRadius: '8px',
      bgcolor: (t: Theme) => (t.palette.mode === 'dark' ? '#0f172a' : '#fff'),
      fontSize: 12,
      minHeight: 36,
    },
    '& .MuiOutlinedInput-input': { py: 1, px: 1.25 },
  } as const;
  const mutedFieldSx = {
    '& .MuiOutlinedInput-root': {
      borderRadius: '12px',
      bgcolor: (t: Theme) => (t.palette.mode === 'dark' ? '#1e293b' : '#f8fafc'),
      fontSize: 14,
      minHeight: 44,
    },
    '& .MuiOutlinedInput-input': { py: 1.25, px: 1.5 },
  } as const;

  const renderActionModals = () => (
    <>
      {/* Quotation Submission Bottom Sheet / Modal */}
      {quotationModalRecord && (
        <Box
          className="vendx-backdrop-in"
          sx={{
            ...SHELL_OVERLAY_SX,
            bgcolor: 'rgba(2,6,23,0.6)',
            backdropFilter: 'blur(2px)',
          }}
        >
          <Paper
            className="vendx-sheet-up"
            elevation={8}
            sx={{
              width: '100%',
              maxHeight: '90%',
              display: 'flex',
              flexDirection: 'column',
              bgcolor: 'background.paper',
              borderTop: 1,
              borderColor: MOBILE_BORDER,
              borderRadius: `${sheetRadius} ${sheetRadius} 0 0`,
            }}
          >
            <Box sx={{ pt: 1.25, pb: 1.5, px: 2, borderBottom: 1, borderColor: MOBILE_BORDER, flexShrink: 0 }}>
              <Box
                sx={{
                  width: 40,
                  height: 4,
                  borderRadius: 999,
                  bgcolor: (t) => (t.palette.mode === 'dark' ? '#334155' : '#cbd5e1'),
                  mx: 'auto',
                  mb: 1.25,
                }}
              />
              <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 1 }}>
                <Box sx={{ minWidth: 0 }}>
                  <Typography
                    sx={{
                      fontSize: 10,
                      fontWeight: 700,
                      color: (t) => (t.palette.mode === 'dark' ? 'primary.light' : 'primary.main'),
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                    }}
                  >
                    Vendor Quotation Form
                  </Typography>
                  <Typography
                    component="h3"
                    className="tabular-nums"
                    sx={{
                      fontSize: 16,
                      fontWeight: 700,
                      color: 'text.primary',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {quotationModalRecord.rfqNo}
                  </Typography>
                  <Typography
                    sx={{
                      fontSize: 12,
                      color: 'text.secondary',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      mt: 0.25,
                    }}
                  >
                    {showOriginAccount && quotationModalRecord.originBuyerName
                      ? `${quotationModalRecord.originBuyerName} (${quotationModalRecord.originAccountCode}) · `
                      : ''}
                    {quotationModalRecord.destinationName} · Due {quotationModalRecord.validityDate}
                  </Typography>
                </Box>
                <IconButton
                  type="button"
                  onClick={() => setQuotationModalRecord(null)}
                  aria-label="Close Quotation Form"
                  sx={{ minWidth: 36, minHeight: 36, borderRadius: '12px', color: 'text.disabled' }}
                >
                  <X style={{ width: 20, height: 20 }} />
                </IconButton>
              </Box>
            </Box>

            <Box
              className="thin-scrollbar"
              sx={{ flex: 1, overflowY: 'auto', p: 2, display: 'flex', flexDirection: 'column', gap: 2, fontSize: 12 }}
            >
              {quoteError && (
                <Box
                  sx={{
                    p: 1.5,
                    borderRadius: '12px',
                    bgcolor: (t) => (t.palette.mode === 'dark' ? 'rgba(69,10,10,0.5)' : '#fef2f2'),
                    border: 1,
                    borderColor: (t) => (t.palette.mode === 'dark' ? '#991b1b' : '#fecaca'),
                    color: (t) => (t.palette.mode === 'dark' ? '#fca5a5' : '#b91c1c'),
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1,
                  }}
                >
                  <AlertCircle style={{ width: 16, height: 16, flexShrink: 0 }} />
                  <Box component="span">{quoteError}</Box>
                </Box>
              )}

              <Stack spacing={1.25}>
                <Box sx={{ fontSize: 12, fontWeight: 700, color: 'text.primary', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Box component="span">Line Item Pricing ({quoteItems.length})</Box>
                  <Box component="span" sx={{ fontSize: 11, fontWeight: 400, color: 'text.disabled' }}>
                    All prices in INR
                  </Box>
                </Box>

                {quoteItems.map((item, idx) => {
                  const qtyNum = parseFloat(item.qty.replace(/[^0-9.]/g, '')) || 1;
                  const rateNum = parseFloat(item.rate) || 0;
                  const discNum = parseFloat(item.discount) || 0;
                  const gstNum = parseFloat(item.gst) || 0;
                  const subtotal = qtyNum * rateNum * (1 - discNum / 100);
                  const total = subtotal * (1 + gstNum / 100);

                  return (
                    <Paper
                      key={item.id}
                      variant="outlined"
                      sx={{
                        p: 1.75,
                        borderRadius: '16px',
                        bgcolor: (t) => (t.palette.mode === 'dark' ? 'rgba(30,41,59,0.6)' : '#f8fafc'),
                        borderColor: (t) => (t.palette.mode === 'dark' ? '#334155' : '#e2e8f0'),
                      }}
                    >
                      <Stack spacing={1.5}>
                        <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 1 }}>
                          <Box sx={{ minWidth: 0 }}>
                            <Typography sx={{ fontSize: 10, fontWeight: 600, color: 'text.disabled' }}>
                              Item #{idx + 1}
                            </Typography>
                            <Typography
                              sx={{
                                fontWeight: 600,
                                color: 'text.primary',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {item.name}
                            </Typography>
                            <Typography className="tabular-nums" sx={{ fontSize: 11, color: 'text.secondary' }}>
                              {item.code} · Qty: {item.qty}
                            </Typography>
                          </Box>
                          <Box sx={{ textAlign: 'right', flexShrink: 0 }}>
                            <Typography sx={{ fontSize: 10, color: 'text.disabled' }}>Total Landed</Typography>
                            <Typography
                              className="tabular-nums"
                              sx={{
                                fontWeight: 700,
                                fontSize: 14,
                                color: (t) => (t.palette.mode === 'dark' ? 'primary.light' : 'primary.main'),
                              }}
                            >
                              ₹{' '}
                              {total.toLocaleString('en-IN', {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })}
                            </Typography>
                          </Box>
                        </Box>

                        <Box
                          sx={{
                            display: 'grid',
                            gridTemplateColumns: '1fr 1fr',
                            gap: 1.25,
                            pt: 1,
                            borderTop: 1,
                            borderColor: (t) => (t.palette.mode === 'dark' ? '#334155' : '#e2e8f0'),
                          }}
                        >
                          <Box>
                            <Typography sx={{ fontSize: 10, fontWeight: 600, color: (t) => (t.palette.mode === 'dark' ? '#cbd5e1' : '#475569'), mb: 0.5 }}>
                              Unit Basic Rate (₹) *
                            </Typography>
                            <TextField
                              type="number"
                              size="small"
                              fullWidth
                              value={item.rate}
                              onChange={(e) => {
                                const val = e.target.value;
                                setQuoteItems((prev) =>
                                  prev.map((it) => (it.id === item.id ? { ...it, rate: val } : it))
                                );
                              }}
                              placeholder="0.00"
                              inputProps={{ min: 0, step: 0.01, className: 'tabular-nums' }}
                              sx={{ ...fieldSx, '& .MuiOutlinedInput-input': { ...fieldSx['& .MuiOutlinedInput-input'], fontWeight: 600 } }}
                            />
                          </Box>
                          <Box>
                            <Typography sx={{ fontSize: 10, fontWeight: 600, color: (t) => (t.palette.mode === 'dark' ? '#cbd5e1' : '#475569'), mb: 0.5 }}>
                              Discount (%)
                            </Typography>
                            <TextField
                              type="number"
                              size="small"
                              fullWidth
                              value={item.discount}
                              onChange={(e) => {
                                const val = e.target.value;
                                setQuoteItems((prev) =>
                                  prev.map((it) => (it.id === item.id ? { ...it, discount: val } : it))
                                );
                              }}
                              placeholder="0"
                              inputProps={{ min: 0, max: 100, className: 'tabular-nums' }}
                              sx={fieldSx}
                            />
                          </Box>
                          <Box>
                            <Typography sx={{ fontSize: 10, fontWeight: 600, color: (t) => (t.palette.mode === 'dark' ? '#cbd5e1' : '#475569'), mb: 0.5 }}>
                              GST Rate (%)
                            </Typography>
                            <Select
                              size="small"
                              fullWidth
                              value={item.gst}
                              onChange={(e) => {
                                const val = String(e.target.value);
                                setQuoteItems((prev) =>
                                  prev.map((it) => (it.id === item.id ? { ...it, gst: val } : it))
                                );
                              }}
                              className="tabular-nums"
                              sx={{
                                borderRadius: '8px',
                                bgcolor: (t) => (t.palette.mode === 'dark' ? '#0f172a' : '#fff'),
                                fontSize: 12,
                                minHeight: 36,
                                '& .MuiSelect-select': { py: 1, px: 1 },
                              }}
                            >
                              <MenuItem value="0">0% (Nil)</MenuItem>
                              <MenuItem value="5">5%</MenuItem>
                              <MenuItem value="12">12%</MenuItem>
                              <MenuItem value="18">18% (Standard)</MenuItem>
                              <MenuItem value="28">28%</MenuItem>
                            </Select>
                          </Box>
                          <Box>
                            <Typography sx={{ fontSize: 10, fontWeight: 600, color: (t) => (t.palette.mode === 'dark' ? '#cbd5e1' : '#475569'), mb: 0.5 }}>
                              Delivery Lead (Days)
                            </Typography>
                            <TextField
                              type="number"
                              size="small"
                              fullWidth
                              value={item.leadDays}
                              onChange={(e) => {
                                const val = e.target.value;
                                setQuoteItems((prev) =>
                                  prev.map((it) => (it.id === item.id ? { ...it, leadDays: val } : it))
                                );
                              }}
                              placeholder="15"
                              inputProps={{ min: 1, className: 'tabular-nums' }}
                              sx={fieldSx}
                            />
                          </Box>
                        </Box>
                      </Stack>
                    </Paper>
                  );
                })}
              </Stack>

              <Paper
                variant="outlined"
                sx={{
                  p: 1.75,
                  borderRadius: '16px',
                  bgcolor: 'background.paper',
                  borderColor: MOBILE_BORDER,
                }}
              >
                <Stack spacing={1.5}>
                  <Typography sx={{ fontSize: 12, fontWeight: 700, color: 'text.primary' }}>
                    Commercial Terms & Reference
                  </Typography>

                  <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.25 }}>
                    <Box>
                      <Typography sx={{ fontSize: 10, fontWeight: 600, color: (t) => (t.palette.mode === 'dark' ? '#cbd5e1' : '#475569'), mb: 0.5 }}>
                        Quotation Ref No. *
                      </Typography>
                      <TextField
                        size="small"
                        fullWidth
                        value={quoteRef}
                        onChange={(e) => setQuoteRef(e.target.value)}
                        placeholder="QT-2026-..."
                        inputProps={{ className: 'tabular-nums' }}
                        sx={{ ...mutedFieldSx, '& .MuiOutlinedInput-input': { ...mutedFieldSx['& .MuiOutlinedInput-input'], fontWeight: 600 } }}
                      />
                    </Box>
                    <Box>
                      <Typography sx={{ fontSize: 10, fontWeight: 600, color: (t) => (t.palette.mode === 'dark' ? '#cbd5e1' : '#475569'), mb: 0.5 }}>
                        Quote Validity
                      </Typography>
                      <TextField
                        size="small"
                        fullWidth
                        value={quoteValidity}
                        onChange={(e) => setQuoteValidity(e.target.value)}
                        placeholder="30 Days"
                        inputProps={{ className: 'tabular-nums' }}
                        sx={mutedFieldSx}
                      />
                    </Box>
                  </Box>

                  <Box>
                    <Typography sx={{ fontSize: 10, fontWeight: 600, color: (t) => (t.palette.mode === 'dark' ? '#cbd5e1' : '#475569'), mb: 0.5 }}>
                      Payment Terms
                    </Typography>
                    <TextField
                      size="small"
                      fullWidth
                      value={quotePaymentTerms}
                      onChange={(e) => setQuotePaymentTerms(e.target.value)}
                      placeholder="30 Days Net"
                      sx={mutedFieldSx}
                    />
                  </Box>

                  <Box>
                    <Typography sx={{ fontSize: 10, fontWeight: 600, color: (t) => (t.palette.mode === 'dark' ? '#cbd5e1' : '#475569'), mb: 0.5 }}>
                      Vendor Remarks / Notes
                    </Typography>
                    <TextField
                      multiline
                      minRows={2}
                      fullWidth
                      value={quoteRemarks}
                      onChange={(e) => setQuoteRemarks(e.target.value)}
                      placeholder="Provide any additional specifications, warranty, or delivery remarks..."
                      sx={{
                        '& .MuiOutlinedInput-root': {
                          borderRadius: '8px',
                          bgcolor: (t) => (t.palette.mode === 'dark' ? '#1e293b' : '#f8fafc'),
                          fontSize: 12,
                        },
                      }}
                    />
                  </Box>

                  <Box sx={{ pt: 1, borderTop: 1, borderColor: MOBILE_BORDER }}>
                    <Typography sx={{ fontSize: 10, fontWeight: 600, color: (t) => (t.palette.mode === 'dark' ? '#cbd5e1' : '#475569'), mb: 0.75 }}>
                      Attached Quotation Document
                    </Typography>
                    <Box
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        p: 1.25,
                        borderRadius: '12px',
                        bgcolor: (t) => (t.palette.mode === 'dark' ? 'rgba(30,41,59,0.8)' : '#f8fafc'),
                        border: 1,
                        borderColor: (t) => (t.palette.mode === 'dark' ? '#334155' : '#e2e8f0'),
                      }}
                    >
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0 }}>
                        <Box component="span" sx={{ color: (t) => (t.palette.mode === 'dark' ? 'primary.light' : 'primary.main'), display: 'inline-flex', flexShrink: 0 }}>
                          <FileUp style={{ width: 16, height: 16 }} />
                        </Box>
                        <Typography
                          sx={{
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                            fontSize: 11,
                            fontWeight: 500,
                            color: (t) => (t.palette.mode === 'dark' ? '#e2e8f0' : '#1e293b'),
                          }}
                        >
                          {quoteHasAttachment
                            ? `Quotation_Offer_${quotationModalRecord.rfqNo.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`
                            : 'No document attached'}
                        </Typography>
                      </Box>
                      <Button
                        type="button"
                        onClick={() => setQuoteHasAttachment((v) => !v)}
                        sx={{
                          minWidth: 0,
                          p: 0,
                          ml: 1,
                          flexShrink: 0,
                          fontSize: 11,
                          fontWeight: 600,
                          color: (t) => (t.palette.mode === 'dark' ? 'primary.light' : 'primary.main'),
                          textTransform: 'none',
                        }}
                      >
                        {quoteHasAttachment ? 'Remove' : 'Attach'}
                      </Button>
                    </Box>
                  </Box>
                </Stack>
              </Paper>
            </Box>

            <Box
              sx={{
                p: 2,
                borderTop: 1,
                borderColor: MOBILE_BORDER,
                flexShrink: 0,
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 1.5,
                bgcolor: 'background.paper',
              }}
            >
              <Button
                type="button"
                onClick={() => setQuotationModalRecord(null)}
                variant="outlined"
                sx={{ ...mobileCancelBtnSx, minHeight: 44, borderRadius: '12px' }}
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleSubmitQuotation}
                variant="contained"
                sx={{ ...mobilePrimaryBtnSx, minHeight: 44, borderRadius: '12px' }}
              >
                <Check style={{ width: 16, height: 16 }} />
                Submit Quote
              </Button>
            </Box>
          </Paper>
        </Box>
      )}

      {/* Regret Confirmation Modal */}
      {regretModalRecord && (
        <Box
          className="vendx-backdrop-in"
          sx={{
            ...SHELL_OVERLAY_SX,
            bgcolor: 'rgba(2,6,23,0.6)',
            backdropFilter: 'blur(2px)',
            alignItems: 'center',
            justifyContent: 'center',
            p: 2,
          }}
        >
          <Paper
            className="vendx-dialog-pop"
            elevation={8}
            sx={{
              width: '100%',
              maxWidth: 340,
              bgcolor: 'background.paper',
              border: 1,
              borderColor: MOBILE_BORDER,
              borderRadius: '16px',
              p: 2,
            }}
          >
            <Stack spacing={1.75}>
              <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 1 }}>
                <Box sx={{ minWidth: 0 }}>
                  <Typography
                    sx={{
                      fontSize: 10,
                      fontWeight: 700,
                      color: (t) => (t.palette.mode === 'dark' ? '#f87171' : '#dc2626'),
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                    }}
                  >
                    RFQ Participation
                  </Typography>
                  <Typography component="h3" sx={{ fontSize: 16, fontWeight: 700, color: 'text.primary', mt: 0.25 }}>
                    Submit Regret
                  </Typography>
                </Box>
                <IconButton
                  type="button"
                  onClick={() => setRegretModalRecord(null)}
                  sx={{ minWidth: 32, minHeight: 32, color: 'text.disabled' }}
                >
                  <X style={{ width: 16, height: 16 }} />
                </IconButton>
              </Box>

              <Typography className="tabular-nums" sx={{ fontSize: 12, color: 'text.secondary', lineHeight: 1.625 }}>
                {regretModalRecord.rfqNo} · Confirming regret declines this inquiry and alerts the buyer desk.
              </Typography>

              <Box>
                <Typography sx={{ fontSize: 12, fontWeight: 600, color: (t) => (t.palette.mode === 'dark' ? '#e2e8f0' : '#334155'), mb: 0.5 }}>
                  Reason for Regret *
                </Typography>
                <Select
                  size="small"
                  fullWidth
                  value={regretReason}
                  onChange={(e) => setRegretReason(String(e.target.value))}
                  sx={{
                    borderRadius: '12px',
                    bgcolor: (t) => (t.palette.mode === 'dark' ? '#1e293b' : '#f8fafc'),
                    fontSize: 12,
                    minHeight: 40,
                  }}
                >
                  <MenuItem value="Unable to meet technical specification">
                    Unable to meet technical specification
                  </MenuItem>
                  <MenuItem value="Production capacity fully committed">
                    Production capacity fully committed
                  </MenuItem>
                  <MenuItem value="Delivery schedule too tight">Delivery schedule too tight</MenuItem>
                  <MenuItem value="Commercial / Payment terms not acceptable">
                    Commercial / Payment terms not acceptable
                  </MenuItem>
                  <MenuItem value="Raw material cost volatility">Raw material cost volatility</MenuItem>
                  <MenuItem value="Other business reasons">Other business reasons</MenuItem>
                </Select>
              </Box>

              <Box>
                <Typography sx={{ fontSize: 12, fontWeight: 600, color: (t) => (t.palette.mode === 'dark' ? '#e2e8f0' : '#334155'), mb: 0.5 }}>
                  Additional Remarks (Optional)
                </Typography>
                <TextField
                  multiline
                  minRows={3}
                  fullWidth
                  value={regretRemarks}
                  onChange={(e) => setRegretRemarks(e.target.value)}
                  placeholder="Specific justification for the buyer..."
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      borderRadius: '12px',
                      bgcolor: (t) => (t.palette.mode === 'dark' ? '#1e293b' : '#f8fafc'),
                      fontSize: 12,
                    },
                  }}
                />
              </Box>

              <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.25, pt: 0.5 }}>
                <Button
                  type="button"
                  onClick={() => setRegretModalRecord(null)}
                  variant="outlined"
                  sx={{ ...mobileCancelBtnSx, minHeight: 42, borderRadius: '12px' }}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  onClick={handleConfirmRegret}
                  variant="contained"
                  sx={mobileRegretConfirmBtnSx}
                >
                  CONFIRM REGRET
                </Button>
              </Box>
            </Stack>
          </Paper>
        </Box>
      )}

      {/* Terms and Conditions Sheet */}
      {termsModalRecord && (
        <Box
          className="vendx-backdrop-in"
          sx={{
            ...SHELL_OVERLAY_SX,
            // keep legacy keys overwritten below
            zIndex: 1300,
            bgcolor: 'rgba(2,6,23,0.6)',
            backdropFilter: 'blur(2px)',
            display: 'flex',
            alignItems: 'flex-end',
          }}
        >
          <Paper
            className="vendx-sheet-up"
            elevation={8}
            sx={{
              width: '100%',
              maxHeight: '85%',
              display: 'flex',
              flexDirection: 'column',
              bgcolor: 'background.paper',
              borderTop: 1,
              borderColor: MOBILE_BORDER,
              borderRadius: `${sheetRadius} ${sheetRadius} 0 0`,
            }}
          >
            <Box sx={{ pt: 1.25, pb: 1.5, px: 2, borderBottom: 1, borderColor: MOBILE_BORDER, flexShrink: 0 }}>
              <Box
                sx={{
                  width: 40,
                  height: 4,
                  borderRadius: 999,
                  bgcolor: (t) => (t.palette.mode === 'dark' ? '#334155' : '#cbd5e1'),
                  mx: 'auto',
                  mb: 1.25,
                }}
              />
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Box component="span" sx={{ color: (t) => (t.palette.mode === 'dark' ? 'primary.light' : 'primary.main'), display: 'inline-flex', flexShrink: 0 }}>
                    <ShieldCheck style={{ width: 16, height: 16 }} />
                  </Box>
                  <Typography component="h3" sx={{ fontSize: 14, fontWeight: 700, color: 'text.primary' }}>
                    Terms & Conditions
                  </Typography>
                </Box>
                <IconButton
                  type="button"
                  onClick={() => setTermsModalRecord(null)}
                  sx={{ minWidth: 36, minHeight: 36, color: 'text.disabled' }}
                >
                  <X style={{ width: 16, height: 16 }} />
                </IconButton>
              </Box>
              <Typography className="tabular-nums" sx={{ fontSize: 11, color: 'text.secondary', mt: 0.25 }}>
                RFQ No: {termsModalRecord.rfqNo}
              </Typography>
            </Box>

            <Box
              className="thin-scrollbar"
              sx={{
                flex: 1,
                overflowY: 'auto',
                p: 2,
                display: 'flex',
                flexDirection: 'column',
                gap: 1.75,
                fontSize: 12,
                lineHeight: 1.625,
                color: (t) => (t.palette.mode === 'dark' ? '#cbd5e1' : '#334155'),
              }}
            >
              {[
                {
                  title: '1. Quotation Validity & Pricing',
                  body: 'Prices submitted must remain firm and binding for a minimum period of 30 days from the RFQ deadline. Any subsequent price escalation will not be entertained.',
                },
                {
                  title: '2. Quality Compliance & Inspection',
                  body: 'All materials must strictly conform to specified technical drawings, HSN, and chemical/physical parameters. Buyer reserves the right to conduct pre-dispatch inspection.',
                },
                {
                  title: '3. Delivery Schedule & Liquidated Damages',
                  body: 'Timely delivery is of the essence. In case of delay, liquidated damages at 0.5% per week (up to 5% maximum) may be deducted from the invoice amount.',
                },
                {
                  title: '4. Payment & Billing Terms',
                  body: 'Invoices must reference the official Purchase Order number and include valid e-way bills. Payments will be disbursed per agreed credit days post GRN creation.',
                },
                {
                  title: '5. Confidentiality & Intellectual Property',
                  body: 'The vendor agrees to keep all drawings, part specifications, and pricing strictly confidential without disclosure to any third party.',
                },
              ].map((section) => (
                <Paper
                  key={section.title}
                  variant="outlined"
                  sx={{
                    p: 1.5,
                    borderRadius: '12px',
                    bgcolor: (t) => (t.palette.mode === 'dark' ? 'rgba(30,41,59,0.6)' : '#f8fafc'),
                    borderColor: (t) => (t.palette.mode === 'dark' ? '#334155' : '#e2e8f0'),
                  }}
                >
                  <Typography sx={{ fontWeight: 700, color: 'text.primary', mb: 0.5 }}>{section.title}</Typography>
                  <Typography component="p" sx={{ fontSize: 12, m: 0 }}>
                    {section.body}
                  </Typography>
                </Paper>
              ))}
            </Box>

            <Box sx={{ p: 2, borderTop: 1, borderColor: MOBILE_BORDER, flexShrink: 0, bgcolor: 'background.paper' }}>
              <Button
                type="button"
                fullWidth
                onClick={() => {
                  onNotify('Terms and conditions acknowledged');
                  setTermsModalRecord(null);
                }}
                variant="contained"
                sx={{ ...mobilePrimaryBtnSx, minHeight: 44, borderRadius: '12px' }}
              >
                <CheckCircle2 style={{ width: 16, height: 16 }} />
                I Understand & Acknowledge
              </Button>
            </Box>
          </Paper>
        </Box>
      )}
    </>
  );

  // Detail Screen: Mobile View RFQ Form + Grid Fallback for rows without form payload
  if (selectedRecord) {
    const rfqForm = selectedRecord.rfqForm;

    if (!rfqForm) {
      const metaLabelSx = { fontSize: 11, color: 'text.secondary' } as const;
      const metaValueSx = { fontWeight: 600, mt: 0.25, fontSize: 12, color: 'text.primary' } as const;
      return (
        <Box sx={{ position: 'relative', flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
          <Box className="thin-scrollbar" sx={{ flex: 1, overflowY: 'auto', px: 2, pt: 1.75, pb: 3 }}>
            <Paper
              variant="outlined"
              sx={{ ...mobileCardSx, p: 2 }}
            >
              <Stack spacing={1.25}>
                <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 1 }}>
                  <Box sx={{ minWidth: 0 }}>
                    <Typography sx={metaLabelSx}>View RFQ Form</Typography>
                    <Typography
                      component="h2"
                      className="tabular-nums"
                      sx={{ fontSize: 16, fontWeight: 700, letterSpacing: '-0.025em', mt: 0.25, wordBreak: 'break-all' }}
                    >
                      {selectedRecord.rfqNo}
                    </Typography>
                  </Box>
                  <Typography
                    component="span"
                    sx={{ fontSize: 12, fontWeight: 700, flexShrink: 0, ...statusToneSx(selectedRecord.transactionStatus) }}
                  >
                    {selectedRecord.transactionStatus}
                  </Typography>
                </Box>

                <Box
                  sx={{
                    pt: 1.25,
                    borderTop: 1,
                    borderColor: MOBILE_BORDER,
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: 1.5,
                    fontSize: 12,
                  }}
                >
                  <Box>
                    <Typography sx={metaLabelSx}>Group RFQ No.</Typography>
                    <Typography className="tabular-nums" sx={metaValueSx}>{selectedRecord.groupRfqNo}</Typography>
                  </Box>
                  <Box>
                    <Typography sx={metaLabelSx}>RFQ Date</Typography>
                    <Typography className="tabular-nums" sx={metaValueSx}>{selectedRecord.rfqDate}</Typography>
                  </Box>
                  <Box>
                    <Typography sx={metaLabelSx}>Validity Date</Typography>
                    <Typography className="tabular-nums" sx={metaValueSx}>{selectedRecord.validityDate}</Typography>
                  </Box>
                  <Box>
                    <Typography sx={metaLabelSx}>Last Action</Typography>
                    <Typography sx={{ ...metaValueSx, ...lastActionToneSx(selectedRecord.lastAction) }}>
                      {selectedRecord.lastAction}
                    </Typography>
                  </Box>
                  <Box>
                    <Typography sx={metaLabelSx}>Last Action Date</Typography>
                    <Typography className="tabular-nums" sx={metaValueSx}>{selectedRecord.lastActionDate}</Typography>
                  </Box>
                  <Box>
                    <Typography sx={metaLabelSx}>Quotation Validity Date</Typography>
                    <Typography className="tabular-nums" sx={metaValueSx}>{selectedRecord.quotationValidityDate}</Typography>
                  </Box>
                  <Box>
                    <Typography sx={metaLabelSx}>Destination Code</Typography>
                    <Typography className="font-mono" sx={metaValueSx}>{selectedRecord.destinationCode}</Typography>
                  </Box>
                  <Box>
                    <Typography sx={metaLabelSx}>Quotation Ref No.</Typography>
                    <Typography className="tabular-nums" sx={metaValueSx}>{selectedRecord.quotationRefNo}</Typography>
                  </Box>
                </Box>

                <Stack spacing={1.25} sx={{ pt: 1.25, borderTop: 1, borderColor: MOBILE_BORDER, fontSize: 12 }}>
                  <Box>
                    <Typography sx={metaLabelSx}>Destination</Typography>
                    <Typography sx={metaValueSx}>
                      {selectedRecord.destinations && selectedRecord.destinations.length > 0
                        ? selectedRecord.destinations.join(' · ')
                        : selectedRecord.destinationName}
                    </Typography>
                  </Box>

                  {(selectedRecord.categoryName || selectedRecord.categoryCode) && (
                    <Box>
                      <Typography sx={metaLabelSx}>Category</Typography>
                      <Typography sx={metaValueSx}>
                        {selectedRecord.categoryName}
                        {selectedRecord.categoryCode ? ` (${selectedRecord.categoryCode})` : ''}
                      </Typography>
                    </Box>
                  )}

                  {(selectedRecord.itemizeFlag === 'Y' ||
                    (selectedRecord.rfqVariantFlags && selectedRecord.rfqVariantFlags.length > 0)) && (
                    <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.5 }}>
                      {selectedRecord.itemizeFlag === 'Y' && (
                        <Box>
                          <Typography sx={metaLabelSx}>Itemize</Typography>
                          <Typography sx={metaValueSx}>IV</Typography>
                        </Box>
                      )}
                      {selectedRecord.rfqVariantFlags && selectedRecord.rfqVariantFlags.length > 0 && (
                        <Box>
                          <Typography sx={metaLabelSx}>RFQ Variant Flags</Typography>
                          <Typography sx={metaValueSx}>{selectedRecord.rfqVariantFlags.join(' · ')}</Typography>
                        </Box>
                      )}
                    </Box>
                  )}

                  {selectedRecord.quotationJustification && (
                    <Box>
                      <Typography sx={metaLabelSx}>Justification</Typography>
                      <Typography sx={{ fontWeight: 500, mt: 0.25, fontSize: 12, color: (t) => (t.palette.mode === 'dark' ? '#e2e8f0' : '#1e293b') }}>
                        {selectedRecord.quotationJustification}
                      </Typography>
                    </Box>
                  )}
                </Stack>
              </Stack>
            </Paper>
          </Box>

          {renderRfqActionFooter(selectedRecord)}

          {renderActionModals()}
        </Box>
      );
    }

    const detailLabelSx = { ...mobileMutedSx, fontWeight: 500 } as const;
    const detailValueSx = { fontWeight: 500, color: 'text.primary', fontSize: 12, lineHeight: 1.4 } as const;
    const avatarSx = {
      width: 40,
      height: 40,
      borderRadius: '9999px',
      bgcolor: 'primary.main',
      color: '#fff',
      fontWeight: 700,
      fontSize: 14,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    } as const;
    const iconMutedStyle = { width: 14, height: 14, color: '#8091a7', flexShrink: 0, marginTop: 2 } as const;

    return (
      <Box sx={{ position: 'relative', flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0, bgcolor: 'background.default' }}>
        <Box
          sx={{
            flexShrink: 0,
            bgcolor: 'background.paper',
            borderBottom: '1px solid',
            borderColor: MOBILE_BORDER,
            px: 2,
            pt: 1.5,
            pb: 0,
          }}
        >
          <Stack spacing={1}>
            <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 1.25 }}>
              <Box sx={{ minWidth: 0, flex: 1 }}>
                <Typography
                  className="tabular-nums"
                  sx={{
                    ...mobileTitleSx,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {selectedRecord.rfqNo}
                </Typography>
                <Typography
                  sx={{
                    ...mobileMutedSx,
                    mt: 0.35,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {rfqForm.categoryName}
                  <Box component="span" sx={{ color: 'text.disabled', mx: 0.75 }}>·</Box>
                  {rfqForm.categoryCode}
                </Typography>
                {showOriginAccount && selectedRecord.originBuyerName && (
                  <Typography
                    sx={{
                      fontSize: 11,
                      fontWeight: 600,
                      color: 'primary.main',
                      mt: 0.35,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {selectedRecord.originBuyerName} · {selectedRecord.originAccountCode}
                    {selectedRecord.originPlant ? ` · ${selectedRecord.originPlant}` : ''}
                  </Typography>
                )}
              </Box>

              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, flexShrink: 0 }}>
                <Select
                  aria-label="Language"
                  size="small"
                  displayEmpty
                  value={selectedLanguage === 'Select Language' ? '' : selectedLanguage}
                  onChange={(e) => {
                    const next = String(e.target.value) || 'Select Language';
                    setSelectedLanguage(next);
                    if (next !== 'Select Language') onNotify(`Language: ${next}`);
                  }}
                  renderValue={(value) => (value ? String(value) : 'Language')}
                  sx={{
                    height: 36,
                    minWidth: 108,
                    fontSize: 12,
                    fontWeight: 500,
                    borderRadius: '8px',
                    bgcolor: 'background.paper',
                    color: 'text.primary',
                    '& .MuiOutlinedInput-notchedOutline': { borderColor: MOBILE_BORDER },
                    '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: 'grey.300' },
                    '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: 'primary.main' },
                    '& .MuiSelect-select': { py: 0.75, px: 1.25 },
                  }}
                >
                  <MenuItem value="">Language</MenuItem>
                  <MenuItem value="English">English</MenuItem>
                </Select>

                <IconButton
                  type="button"
                  onClick={() => setThreadOpen(true)}
                  aria-label="Transaction Thread"
                  title="Transaction Thread"
                  sx={{
                    width: 36,
                    height: 36,
                    borderRadius: '8px',
                    bgcolor: 'background.paper',
                    border: '1px solid',
                    borderColor: MOBILE_BORDER,
                    color: 'text.secondary',
                    '&:hover': { bgcolor: 'grey.50', borderColor: 'grey.300' },
                  }}
                >
                  <TransactionThreadIcon />
                </IconButton>
              </Box>
            </Box>

            <Tabs
              value={rfqTab}
              onChange={(_, value: RfqFormTab) => setRfqTab(value)}
              variant="fullWidth"
              sx={mobileUnderlineTabsSx}
            >
              <Tab value="rfq-details" label="RFQ details" />
              <Tab value="item-details" label="Item details" />
              <Tab value="additional-info" label="Additional info" />
            </Tabs>
          </Stack>
        </Box>

        <Box className="thin-scrollbar" sx={{ flex: 1, overflowY: 'auto', px: 2, pt: 1.75, pb: 14 }}>
          <Stack spacing={1.5}>
          {rfqTab === 'rfq-details' && (
            <>
              <Paper elevation={0} sx={{ ...mobileCardSx, overflow: 'hidden' }}>
                <Box
                  component="button"
                  type="button"
                  onClick={() => setVendorExpanded((v) => !v)}
                  sx={{
                    width: '100%',
                    p: 2,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    textAlign: 'left',
                    border: 0,
                    bgcolor: 'transparent',
                    cursor: 'pointer',
                    color: 'inherit',
                  }}
                >
                  <Stack spacing={0.75} sx={{ minWidth: 0 }}>
                    <Typography sx={detailLabelSx}>Vendor Details</Typography>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                      <Box sx={avatarSx}>{rfqForm.vendorDetails.initials}</Box>
                      <Box sx={{ minWidth: 0 }}>
                        <Typography
                          sx={{
                            fontSize: 14,
                            fontWeight: 600,
                            color: 'text.primary',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {rfqForm.vendorDetails.name}
                        </Typography>
                        <Typography className="tabular-nums" sx={{ fontSize: 12, color: 'text.secondary' }}>
                          {rfqForm.vendorDetails.code}
                        </Typography>
                      </Box>
                    </Box>
                  </Stack>
                  <Box sx={{ minWidth: 36, minHeight: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'text.secondary' }}>
                    {vendorExpanded ? (
                      <ChevronUp style={{ width: 16, height: 16 }} />
                    ) : (
                      <ChevronDown style={{ width: 16, height: 16 }} />
                    )}
                  </Box>
                </Box>

                <Collapse in={vendorExpanded}>
                  <Box
                    sx={{
                      borderTop: 1,
                      borderColor: MOBILE_BORDER,
                      bgcolor: (t) => (t.palette.mode === 'dark' ? 'rgba(30,41,59,0.4)' : 'rgba(248,250,252,0.7)'),
                    }}
                  >
                    <Box sx={{ p: 2, borderBottom: 1, borderColor: MOBILE_BORDER }}>
                      <Typography sx={{ fontSize: 12, fontWeight: 700, color: 'text.primary', mb: 1.25 }}>
                        Contact Person
                      </Typography>
                      <Stack spacing={1} sx={{ fontSize: 12 }}>
                        <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.25 }}>
                          <User style={iconMutedStyle} />
                          <Box>
                            <Typography sx={detailLabelSx}>Contact Person</Typography>
                            <Typography sx={detailValueSx}>{rfqForm.vendorDetails.contactPerson.name}</Typography>
                          </Box>
                        </Box>
                        <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.25 }}>
                          <Mail style={iconMutedStyle} />
                          <Box>
                            <Typography sx={detailLabelSx}>Mail I&apos;D</Typography>
                            <Typography sx={detailValueSx}>{rfqForm.vendorDetails.contactPerson.mailId}</Typography>
                          </Box>
                        </Box>
                        <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.25 }}>
                          <Phone style={iconMutedStyle} />
                          <Box>
                            <Typography sx={detailLabelSx}>Phone No</Typography>
                            <Typography sx={detailValueSx}>{rfqForm.vendorDetails.contactPerson.phoneNo}</Typography>
                          </Box>
                        </Box>
                      </Stack>
                    </Box>

                    <Box sx={{ p: 2 }}>
                      <Typography sx={{ fontSize: 12, fontWeight: 700, color: 'text.primary', mb: 1.25 }}>
                        Vendor Info
                      </Typography>
                      <Stack spacing={1} sx={{ fontSize: 12 }}>
                        <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.25 }}>
                          <Mail style={iconMutedStyle} />
                          <Box sx={{ minWidth: 0 }}>
                            <Typography sx={detailLabelSx}>Mail I&apos;D</Typography>
                            <Typography sx={{ ...detailValueSx, wordBreak: 'break-all' }}>
                              {rfqForm.vendorDetails.vendorInfo.mailId}
                            </Typography>
                          </Box>
                        </Box>
                        <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.25 }}>
                          <Phone style={iconMutedStyle} />
                          <Box>
                            <Typography sx={detailLabelSx}>Phone No</Typography>
                            <Typography sx={detailValueSx}>{rfqForm.vendorDetails.vendorInfo.phoneNo}</Typography>
                          </Box>
                        </Box>
                        <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.25 }}>
                          <Wrench style={iconMutedStyle} />
                          <Box>
                            <Typography sx={detailLabelSx}>Industry Type</Typography>
                            <Typography sx={detailValueSx}>{rfqForm.vendorDetails.vendorInfo.industryType}</Typography>
                          </Box>
                        </Box>
                        <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.25 }}>
                          <User style={iconMutedStyle} />
                          <Box>
                            <Typography sx={detailLabelSx}>Sender</Typography>
                            <Typography sx={detailValueSx}>{rfqForm.vendorDetails.vendorInfo.sender}</Typography>
                          </Box>
                        </Box>
                      </Stack>
                    </Box>
                  </Box>
                </Collapse>
              </Paper>

              <Paper elevation={0} sx={{ ...mobileCardSx, overflow: 'hidden' }}>
                <Box
                  component="button"
                  type="button"
                  onClick={() => setBuyerExpanded((v) => !v)}
                  sx={{
                    width: '100%',
                    p: 2,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    textAlign: 'left',
                    border: 0,
                    bgcolor: 'transparent',
                    cursor: 'pointer',
                    color: 'inherit',
                  }}
                >
                  <Stack spacing={0.75} sx={{ minWidth: 0 }}>
                    <Typography sx={detailLabelSx}>Buyer Details</Typography>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                      <Box sx={avatarSx}>{rfqForm.buyerDetails.initials}</Box>
                      <Box sx={{ minWidth: 0 }}>
                        <Typography
                          sx={{
                            fontSize: 14,
                            fontWeight: 600,
                            color: 'text.primary',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {rfqForm.buyerDetails.name}
                        </Typography>
                        <Typography
                          className="tabular-nums"
                          sx={{
                            fontSize: 12,
                            color: 'text.secondary',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {rfqForm.buyerDetails.phonesSummary}
                        </Typography>
                      </Box>
                    </Box>
                  </Stack>
                  <Box sx={{ minWidth: 36, minHeight: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'text.secondary' }}>
                    {buyerExpanded ? (
                      <ChevronUp style={{ width: 16, height: 16 }} />
                    ) : (
                      <ChevronDown style={{ width: 16, height: 16 }} />
                    )}
                  </Box>
                </Box>

                <Collapse in={buyerExpanded}>
                  <Box
                    sx={{
                      borderTop: 1,
                      borderColor: MOBILE_BORDER,
                      bgcolor: (t) => (t.palette.mode === 'dark' ? 'rgba(30,41,59,0.4)' : 'rgba(248,250,252,0.7)'),
                      p: 2,
                    }}
                  >
                    <Typography sx={{ fontSize: 12, fontWeight: 700, color: 'text.primary', mb: 1.25 }}>
                      Buyer Info
                    </Typography>
                    <Stack spacing={1.25} sx={{ fontSize: 12 }}>
                      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.25 }}>
                        <Mail style={iconMutedStyle} />
                        <Box sx={{ minWidth: 0 }}>
                          <Typography sx={detailLabelSx}>Mail I&apos;D</Typography>
                          <Typography sx={{ ...detailValueSx, wordBreak: 'break-all' }}>
                            {rfqForm.buyerDetails.buyerInfo.mailId}
                          </Typography>
                        </Box>
                      </Box>
                      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.25 }}>
                        <Phone style={iconMutedStyle} />
                        <Box>
                          <Typography sx={detailLabelSx}>Phone No</Typography>
                          <Typography className="tabular-nums" sx={detailValueSx}>
                            {rfqForm.buyerDetails.buyerInfo.phoneNo}
                          </Typography>
                        </Box>
                      </Box>
                      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.25 }}>
                        <Building2 style={iconMutedStyle} />
                        <Box>
                          <Typography sx={detailLabelSx}>Company Name</Typography>
                          <Typography sx={detailValueSx}>{rfqForm.buyerDetails.buyerInfo.companyName}</Typography>
                        </Box>
                      </Box>
                      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.25 }}>
                        <User style={iconMutedStyle} />
                        <Box>
                          <Typography sx={detailLabelSx}>Account Name</Typography>
                          <Typography sx={detailValueSx}>{rfqForm.buyerDetails.buyerInfo.accountName}</Typography>
                        </Box>
                      </Box>
                      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.25 }}>
                        <User style={iconMutedStyle} />
                        <Box>
                          <Typography sx={detailLabelSx}>Account Code</Typography>
                          <Typography className="tabular-nums" sx={detailValueSx}>
                            {rfqForm.buyerDetails.buyerInfo.accountCode}
                          </Typography>
                        </Box>
                      </Box>
                      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.25 }}>
                        <FileText style={iconMutedStyle} />
                        <Box>
                          <Typography sx={detailLabelSx}>Designation</Typography>
                          <Typography sx={detailValueSx}>{rfqForm.buyerDetails.buyerInfo.designation}</Typography>
                        </Box>
                      </Box>
                      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.25 }}>
                        <MapPin style={iconMutedStyle} />
                        <Box>
                          <Typography sx={detailLabelSx}>Address</Typography>
                          <Typography sx={detailValueSx}>{rfqForm.buyerDetails.buyerInfo.address}</Typography>
                        </Box>
                      </Box>
                      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.25 }}>
                        <Globe style={iconMutedStyle} />
                        <Box>
                          <Typography sx={detailLabelSx}>Country</Typography>
                          <Typography sx={detailValueSx}>{rfqForm.buyerDetails.buyerInfo.country}</Typography>
                        </Box>
                      </Box>
                    </Stack>
                  </Box>
                </Collapse>
              </Paper>

              <Paper elevation={0} sx={{ ...mobileCardSx, p: 2 }}>
                <Typography sx={{ ...mobileTitleSx, fontSize: 13, mb: 1.5 }}>
                  RFQ details
                </Typography>
                <Stack spacing={1.25} sx={{ fontSize: 12 }}>
                  <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.5 }}>
                    <Box>
                      <Typography sx={detailLabelSx}>RFQ Start Date</Typography>
                      <Typography className="tabular-nums" sx={{ fontWeight: 600, color: 'text.primary', mt: 0.25 }}>
                        {rfqForm.rfqStartDate}
                      </Typography>
                    </Box>
                    <Box>
                      <Typography sx={detailLabelSx}>RFQ End Date</Typography>
                      <Typography className="tabular-nums" sx={{ fontWeight: 600, color: 'text.primary', mt: 0.25 }}>
                        {rfqForm.rfqEndDate}
                      </Typography>
                    </Box>
                  </Box>
                  <Box>
                    <Typography sx={detailLabelSx}>RFQ No</Typography>
                    <Typography className="tabular-nums" sx={{ fontWeight: 600, color: 'text.primary', mt: 0.25 }}>
                      {selectedRecord.rfqNo}
                    </Typography>
                  </Box>
                </Stack>
              </Paper>
            </>
          )}

          {rfqTab === 'item-details' && (
            <Stack spacing={1.25}>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, px: 0.25 }}>
                <Stack direction="row" alignItems="center" spacing={0.75} sx={{ minWidth: 0 }}>
                  <Typography sx={{ ...mobileTitleSx, fontSize: 13 }}>
                    Item details
                  </Typography>
                  <Box
                    component="span"
                    className="tabular-nums"
                    sx={{
                      px: 0.75,
                      py: 0.15,
                      borderRadius: '6px',
                      bgcolor: 'grey.100',
                      border: '1px solid',
                      borderColor: MOBILE_BORDER,
                      fontSize: 11,
                      fontWeight: 600,
                      color: 'text.secondary',
                      lineHeight: 1.4,
                    }}
                  >
                    {rfqForm.items.length}
                  </Box>
                </Stack>
                <Button
                  type="button"
                  onClick={() => setItemViewMode((m) => (m === 'cards' ? 'table' : 'cards'))}
                  sx={mobileChipBtnSx}
                >
                  {itemViewMode === 'cards' ? (
                    <>
                      <Table2 style={{ width: 14, height: 14, color: '#8091a7' }} />
                      Table
                    </>
                  ) : (
                    <>
                      <LayoutList style={{ width: 14, height: 14, color: '#8091a7' }} />
                      Cards
                    </>
                  )}
                </Button>
              </Box>

              {itemViewMode === 'cards' ? (
                rfqForm.items.map((item) => {
                  const isItemExpanded = Boolean(expandedItemIds[item.id]);
                  return (
                    <Paper
                      key={item.id}
                      elevation={0}
                      sx={{
                        ...mobileCardSx,
                        overflow: 'hidden',
                        fontSize: 12,
                      }}
                    >
                      <Box
                        component="button"
                        type="button"
                        onClick={() =>
                          setExpandedItemIds((prev) => ({
                            ...prev,
                            [item.id]: !prev[item.id],
                          }))
                        }
                        aria-expanded={isItemExpanded}
                        sx={{
                          width: '100%',
                          p: 2,
                          textAlign: 'left',
                          border: 0,
                          bgcolor: 'transparent',
                          cursor: 'pointer',
                          color: 'inherit',
                        }}
                      >
                        <Stack spacing={1.25}>
                          <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 1 }}>
                            <Box sx={{ minWidth: 0 }}>
                              <Typography sx={detailLabelSx}>Item *</Typography>
                              <Typography sx={{ ...mobileTitleSx, mt: 0.25 }}>
                                {item.itemName}
                              </Typography>
                            </Box>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexShrink: 0 }}>
                              <Box
                                component="span"
                                className="tabular-nums"
                                sx={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 0.5,
                                  fontSize: 11,
                                  fontWeight: 600,
                                  color: 'primary.main',
                                }}
                              >
                                <Paperclip style={{ width: 14, height: 14 }} />
                                {item.attachmentsCount}
                              </Box>
                              <Box sx={{ minWidth: 28, minHeight: 28, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'text.secondary' }}>
                                {isItemExpanded ? (
                                  <ChevronUp style={{ width: 16, height: 16 }} />
                                ) : (
                                  <ChevronDown style={{ width: 16, height: 16 }} />
                                )}
                              </Box>
                            </Box>
                          </Box>

                          <Box
                            sx={{
                              display: 'grid',
                              gridTemplateColumns: '1fr 1fr',
                              gap: 1.25,
                              pt: 1,
                              borderTop: 1,
                              borderColor: MOBILE_BORDER,
                            }}
                          >
                            <Box>
                              <Typography sx={detailLabelSx}>Proposed qty *</Typography>
                              <Typography className="tabular-nums" sx={{ fontWeight: 600, color: 'text.primary', mt: 0.25, fontSize: 12 }}>
                                {item.proposedOrderQuantity}
                              </Typography>
                            </Box>
                            <Box>
                              <Typography sx={detailLabelSx}>Delivery date</Typography>
                              <Typography className="tabular-nums" sx={{ fontWeight: 500, mt: 0.25, fontSize: 12, color: 'text.primary' }}>
                                {item.deliveryDate}
                              </Typography>
                            </Box>
                          </Box>
                        </Stack>
                      </Box>

                      <Collapse in={isItemExpanded}>
                        <Box
                          sx={{
                            px: 2,
                            pb: 2,
                            pt: 1.5,
                            borderTop: 1,
                            borderColor: MOBILE_BORDER,
                            bgcolor: (t) => (t.palette.mode === 'dark' ? 'rgba(30,41,59,0.4)' : 'rgba(248,250,252,0.7)'),
                          }}
                        >
                          <Stack spacing={1.25}>
                            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.25 }}>
                              <Box>
                                <Typography sx={detailLabelSx}>Item code</Typography>
                                <Typography sx={detailValueSx}>{item.itemCode}</Typography>
                              </Box>
                              <Box>
                                <Typography sx={detailLabelSx}>HSN</Typography>
                                <Typography className="tabular-nums" sx={detailValueSx}>
                                  {item.hsn}
                                </Typography>
                              </Box>
                            </Box>
                            <Box>
                              <Typography sx={detailLabelSx}>Long text</Typography>
                              <Typography sx={{ ...detailValueSx, color: 'secondary.main' }}>
                                {item.longText}
                              </Typography>
                            </Box>
                            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.25 }}>
                              <Box>
                                <Typography sx={detailLabelSx}>Storage condition</Typography>
                                <Typography sx={detailValueSx}>
                                  {item.storageCondition || '—'}
                                </Typography>
                              </Box>
                              <Box>
                                <Typography sx={detailLabelSx}>Make / manufacturer</Typography>
                                <Typography sx={detailValueSx}>
                                  {item.makeOrManufacturer || '—'}
                                </Typography>
                              </Box>
                            </Box>
                          </Stack>
                        </Box>
                      </Collapse>
                    </Paper>
                  );
                })
              ) : (
                <Paper elevation={0} sx={{ ...mobileCardSx, overflow: 'hidden' }}>
                  <Box className="thin-scrollbar" sx={{ overflowX: 'auto' }}>
                    <Box
                      component="table"
                      sx={{
                        width: '100%',
                        textAlign: 'left',
                        borderCollapse: 'collapse',
                        fontSize: 12,
                        '& th, & td': { py: 1.25, px: 1.5, whiteSpace: 'nowrap' },
                        '& th': { fontWeight: 600 },
                        '& thead tr': {
                          borderBottom: 1,
                          borderColor: MOBILE_BORDER,
                          bgcolor: (t) => (t.palette.mode === 'dark' ? 'rgba(30,41,59,0.6)' : '#f8fafc'),
                          color: 'text.secondary',
                        },
                        '& tbody tr': {
                          borderBottom: 1,
                          borderColor: MOBILE_BORDER,
                        },
                      }}
                    >
                      <thead>
                        <tr>
                          <th>Item *</th>
                          <th>Item code</th>
                          <th>HSN</th>
                          <th>Long text</th>
                          <th>Storage</th>
                          <th>Proposed qty *</th>
                          <th>Make</th>
                          <th>Delivery date</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rfqForm.items.map((item) => (
                          <tr key={item.id}>
                            <td style={{ fontWeight: 500 }}>
                              <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75 }}>
                                <Box component="span" sx={{ color: (t) => (t.palette.mode === 'dark' ? 'primary.light' : 'primary.main'), display: 'inline-flex', flexShrink: 0 }}>
                                  <Paperclip style={{ width: 14, height: 14 }} />
                                </Box>
                                <Box
                                  component="span"
                                  className="tabular-nums"
                                  sx={{
                                    fontSize: 11,
                                    fontWeight: 600,
                                    color: 'primary.main',
                                  }}
                                >
                                  {item.attachmentsCount}
                                </Box>
                                <Box component="span">{item.itemName}</Box>
                              </Box>
                            </td>
                            <td>{item.itemCode}</td>
                            <td className="tabular-nums">{item.hsn}</td>
                            <td>{item.longText}</td>
                            <td>{item.storageCondition}</td>
                            <td className="tabular-nums">{item.proposedOrderQuantity}</td>
                            <td>{item.makeOrManufacturer}</td>
                            <td className="tabular-nums">{item.deliveryDate}</td>
                          </tr>
                        ))}
                      </tbody>
                    </Box>
                  </Box>
                </Paper>
              )}
            </Stack>
          )}

          {rfqTab === 'additional-info' && (
            <Stack spacing={1.25}>
              <Paper elevation={0} sx={{ ...mobileCardSx, p: 1.5, fontSize: 12 }}>
                <Typography sx={{ ...mobileTitleSx, fontSize: 13, mb: 1.25 }}>Additional info</Typography>
                <Stack spacing={1}>
                  <Box>
                    <Typography sx={detailLabelSx}>Delivery state</Typography>
                    <Typography sx={detailValueSx}>{rfqForm.additionalInfo.deliveryState}</Typography>
                  </Box>
                  <Box>
                    <Typography sx={detailLabelSx}>Destination *</Typography>
                    <Typography sx={detailValueSx}>{rfqForm.additionalInfo.destination}</Typography>
                  </Box>
                  <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1 }}>
                    <Box>
                      <Typography sx={detailLabelSx}>Delivery address</Typography>
                      <Typography sx={detailValueSx}>{rfqForm.additionalInfo.deliveryAddress}</Typography>
                    </Box>
                    <Box>
                      <Typography sx={detailLabelSx}>Contract RFQ</Typography>
                      <Typography sx={detailValueSx}>{rfqForm.additionalInfo.contractRfq}</Typography>
                    </Box>
                  </Box>
                  <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1 }}>
                    <Box>
                      <Typography sx={detailLabelSx}>Incoterms 1 *</Typography>
                      <Typography sx={detailValueSx}>{rfqForm.additionalInfo.incoterms1}</Typography>
                    </Box>
                    <Box>
                      <Typography sx={detailLabelSx}>Incoterms 2 *</Typography>
                      <Typography sx={detailValueSx}>{rfqForm.additionalInfo.incoterms2}</Typography>
                    </Box>
                  </Box>
                  <Box>
                    <Typography sx={detailLabelSx}>Payment terms</Typography>
                    <Typography sx={detailValueSx}>{rfqForm.additionalInfo.paymentTerms}</Typography>
                  </Box>
                  <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1 }}>
                    <Box>
                      <Typography sx={detailLabelSx}>Payment terms text</Typography>
                      <Typography sx={detailValueSx}>{rfqForm.additionalInfo.paymentTermsText}</Typography>
                    </Box>
                    <Box>
                      <Typography sx={detailLabelSx}>Packing instruction</Typography>
                      <Typography sx={detailValueSx}>{rfqForm.additionalInfo.packingInstruction}</Typography>
                    </Box>
                  </Box>
                  <Box>
                    <Typography sx={detailLabelSx}>Remark</Typography>
                    <Typography sx={detailValueSx}>{rfqForm.additionalInfo.remark}</Typography>
                  </Box>

                  <Stack spacing={0.75} sx={{ ...mobileHairlineTopSx, pt: 1 }}>
                    <Typography sx={{ ...detailLabelSx, mb: 0.25 }}>Attachments</Typography>
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
                      <Button
                        type="button"
                        className="tabular-nums"
                        onClick={() => onNotify(`Attachments (${rfqForm.additionalInfo.attachmentsCount})`)}
                        sx={mobileAttachBtnSx}
                      >
                        <Eye style={{ width: 14, height: 14 }} />
                        Files ({rfqForm.additionalInfo.attachmentsCount})
                      </Button>
                      <Button
                        type="button"
                        className="tabular-nums"
                        onClick={() =>
                          onNotify(
                            `Specification Attachments (${rfqForm.additionalInfo.specificationAttachmentsCount})`
                          )
                        }
                        sx={mobileAttachBtnSx}
                      >
                        <Eye style={{ width: 14, height: 14 }} />
                        Specs ({rfqForm.additionalInfo.specificationAttachmentsCount})
                      </Button>
                    </Box>
                  </Stack>
                </Stack>
              </Paper>

              <Button
                type="button"
                onClick={() => setTermsModalRecord(selectedRecord)}
                sx={{
                  alignSelf: 'flex-start',
                  p: 0,
                  minHeight: 0,
                  minWidth: 0,
                  fontSize: 12,
                  fontWeight: 600,
                  color: 'primary.main',
                  textTransform: 'none',
                  '&:hover': { textDecoration: 'underline', bgcolor: 'transparent' },
                }}
              >
                View terms and conditions
              </Button>
            </Stack>
          )}
          </Stack>
        </Box>

        {renderRfqActionFooter(selectedRecord)}

        {threadOpen && (
          <Box
            className="vendx-backdrop-in"
            sx={{
              ...SHELL_OVERLAY_SX,
              bgcolor: 'rgba(2,6,23,0.5)',
              backdropFilter: 'blur(1px)',
            }}
          >
            <Paper
              className="vendx-sheet-up"
              sx={{
                width: '100%',
                maxHeight: '82%',
                display: 'flex',
                flexDirection: 'column',
                bgcolor: 'background.paper',
                borderTop: 1,
                borderColor: MOBILE_BORDER,
                borderRadius: `${sheetRadius} ${sheetRadius} 0 0`,
              }}
            >
              <Box sx={{ pt: 1.25, pb: 1.5, px: 2, borderBottom: 1, borderColor: MOBILE_BORDER }}>
                <Box
                  sx={{
                    width: 40,
                    height: 4,
                    borderRadius: 999,
                    bgcolor: (t) => (t.palette.mode === 'dark' ? '#334155' : '#cbd5e1'),
                    mx: 'auto',
                    mb: 1.25,
                  }}
                />
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <TransactionThreadIcon />
                    <Typography component="h3" sx={{ fontSize: 14, fontWeight: 700, color: 'text.primary' }}>
                      Transaction Thread
                    </Typography>
                  </Box>
                  <IconButton
                    type="button"
                    onClick={() => setThreadOpen(false)}
                    aria-label="Close Transaction Thread"
                    sx={{ minWidth: 40, minHeight: 40, color: 'text.disabled' }}
                  >
                    <X style={{ width: 16, height: 16 }} />
                  </IconButton>
                </Box>
              </Box>

              <Box className="thin-scrollbar" sx={{ flex: 1, overflowY: 'auto', p: 2 }}>
                <Stack spacing={2}>
                  {rfqForm.transactionThread.map((entry, idx) => (
                    <Box key={idx} sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5 }}>
                      <Box
                        sx={{
                          width: 36,
                          height: 36,
                          borderRadius: '9999px',
                          bgcolor: '#059669',
                          color: '#fff',
                          fontSize: 14,
                          fontWeight: 700,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        {entry.initials}
                      </Box>
                      <Stack spacing={0.5} sx={{ minWidth: 0, flex: 1 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, fontSize: 12 }}>
                          <Typography component="span" sx={{ fontWeight: 600, color: 'text.primary', fontSize: 12 }}>
                            {entry.actor}
                          </Typography>
                          <Typography component="span" sx={{ color: 'text.secondary', fontSize: 12 }}>
                            · {entry.role}
                          </Typography>
                        </Box>
                        <Typography
                          sx={{
                            fontSize: 12,
                            fontWeight: 600,
                            color: (t) => (t.palette.mode === 'dark' ? 'primary.light' : 'primary.main'),
                          }}
                        >
                          {entry.eventTag}
                        </Typography>
                        <Typography
                          className="tabular-nums"
                          sx={{ fontSize: 12, color: (t) => (t.palette.mode === 'dark' ? '#e2e8f0' : '#334155'), wordBreak: 'break-all' }}
                        >
                          {entry.referenceText}
                        </Typography>
                        <Box
                          className="tabular-nums"
                          sx={{ display: 'flex', alignItems: 'center', gap: 0.5, fontSize: 11, color: 'text.secondary' }}
                        >
                          <Clock style={{ width: 12, height: 12 }} />
                          {entry.timestamp}
                        </Box>
                      </Stack>
                    </Box>
                  ))}
                </Stack>
              </Box>
            </Paper>
          </Box>
        )}

        {renderActionModals()}
      </Box>
    );
  }

  const chipBtnSx = mobileChipBtnSx;

  return (
    <Box sx={{ position: 'relative', flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0, bgcolor: 'background.default' }}>
      <Box sx={unifiedSurface ? { ...mobileToolbarSx, bgcolor: 'background.paper' } : mobileToolbarSx}>
        <Stack spacing={1.25}>
          {topToolbarSlot}
          <Box sx={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 1 }}>
            <Box sx={{ position: 'relative', flex: 1 }}>
              <Search
                style={{
                  width: 16,
                  height: 16,
                  color: '#94a3b8',
                  position: 'absolute',
                  left: 12,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  zIndex: 1,
                }}
              />
              <TextField
                fullWidth
                size="small"
                value={filters.search}
                onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value }))}
                placeholder="Search..."
                sx={{
                  '& .MuiOutlinedInput-root': {
                    height: 40,
                    borderRadius: '8px',
                    bgcolor: 'background.paper',
                    fontSize: 13,
                    pl: 4,
                    pr: 8,
                    '& fieldset': { borderColor: 'grey.200' },
                    '&:hover fieldset': { borderColor: 'grey.300' },
                    '&.Mui-focused fieldset': { borderColor: 'primary.main' },
                  },
                }}
              />
              {filters.search && (
                <IconButton
                  type="button"
                  onClick={() => setFilters((p) => ({ ...p, search: '' }))}
                  aria-label="Clear search"
                  sx={{
                    position: 'absolute',
                    right: 36,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    minWidth: 32,
                    minHeight: 32,
                    color: 'text.disabled',
                  }}
                >
                  <X style={{ width: 14, height: 14 }} />
                </IconButton>
              )}
              <IconButton
                type="button"
                onClick={() => {
                  setDraftItemNameCode(filters.itemNameCode);
                  setSearchPopoverOpen((v) => !v);
                }}
                aria-label="Item Name/Code advanced search"
                sx={{
                  position: 'absolute',
                  right: 4,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  minWidth: 36,
                  minHeight: 36,
                  borderRadius: '8px',
                  color: filters.itemNameCode
                    ? (t) => (t.palette.mode === 'dark' ? 'primary.light' : 'primary.main')
                    : 'text.secondary',
                  bgcolor: filters.itemNameCode
                    ? (t) => (t.palette.mode === 'dark' ? 'rgba(23,37,84,0.6)' : '#eff6ff')
                    : 'transparent',
                }}
              >
                <ListFilter style={{ width: 16, height: 16 }} />
              </IconButton>
            </Box>

            <IconButton
              type="button"
              onClick={handleRefresh}
              aria-label="Refresh register"
              sx={{
                width: 40,
                height: 40,
                borderRadius: '8px',
                bgcolor: 'background.paper',
                border: '1px solid',
                borderColor: borderSubtle,
              }}
            >
              <RefreshCw
                style={{ width: 16, height: 16 }}
                className={refreshing || isSyncingLive ? 'animate-spin' : undefined}
              />
            </IconButton>

            {searchPopoverOpen && (
              <Paper
                elevation={6}
                sx={{
                  position: 'absolute',
                  top: 48,
                  left: 0,
                  right: 48,
                  zIndex: 30,
                  bgcolor: 'background.paper',
                  border: 1,
                  borderColor: (t) => (t.palette.mode === 'dark' ? '#334155' : '#e2e8f0'),
                  borderRadius: '16px',
                  p: 1.75,
                }}
              >
                <Stack spacing={1.5}>
                  <Box>
                    <Typography sx={{ fontSize: 12, fontWeight: 600, color: (t) => (t.palette.mode === 'dark' ? '#cbd5e1' : '#475569'), mb: 0.5 }}>
                      Item Name/Code
                    </Typography>
                    <TextField
                      fullWidth
                      size="small"
                      value={draftItemNameCode}
                      onChange={(e) => setDraftItemNameCode(e.target.value)}
                      placeholder="Item Name/Code"
                      sx={{
                        '& .MuiOutlinedInput-root': {
                          height: 44,
                          borderRadius: '12px',
                          bgcolor: (t) => (t.palette.mode === 'dark' ? '#1e293b' : '#f8fafc'),
                          fontSize: 14,
                        },
                      }}
                    />
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 1 }}>
                    <Button
                      type="button"
                      onClick={() => {
                        setDraftItemNameCode('');
                        setFilters((p) => ({ ...p, itemNameCode: '' }));
                        setSearchPopoverOpen(false);
                      }}
                      variant="outlined"
                      sx={{
                        minHeight: 38,
                        px: 2,
                        borderRadius: '8px',
                        borderColor: (t) => (t.palette.mode === 'dark' ? '#334155' : '#e2e8f0'),
                        fontSize: 12,
                        fontWeight: 600,
                        color: (t) => (t.palette.mode === 'dark' ? 'primary.light' : 'primary.main'),
                      }}
                    >
                      RESET
                    </Button>
                    <Button
                      type="button"
                      onClick={() => {
                        setFilters((p) => ({ ...p, itemNameCode: draftItemNameCode }));
                        setSearchPopoverOpen(false);
                      }}
                      variant="contained"
                      sx={{ ...mobilePrimaryBtnSx, minHeight: 38, px: 2, borderRadius: '8px' }}
                    >
                      APPLY
                    </Button>
                  </Box>
                </Stack>
              </Paper>
            )}
          </Box>

          <HorizontalStrip>
            <Button
              type="button"
              onClick={() => {
                setDraftFilters(filters);
                setActiveSheet('filters');
              }}
              sx={{
                ...chipBtnSx,
                fontWeight: 600,
                ...(activeFilterCount > 0
                  ? { bgcolor: 'primary.main', color: '#fff', borderColor: 'primary.main' }
                  : {}),
              }}
            >
              <SlidersHorizontal style={{ width: 14, height: 14, color: 'currentColor' }} />
              Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
            </Button>

            <Button type="button" onClick={() => setActiveSheet('date')} sx={chipBtnSx}>
              <Calendar style={{ width: 14, height: 14, color: '#8091a7' }} />
              {filters.dateRange === 'DD/MM/YYYY - DD/MM/YYYY' ? 'Date Range' : filters.dateRange}
            </Button>

            <Button type="button" onClick={() => setActiveSheet('sort')} sx={chipBtnSx}>
              <ArrowUpDown style={{ width: 14, height: 14, color: '#8091a7' }} />
              Sort
            </Button>

            <Button type="button" onClick={() => setActiveSheet('columns')} sx={chipBtnSx}>
              <Columns3 style={{ width: 14, height: 14, color: '#8091a7' }} />
              Columns
            </Button>

            <Button type="button" onClick={() => setActiveSheet('export')} sx={chipBtnSx}>
              <Download style={{ width: 14, height: 14, color: '#8091a7' }} />
              Export
            </Button>
          </HorizontalStrip>

          <Box
            className="tabular-nums"
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: 11,
              lineHeight: 1.4,
              color: 'text.secondary',
              px: 0.25,
            }}
          >
            {refreshPhase === 'syncing' || isSyncingLive ? (
              <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 1 }}>
                <Box component="span" className="skeleton-shimmer" sx={{ display: 'inline-block', width: 64, height: 12, borderRadius: '4px' }} />
                <Box component="span">Loading RFQs...</Box>
              </Box>
            ) : (
              <Box component="span">
                {filteredRecords.length === 0
                  ? '0–0 of 0'
                  : `1–${Math.min(filteredRecords.length, rowsPerPage)} of ${filteredRecords.length}`}
                {selectedIds.length > 0 ? ` · ${selectedIds.length} selected` : ''}
              </Box>
            )}
            <Box component="span">
              {lastUpdatedLabel ? `${lastUpdatedLabel} · ` : ''}Rows per page: {rowsPerPage}
            </Box>
          </Box>
        </Stack>
      </Box>

      <Box
        ref={listScrollRef}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={finishPull}
        onTouchCancel={finishPull}
        onMouseDown={handleMouseDown}
        onClickCapture={(e) => {
          if (suppressNextClickRef.current) {
            e.stopPropagation();
            e.preventDefault();
            suppressNextClickRef.current = false;
          }
        }}
        className="thin-scrollbar"
        sx={{
          flex: 1,
          overflowY: 'auto',
          overscrollBehaviorY: 'contain',
          px: 2,
          pt: 1.5,
          pb: 14,
          userSelect: 'none',
        }}
      >
        <Stack spacing={1.25}>
        {(() => {
          const isSyncingNow = refreshPhase === 'syncing' || isSyncingLive;
          const isUpdatedNow = refreshPhase === 'updated' && !isSyncingNow;
          const isArmed = pullDistance >= PULL_THRESHOLD;
          const indicatorHeight = isSyncingNow ? 54 : isUpdatedNow ? 44 : pullDistance;
          const progressRatio = Math.min(1, pullDistance / PULL_THRESHOLD);

          return (
            <Box
              aria-live="polite"
              sx={{
                height: `${indicatorHeight}px`,
                overflow: 'hidden',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: isDraggingPull ? 'none' : 'all 0.2s ease-out',
              }}
            >
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1,
                  fontSize: 12,
                  fontWeight: 600,
                  opacity: isSyncingNow || isUpdatedNow ? 1 : Math.min(1, progressRatio * 1.15),
                  transform:
                    isSyncingNow || isUpdatedNow
                      ? 'translateY(0) scale(1)'
                      : `translateY(${Math.round((1 - progressRatio) * -8)}px) scale(${0.92 + progressRatio * 0.08})`,
                  transition: isDraggingPull ? 'none' : 'all 0.2s ease-out',
                  color: isUpdatedNow
                    ? (t) => (t.palette.mode === 'dark' ? '#34d399' : '#047857')
                    : isSyncingNow || isArmed
                      ? (t) => (t.palette.mode === 'dark' ? 'primary.light' : 'primary.main')
                      : 'text.secondary',
                }}
              >
                <Box
                  component="span"
                  sx={{
                    width: 28,
                    height: 28,
                    borderRadius: '9999px',
                    border: 1,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: 1,
                    ...(isUpdatedNow
                      ? {
                          bgcolor: (t) => (t.palette.mode === 'dark' ? 'rgba(6,78,59,0.6)' : '#ecfdf5'),
                          borderColor: (t) => (t.palette.mode === 'dark' ? '#065f46' : '#a7f3d0'),
                        }
                      : isSyncingNow || isArmed
                        ? {
                            bgcolor: (t) => (t.palette.mode === 'dark' ? 'rgba(23,37,84,0.6)' : '#eff6ff'),
                            borderColor: (t) => (t.palette.mode === 'dark' ? '#1e3a8a' : '#bfdbfe'),
                          }
                        : {
                            bgcolor: 'background.paper',
                            borderColor: (t) => (t.palette.mode === 'dark' ? '#334155' : '#e2e8f0'),
                          }),
                  }}
                >
                  {isUpdatedNow ? (
                    <Check style={{ width: 14, height: 14 }} />
                  ) : isSyncingNow ? (
                    <RefreshCw style={{ width: 14, height: 14 }} className="animate-spin" />
                  ) : (
                    <ArrowDown
                      style={{
                        width: 14,
                        height: 14,
                        transform: `rotate(${isArmed ? 180 : Math.round(progressRatio * 140)}deg)`,
                        transition: 'transform 0.15s',
                      }}
                    />
                  )}
                </Box>
                <Box component="span">
                  {isUpdatedNow
                    ? `Register synced (${filteredRecords.length} RFQs)`
                    : isSyncingNow
                      ? 'Syncing Transaction Register...'
                      : isArmed
                        ? 'Release to refresh'
                        : 'Pull down to refresh'}
                </Box>
              </Box>
            </Box>
          );
        })()}

        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            gap: 1.25,
            transition: 'opacity 0.2s',
            opacity: 1,
            ...(contentPulse
              ? {
                  outline: '1px solid rgba(59,130,246,0.2)',
                  borderRadius: '16px',
                }
              : {}),
          }}
        >
        {refreshPhase === 'syncing' || isSyncingLive ? (
          <TransactionRegisterSkeleton count={5} />
        ) : unavailableState ? (
          <Paper
            variant="outlined"
            sx={{
              bgcolor: 'background.paper',
              borderColor: MOBILE_BORDER,
              borderRadius: '16px',
              p: 3,
              textAlign: 'center',
              my: 2,
            }}
          >
            <Stack spacing={1.25} alignItems="center">
              <Box
                sx={{
                  width: 44,
                  height: 44,
                  borderRadius: '14px',
                  bgcolor: (t) => (t.palette.mode === 'dark' ? '#1e293b' : '#f1f5f9'),
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'warning.main',
                }}
              >
                <AlertCircle style={{ width: 20, height: 20 }} />
              </Box>
              <Box>
                <Typography sx={{ fontSize: 14, fontWeight: 700 }}>{unavailableState.title}</Typography>
                <Typography sx={{ fontSize: 12, color: 'text.secondary', lineHeight: 1.6, mt: 0.5 }}>
                  {unavailableState.message}
                </Typography>
              </Box>
            </Stack>
          </Paper>
        ) : filteredRecords.length === 0 ? (
          <Paper
            variant="outlined"
            sx={{
              bgcolor: 'background.paper',
              borderColor: MOBILE_BORDER,
              borderRadius: '16px',
              p: 3,
              textAlign: 'center',
              my: 2,
            }}
          >
            <Stack spacing={1.5} alignItems="center">
              <Box
                sx={{
                  width: 44,
                  height: 44,
                  borderRadius: '16px',
                  bgcolor: (t) => (t.palette.mode === 'dark' ? '#1e293b' : '#f1f5f9'),
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'text.secondary',
                }}
              >
                <FileText style={{ width: 20, height: 20 }} />
              </Box>
              <Box>
                <Typography sx={{ fontSize: 14, fontWeight: 600 }}>No data available</Typography>
                <Typography sx={{ fontSize: 12, color: 'text.secondary', lineHeight: 1.625, mt: 0.5 }}>
                  {datasetMode === 'captured'
                    ? 'Empty register filter state.'
                    : 'No RFQs match your active search or column filter criteria.'}
                </Typography>
              </Box>
              {datasetMode === 'captured' ? (
                <Button
                  type="button"
                  fullWidth
                  onClick={onSwitchToPreview}
                  variant="contained"
                  sx={{ ...mobilePrimaryBtnSx, minHeight: 44, borderRadius: '12px' }}
                >
                  Load Captured Register Rows
                </Button>
              ) : (
                <Button
                  type="button"
                  fullWidth
                  onClick={() => {
                    setFilters(DEFAULT_FILTERS);
                    setSelectedPlant('All');
                  }}
                  variant="contained"
                  sx={{ ...mobilePrimaryBtnSx, minHeight: 44, borderRadius: '12px' }}
                >
                  Clear All Filters
                </Button>
              )}
            </Stack>
          </Paper>
        ) : (
          filteredRecords.slice(0, rowsPerPage).map((rec) => {
            const isSelected = selectedIds.includes(rec.id);
            const showRfqNo = visibleColumns.includes('rfqNo');
            const showStatus = visibleColumns.includes('transactionStatus');
            const showDestination = visibleColumns.includes('destinationName');
            const showItemize = visibleColumns.includes('itemize') && rec.itemizeFlag === 'Y';
            const showCategory = visibleColumns.includes('category') && Boolean(rec.categoryName);
            const showVariantFlags =
              visibleColumns.includes('variantFlags') &&
              Boolean(rec.rfqVariantFlags && rec.rfqVariantFlags.length > 0);
            const showRfqDate = visibleColumns.includes('rfqDate');
            const showValidityDate = visibleColumns.includes('validityDate');
            const showAction =
              visibleColumns.includes('lastAction') || visibleColumns.includes('quotationRefNo');

            return (
              <Paper
                key={rec.id}
                elevation={0}
                sx={{
                  bgcolor: 'background.paper',
                  borderRadius: '16px',
                  p: 1.5,
                  border: '1px solid',
                  borderColor: isSelected ? 'primary.main' : borderSubtle,
                  boxShadow: 'none',
                  position: actionRecord?.id === rec.id ? 'relative' : undefined,
                  zIndex: actionRecord?.id === rec.id ? 20 : undefined,
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 1 }}>
                  <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1, minWidth: 0 }}>
                    <IconButton
                      type="button"
                      onClick={() =>
                        setSelectedIds((prev) =>
                          prev.includes(rec.id) ? prev.filter((id) => id !== rec.id) : [...prev, rec.id]
                        )
                      }
                      aria-label={`Select ${rec.rfqNo}`}
                      sx={{ minWidth: 32, minHeight: 32, ml: -0.5, mt: -0.25, flexShrink: 0 }}
                    >
                      <Box
                        component="span"
                        sx={{
                          width: 16,
                          height: 16,
                          borderRadius: '4px',
                          border: 1,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          ...(isSelected
                            ? { bgcolor: 'primary.main', borderColor: 'primary.main', color: '#fff' }
                            : { borderColor: borderSubtle }),
                        }}
                      >
                        {isSelected && <Check style={{ width: 12, height: 12 }} />}
                      </Box>
                    </IconButton>

                    {showRfqNo && (
                      <Button
                        type="button"
                        onClick={() => openRecordDetail(rec)}
                        sx={{
                          display: 'block',
                          textAlign: 'left',
                          minWidth: 0,
                          p: 0,
                          textTransform: 'none',
                          color: 'inherit',
                          '&:hover': { bgcolor: 'transparent' },
                        }}
                      >
                        <Typography
                          className="tabular-nums"
                          sx={{
                            fontSize: 14,
                            fontWeight: 600,
                            lineHeight: 1.3,
                            color: 'secondary.main',
                            wordBreak: 'break-all',
                          }}
                        >
                          {rec.rfqNo}
                        </Typography>
                      </Button>
                    )}
                  </Box>

                  <Box
                    sx={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 0.5, flexShrink: 0 }}
                    data-tr-action-dropdown
                  >
                    {showStatus && (
                      <Typography
                        component="span"
                        sx={{
                          fontSize: 11,
                          fontWeight: 600,
                          letterSpacing: '0.02em',
                          ...statusToneSx(rec.transactionStatus),
                        }}
                      >
                        {rec.transactionStatus}
                      </Typography>
                    )}
                    <IconButton
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActionRecord((prev) => (prev?.id === rec.id ? null : rec));
                      }}
                      aria-label={`More actions for ${rec.rfqNo}`}
                      aria-expanded={actionRecord?.id === rec.id}
                      sx={{
                        minWidth: 32,
                        minHeight: 32,
                        mr: -0.75,
                        borderRadius: '8px',
                        color: 'text.secondary',
                        '&:hover': { color: 'text.primary', bgcolor: 'grey.50' },
                      }}
                    >
                      <MoreVertical style={{ width: 16, height: 16 }} />
                    </IconButton>

                    {actionRecord?.id === rec.id && (
                      <Paper
                        className="animate-fade-in"
                        elevation={0}
                        onClick={(e) => e.stopPropagation()}
                        sx={{
                          position: 'absolute',
                          right: 0,
                          top: '100%',
                          mt: 0.5,
                          zIndex: 30,
                          minWidth: 184,
                          borderRadius: '8px',
                          bgcolor: 'background.paper',
                          border: '1px solid',
                          borderColor: borderSubtle,
                          boxShadow: '0px 1px 4px rgba(0,0,0,0.08)',
                          p: 0.75,
                        }}
                      >
                        <Button
                          type="button"
                          onClick={() => {
                            onNotify(`Opened Vendx Connect for ${rec.rfqNo}`);
                            setActionRecord(null);
                          }}
                          fullWidth
                          sx={{
                            minHeight: 44,
                            px: 1.25,
                            borderRadius: '8px',
                            justifyContent: 'flex-start',
                            fontSize: 12,
                            fontWeight: 600,
                            color: 'text.primary',
                            gap: 1.25,
                            textTransform: 'none',
                          }}
                        >
                          <VendxConnectIcon />
                          <Box component="span">Vendx Connect</Box>
                        </Button>
                      </Paper>
                    )}
                  </Box>
                </Box>

                <Box
                  role="button"
                  tabIndex={0}
                  onClick={() => openRecordDetail(rec)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      openRecordDetail(rec);
                    }
                  }}
                  sx={{
                    width: '100%',
                    textAlign: 'left',
                    mt: 1,
                    pt: 1,
                    borderTop: '1px solid',
                    borderColor: borderSubtle,
                    cursor: 'pointer',
                  }}
                >
                  <Stack spacing={0.5}>
                    {showOriginAccount && rec.originBuyerName && (
                      <Box
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 0.75,
                          fontSize: 11,
                          fontWeight: 600,
                          color: 'primary.main',
                        }}
                      >
                        <Building2 style={{ width: 12, height: 12, flexShrink: 0 }} />
                        <Typography
                          component="span"
                          noWrap
                          sx={{ fontSize: 11, fontWeight: 600, color: 'primary.main' }}
                        >
                          {rec.originBuyerName} · {rec.originAccountCode}
                        </Typography>
                      </Box>
                    )}
                    {showDestination && (
                      <Box
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 0.75,
                          fontSize: 12,
                          color: 'text.primary',
                        }}
                      >
                        <MapPin style={{ width: 14, height: 14, color: '#8091a7', flexShrink: 0 }} />
                        <Typography
                          component="span"
                          sx={{
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                            fontWeight: 400,
                            fontSize: 12,
                            lineHeight: 1.4,
                            color: 'text.primary',
                          }}
                        >
                          {rec.destinations && rec.destinations.length > 1
                            ? `${rec.destinations[0]} (+${rec.destinations.length - 1})`
                            : rec.destinationName}
                        </Typography>
                      </Box>
                    )}

                    {(showItemize || showCategory || showVariantFlags) && (
                      <Typography
                        sx={{
                          fontSize: 11,
                          lineHeight: 1.4,
                          color: 'text.secondary',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {[
                          showItemize ? 'IV' : null,
                          showCategory
                            ? `${rec.categoryName}${rec.categoryCode ? ` (${rec.categoryCode})` : ''}`
                            : null,
                          ...(showVariantFlags ? (rec.rfqVariantFlags ?? []) : []),
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </Typography>
                    )}

                    <Box
                      className="tabular-nums"
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 1,
                        fontSize: 11,
                        lineHeight: 1.4,
                        pt: 0.25,
                      }}
                    >
                      {(showRfqDate || showValidityDate) && (
                        <Box
                          component="span"
                          sx={{ display: 'flex', alignItems: 'center', gap: 0.5, color: 'text.secondary' }}
                        >
                          <Clock style={{ width: 12, height: 12, flexShrink: 0, color: '#8091a7' }} />
                          {[showRfqDate ? rec.rfqDate : null, showValidityDate ? rec.validityDate : null]
                            .filter(Boolean)
                            .join(' · ')}
                        </Box>
                      )}
                      {showAction && (
                        <Box
                          component="span"
                          sx={{ display: 'flex', alignItems: 'center', gap: 0.5, flexShrink: 0, ml: 'auto' }}
                        >
                          {rec.quotationRefNo === 'Submit Quote' ? (
                            <Button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleOpenQuotation(rec);
                              }}
                              sx={{
                                px: 1,
                                py: 0.375,
                                minWidth: 0,
                                borderRadius: '4px',
                                bgcolor: 'primary.50',
                                color: 'primary.main',
                                fontWeight: 600,
                                fontSize: 11,
                                border: '1px solid',
                                borderColor: 'primary.200',
                                textTransform: 'none',
                                boxShadow: 'none',
                                '&:hover': { bgcolor: 'primary.50', boxShadow: 'none' },
                                '&:active': { transform: 'scale(0.97)' },
                              }}
                            >
                              Submit Quote
                            </Button>
                          ) : (
                            <>
                              <Typography
                                component="span"
                                sx={{ fontWeight: 600, fontSize: 11, ...lastActionToneSx(rec.lastAction) }}
                              >
                                {rec.lastAction}
                              </Typography>
                              <ChevronRight style={{ width: 14, height: 14, color: '#8091a7' }} />
                            </>
                          )}
                        </Box>
                      )}
                    </Box>
                  </Stack>
                </Box>
              </Paper>
            );
          })
        )}
        </Box>
        </Stack>
      </Box>

      {activeSheet && (
        <Box
          className="vendx-backdrop-in"
          sx={{
            ...SHELL_OVERLAY_SX,
            bgcolor: 'rgba(2,6,23,0.5)',
            backdropFilter: 'blur(1px)',
          }}
        >
          <Paper
            className="vendx-sheet-up"
            sx={{
              width: '100%',
              maxHeight: '84%',
              display: 'flex',
              flexDirection: 'column',
              bgcolor: 'background.paper',
              borderTop: 1,
              borderColor: MOBILE_BORDER,
              borderRadius: `${sheetRadius} ${sheetRadius} 0 0`,
            }}
          >
            <Box sx={{ pt: 1.25, pb: 1, px: 2, borderBottom: 1, borderColor: MOBILE_BORDER }}>
              <Box
                sx={{
                  width: 40,
                  height: 4,
                  borderRadius: 999,
                  bgcolor: (t) => (t.palette.mode === 'dark' ? '#334155' : '#cbd5e1'),
                  mx: 'auto',
                  mb: 1.25,
                }}
              />
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Typography component="h3" sx={{ fontSize: 14, fontWeight: 700 }}>
                  {activeSheet === 'filters' && 'Filter Transactions'}
                  {activeSheet === 'sort' && 'Sort & Page Size'}
                  {activeSheet === 'columns' && 'Visible Columns'}
                  {activeSheet === 'export' && 'Export Register'}
                  {activeSheet === 'date' && 'RFQ Date Range'}
                </Typography>
                <IconButton
                  type="button"
                  onClick={() => setActiveSheet(null)}
                  aria-label="Close sheet"
                  sx={{ minWidth: 40, minHeight: 40, color: 'text.disabled' }}
                >
                  <X style={{ width: 16, height: 16 }} />
                </IconButton>
              </Box>
            </Box>

            <Box className="thin-scrollbar" sx={{ flex: 1, overflowY: 'auto', p: 2 }}>
              <Stack spacing={1.5}>
              {activeSheet === 'filters' && (
                <>
                  {(
                    [
                      {
                        key: 'itemNameCode',
                        label: 'Item Name / Code',
                        placeholder: 'e.g. Rakesh 200 LI Testing 32',
                        full: true,
                      },
                    ] as const
                  ).map((f) => (
                    <Box key={f.key}>
                      <Typography sx={{ fontSize: 12, fontWeight: 600, color: (t) => (t.palette.mode === 'dark' ? '#cbd5e1' : '#475569'), mb: 0.5 }}>
                        {f.label}
                      </Typography>
                      <TextField
                        fullWidth
                        size="small"
                        value={draftFilters[f.key]}
                        onChange={(e) => setDraftFilters((p) => ({ ...p, [f.key]: e.target.value }))}
                        placeholder={f.placeholder}
                        sx={mutedFieldSx}
                      />
                    </Box>
                  ))}

                  <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.25 }}>
                    <Box>
                      <Typography sx={{ fontSize: 12, fontWeight: 600, color: (t) => (t.palette.mode === 'dark' ? '#cbd5e1' : '#475569'), mb: 0.5 }}>
                        RFQ No. (CONTAINS)
                      </Typography>
                      <TextField
                        fullWidth
                        size="small"
                        value={draftFilters.rfqNo}
                        onChange={(e) => setDraftFilters((p) => ({ ...p, rfqNo: e.target.value }))}
                        placeholder="e.g. RFQ-26-69"
                        sx={mutedFieldSx}
                      />
                    </Box>
                    <Box>
                      <Typography sx={{ fontSize: 12, fontWeight: 600, color: (t) => (t.palette.mode === 'dark' ? '#cbd5e1' : '#475569'), mb: 0.5 }}>
                        Group RFQ No.
                      </Typography>
                      <TextField
                        fullWidth
                        size="small"
                        value={draftFilters.groupRfqNo}
                        onChange={(e) => setDraftFilters((p) => ({ ...p, groupRfqNo: e.target.value }))}
                        placeholder="e.g. 1308"
                        sx={mutedFieldSx}
                      />
                    </Box>
                  </Box>

                  <Box>
                    <Typography sx={{ fontSize: 12, fontWeight: 600, color: (t) => (t.palette.mode === 'dark' ? '#cbd5e1' : '#475569'), mb: 0.5 }}>
                      Transaction Status (IS)
                    </Typography>
                    <Select
                      fullWidth
                      size="small"
                      value={draftFilters.transactionStatus}
                      onChange={(e) => setDraftFilters((p) => ({ ...p, transactionStatus: String(e.target.value) }))}
                      sx={{ borderRadius: '12px', bgcolor: (t) => (t.palette.mode === 'dark' ? '#1e293b' : '#f8fafc'), fontSize: 14, minHeight: 44 }}
                    >
                      <MenuItem value="All">All Statuses</MenuItem>
                      <MenuItem value="Ongoing">Ongoing</MenuItem>
                      <MenuItem value="Closed">Closed</MenuItem>
                      <MenuItem value="Expired">Expired</MenuItem>
                      <MenuItem value="EXPIRED">EXPIRED</MenuItem>
                    </Select>
                  </Box>

                  <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.25 }}>
                    <Box>
                      <Typography sx={{ fontSize: 12, fontWeight: 600, color: (t) => (t.palette.mode === 'dark' ? '#cbd5e1' : '#475569'), mb: 0.5 }}>
                        Category Name / Code
                      </Typography>
                      <TextField
                        fullWidth
                        size="small"
                        value={draftFilters.category}
                        onChange={(e) => setDraftFilters((p) => ({ ...p, category: e.target.value }))}
                        placeholder="e.g. Raw Material"
                        sx={mutedFieldSx}
                      />
                    </Box>
                    <Box>
                      <Typography sx={{ fontSize: 12, fontWeight: 600, color: (t) => (t.palette.mode === 'dark' ? '#cbd5e1' : '#475569'), mb: 0.5, display: 'block' }}>
                        Itemize (IV)
                      </Typography>
                      <Button
                        type="button"
                        fullWidth
                        onClick={() => setDraftFilters((p) => ({ ...p, itemizeOnly: !p.itemizeOnly }))}
                        sx={{
                          height: 44,
                          px: 1.5,
                          borderRadius: '12px',
                          fontSize: 12,
                          fontWeight: 600,
                          border: 1,
                          justifyContent: 'space-between',
                          textTransform: 'none',
                          ...(draftFilters.itemizeOnly
                            ? { bgcolor: 'primary.main', color: '#fff', borderColor: 'primary.main' }
                            : {
                                bgcolor: (t) => (t.palette.mode === 'dark' ? '#1e293b' : '#f8fafc'),
                                borderColor: (t) => (t.palette.mode === 'dark' ? '#334155' : '#e2e8f0'),
                                color: 'text.primary',
                              }),
                        }}
                      >
                        <Box component="span">IV Only</Box>
                        {draftFilters.itemizeOnly && <Check style={{ width: 14, height: 14 }} />}
                      </Button>
                    </Box>
                  </Box>

                  <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.25 }}>
                    <Box>
                      <Typography sx={{ fontSize: 12, fontWeight: 600, color: (t) => (t.palette.mode === 'dark' ? '#cbd5e1' : '#475569'), mb: 0.5 }}>
                        RFQ Date (VALUE)
                      </Typography>
                      <TextField
                        fullWidth
                        size="small"
                        value={draftFilters.rfqDate}
                        onChange={(e) => setDraftFilters((p) => ({ ...p, rfqDate: e.target.value }))}
                        placeholder="DD/MM/YYYY"
                        sx={mutedFieldSx}
                      />
                    </Box>
                    <Box>
                      <Typography sx={{ fontSize: 12, fontWeight: 600, color: (t) => (t.palette.mode === 'dark' ? '#cbd5e1' : '#475569'), mb: 0.5 }}>
                        Validity Date
                      </Typography>
                      <TextField
                        fullWidth
                        size="small"
                        value={draftFilters.validityDate}
                        onChange={(e) => setDraftFilters((p) => ({ ...p, validityDate: e.target.value }))}
                        placeholder="DD/MM/YYYY"
                        sx={mutedFieldSx}
                      />
                    </Box>
                  </Box>

                  <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.25 }}>
                    <Box>
                      <Typography sx={{ fontSize: 12, fontWeight: 600, color: (t) => (t.palette.mode === 'dark' ? '#cbd5e1' : '#475569'), mb: 0.5 }}>
                        Last Action (IS)
                      </Typography>
                      <Select
                        fullWidth
                        size="small"
                        value={draftFilters.lastAction}
                        onChange={(e) => setDraftFilters((p) => ({ ...p, lastAction: String(e.target.value) }))}
                        sx={{ borderRadius: '12px', bgcolor: (t) => (t.palette.mode === 'dark' ? '#1e293b' : '#f8fafc'), fontSize: 14, minHeight: 44 }}
                      >
                        <MenuItem value="All">All Actions</MenuItem>
                        <MenuItem value="Off. Requoted">Off. Requoted</MenuItem>
                        <MenuItem value="Off. Quoted">Off. Quoted</MenuItem>
                        <MenuItem value="Pending">Pending</MenuItem>
                        <MenuItem value="Requoted">Requoted</MenuItem>
                      </Select>
                    </Box>
                    <Box>
                      <Typography sx={{ fontSize: 12, fontWeight: 600, color: (t) => (t.palette.mode === 'dark' ? '#cbd5e1' : '#475569'), mb: 0.5 }}>
                        Last Action Date
                      </Typography>
                      <TextField
                        fullWidth
                        size="small"
                        value={draftFilters.lastActionDate}
                        onChange={(e) => setDraftFilters((p) => ({ ...p, lastActionDate: e.target.value }))}
                        placeholder="DD/MM/YYYY"
                        sx={mutedFieldSx}
                      />
                    </Box>
                  </Box>

                  <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.25 }}>
                    <Box>
                      <Typography sx={{ fontSize: 12, fontWeight: 600, color: (t) => (t.palette.mode === 'dark' ? '#cbd5e1' : '#475569'), mb: 0.5 }}>
                        Destination Name
                      </Typography>
                      <TextField
                        fullWidth
                        size="small"
                        value={draftFilters.destinationName}
                        onChange={(e) => setDraftFilters((p) => ({ ...p, destinationName: e.target.value }))}
                        placeholder="e.g. INTAS"
                        sx={mutedFieldSx}
                      />
                    </Box>
                    <Box>
                      <Typography sx={{ fontSize: 12, fontWeight: 600, color: (t) => (t.palette.mode === 'dark' ? '#cbd5e1' : '#475569'), mb: 0.5 }}>
                        Destination Code
                      </Typography>
                      <TextField
                        fullWidth
                        size="small"
                        value={draftFilters.destinationCode}
                        onChange={(e) => setDraftFilters((p) => ({ ...p, destinationCode: e.target.value }))}
                        placeholder="e.g. 0097"
                        sx={mutedFieldSx}
                      />
                    </Box>
                  </Box>

                  <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.25 }}>
                    <Box>
                      <Typography sx={{ fontSize: 12, fontWeight: 600, color: (t) => (t.palette.mode === 'dark' ? '#cbd5e1' : '#475569'), mb: 0.5 }}>
                        Quotation Validity
                      </Typography>
                      <TextField
                        fullWidth
                        size="small"
                        value={draftFilters.quotationValidityDate}
                        onChange={(e) =>
                          setDraftFilters((p) => ({ ...p, quotationValidityDate: e.target.value }))
                        }
                        placeholder="DD/MM/YYYY"
                        sx={mutedFieldSx}
                      />
                    </Box>
                    <Box>
                      <Typography sx={{ fontSize: 12, fontWeight: 600, color: (t) => (t.palette.mode === 'dark' ? '#cbd5e1' : '#475569'), mb: 0.5 }}>
                        Quotation Ref No.
                      </Typography>
                      <TextField
                        fullWidth
                        size="small"
                        value={draftFilters.quotationRefNo}
                        onChange={(e) => setDraftFilters((p) => ({ ...p, quotationRefNo: e.target.value }))}
                        placeholder="e.g. ggh"
                        sx={mutedFieldSx}
                      />
                    </Box>
                  </Box>
                </>
              )}

              {activeSheet === 'sort' && (
                <Stack spacing={2}>
                  <Stack spacing={1}>
                    <Typography sx={{ fontSize: 12, fontWeight: 600, color: 'text.secondary' }}>
                      Sort By Field
                    </Typography>
                    {(
                      [
                        { field: 'rfqDate', label: 'RFQ Date' },
                        { field: 'validityDate', label: 'Validity Date' },
                        { field: 'lastActionDate', label: 'Last Action Date' },
                        { field: 'rfqNo', label: 'RFQ No.' },
                        { field: 'transactionStatus', label: 'Transaction Status' },
                      ] as const
                    ).map((opt) => (
                      <Button
                        key={opt.field}
                        type="button"
                        fullWidth
                        onClick={() => {
                          if (sortField === opt.field) {
                            setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
                          } else {
                            setSortField(opt.field);
                            setSortDir('desc');
                          }
                        }}
                        variant="outlined"
                        sx={{
                          minHeight: 46,
                          px: 1.75,
                          borderRadius: '12px',
                          borderColor: MOBILE_BORDER,
                          justifyContent: 'space-between',
                          fontSize: 14,
                          color: 'text.primary',
                          textTransform: 'none',
                        }}
                      >
                        <Box component="span" sx={{ fontWeight: 500 }}>{opt.label}</Box>
                        {sortField === opt.field && (
                          <Box component="span" sx={{ fontSize: 12, fontWeight: 600, color: (t) => (t.palette.mode === 'dark' ? 'primary.light' : 'primary.main') }}>
                            {sortDir === 'asc' ? 'Ascending' : 'Descending'}
                          </Box>
                        )}
                      </Button>
                    ))}
                  </Stack>

                  <Stack spacing={1}>
                    <Typography sx={{ fontSize: 12, fontWeight: 600, color: 'text.secondary' }}>
                      Rows per page
                    </Typography>
                    <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 1 }}>
                      {[10, 25, 50, 100].map((size) => (
                        <Button
                          key={size}
                          type="button"
                          className="tabular-nums"
                          onClick={() => setRowsPerPage(size)}
                          variant="outlined"
                          sx={{
                            minHeight: 44,
                            borderRadius: '12px',
                            fontSize: 12,
                            fontWeight: 600,
                            ...(rowsPerPage === size
                              ? { bgcolor: 'primary.main', color: '#fff', borderColor: 'primary.main' }
                              : { borderColor: MOBILE_BORDER, color: 'text.primary' }),
                          }}
                        >
                          {size}
                        </Button>
                      ))}
                    </Box>
                  </Stack>
                </Stack>
              )}

              {activeSheet === 'columns' && (
                <Stack spacing={0.75}>
                  {ALL_COLUMNS.map((col) => {
                    const checked = visibleColumns.includes(col.key);
                    return (
                      <Button
                        key={col.key}
                        type="button"
                        fullWidth
                        onClick={() =>
                          setVisibleColumns((prev) =>
                            prev.includes(col.key) ? prev.filter((k) => k !== col.key) : [...prev, col.key]
                          )
                        }
                        variant="outlined"
                        sx={{
                          minHeight: 46,
                          px: 1.75,
                          borderRadius: '12px',
                          borderColor: MOBILE_BORDER,
                          justifyContent: 'space-between',
                          fontSize: 14,
                          color: 'text.primary',
                          textTransform: 'none',
                        }}
                      >
                        <Box component="span">{col.label}</Box>
                        <Box
                          component="span"
                          sx={{
                            width: 20,
                            height: 20,
                            borderRadius: '6px',
                            border: 1,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            ...(checked
                              ? { bgcolor: 'primary.main', borderColor: 'primary.main', color: '#fff' }
                              : { borderColor: (t) => (t.palette.mode === 'dark' ? '#334155' : '#cbd5e1') }),
                          }}
                        >
                          {checked && <Check style={{ width: 14, height: 14 }} />}
                        </Box>
                      </Button>
                    );
                  })}
                </Stack>
              )}

              {activeSheet === 'export' && (
                <Stack spacing={1.25}>
                  <Button
                    type="button"
                    fullWidth
                    onClick={() => {
                      setActiveSheet(null);
                      onNotify(`Exported ${filteredRecords.length} rows as CSV`);
                    }}
                    variant="outlined"
                    sx={{
                      minHeight: 50,
                      px: 2,
                      borderRadius: '12px',
                      borderColor: MOBILE_BORDER,
                      justifyContent: 'space-between',
                      fontSize: 14,
                      fontWeight: 600,
                      color: 'text.primary',
                      textTransform: 'none',
                    }}
                  >
                    <Box component="span">Export CSV (.csv)</Box>
                    <Download style={{ width: 16, height: 16, color: '#94a3b8' }} />
                  </Button>
                  <Button
                    type="button"
                    fullWidth
                    onClick={() => {
                      setActiveSheet(null);
                      onNotify(`Exported ${filteredRecords.length} rows as Excel (.xlsx)`);
                    }}
                    variant="outlined"
                    sx={{
                      minHeight: 50,
                      px: 2,
                      borderRadius: '12px',
                      borderColor: MOBILE_BORDER,
                      justifyContent: 'space-between',
                      fontSize: 14,
                      fontWeight: 600,
                      color: 'text.primary',
                      textTransform: 'none',
                    }}
                  >
                    <Box component="span">Export Excel (.xlsx)</Box>
                    <Download style={{ width: 16, height: 16, color: '#94a3b8' }} />
                  </Button>
                </Stack>
              )}

              {activeSheet === 'date' && (
                <RfqDateRangeCalendar
                  value={filters.dateRange}
                  referenceDates={localRecords.map((r) => r.rfqDate)}
                  onApply={(nextRange) => {
                    setFilters((p) => ({ ...p, dateRange: nextRange }));
                    setActiveSheet(null);
                  }}
                />
              )}
              </Stack>
            </Box>

            {activeSheet === 'filters' && (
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
                    setDraftFilters(DEFAULT_FILTERS);
                    setFilters(DEFAULT_FILTERS);
                    setActiveSheet(null);
                    onNotify('Cleared all register filters');
                  }}
                  variant="outlined"
                  sx={{ ...mobileCancelBtnSx, minHeight: 46, borderRadius: '12px' }}
                >
                  Clear All
                </Button>
                <Button
                  type="button"
                  onClick={() => {
                    setFilters(draftFilters);
                    setActiveSheet(null);
                    onNotify('Filters applied');
                  }}
                  variant="contained"
                  sx={{ ...mobilePrimaryBtnSx, minHeight: 46, borderRadius: '12px' }}
                >
                  Apply Filters
                </Button>
              </Box>
            )}
          </Paper>
        </Box>
      )}

      {renderActionModals()}
    </Box>
  );
};
