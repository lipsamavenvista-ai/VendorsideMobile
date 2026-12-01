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
import { HorizontalStrip } from './HorizontalStrip';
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
  <span
    aria-hidden="true"
    className="w-7 h-7 rounded-lg bg-gradient-to-br from-sky-400 to-blue-600 text-white flex items-center justify-center shrink-0 shadow-xs"
  >
    <svg viewBox="0 0 20 20" fill="none" className="w-4 h-4">
      <path
        d="M5 7.5h9.5m0 0-2.5-2.5m2.5 2.5-2.5 2.5M15 12.5H5.5m0 0 2.5-2.5m-2.5 2.5 2.5 2.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  </span>
);

const TransactionThreadIcon: React.FC = () => (
  <svg
    viewBox="0 0 20 20"
    fill="none"
    aria-hidden="true"
    className="w-4 h-4 text-slate-700 dark:text-slate-200"
  >
    <rect x="3" y="3" width="14" height="14" rx="2" stroke="currentColor" strokeWidth="1.6" />
    <path d="M8 7h6M7 10h6M6 13h5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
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
}) => {
  const [filters, setFilters] = useState<TransactionFilters>(DEFAULT_FILTERS);
  const [draftFilters, setDraftFilters] = useState<TransactionFilters>(DEFAULT_FILTERS);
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

  const handleOpenRegret = (rec: TransactionRecord) => {
    setRegretReason('Unable to meet technical specification');
    setRegretRemarks('');
    setRegretModalRecord(rec);
  };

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

    onNotify(`Quotation ${finalRef} submitted for ${quotationModalRecord.rfqNo}`);
    setQuotationModalRecord(null);
  };

  const handleConfirmRegret = () => {
    if (!regretModalRecord) return;
    const rfqId = regretModalRecord.id;

    setLocalRecords((prev) =>
      prev.map((r) =>
        r.id === rfqId
          ? {
              ...r,
              lastAction: 'Regretted',
              quotationJustification: regretRemarks ? `${regretReason}: ${regretRemarks}` : regretReason,
            }
          : r
      )
    );

    if (selectedRecord && selectedRecord.id === rfqId) {
      onSelectRecord({
        ...selectedRecord,
        lastAction: 'Regretted',
        quotationJustification: regretRemarks ? `${regretReason}: ${regretRemarks}` : regretReason,
      });
    }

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

        if (q) {
          const hay =
            `${r.rfqNo} ${r.groupRfqNo} ${r.transactionStatus} ${r.lastAction} ${r.destinationName} ${r.destinationCode} ${r.quotationRefNo} ${catText} ${flagsText} ${itemsText}`.toLowerCase();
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
  }, [datasetMode, localRecords, filters, sortField, sortDir]);

  const statusTone = (status: TransactionRecord['transactionStatus']) => {
    switch (status) {
      case 'Ongoing':
        return 'text-blue-700 dark:text-blue-400';
      case 'Closed':
        return 'text-emerald-700 dark:text-emerald-400';
      case 'Expired':
      case 'EXPIRED':
        return 'text-red-600 dark:text-red-400';
    }
  };

  const lastActionTone = (action: string) => {
    if (action === 'Pending') return 'text-amber-600 dark:text-amber-400';
    if (action === 'Off. Requoted' || action === 'Off. Quoted' || action === 'Requoted') {
      return 'text-emerald-700 dark:text-emerald-400';
    }
    return 'text-slate-600 dark:text-slate-300';
  };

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

  const renderActionModals = () => (
    <>
      {/* Quotation Submission Bottom Sheet / Modal */}
      {quotationModalRecord && (
        <div className="absolute inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-end">
          <div
            className={`w-full max-h-[90%] flex flex-col bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 shadow-2xl animate-fade-in ${
              platform === 'android' ? 'rounded-t-[28px]' : 'rounded-t-3xl'
            }`}
          >
            {/* Modal Header */}
            <div className="pt-2.5 pb-3 px-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
              <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-700 mx-auto mb-2.5" />
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
                    Vendor Quotation Form
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 tabular-nums truncate">
                    {quotationModalRecord.rfqNo}
                  </h3>
                  <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    {quotationModalRecord.destinationName} · Due {quotationModalRecord.validityDate}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setQuotationModalRecord(null)}
                  aria-label="Close Quotation Form"
                  className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Scrollable Form Body */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 thin-scrollbar text-xs">
              {quoteError && (
                <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{quoteError}</span>
                </div>
              )}

              {/* Line Items Pricing Cards */}
              <div className="space-y-2.5">
                <div className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center justify-between">
                  <span>Line Item Pricing ({quoteItems.length})</span>
                  <span className="text-[11px] font-normal text-slate-400">All prices in INR</span>
                </div>

                {quoteItems.map((item, idx) => {
                  const qtyNum = parseFloat(item.qty.replace(/[^0-9.]/g, '')) || 1;
                  const rateNum = parseFloat(item.rate) || 0;
                  const discNum = parseFloat(item.discount) || 0;
                  const gstNum = parseFloat(item.gst) || 0;
                  const subtotal = qtyNum * rateNum * (1 - discNum / 100);
                  const total = subtotal * (1 + gstNum / 100);

                  return (
                    <div
                      key={item.id}
                      className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className="text-[10px] font-semibold text-slate-400">Item #{idx + 1}</span>
                          <div className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {item.name}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                            {item.code} · Qty: {item.qty}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-[10px] text-slate-400">Total Landed</div>
                          <div className="font-bold text-sm text-blue-700 dark:text-blue-400 tabular-nums">
                            ₹ {total.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-200 dark:border-slate-700">
                        <label className="block space-y-1">
                          <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                            Unit Basic Rate (₹) *
                          </span>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={item.rate}
                            onChange={(e) => {
                              const val = e.target.value;
                              setQuoteItems((prev) =>
                                prev.map((it) => (it.id === item.id ? { ...it, rate: val } : it))
                              );
                            }}
                            className="w-full h-9 px-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold tabular-nums"
                            placeholder="0.00"
                          />
                        </label>

                        <label className="block space-y-1">
                          <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                            Discount (%)
                          </span>
                          <input
                            type="number"
                            min="0"
                            max="100"
                            value={item.discount}
                            onChange={(e) => {
                              const val = e.target.value;
                              setQuoteItems((prev) =>
                                prev.map((it) => (it.id === item.id ? { ...it, discount: val } : it))
                              );
                            }}
                            className="w-full h-9 px-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs tabular-nums"
                            placeholder="0"
                          />
                        </label>

                        <label className="block space-y-1">
                          <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                            GST Rate (%)
                          </span>
                          <select
                            value={item.gst}
                            onChange={(e) => {
                              const val = e.target.value;
                              setQuoteItems((prev) =>
                                prev.map((it) => (it.id === item.id ? { ...it, gst: val } : it))
                              );
                            }}
                            className="w-full h-9 px-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs tabular-nums"
                          >
                            <option value="0">0% (Nil)</option>
                            <option value="5">5%</option>
                            <option value="12">12%</option>
                            <option value="18">18% (Standard)</option>
                            <option value="28">28%</option>
                          </select>
                        </label>

                        <label className="block space-y-1">
                          <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                            Delivery Lead (Days)
                          </span>
                          <input
                            type="number"
                            min="1"
                            value={item.leadDays}
                            onChange={(e) => {
                              const val = e.target.value;
                              setQuoteItems((prev) =>
                                prev.map((it) => (it.id === item.id ? { ...it, leadDays: val } : it))
                              );
                            }}
                            className="w-full h-9 px-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs tabular-nums"
                            placeholder="15"
                          />
                        </label>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Commercial Terms & Reference */}
              <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  Commercial Terms & Reference
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <label className="block space-y-1">
                    <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                      Quotation Ref No. *
                    </span>
                    <input
                      type="text"
                      value={quoteRef}
                      onChange={(e) => setQuoteRef(e.target.value)}
                      className="w-full h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold tabular-nums"
                      placeholder="QT-2026-..."
                    />
                  </label>

                  <label className="block space-y-1">
                    <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                      Quote Validity
                    </span>
                    <input
                      type="text"
                      value={quoteValidity}
                      onChange={(e) => setQuoteValidity(e.target.value)}
                      className="w-full h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs tabular-nums"
                      placeholder="30 Days"
                    />
                  </label>
                </div>

                <label className="block space-y-1">
                  <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                    Payment Terms
                  </span>
                  <input
                    type="text"
                    value={quotePaymentTerms}
                    onChange={(e) => setQuotePaymentTerms(e.target.value)}
                    className="w-full h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
                    placeholder="30 Days Net"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                    Vendor Remarks / Notes
                  </span>
                  <textarea
                    rows={2}
                    value={quoteRemarks}
                    onChange={(e) => setQuoteRemarks(e.target.value)}
                    className="w-full p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
                    placeholder="Provide any additional specifications, warranty, or delivery remarks..."
                  />
                </label>

                {/* Simulated Document Upload */}
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                  <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                    Attached Quotation Document
                  </span>
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
                    <div className="flex items-center gap-2 min-w-0">
                      <FileUp className="w-4 h-4 text-blue-600 shrink-0" />
                      <span className="truncate text-[11px] font-medium text-slate-800 dark:text-slate-200">
                        {quoteHasAttachment
                          ? `Quotation_Offer_${quotationModalRecord.rfqNo.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`
                          : 'No document attached'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setQuoteHasAttachment((v) => !v)}
                      className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 ml-2 shrink-0"
                    >
                      {quoteHasAttachment ? 'Remove' : 'Attach'}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="p-4 border-t border-slate-100 dark:border-slate-800 shrink-0 grid grid-cols-2 gap-3 bg-white dark:bg-slate-900">
              <button
                type="button"
                onClick={() => setQuotationModalRecord(null)}
                className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSubmitQuotation}
                className="min-h-[44px] rounded-xl bg-[#1890ff] hover:bg-blue-600 active:scale-95 text-white text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-sm"
              >
                <Check className="w-4 h-4" />
                Submit Quote
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Regret Confirmation Modal */}
      {regretModalRecord && (
        <div className="absolute inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="w-full max-w-[340px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3.5 shadow-2xl animate-fade-in">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <span className="text-[10px] font-bold text-red-600 dark:text-red-400 uppercase tracking-wider">
                  RFQ Participation
                </span>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                  Submit Regret
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setRegretModalRecord(null)}
                className="min-w-[32px] min-h-[32px] flex items-center justify-center text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed tabular-nums">
              {regretModalRecord.rfqNo} · Confirming regret declines this inquiry and alerts the buyer desk.
            </p>

            <label className="block space-y-1 text-xs">
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                Reason for Regret *
              </span>
              <select
                value={regretReason}
                onChange={(e) => setRegretReason(e.target.value)}
                className="w-full h-10 px-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
              >
                <option value="Unable to meet technical specification">
                  Unable to meet technical specification
                </option>
                <option value="Production capacity fully committed">
                  Production capacity fully committed
                </option>
                <option value="Delivery schedule too tight">
                  Delivery schedule too tight
                </option>
                <option value="Commercial / Payment terms not acceptable">
                  Commercial / Payment terms not acceptable
                </option>
                <option value="Raw material cost volatility">
                  Raw material cost volatility
                </option>
                <option value="Other business reasons">
                  Other business reasons
                </option>
              </select>
            </label>

            <label className="block space-y-1 text-xs">
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                Additional Remarks (Optional)
              </span>
              <textarea
                rows={3}
                value={regretRemarks}
                onChange={(e) => setRegretRemarks(e.target.value)}
                placeholder="Specific justification for the buyer..."
                className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
              />
            </label>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setRegretModalRecord(null)}
                className="min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmRegret}
                className="min-h-[42px] rounded-xl bg-[#ff4d4f] hover:bg-red-600 active:scale-95 text-white text-xs font-bold uppercase tracking-wider shadow-xs"
              >
                CONFIRM REGRET
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Terms and Conditions Sheet */}
      {termsModalRecord && (
        <div className="absolute inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-end">
          <div
            className={`w-full max-h-[85%] flex flex-col bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 shadow-2xl animate-fade-in ${
              platform === 'android' ? 'rounded-t-[28px]' : 'rounded-t-3xl'
            }`}
          >
            <div className="pt-2.5 pb-3 px-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
              <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-700 mx-auto mb-2.5" />
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-blue-600" />
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    Terms & Conditions
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setTermsModalRecord(null)}
                  className="min-w-[36px] min-h-[36px] flex items-center justify-center text-slate-400"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                RFQ No: {termsModalRecord.rfqNo}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3.5 thin-scrollbar text-xs leading-relaxed text-slate-700 dark:text-slate-300">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1">
                <div className="font-bold text-slate-900 dark:text-slate-100">1. Quotation Validity & Pricing</div>
                <p>
                  Prices submitted must remain firm and binding for a minimum period of 30 days from the RFQ deadline. Any subsequent price escalation will not be entertained.
                </p>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1">
                <div className="font-bold text-slate-900 dark:text-slate-100">2. Quality Compliance & Inspection</div>
                <p>
                  All materials must strictly conform to specified technical drawings, HSN, and chemical/physical parameters. Buyer reserves the right to conduct pre-dispatch inspection.
                </p>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1">
                <div className="font-bold text-slate-900 dark:text-slate-100">3. Delivery Schedule & Liquidated Damages</div>
                <p>
                  Timely delivery is of the essence. In case of delay, liquidated damages at 0.5% per week (up to 5% maximum) may be deducted from the invoice amount.
                </p>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1">
                <div className="font-bold text-slate-900 dark:text-slate-100">4. Payment & Billing Terms</div>
                <p>
                  Invoices must reference the official Purchase Order number and include valid e-way bills. Payments will be disbursed per agreed credit days post GRN creation.
                </p>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1">
                <div className="font-bold text-slate-900 dark:text-slate-100">5. Confidentiality & Intellectual Property</div>
                <p>
                  The vendor agrees to keep all drawings, part specifications, and pricing strictly confidential without disclosure to any third party.
                </p>
              </div>
            </div>

            <div className="p-4 border-t border-slate-100 dark:border-slate-800 shrink-0 bg-white dark:bg-slate-900">
              <button
                type="button"
                onClick={() => {
                  onNotify('Terms and conditions acknowledged');
                  setTermsModalRecord(null);
                }}
                className="w-full min-h-[44px] rounded-xl bg-blue-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4" />
                I Understand & Acknowledge
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );

  // Detail Screen: Mobile View RFQ Form + Grid Fallback for rows without form payload
  if (selectedRecord) {
    const rfqForm = selectedRecord.rfqForm;

    if (!rfqForm) {
      return (
        <div className="relative flex-1 flex flex-col min-h-0">
          <div className="flex-1 overflow-y-auto px-4 pt-3.5 pb-6 space-y-3 thin-scrollbar">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    View RFQ Form
                  </div>
                  <h2 className="text-base font-bold tracking-tight mt-0.5 break-all tabular-nums">
                    {selectedRecord.rfqNo}
                  </h2>
                </div>
                <span
                  className={`text-xs font-bold shrink-0 ${statusTone(selectedRecord.transactionStatus)}`}
                >
                  {selectedRecord.transactionStatus}
                </span>
              </div>

              <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Group RFQ No.</div>
                  <div className="font-semibold mt-0.5 tabular-nums">{selectedRecord.groupRfqNo}</div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">RFQ Date</div>
                  <div className="font-semibold mt-0.5 tabular-nums">{selectedRecord.rfqDate}</div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Validity Date</div>
                  <div className="font-semibold mt-0.5 tabular-nums">{selectedRecord.validityDate}</div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Last Action</div>
                  <div className={`font-semibold mt-0.5 ${lastActionTone(selectedRecord.lastAction)}`}>
                    {selectedRecord.lastAction}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Last Action Date</div>
                  <div className="font-semibold mt-0.5 tabular-nums">
                    {selectedRecord.lastActionDate}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Quotation Validity Date
                  </div>
                  <div className="font-semibold mt-0.5 tabular-nums">
                    {selectedRecord.quotationValidityDate}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Destination Code</div>
                  <div className="font-mono font-semibold mt-0.5">{selectedRecord.destinationCode}</div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Quotation Ref No.
                  </div>
                  <div className="font-semibold mt-0.5 tabular-nums">
                    {selectedRecord.quotationRefNo}
                  </div>
                </div>
              </div>

              <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 space-y-2.5 text-xs">
                <div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Destination</div>
                  <div className="font-semibold mt-0.5 text-slate-900 dark:text-slate-100">
                    {selectedRecord.destinations && selectedRecord.destinations.length > 0
                      ? selectedRecord.destinations.join(' · ')
                      : selectedRecord.destinationName}
                  </div>
                </div>

                {(selectedRecord.categoryName || selectedRecord.categoryCode) && (
                  <div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">Category</div>
                    <div className="font-semibold mt-0.5 text-slate-900 dark:text-slate-100">
                      {selectedRecord.categoryName}
                      {selectedRecord.categoryCode ? ` (${selectedRecord.categoryCode})` : ''}
                    </div>
                  </div>
                )}

                {(selectedRecord.itemizeFlag === 'Y' ||
                  (selectedRecord.rfqVariantFlags && selectedRecord.rfqVariantFlags.length > 0)) && (
                  <div className="grid grid-cols-2 gap-3">
                    {selectedRecord.itemizeFlag === 'Y' && (
                      <div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">Itemize</div>
                        <div className="font-semibold mt-0.5 text-slate-900 dark:text-slate-100">
                          IV
                        </div>
                      </div>
                    )}
                    {selectedRecord.rfqVariantFlags && selectedRecord.rfqVariantFlags.length > 0 && (
                      <div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          RFQ Variant Flags
                        </div>
                        <div className="font-semibold mt-0.5 text-slate-900 dark:text-slate-100">
                          {selectedRecord.rfqVariantFlags.join(' · ')}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {selectedRecord.quotationJustification && (
                  <div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Justification
                    </div>
                    <div className="font-medium mt-0.5 text-slate-800 dark:text-slate-200">
                      {selectedRecord.quotationJustification}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* RFQ Action Footer as in Image 1 */}
          <div className="shrink-0 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 px-4 py-3 space-y-2.5 shadow-lg">
            <div>
              <button
                type="button"
                onClick={() => setTermsModalRecord(selectedRecord)}
                className="text-xs font-semibold text-[#1890ff] dark:text-blue-400 hover:underline inline-flex items-center"
              >
                View Terms and Conditions
              </button>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => handleOpenRegret(selectedRecord)}
                className="min-h-[36px] px-4 rounded-md bg-[#ff4d4f] hover:bg-red-600 active:scale-95 text-white text-xs font-bold uppercase tracking-wider transition-all shadow-xs"
              >
                REGRET
              </button>
              <button
                type="button"
                onClick={() => handleOpenQuotation(selectedRecord)}
                className="min-h-[36px] px-4 rounded-md bg-[#1890ff] hover:bg-blue-600 active:scale-95 text-white text-xs font-bold uppercase tracking-wider transition-all shadow-xs"
              >
                QUOTATION
              </button>
            </div>
          </div>

          {/* Action Modals */}
          {renderActionModals()}
        </div>
      );
    }

    return (
      <div className="relative flex-1 flex flex-col min-h-0">
        {/* View RFQ Form Header & Tab Switcher */}
        <div className="shrink-0 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 pt-3 pb-0 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 tabular-nums truncate">
                {selectedRecord.rfqNo}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                Category Name : {rfqForm.categoryName} · Category Code : {rfqForm.categoryCode}
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <select
                aria-label="Select Language"
                value={selectedLanguage}
                onChange={(e) => {
                  setSelectedLanguage(e.target.value);
                  onNotify(`Language: ${e.target.value}`);
                }}
                className="h-9 px-2 rounded-lg text-[11px] font-medium bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
              >
                <option value="Select Language">Select Language</option>
                <option value="English">English</option>
              </select>

              <button
                type="button"
                onClick={() => setThreadOpen(true)}
                aria-label="Transaction Thread"
                title="Transaction Thread"
                className="min-w-[40px] min-h-[40px] rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center hover:bg-slate-200/70 dark:hover:bg-slate-700 transition-colors"
              >
                <TransactionThreadIcon />
              </button>
            </div>
          </div>

          {/* 3 Form Section Tabs: RFQ DETAILS | ITEM DETAILS | ADDITIONAL INFO */}
          <div className="grid grid-cols-3 gap-1">
            {(
              [
                { id: 'rfq-details', label: 'RFQ DETAILS' },
                { id: 'item-details', label: 'ITEM DETAILS' },
                { id: 'additional-info', label: 'ADDITIONAL INFO' },
              ] as const
            ).map((tab) => {
              const active = rfqTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setRfqTab(tab.id)}
                  className={`min-h-[40px] px-1 text-[11px] font-semibold tracking-tight whitespace-nowrap border-b-2 transition-colors ${
                    active
                      ? 'border-blue-600 text-blue-700 dark:text-blue-400'
                      : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable View RFQ Form Content */}
        <div className="flex-1 overflow-y-auto px-4 pt-3.5 pb-28 space-y-3 thin-scrollbar">
          {rfqTab === 'rfq-details' && (
            <>
              {/* Vendor Details + Expandable Contact Person & Vendor Info */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
                <button
                  type="button"
                  onClick={() => setVendorExpanded((v) => !v)}
                  className="w-full p-4 flex items-center justify-between text-left"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      Vendor Details
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-blue-600 text-white font-bold text-sm flex items-center justify-center shrink-0">
                        {rfqForm.vendorDetails.initials}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {rfqForm.vendorDetails.name}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          {rfqForm.vendorDetails.code}
                        </div>
                      </div>
                    </div>
                  </div>
                  <span className="min-w-[36px] min-h-[36px] flex items-center justify-center text-slate-500">
                    {vendorExpanded ? (
                      <ChevronUp className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                  </span>
                </button>

                {vendorExpanded && (
                  <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 divide-y divide-slate-200 dark:divide-slate-800">
                    <div className="p-4 space-y-2.5">
                      <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                        Contact Person
                      </div>
                      <div className="space-y-2 text-xs">
                        <div className="flex items-start gap-2.5">
                          <User className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                          <div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                              Contact Person
                            </div>
                            <div className="font-medium text-slate-900 dark:text-slate-100">
                              {rfqForm.vendorDetails.contactPerson.name}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-start gap-2.5">
                          <Mail className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                          <div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                              Mail I&apos;D
                            </div>
                            <div className="font-medium text-slate-900 dark:text-slate-100">
                              {rfqForm.vendorDetails.contactPerson.mailId}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-start gap-2.5">
                          <Phone className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                          <div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                              Phone No
                            </div>
                            <div className="font-medium text-slate-900 dark:text-slate-100">
                              {rfqForm.vendorDetails.contactPerson.phoneNo}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="p-4 space-y-2.5">
                      <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                        Vendor Info
                      </div>
                      <div className="space-y-2 text-xs">
                        <div className="flex items-start gap-2.5">
                          <Mail className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                          <div className="min-w-0">
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                              Mail I&apos;D
                            </div>
                            <div className="font-medium text-slate-900 dark:text-slate-100 break-all">
                              {rfqForm.vendorDetails.vendorInfo.mailId}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-start gap-2.5">
                          <Phone className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                          <div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                              Phone No
                            </div>
                            <div className="font-medium text-slate-900 dark:text-slate-100">
                              {rfqForm.vendorDetails.vendorInfo.phoneNo}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-start gap-2.5">
                          <Wrench className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                          <div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                              Industry Type
                            </div>
                            <div className="font-medium text-slate-900 dark:text-slate-100">
                              {rfqForm.vendorDetails.vendorInfo.industryType}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-start gap-2.5">
                          <User className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                          <div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                              Sender
                            </div>
                            <div className="font-medium text-slate-900 dark:text-slate-100">
                              {rfqForm.vendorDetails.vendorInfo.sender}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Buyer Details + Expandable Buyer Info */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
                <button
                  type="button"
                  onClick={() => setBuyerExpanded((v) => !v)}
                  className="w-full p-4 flex items-center justify-between text-left"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      Buyer Details
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-blue-600 text-white font-bold text-sm flex items-center justify-center shrink-0">
                        {rfqForm.buyerDetails.initials}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {rfqForm.buyerDetails.name}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums truncate">
                          {rfqForm.buyerDetails.phonesSummary}
                        </div>
                      </div>
                    </div>
                  </div>
                  <span className="min-w-[36px] min-h-[36px] flex items-center justify-center text-slate-500">
                    {buyerExpanded ? (
                      <ChevronUp className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                  </span>
                </button>

                {buyerExpanded && (
                  <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4 space-y-2.5">
                    <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      Buyer Info
                    </div>
                    <div className="space-y-2.5 text-xs">
                      <div className="flex items-start gap-2.5">
                        <Mail className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                        <div className="min-w-0">
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            Mail I&apos;D
                          </div>
                          <div className="font-medium text-slate-900 dark:text-slate-100 break-all">
                            {rfqForm.buyerDetails.buyerInfo.mailId}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-start gap-2.5">
                        <Phone className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                        <div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            Phone No
                          </div>
                          <div className="font-medium text-slate-900 dark:text-slate-100 tabular-nums">
                            {rfqForm.buyerDetails.buyerInfo.phoneNo}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-start gap-2.5">
                        <Building2 className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                        <div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            Company Name
                          </div>
                          <div className="font-medium text-slate-900 dark:text-slate-100">
                            {rfqForm.buyerDetails.buyerInfo.companyName}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-start gap-2.5">
                        <User className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                        <div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            Account Name
                          </div>
                          <div className="font-medium text-slate-900 dark:text-slate-100">
                            {rfqForm.buyerDetails.buyerInfo.accountName}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-start gap-2.5">
                        <User className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                        <div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            Account Code
                          </div>
                          <div className="font-medium text-slate-900 dark:text-slate-100 tabular-nums">
                            {rfqForm.buyerDetails.buyerInfo.accountCode}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-start gap-2.5">
                        <FileText className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                        <div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            Designation
                          </div>
                          <div className="font-medium text-slate-900 dark:text-slate-100">
                            {rfqForm.buyerDetails.buyerInfo.designation}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-start gap-2.5">
                        <MapPin className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                        <div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            Address
                          </div>
                          <div className="font-medium text-slate-900 dark:text-slate-100">
                            {rfqForm.buyerDetails.buyerInfo.address}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-start gap-2.5">
                        <Globe className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                        <div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            Country
                          </div>
                          <div className="font-medium text-slate-900 dark:text-slate-100">
                            {rfqForm.buyerDetails.buyerInfo.country}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* RFQ Details */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
                <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  RFQ Details
                </div>
                <div className="space-y-2.5 text-xs">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        RFQ Start Date
                      </div>
                      <div className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5 tabular-nums">
                        {rfqForm.rfqStartDate}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        RFQ End Date
                      </div>
                      <div className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5 tabular-nums">
                        {rfqForm.rfqEndDate}
                      </div>
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">RFQ No</div>
                    <div className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5 tabular-nums">
                      {selectedRecord.rfqNo}
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {rfqTab === 'item-details' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  ITEM DETAILS ({rfqForm.items.length})
                </span>
                <button
                  type="button"
                  onClick={() => setItemViewMode((m) => (m === 'cards' ? 'table' : 'cards'))}
                  className="min-h-[36px] px-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[11px] font-semibold flex items-center gap-1.5"
                >
                  {itemViewMode === 'cards' ? (
                    <>
                      <Table2 className="w-3.5 h-3.5 text-slate-500" />
                      Table
                    </>
                  ) : (
                    <>
                      <LayoutList className="w-3.5 h-3.5 text-slate-500" />
                      Cards
                    </>
                  )}
                </button>
              </div>

              {itemViewMode === 'cards' ? (
                rfqForm.items.map((item) => {
                  const isItemExpanded = Boolean(expandedItemIds[item.id]);
                  return (
                    <div
                      key={item.id}
                      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden text-xs"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedItemIds((prev) => ({
                            ...prev,
                            [item.id]: !prev[item.id],
                          }))
                        }
                        aria-expanded={isItemExpanded}
                        className="w-full p-4 text-left space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                              ITEM *
                            </div>
                            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                              {item.itemName}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 dark:text-blue-400 tabular-nums">
                              <Paperclip className="w-3.5 h-3.5" />
                              {item.attachmentsCount}
                            </span>
                            <span className="min-w-[28px] min-h-[28px] flex items-center justify-center text-slate-500">
                              {isItemExpanded ? (
                                <ChevronUp className="w-4 h-4" />
                              ) : (
                                <ChevronDown className="w-4 h-4" />
                              )}
                            </span>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                          <div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                              PROPOSED ORDER QUANTITY *
                            </div>
                            <div className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5 tabular-nums">
                              {item.proposedOrderQuantity}
                            </div>
                          </div>
                          <div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                              DELIVERY DATE
                            </div>
                            <div className="font-medium mt-0.5 tabular-nums">
                              {item.deliveryDate}
                            </div>
                          </div>
                        </div>
                      </button>

                      {isItemExpanded && (
                        <div className="px-4 pb-4 pt-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-2.5">
                          <div className="grid grid-cols-2 gap-2.5">
                            <div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                ITEM CODE
                              </div>
                              <div className="font-medium mt-0.5">{item.itemCode}</div>
                            </div>
                            <div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                HSN
                              </div>
                              <div className="font-medium mt-0.5 tabular-nums">{item.hsn}</div>
                            </div>
                          </div>

                          <div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                              LONG TEXT
                            </div>
                            <div className="font-medium text-slate-800 dark:text-slate-200 mt-0.5">
                              {item.longText}
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-2.5">
                            <div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                STORAGE CONDITION
                              </div>
                              <div className="font-medium mt-0.5">
                                {item.storageCondition || '—'}
                              </div>
                            </div>
                            <div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                MAKE OR MANUFACTURER
                              </div>
                              <div className="font-medium mt-0.5">
                                {item.makeOrManufacturer || '—'}
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              ) : (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
                  <div className="overflow-x-auto thin-scrollbar">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400">
                          <th className="py-2.5 px-3 font-semibold whitespace-nowrap">ITEM *</th>
                          <th className="py-2.5 px-3 font-semibold whitespace-nowrap">ITEM CODE</th>
                          <th className="py-2.5 px-3 font-semibold whitespace-nowrap">HSN</th>
                          <th className="py-2.5 px-3 font-semibold whitespace-nowrap">LONG TEXT</th>
                          <th className="py-2.5 px-3 font-semibold whitespace-nowrap">
                            STORAGE CONDITION
                          </th>
                          <th className="py-2.5 px-3 font-semibold whitespace-nowrap">
                            PROPOSED ORDER QUANTITY *
                          </th>
                          <th className="py-2.5 px-3 font-semibold whitespace-nowrap">
                            MAKE OR MANUFACTURER
                          </th>
                          <th className="py-2.5 px-3 font-semibold whitespace-nowrap">
                            DELIVERY DATE
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {rfqForm.items.map((item) => (
                          <tr key={item.id}>
                            <td className="py-2.5 px-3 whitespace-nowrap font-medium">
                              <span className="inline-flex items-center gap-1.5">
                                <Paperclip className="w-3.5 h-3.5 text-blue-600" />
                                <span className="tabular-nums text-[11px] text-blue-700 dark:text-blue-400 font-semibold">
                                  {item.attachmentsCount}
                                </span>
                                <span>{item.itemName}</span>
                              </span>
                            </td>
                            <td className="py-2.5 px-3 whitespace-nowrap">{item.itemCode}</td>
                            <td className="py-2.5 px-3 whitespace-nowrap tabular-nums">
                              {item.hsn}
                            </td>
                            <td className="py-2.5 px-3 whitespace-nowrap">{item.longText}</td>
                            <td className="py-2.5 px-3 whitespace-nowrap">
                              {item.storageCondition}
                            </td>
                            <td className="py-2.5 px-3 whitespace-nowrap tabular-nums">
                              {item.proposedOrderQuantity}
                            </td>
                            <td className="py-2.5 px-3 whitespace-nowrap">
                              {item.makeOrManufacturer}
                            </td>
                            <td className="py-2.5 px-3 whitespace-nowrap tabular-nums">
                              {item.deliveryDate}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {rfqTab === 'additional-info' && (
            <div className="space-y-3">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3.5 text-xs">
                <div className="font-bold text-slate-900 dark:text-slate-100">ADDITIONAL INFO</div>

                <div className="space-y-3">
                  <div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Delivery State (This field reflects the state where Material delivery is
                      required)
                    </div>
                    <div className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                      {rfqForm.additionalInfo.deliveryState}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Destination *
                    </div>
                    <div className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                      {rfqForm.additionalInfo.destination}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        Delivery Address
                      </div>
                      <div className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                        {rfqForm.additionalInfo.deliveryAddress}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        Contract RFQ
                      </div>
                      <div className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                        {rfqForm.additionalInfo.contractRfq}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        Incoterms 1 *
                      </div>
                      <div className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                        {rfqForm.additionalInfo.incoterms1}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        Incoterms 2 *
                      </div>
                      <div className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                        {rfqForm.additionalInfo.incoterms2}
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Payment Terms
                    </div>
                    <div className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                      {rfqForm.additionalInfo.paymentTerms}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        Payment Terms Text
                      </div>
                      <div className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                        {rfqForm.additionalInfo.paymentTermsText}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        Packing Instruction
                      </div>
                      <div className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                        {rfqForm.additionalInfo.packingInstruction}
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">Remark</div>
                    <div className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                      {rfqForm.additionalInfo.remark}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mb-1.5">
                        View Attachment
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onNotify(
                            `Attachments (${rfqForm.additionalInfo.attachmentsCount})`
                          )
                        }
                        className="min-h-[42px] px-4 rounded-xl bg-blue-600 text-white text-xs font-semibold inline-flex items-center gap-2 tabular-nums"
                      >
                        <Eye className="w-4 h-4" />
                        VIEW ATTACHMENT ({rfqForm.additionalInfo.attachmentsCount})
                      </button>
                    </div>

                    <div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mb-1.5">
                        View Specification Attachment
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onNotify(
                            `Specification Attachments (${rfqForm.additionalInfo.specificationAttachmentsCount})`
                          )
                        }
                        className="min-h-[42px] px-4 rounded-xl bg-blue-600 text-white text-xs font-semibold inline-flex items-center gap-2 tabular-nums"
                      >
                        <Eye className="w-4 h-4" />
                        VIEW ATTACHMENT ({rfqForm.additionalInfo.specificationAttachmentsCount})
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setTermsModalRecord(selectedRecord)}
                className="min-h-[44px] px-1 text-xs font-semibold text-[#1890ff] dark:text-blue-400 underline underline-offset-4"
              >
                View Terms and Conditions
              </button>
            </div>
          )}
        </div>

        {/* RFQ Action Footer as in Image 1 */}
        <div className="shrink-0 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 px-4 py-3 space-y-2.5 shadow-lg">
          <div>
            <button
              type="button"
              onClick={() => setTermsModalRecord(selectedRecord)}
              className="text-xs font-semibold text-[#1890ff] dark:text-blue-400 hover:underline inline-flex items-center"
            >
              View Terms and Conditions
            </button>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => handleOpenRegret(selectedRecord)}
              className="min-h-[36px] px-4 rounded-md bg-[#ff4d4f] hover:bg-red-600 active:scale-95 text-white text-xs font-bold uppercase tracking-wider transition-all shadow-xs"
            >
              REGRET
            </button>
            <button
              type="button"
              onClick={() => handleOpenQuotation(selectedRecord)}
              className="min-h-[36px] px-4 rounded-md bg-[#1890ff] hover:bg-blue-600 active:scale-95 text-white text-xs font-bold uppercase tracking-wider transition-all shadow-xs"
            >
              QUOTATION
            </button>
          </div>
        </div>

        {/* Transaction Thread Bottom Drawer */}
        {threadOpen && (
          <div className="absolute inset-0 z-40 bg-slate-950/50 backdrop-blur-[1px] flex items-end">
            <div
              className={`w-full max-h-[82%] flex flex-col bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 ${
                platform === 'android' ? 'rounded-t-[28px]' : 'rounded-t-3xl'
              }`}
            >
              <div className="pt-2.5 pb-3 px-4 border-b border-slate-100 dark:border-slate-800">
                <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-700 mx-auto mb-2.5" />
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <TransactionThreadIcon />
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      Transaction Thread
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setThreadOpen(false)}
                    aria-label="Close Transaction Thread"
                    className="min-w-[40px] min-h-[40px] flex items-center justify-center text-slate-400"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-4 thin-scrollbar">
                {rfqForm.transactionThread.map((entry, idx) => (
                  <div key={idx} className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-full bg-emerald-600 text-white text-sm font-bold flex items-center justify-center shrink-0">
                      {entry.initials}
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                          {entry.actor}
                        </span>
                        <span className="text-slate-500 dark:text-slate-400">· {entry.role}</span>
                      </div>
                      <div className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                        {entry.eventTag}
                      </div>
                      <div className="text-xs text-slate-700 dark:text-slate-200 break-all tabular-nums">
                        {entry.referenceText}
                      </div>
                      <div className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        <Clock className="w-3 h-3" />
                        {entry.timestamp}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Action Modals */}
        {renderActionModals()}
      </div>
    );
  }

  return (
    <div className="relative flex-1 flex flex-col min-h-0">
      {/* Sticky Search & Action Controls */}
      <div className="shrink-0 px-4 pt-3 pb-2.5 space-y-2.5 bg-slate-50 dark:bg-slate-950 border-b border-slate-200/80 dark:border-slate-800/80">
        <div className="relative flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value }))}
              placeholder="Search..."
              className="w-full h-11 pl-9 pr-16 rounded-xl text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
            />
            {filters.search && (
              <button
                type="button"
                onClick={() => setFilters((p) => ({ ...p, search: '' }))}
                aria-label="Clear search"
                className="absolute right-9 top-1/2 -translate-y-1/2 min-w-[32px] min-h-[32px] flex items-center justify-center text-slate-400"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setDraftItemNameCode(filters.itemNameCode);
                setSearchPopoverOpen((v) => !v);
              }}
              aria-label="Item Name/Code advanced search"
              className={`absolute right-1 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center transition-colors ${
                filters.itemNameCode
                  ? 'text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60'
                  : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <ListFilter className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            aria-label="Refresh register"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center"
          >
            <RefreshCw
              className={`w-4 h-4 ${refreshing || isSyncingLive ? 'animate-spin' : ''}`}
            />
          </button>

          {/* Item Name/Code Inline Popover */}
          {searchPopoverOpen && (
            <div className="absolute top-12 left-0 right-12 z-30 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-3.5 shadow-xl space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Item Name/Code
                </label>
                <input
                  type="text"
                  value={draftItemNameCode}
                  onChange={(e) => setDraftItemNameCode(e.target.value)}
                  placeholder="Item Name/Code"
                  className="w-full h-11 px-3 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
                />
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setDraftItemNameCode('');
                    setFilters((p) => ({ ...p, itemNameCode: '' }));
                    setSearchPopoverOpen(false);
                  }}
                  className="min-h-[38px] px-4 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-blue-700 dark:text-blue-400"
                >
                  RESET
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFilters((p) => ({ ...p, itemNameCode: draftItemNameCode }));
                    setSearchPopoverOpen(false);
                  }}
                  className="min-h-[38px] px-4 rounded-lg bg-blue-600 text-white text-xs font-semibold"
                >
                  APPLY
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Horizontal Quick Action Strip */}
        <HorizontalStrip>
          <button
            type="button"
            onClick={() => {
              setDraftFilters(filters);
              setActiveSheet('filters');
            }}
            className={`min-h-[40px] px-3 rounded-xl border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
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
            onClick={() => setActiveSheet('date')}
            className="min-h-[40px] px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Calendar className="w-3.5 h-3.5 text-slate-500" />
            {filters.dateRange === 'DD/MM/YYYY - DD/MM/YYYY' ? 'Date Range' : filters.dateRange}
          </button>

          <button
            type="button"
            onClick={() => setActiveSheet('sort')}
            className="min-h-[40px] px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-500" />
            Sort
          </button>

          <button
            type="button"
            onClick={() => setActiveSheet('columns')}
            className="min-h-[40px] px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Columns3 className="w-3.5 h-3.5 text-slate-500" />
            Columns
          </button>

          <button
            type="button"
            onClick={() => setActiveSheet('export')}
            className="min-h-[40px] px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            Export
          </button>
        </HorizontalStrip>

        {/* Summary & Pagination Count Strip */}
        <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 px-0.5 tabular-nums">
          {refreshPhase === 'syncing' || isSyncingLive ? (
            <span className="inline-flex items-center gap-2">
              <span className="inline-block w-16 h-3 rounded skeleton-shimmer" />
              <span>Loading RFQs...</span>
            </span>
          ) : (
            <span>
              {filteredRecords.length === 0
                ? '0–0 of 0'
                : `1–${Math.min(filteredRecords.length, rowsPerPage)} of ${filteredRecords.length}`}
              {selectedIds.length > 0 ? ` · ${selectedIds.length} selected` : ''}
            </span>
          )}
          <span>
            {lastUpdatedLabel ? `${lastUpdatedLabel} · ` : ''}Rows per page: {rowsPerPage}
          </span>
        </div>
      </div>

      {/* Main List with Pull-to-Refresh Gesture & Animation */}
      <div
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
        className="flex-1 overflow-y-auto overscroll-y-contain px-4 pt-3 pb-28 space-y-2.5 thin-scrollbar select-none"
      >
        {/* Pull-to-Refresh Animated Indicator */}
        {(() => {
          const isSyncingNow = refreshPhase === 'syncing' || isSyncingLive;
          const isUpdatedNow = refreshPhase === 'updated' && !isSyncingNow;
          const isArmed = pullDistance >= PULL_THRESHOLD;
          const indicatorHeight = isSyncingNow
            ? 54
            : isUpdatedNow
            ? 44
            : pullDistance;
          const progressRatio = Math.min(1, pullDistance / PULL_THRESHOLD);

          return (
            <div
              aria-live="polite"
              style={{ height: `${indicatorHeight}px` }}
              className={`overflow-hidden flex items-center justify-center ${
                isDraggingPull ? '' : 'transition-all duration-200 ease-out'
              }`}
            >
              <div
                style={{
                  opacity: isSyncingNow || isUpdatedNow ? 1 : Math.min(1, progressRatio * 1.15),
                  transform:
                    isSyncingNow || isUpdatedNow
                      ? 'translateY(0) scale(1)'
                      : `translateY(${Math.round((1 - progressRatio) * -8)}px) scale(${0.92 + progressRatio * 0.08})`,
                }}
                className={`flex items-center gap-2 text-xs font-semibold ${
                  isDraggingPull ? '' : 'transition-all duration-200 ease-out'
                } ${
                  isUpdatedNow
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : isSyncingNow || isArmed
                    ? 'text-blue-700 dark:text-blue-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <span
                  className={`w-7 h-7 rounded-full border flex items-center justify-center shadow-xs ${
                    isUpdatedNow
                      ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800'
                      : isSyncingNow || isArmed
                      ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-200 dark:border-blue-800'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {isUpdatedNow ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : isSyncingNow ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <ArrowDown
                      style={{ transform: `rotate(${isArmed ? 180 : Math.round(progressRatio * 140)}deg)` }}
                      className="w-3.5 h-3.5 transition-transform duration-150"
                    />
                  )}
                </span>
                <span>
                  {isUpdatedNow
                    ? `Register synced (${filteredRecords.length} RFQs)`
                    : isSyncingNow
                    ? 'Syncing Transaction Register...'
                    : isArmed
                    ? 'Release to refresh'
                    : 'Pull down to refresh'}
                </span>
              </div>
            </div>
          );
        })()}

        <div
          className={`space-y-2.5 transition-opacity duration-200 ${
            contentPulse ? 'opacity-100 ring-1 ring-blue-500/20 rounded-2xl' : 'opacity-100'
          }`}
        >
        {refreshPhase === 'syncing' || isSyncingLive ? (
          <TransactionRegisterSkeleton count={5} />
        ) : filteredRecords.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 text-center space-y-3 my-4">
            <div className="w-11 h-11 rounded-2xl bg-slate-100 dark:bg-slate-800 mx-auto flex items-center justify-center text-slate-500">
              <FileText className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <div className="text-sm font-semibold">No data available</div>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                {datasetMode === 'captured'
                  ? 'Empty register filter state.'
                  : 'No RFQs match your active search or column filter criteria.'}
              </p>
            </div>
            <div className="flex flex-col gap-2 pt-1">
              {datasetMode === 'captured' ? (
                <button
                  type="button"
                  onClick={onSwitchToPreview}
                  className="min-h-[44px] w-full rounded-xl bg-blue-700 text-white text-xs font-semibold"
                >
                  Load Captured Register Rows
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setFilters(DEFAULT_FILTERS)}
                  className="min-h-[44px] w-full rounded-xl bg-blue-700 text-white text-xs font-semibold"
                >
                  Clear All Filters
                </button>
              )}
            </div>
          </div>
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
              <div
                key={rec.id}
                className={`bg-white dark:bg-slate-900 border rounded-2xl p-3.5 transition-colors ${
                  actionRecord?.id === rec.id ? 'relative z-20' : ''
                } ${
                  isSelected
                    ? 'border-blue-600 dark:border-blue-500'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2 min-w-0">
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedIds((prev) =>
                          prev.includes(rec.id)
                            ? prev.filter((id) => id !== rec.id)
                            : [...prev, rec.id]
                        )
                      }
                      aria-label={`Select ${rec.rfqNo}`}
                      className="min-w-[32px] min-h-[32px] -ml-1 -mt-0.5 flex items-center justify-center shrink-0"
                    >
                      <span
                        className={`w-4 h-4 rounded border flex items-center justify-center ${
                          isSelected
                            ? 'bg-blue-700 border-blue-700 text-white'
                            : 'border-slate-300 dark:border-slate-600'
                        }`}
                      >
                        {isSelected && <Check className="w-3 h-3" />}
                      </span>
                    </button>

                    {showRfqNo && (
                      <button
                        type="button"
                        onClick={() => openRecordDetail(rec)}
                        className="text-left min-w-0"
                      >
                        <div className="text-[13px] font-bold text-slate-900 dark:text-slate-100 underline decoration-slate-300 dark:decoration-slate-700 underline-offset-2 tabular-nums break-all">
                          {rec.rfqNo}
                        </div>
                      </button>
                    )}
                  </div>

                  <div className="relative flex items-center gap-0.5 shrink-0" data-tr-action-dropdown>
                    {showStatus && (
                      <span className={`text-[11px] font-bold ${statusTone(rec.transactionStatus)}`}>
                        {rec.transactionStatus}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActionRecord((prev) => (prev?.id === rec.id ? null : rec));
                      }}
                      aria-label={`More actions for ${rec.rfqNo}`}
                      aria-expanded={actionRecord?.id === rec.id}
                      className="min-w-[38px] min-h-[38px] -mr-2 flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    >
                      <MoreVertical className="w-4 h-4" />
                    </button>

                    {actionRecord?.id === rec.id && (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="absolute right-0 top-full mt-1 z-30 min-w-[184px] rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl p-1.5 animate-fade-in"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onNotify(`Opened Vendx Connect for ${rec.rfqNo}`);
                            setActionRecord(null);
                          }}
                          className="w-full min-h-[44px] px-2.5 rounded-lg text-left text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2.5 transition-colors"
                        >
                          <VendxConnectIcon />
                          <span>Vendx Connect</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Essential Main Card Summary: Destination + Dates + Last Action + Grounded API Meta */}
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => openRecordDetail(rec)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      openRecordDetail(rec);
                    }
                  }}
                  className="w-full text-left mt-2 pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5 cursor-pointer"
                >
                  {showDestination && (
                    <div className="flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-200">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate font-medium">
                        {rec.destinations && rec.destinations.length > 1
                          ? `${rec.destinations[0]} (+${rec.destinations.length - 1})`
                          : rec.destinationName}
                      </span>
                    </div>
                  )}

                  {(showItemize || showCategory || showVariantFlags) && (
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {[
                        showItemize ? 'IV' : null,
                        showCategory
                          ? `${rec.categoryName}${rec.categoryCode ? ` (${rec.categoryCode})` : ''}`
                          : null,
                        ...(showVariantFlags ? (rec.rfqVariantFlags ?? []) : []),
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2 text-[11px] tabular-nums">
                    {(showRfqDate || showValidityDate) && (
                      <span className="flex items-center gap-1 text-slate-500 dark:text-slate-400">
                        <Clock className="w-3 h-3 shrink-0" />
                        {[showRfqDate ? rec.rfqDate : null, showValidityDate ? rec.validityDate : null]
                          .filter(Boolean)
                          .join(' · ')}
                      </span>
                    )}
                    {showAction && (
                      <span className="flex items-center gap-1.5 shrink-0 ml-auto">
                        {rec.quotationRefNo === 'Submit Quote' ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleOpenQuotation(rec);
                            }}
                            className="px-2.5 py-1 rounded-md bg-blue-50 dark:bg-blue-950/70 hover:bg-blue-100 dark:hover:bg-blue-900/70 text-[#1890ff] dark:text-blue-400 font-semibold text-[11px] border border-blue-200/80 dark:border-blue-800 active:scale-95 transition-all"
                          >
                            Submit Quote
                          </button>
                        ) : (
                          <>
                            <span className={`font-semibold ${lastActionTone(rec.lastAction)}`}>
                              {rec.lastAction}
                            </span>
                            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                          </>
                        )}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
        </div>
      </div>

      {/* Bottom Sheets Overlay */}
      {activeSheet && (
        <div className="absolute inset-0 z-40 bg-slate-950/50 backdrop-blur-[1px] flex items-end">
          <div
            className={`w-full max-h-[84%] flex flex-col bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 ${
              platform === 'android' ? 'rounded-t-[28px]' : 'rounded-t-3xl'
            }`}
          >
            <div className="pt-2.5 pb-2 px-4 border-b border-slate-100 dark:border-slate-800">
              <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-700 mx-auto mb-2.5" />
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold">
                  {activeSheet === 'filters' && 'Filter Transactions'}
                  {activeSheet === 'sort' && 'Sort & Page Size'}
                  {activeSheet === 'columns' && 'Visible Columns'}
                  {activeSheet === 'export' && 'Export Register'}
                  {activeSheet === 'date' && 'RFQ Date Range'}
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveSheet(null)}
                  aria-label="Close sheet"
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center text-slate-400"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 thin-scrollbar">
              {activeSheet === 'filters' && (
                <>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Item Name / Code
                    </label>
                    <input
                      type="text"
                      value={draftFilters.itemNameCode}
                      onChange={(e) =>
                        setDraftFilters((p) => ({ ...p, itemNameCode: e.target.value }))
                      }
                      placeholder="e.g. Rakesh 200 LI Testing 32"
                      className="w-full h-11 px-3 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                        RFQ No. (CONTAINS)
                      </label>
                      <input
                        type="text"
                        value={draftFilters.rfqNo}
                        onChange={(e) => setDraftFilters((p) => ({ ...p, rfqNo: e.target.value }))}
                        placeholder="e.g. RFQ-26-69"
                        className="w-full h-11 px-3 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                        Group RFQ No.
                      </label>
                      <input
                        type="text"
                        value={draftFilters.groupRfqNo}
                        onChange={(e) =>
                          setDraftFilters((p) => ({ ...p, groupRfqNo: e.target.value }))
                        }
                        placeholder="e.g. 1308"
                        className="w-full h-11 px-3 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Transaction Status (IS)
                    </label>
                    <select
                      value={draftFilters.transactionStatus}
                      onChange={(e) =>
                        setDraftFilters((p) => ({ ...p, transactionStatus: e.target.value }))
                      }
                      className="w-full h-11 px-3 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                    >
                      <option value="All">All Statuses</option>
                      <option value="Ongoing">Ongoing</option>
                      <option value="Closed">Closed</option>
                      <option value="Expired">Expired</option>
                      <option value="EXPIRED">EXPIRED</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                        Category Name / Code
                      </label>
                      <input
                        type="text"
                        value={draftFilters.category}
                        onChange={(e) =>
                          setDraftFilters((p) => ({ ...p, category: e.target.value }))
                        }
                        placeholder="e.g. Raw Material"
                        className="w-full h-11 px-3 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                      />
                    </div>
                    <div className="space-y-1">
                      <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 block">
                        Itemize (IV)
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setDraftFilters((p) => ({ ...p, itemizeOnly: !p.itemizeOnly }))
                        }
                        className={`w-full h-11 px-3 rounded-xl text-xs font-semibold border flex items-center justify-between ${
                          draftFilters.itemizeOnly
                            ? 'bg-blue-700 text-white border-blue-700'
                            : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        <span>IV Only</span>
                        {draftFilters.itemizeOnly && <Check className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                        RFQ Date (VALUE)
                      </label>
                      <input
                        type="text"
                        value={draftFilters.rfqDate}
                        onChange={(e) =>
                          setDraftFilters((p) => ({ ...p, rfqDate: e.target.value }))
                        }
                        placeholder="DD/MM/YYYY"
                        className="w-full h-11 px-3 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                        Validity Date
                      </label>
                      <input
                        type="text"
                        value={draftFilters.validityDate}
                        onChange={(e) =>
                          setDraftFilters((p) => ({ ...p, validityDate: e.target.value }))
                        }
                        placeholder="DD/MM/YYYY"
                        className="w-full h-11 px-3 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                        Last Action (IS)
                      </label>
                      <select
                        value={draftFilters.lastAction}
                        onChange={(e) =>
                          setDraftFilters((p) => ({ ...p, lastAction: e.target.value }))
                        }
                        className="w-full h-11 px-3 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                      >
                        <option value="All">All Actions</option>
                        <option value="Off. Requoted">Off. Requoted</option>
                        <option value="Off. Quoted">Off. Quoted</option>
                        <option value="Pending">Pending</option>
                        <option value="Requoted">Requoted</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                        Last Action Date
                      </label>
                      <input
                        type="text"
                        value={draftFilters.lastActionDate}
                        onChange={(e) =>
                          setDraftFilters((p) => ({ ...p, lastActionDate: e.target.value }))
                        }
                        placeholder="DD/MM/YYYY"
                        className="w-full h-11 px-3 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                        Destination Name
                      </label>
                      <input
                        type="text"
                        value={draftFilters.destinationName}
                        onChange={(e) =>
                          setDraftFilters((p) => ({ ...p, destinationName: e.target.value }))
                        }
                        placeholder="e.g. INTAS"
                        className="w-full h-11 px-3 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                        Destination Code
                      </label>
                      <input
                        type="text"
                        value={draftFilters.destinationCode}
                        onChange={(e) =>
                          setDraftFilters((p) => ({ ...p, destinationCode: e.target.value }))
                        }
                        placeholder="e.g. 0097"
                        className="w-full h-11 px-3 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                        Quotation Validity
                      </label>
                      <input
                        type="text"
                        value={draftFilters.quotationValidityDate}
                        onChange={(e) =>
                          setDraftFilters((p) => ({
                            ...p,
                            quotationValidityDate: e.target.value,
                          }))
                        }
                        placeholder="DD/MM/YYYY"
                        className="w-full h-11 px-3 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                        Quotation Ref No.
                      </label>
                      <input
                        type="text"
                        value={draftFilters.quotationRefNo}
                        onChange={(e) =>
                          setDraftFilters((p) => ({ ...p, quotationRefNo: e.target.value }))
                        }
                        placeholder="e.g. ggh"
                        className="w-full h-11 px-3 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                      />
                    </div>
                  </div>
                </>
              )}

              {activeSheet === 'sort' && (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Sort By Field
                    </div>
                    {(
                      [
                        { field: 'rfqDate', label: 'RFQ Date' },
                        { field: 'validityDate', label: 'Validity Date' },
                        { field: 'lastActionDate', label: 'Last Action Date' },
                        { field: 'rfqNo', label: 'RFQ No.' },
                        { field: 'transactionStatus', label: 'Transaction Status' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.field}
                        type="button"
                        onClick={() => {
                          if (sortField === opt.field) {
                            setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
                          } else {
                            setSortField(opt.field);
                            setSortDir('desc');
                          }
                        }}
                        className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between text-sm"
                      >
                        <span className="font-medium">{opt.label}</span>
                        {sortField === opt.field && (
                          <span className="text-xs font-semibold text-blue-700 dark:text-blue-400">
                            {sortDir === 'asc' ? 'Ascending' : 'Descending'}
                          </span>
                        )}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Rows per page
                    </div>
                    <div className="grid grid-cols-4 gap-2">
                      {[10, 25, 50, 100].map((size) => (
                        <button
                          key={size}
                          type="button"
                          onClick={() => setRowsPerPage(size)}
                          className={`min-h-[44px] rounded-xl text-xs font-semibold border tabular-nums ${
                            rowsPerPage === size
                              ? 'bg-blue-700 text-white border-blue-700'
                              : 'border-slate-200 dark:border-slate-800'
                          }`}
                        >
                          {size}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {activeSheet === 'columns' && (
                <div className="space-y-1.5">
                  {ALL_COLUMNS.map((col) => {
                    const checked = visibleColumns.includes(col.key);
                    return (
                      <button
                        key={col.key}
                        type="button"
                        onClick={() =>
                          setVisibleColumns((prev) =>
                            prev.includes(col.key)
                              ? prev.filter((k) => k !== col.key)
                              : [...prev, col.key]
                          )
                        }
                        className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between text-sm"
                      >
                        <span>{col.label}</span>
                        <span
                          className={`w-5 h-5 rounded-md border flex items-center justify-center ${
                            checked
                              ? 'bg-blue-700 border-blue-700 text-white'
                              : 'border-slate-300 dark:border-slate-700'
                          }`}
                        >
                          {checked && <Check className="w-3.5 h-3.5" />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {activeSheet === 'export' && (
                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSheet(null);
                      onNotify(`Exported ${filteredRecords.length} rows as CSV`);
                    }}
                    className="w-full min-h-[50px] px-4 rounded-xl border border-slate-200 dark:border-slate-800 text-left text-sm font-semibold flex items-center justify-between"
                  >
                    <span>Export CSV (.csv)</span>
                    <Download className="w-4 h-4 text-slate-400" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSheet(null);
                      onNotify(`Exported ${filteredRecords.length} rows as Excel (.xlsx)`);
                    }}
                    className="w-full min-h-[50px] px-4 rounded-xl border border-slate-200 dark:border-slate-800 text-left text-sm font-semibold flex items-center justify-between"
                  >
                    <span>Export Excel (.xlsx)</span>
                    <Download className="w-4 h-4 text-slate-400" />
                  </button>
                </div>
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
            </div>

            {activeSheet === 'filters' && (
              <div className="shrink-0 p-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setDraftFilters(DEFAULT_FILTERS);
                    setFilters(DEFAULT_FILTERS);
                    setActiveSheet(null);
                    onNotify('Cleared all register filters');
                  }}
                  className="min-h-[46px] rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                >
                  Clear All
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFilters(draftFilters);
                    setActiveSheet(null);
                    onNotify('Filters applied');
                  }}
                  className="min-h-[46px] rounded-xl bg-blue-700 text-white text-xs font-semibold"
                >
                  Apply Filters
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Action Modals */}
      {renderActionModals()}
    </div>
  );
};
