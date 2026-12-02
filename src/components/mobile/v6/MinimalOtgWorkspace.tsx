import React, { useMemo, useRef, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Moon,
  PackageCheck,
  Plus,
  RefreshCw,
  Search,
  Sun,
  Truck,
  X,
  XCircle,
} from 'lucide-react';
import { useAccountContext } from '../../../context/AccountContext';
import {
  AsnRecord,
  DeliveryScheduleRecord,
  InspectionRecord,
  OtgCreateAsnInput,
  PoStatus,
  PurchaseOrderRecord,
} from '../../../types/vendx';
import { useReportOverlayOpen } from '../MobileChromeContext';
import { CreateAsnSheet, RaiseInspectionSheet } from '../OtgActionSheets';
import { AccountFilter } from '../v3/AccountFilter';
import { V6StatusTone, V6TransactionRow } from './V6TransactionRow';

interface MinimalOtgWorkspaceProps {
  mobileDark: boolean;
  onToggleMobileDark: () => void;
  initialTab?: 'overview' | 'po' | 'delivery' | 'asn' | 'quality';
  onOpenPoDetail: (po: PurchaseOrderRecord) => void;
}

type OtgMainTab = 'overview' | 'po' | 'delivery' | 'asn' | 'quality';

export const MinimalOtgWorkspace: React.FC<MinimalOtgWorkspaceProps> = ({
  mobileDark,
  onToggleMobileDark,
  initialTab = 'overview',
  onOpenPoDetail,
}) => {
  const {
    accounts,
    moduleFilters,
    setModuleFilter,
    getScopedOtgData,
    isLoading,
    isRefreshing,
    refreshAllBundles,
    acknowledgePo,
    createAsn,
    raiseInspection,
  } = useAccountContext();

  const otgFilter = moduleFilters.otg;
  const otgData = useMemo(() => getScopedOtgData(otgFilter), [getScopedOtgData, otgFilter]);

  const [mainTab, setMainTab] = useState<OtgMainTab>(initialTab);
  const [search, setSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);

  // Sub-filters for each workflow
  const [poFilter, setPoFilter] = useState<'All' | 'Pending' | 'Accepted' | 'Rejected'>('All');
  const [deliveryFilter, setDeliveryFilter] = useState<'All' | 'Upcoming' | 'Due' | 'Overdue'>('All');
  const [asnFilter, setAsnFilter] = useState<'All' | 'Pending' | 'Dispatched' | 'GRN completed'>('All');
  const [qualityFilter, setQualityFilter] = useState<'All' | 'External' | 'Internal' | 'Joint'>('All');

  // Inline PO Accept / Reject Modal State
  const [poConfirm, setPoConfirm] = useState<{
    po: PurchaseOrderRecord;
    target: 'Accepted' | 'Rejected';
  } | null>(null);
  const [poRemarks, setPoRemarks] = useState('');
  const [poSalesOrder, setPoSalesOrder] = useState('');

  // ASN Draft & Inspection Sheets
  const [asnDraft, setAsnDraft] = useState<{
    accountId: string;
    invoiceEnabled: boolean;
    initial: Partial<OtgCreateAsnInput> & { maxQty?: number };
  } | null>(null);
  const [raiseInspOpen, setRaiseInspOpen] = useState(false);

  useReportOverlayOpen(Boolean(poConfirm || asnDraft || raiseInspOpen));

  const q = search.trim().toLowerCase();
  const matches = (...vals: Array<string | undefined | null>) =>
    !q || vals.some((v) => (v ?? '').toLowerCase().includes(q));

  const getAccountName = (accountId?: string) =>
    accounts.find((a) => a.id === accountId)?.vendorCompanyName ?? 'Vendor';

  const resolveAccountId = (preferred?: string, poNumber?: string): string => {
    if (preferred) return preferred;
    if (poNumber) {
      const match = otgData.purchaseOrders.find((p) => p.poNumber === poNumber);
      if (match?.originAccountId) return match.originAccountId;
    }
    if (otgFilter !== 'all') return otgFilter;
    return accounts[0]?.id ?? '';
  };

  // Filtered POs
  const visiblePos = useMemo(() => {
    return otgData.purchaseOrders.filter((po) => {
      if (poFilter !== 'All' && po.status !== poFilter) return false;
      return matches(
        po.poNumber,
        po.itemSummary,
        po.totalValue,
        po.originBuyerName,
        po.plantName,
        po.originAccountCode
      );
    });
  }, [otgData.purchaseOrders, poFilter, q]);

  // Filtered Delivery Schedules
  const visibleDeliveries = useMemo(() => {
    return otgData.deliverySchedules.filter((ds) => {
      if (deliveryFilter === 'Upcoming' && ds.status !== 'Future') return false;
      if (deliveryFilter === 'Due' && ds.status !== 'Today') return false;
      if (deliveryFilter === 'Overdue' && ds.status !== 'Overdue') return false;
      return matches(
        ds.scheduleNo,
        ds.poNumber,
        ds.materialName,
        ds.materialCode,
        ds.plant,
        ds.originBuyerName,
        ds.originAccountCode
      );
    });
  }, [otgData.deliverySchedules, deliveryFilter, q]);

  // Filtered ASNs
  const visibleAsns = useMemo(() => {
    return otgData.asns.filter((asn) => {
      if (asnFilter === 'Pending' && asn.status !== 'Pending for RR' && asn.status !== 'Pending for GRN')
        return false;
      if (asnFilter === 'Dispatched' && asn.status !== 'In transit') return false;
      if (asnFilter === 'GRN completed' && asn.status !== 'GRN created') return false;
      return matches(
        asn.asnNumber,
        asn.poNumber,
        asn.invoiceNo,
        asn.transporter,
        asn.vehicleNo,
        asn.originBuyerName,
        asn.originPlant,
        asn.originAccountCode
      );
    });
  }, [otgData.asns, asnFilter, q]);

  // Filtered Quality Inspections
  const visibleInspections = useMemo(() => {
    return otgData.inspections.filter((ins) => {
      if (qualityFilter === 'External' && ins.type !== 'External') return false;
      if (qualityFilter === 'Internal' && ins.type !== 'Pending Internal') return false;
      if (qualityFilter === 'Joint' && ins.type !== 'Internal & Joint') return false;
      return matches(
        ins.inspectionNo,
        ins.poNumber,
        ins.asnNumber,
        ins.inspector,
        ins.remarks,
        ins.plant,
        ins.originBuyerName,
        ins.originAccountCode
      );
    });
  }, [otgData.inspections, qualityFilter, q]);

  // Pull-to-refresh
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const touchStartYRef = useRef<number | null>(null);
  const [pullOffset, setPullOffset] = useState(0);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (scrollRef.current && scrollRef.current.scrollTop === 0) {
      touchStartYRef.current = e.touches[0].clientY;
    } else {
      touchStartYRef.current = null;
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (touchStartYRef.current === null) return;
    const diff = e.touches[0].clientY - touchStartYRef.current;
    if (diff > 0) setPullOffset(Math.min(diff * 0.45, 50));
  };

  const handleTouchEnd = () => {
    if (pullOffset > 38 && !isRefreshing) {
      void refreshAllBundles();
    }
    setPullOffset(0);
    touchStartYRef.current = null;
  };

  const handleConfirmPo = async () => {
    if (!poConfirm) return;
    const targetAccountId = resolveAccountId(poConfirm.po.originAccountId, poConfirm.po.poNumber);
    await acknowledgePo(
      targetAccountId,
      poConfirm.po.id,
      poConfirm.target,
      poRemarks.trim() || `Marked ${poConfirm.target} via Vend-X Mobile`,
      poSalesOrder.trim() || undefined
    );
    setPoConfirm(null);
    setPoRemarks('');
    setPoSalesOrder('');
  };

  const getPoStatusTone = (st: PoStatus): V6StatusTone => {
    if (st === 'Accepted') return 'success';
    if (st === 'Rejected' || st === 'Cancelled') return 'danger';
    return 'warning';
  };

  const getDsStatusTone = (st: DeliveryScheduleRecord['status']): V6StatusTone => {
    if (st === 'Overdue') return 'danger';
    if (st === 'Today') return 'warning';
    return 'info';
  };

  const getAsnStatusTone = (st: AsnRecord['status']): V6StatusTone => {
    if (st === 'GRN created') return 'success';
    if (st === 'In transit') return 'info';
    return 'warning';
  };

  const getInspStatusTone = (st: InspectionRecord['status']): V6StatusTone => {
    if (st === 'Cleared') return 'success';
    if (st === 'Hold') return 'danger';
    return 'warning';
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Minimal Header */}
      <header className="shrink-0 bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-2.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h1 className="text-[15px] font-bold text-slate-900 dark:text-slate-100 tracking-tight">
              Order to GRN
            </h1>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen((prev) => !prev)}
              aria-label="Toggle search"
              className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                searchOpen
                  ? 'bg-slate-100 dark:bg-slate-800 text-blue-600 dark:text-blue-400'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <Search className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onToggleMobileDark}
              aria-label={mobileDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              {mobileDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => void refreshAllBundles()}
              aria-label="Refresh OTG data"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Search input bar if open */}
        {searchOpen && (
          <div className="relative">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search reference, material, buyer, plant..."
              className="w-full h-8 pl-8 pr-7 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-[12px] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
              autoFocus
            />
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="w-6 h-6 absolute right-1 top-1 flex items-center justify-center text-slate-400"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        {/* Account Filter & Sub-title */}
        <div className="flex items-center justify-between gap-2">
          <AccountFilter
            value={otgFilter}
            onChange={(next) => setModuleFilter('otg', next)}
            moduleScope="orderToGrn"
            compact
          />
          <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums truncate">
            {otgData.purchaseOrders.length} POs · {otgData.asns.length} ASNs
          </span>
        </div>

        {/* 5 Main Horizontal Tabs: Overview, PO, Delivery, ASN, Quality */}
        <div className="flex items-center gap-1 border-b border-slate-100 dark:border-slate-800 pt-1 -mb-1 overflow-x-auto thin-scrollbar">
          {(
            [
              { id: 'overview' as const, label: 'Overview' },
              { id: 'po' as const, label: `PO (${otgData.purchaseOrders.length})` },
              { id: 'delivery' as const, label: `Delivery (${otgData.deliverySchedules.length})` },
              { id: 'asn' as const, label: `ASN (${otgData.asns.length})` },
              { id: 'quality' as const, label: `Quality (${otgData.inspections.length})` },
            ]
          ).map((tab) => {
            const active = mainTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMainTab(tab.id)}
                className={`min-h-[34px] px-3 text-[12px] font-semibold whitespace-nowrap transition-colors border-b-2 -mb-[1px] ${
                  active
                    ? 'border-blue-600 text-blue-600 dark:text-blue-400 dark:border-blue-400'
                    : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Body Content based on selected Tab */}
      <div
        ref={scrollRef}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        className="flex-1 overflow-y-auto thin-scrollbar px-4 py-3 space-y-4"
        style={{ transform: pullOffset > 0 ? `translateY(${pullOffset}px)` : undefined }}
      >
        {pullOffset > 0 && (
          <div className="flex items-center justify-center py-1 text-slate-400">
            <RefreshCw className={`w-4 h-4 ${pullOffset > 38 ? 'animate-spin text-blue-600' : ''}`} />
          </div>
        )}

        {isLoading && (
          <div className="space-y-4 animate-pulse py-2">
            <div className="grid grid-cols-2 gap-2.5">
              <div className="h-24 bg-slate-100 dark:bg-slate-900 rounded-xl" />
              <div className="h-24 bg-slate-100 dark:bg-slate-900 rounded-xl" />
              <div className="h-24 bg-slate-100 dark:bg-slate-900 rounded-xl" />
              <div className="h-24 bg-slate-100 dark:bg-slate-900 rounded-xl" />
            </div>
            <div className="h-44 bg-slate-100 dark:bg-slate-900 rounded-xl" />
          </div>
        )}

        {!isLoading && mainTab === 'overview' && (
          <div className="space-y-4">
            {/* Compact Status Statistics */}
            <div className="grid grid-cols-2 gap-2.5">
              {/* PO Summary */}
              <div
                onClick={() => setMainTab('po')}
                className="bg-slate-50/70 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 rounded-xl p-3 cursor-pointer select-none hover:bg-slate-100/70 transition-colors vendx-press"
              >
                <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-[11px] font-medium">
                  <span>Purchase Orders</span>
                  <PackageCheck className="w-3.5 h-3.5 text-[#1F3965] dark:text-blue-400" />
                </div>
                <div className="text-[20px] font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-1 leading-none">
                  {otgData.purchaseOrders.length}
                </div>
                <div className="flex items-center gap-2 text-[10px] text-slate-500 dark:text-slate-400 mt-2">
                  <span className="font-semibold text-amber-600 dark:text-amber-400">
                    {otgData.purchaseOrders.filter((p) => p.status === 'Pending').length} Pending
                  </span>
                  <span>·</span>
                  <span className="text-emerald-600 dark:text-emerald-400">
                    {otgData.purchaseOrders.filter((p) => p.status === 'Accepted').length} Accepted
                  </span>
                </div>
              </div>

              {/* Delivery Summary */}
              <div
                onClick={() => setMainTab('delivery')}
                className="bg-slate-50/70 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 rounded-xl p-3 cursor-pointer select-none hover:bg-slate-100/70 transition-colors vendx-press"
              >
                <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-[11px] font-medium">
                  <span>Deliveries</span>
                  <CalendarClock className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                </div>
                <div className="text-[20px] font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-1 leading-none">
                  {otgData.deliverySchedules.length}
                </div>
                <div className="flex items-center gap-2 text-[10px] text-slate-500 dark:text-slate-400 mt-2">
                  <span className="font-semibold text-rose-600 dark:text-rose-400">
                    {otgData.deliverySchedules.filter((d) => d.status === 'Overdue').length} Overdue
                  </span>
                  <span>·</span>
                  <span>
                    {otgData.deliverySchedules.filter((d) => d.status === 'Today').length} Today
                  </span>
                </div>
              </div>

              {/* ASN Summary */}
              <div
                onClick={() => setMainTab('asn')}
                className="bg-slate-50/70 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 rounded-xl p-3 cursor-pointer select-none hover:bg-slate-100/70 transition-colors vendx-press"
              >
                <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-[11px] font-medium">
                  <span>ASN & Invoices</span>
                  <Truck className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                </div>
                <div className="text-[20px] font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-1 leading-none">
                  {otgData.asns.length}
                </div>
                <div className="flex items-center gap-2 text-[10px] text-slate-500 dark:text-slate-400 mt-2">
                  <span className="font-semibold text-blue-600 dark:text-blue-400">
                    {otgData.asns.filter((a) => a.status === 'In transit').length} In Transit
                  </span>
                  <span>·</span>
                  <span className="text-emerald-600 dark:text-emerald-400">
                    {otgData.asns.filter((a) => a.status === 'GRN created').length} Completed
                  </span>
                </div>
              </div>

              {/* Quality Summary */}
              <div
                onClick={() => setMainTab('quality')}
                className="bg-slate-50/70 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 rounded-xl p-3 cursor-pointer select-none hover:bg-slate-100/70 transition-colors vendx-press"
              >
                <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-[11px] font-medium">
                  <span>Quality / QA</span>
                  <ClipboardCheck className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" />
                </div>
                <div className="text-[20px] font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-1 leading-none">
                  {otgData.inspections.length}
                </div>
                <div className="flex items-center gap-2 text-[10px] text-slate-500 dark:text-slate-400 mt-2">
                  <span className="font-semibold text-amber-600 dark:text-amber-400">
                    {otgData.inspections.filter((i) => i.status === 'Scheduled').length} Scheduled
                  </span>
                  <span>·</span>
                  <span className="text-emerald-600 dark:text-emerald-400">
                    {otgData.inspections.filter((i) => i.status === 'Cleared').length} Cleared
                  </span>
                </div>
              </div>
            </div>

            {/* Recent Pending Actions in OTG */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between px-0.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Pending PO Confirmations
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setMainTab('po');
                    setPoFilter('Pending');
                  }}
                  className="text-[11px] font-semibold text-blue-600 dark:text-blue-400"
                >
                  View All
                </button>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
                {otgData.purchaseOrders
                  .filter((p) => p.status === 'Pending')
                  .slice(0, 4)
                  .map((po) => (
                    <V6TransactionRow
                      key={po.id}
                      reference={po.poNumber}
                      title={po.itemSummary}
                      subtitle={`Delivery Due: ${po.deliveryDueDate} · ${po.lineCount} items`}
                      accountName={getAccountName(po.originAccountId)}
                      buyerName={po.originBuyerName}
                      plantLocation={po.plantName}
                      accountCode={po.originAccountCode}
                      statusText={po.status}
                      statusTone="warning"
                      rightMetric={po.totalValue}
                      onClick={() => onOpenPoDetail(po)}
                    />
                  ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: PURCHASE ORDERS */}
        {mainTab === 'po' && (
          <div className="space-y-2.5">
            {/* Sub-Filter pills */}
            <div className="flex items-center gap-1.5">
              {(['All', 'Pending', 'Accepted', 'Rejected'] as const).map((filter) => {
                const active = poFilter === filter;
                return (
                  <button
                    key={filter}
                    type="button"
                    onClick={() => setPoFilter(filter)}
                    className={`min-h-[28px] px-2.5 rounded-lg text-[11px] font-semibold transition-colors ${
                      active
                        ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {filter}
                  </button>
                );
              })}
            </div>

            {/* Information-First PO Rows */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
              {visiblePos.length === 0 ? (
                <div className="p-4 text-center text-[12px] text-slate-500 dark:text-slate-400">
                  No purchase orders found for this filter.
                </div>
              ) : (
                visiblePos.map((po) => (
                  <V6TransactionRow
                    key={po.id}
                    reference={po.poNumber}
                    title={po.itemSummary}
                    subtitle={`Due: ${po.deliveryDueDate} · ${po.lineCount} lines · Incoterms: ${po.incoterms}`}
                    accountName={getAccountName(po.originAccountId)}
                    buyerName={po.originBuyerName}
                    plantLocation={po.plantName}
                    accountCode={po.originAccountCode}
                    statusText={po.status}
                    statusTone={getPoStatusTone(po.status)}
                    rightMetric={po.totalValue}
                    onClick={() => onOpenPoDetail(po)}
                    actionsSlot={
                      po.status === 'Pending' ? (
                        <div className="flex items-center gap-2 w-full pt-1">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setPoConfirm({ po, target: 'Accepted' });
                            }}
                            className="min-h-[30px] px-3 rounded-lg bg-[#1F3965] dark:bg-blue-600 text-white text-[11px] font-semibold inline-flex items-center gap-1 vendx-press"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Accept PO
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setPoConfirm({ po, target: 'Rejected' });
                            }}
                            className="min-h-[30px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-rose-600 dark:text-rose-400 text-[11px] font-semibold inline-flex items-center gap-1 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            Reject
                          </button>
                        </div>
                      ) : undefined
                    }
                  />
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB 3: DELIVERY */}
        {mainTab === 'delivery' && (
          <div className="space-y-2.5">
            <div className="flex items-center gap-1.5">
              {(['All', 'Upcoming', 'Due', 'Overdue'] as const).map((filter) => {
                const active = deliveryFilter === filter;
                return (
                  <button
                    key={filter}
                    type="button"
                    onClick={() => setDeliveryFilter(filter)}
                    className={`min-h-[28px] px-2.5 rounded-lg text-[11px] font-semibold transition-colors ${
                      active
                        ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {filter}
                  </button>
                );
              })}
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
              {visibleDeliveries.length === 0 ? (
                <div className="p-4 text-center text-[12px] text-slate-500 dark:text-slate-400">
                  No delivery schedules found for this filter.
                </div>
              ) : (
                visibleDeliveries.map((ds) => (
                  <V6TransactionRow
                    key={ds.id}
                    reference={ds.scheduleNo}
                    title={`${ds.materialName} (${ds.materialCode})`}
                    subtitle={`PO: ${ds.poNumber} · Due: ${ds.dueDate}`}
                    accountName={getAccountName(ds.originAccountId)}
                    buyerName={ds.originBuyerName}
                    plantLocation={ds.plant}
                    accountCode={ds.originAccountCode}
                    statusText={ds.status}
                    statusTone={getDsStatusTone(ds.status)}
                    rightMetric={`${ds.pendingQty} / ${ds.scheduledQty} ${ds.uom}`}
                    actionsSlot={
                      ds.pendingQty > 0 ? (
                        <button
                          type="button"
                          onClick={() =>
                            setAsnDraft({
                              accountId: resolveAccountId(ds.originAccountId, ds.poNumber),
                              invoiceEnabled: true,
                              initial: {
                                poNumber: ds.poNumber,
                                lineItemId: ds.lineItemId,
                                materialCode: ds.materialCode,
                                materialName: ds.materialName,
                                dispatchQty: ds.pendingQty,
                                maxQty: ds.pendingQty,
                                uom: ds.uom,
                              },
                            })
                          }
                          className="min-h-[30px] px-2.5 rounded-lg bg-blue-600 text-white text-[11px] font-semibold inline-flex items-center gap-1 vendx-press"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Create ASN for schedule
                        </button>
                      ) : undefined
                    }
                  />
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB 4: ASN */}
        {mainTab === 'asn' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 overflow-x-auto thin-scrollbar">
                {(['All', 'Pending', 'Dispatched', 'GRN completed'] as const).map((filter) => {
                  const active = asnFilter === filter;
                  return (
                    <button
                      key={filter}
                      type="button"
                      onClick={() => setAsnFilter(filter)}
                      className={`min-h-[28px] px-2.5 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-colors ${
                        active
                          ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      {filter}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() =>
                  setAsnDraft({
                    accountId: otgFilter !== 'all' ? otgFilter : accounts[0]?.id ?? '',
                    invoiceEnabled: true,
                    initial: {},
                  })
                }
                className="min-h-[28px] px-2.5 rounded-lg bg-[#1F3965] dark:bg-blue-600 text-white text-[11px] font-semibold inline-flex items-center gap-1 shrink-0 vendx-press"
              >
                <Plus className="w-3.5 h-3.5" />
                New ASN
              </button>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
              {visibleAsns.length === 0 ? (
                <div className="p-4 text-center text-[12px] text-slate-500 dark:text-slate-400">
                  No ASNs found for this filter.
                </div>
              ) : (
                visibleAsns.map((asn) => (
                  <V6TransactionRow
                    key={asn.id}
                    reference={asn.asnNumber}
                    title={`PO: ${asn.poNumber} · Invoice: ${asn.invoiceNo}`}
                    subtitle={`Dispatched: ${asn.dispatchDate} · ${asn.transporter} (${asn.vehicleNo})`}
                    accountName={getAccountName(asn.originAccountId)}
                    buyerName={asn.originBuyerName}
                    plantLocation={asn.originPlant}
                    accountCode={asn.originAccountCode}
                    statusText={asn.status}
                    statusTone={getAsnStatusTone(asn.status)}
                    rightMetric={`${asn.qtyDispatched} ${asn.uom}`}
                  />
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB 5: QUALITY */}
        {mainTab === 'quality' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 overflow-x-auto thin-scrollbar">
                {(['All', 'External', 'Internal', 'Joint'] as const).map((filter) => {
                  const active = qualityFilter === filter;
                  return (
                    <button
                      key={filter}
                      type="button"
                      onClick={() => setQualityFilter(filter)}
                      className={`min-h-[28px] px-2.5 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-colors ${
                        active
                          ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      {filter}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setRaiseInspOpen(true)}
                className="min-h-[28px] px-2.5 rounded-lg bg-[#1F3965] dark:bg-blue-600 text-white text-[11px] font-semibold inline-flex items-center gap-1 shrink-0 vendx-press"
              >
                <Plus className="w-3.5 h-3.5" />
                Raise QA
              </button>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
              {visibleInspections.length === 0 ? (
                <div className="p-4 text-center text-[12px] text-slate-500 dark:text-slate-400">
                  No quality inspections found for this filter.
                </div>
              ) : (
                visibleInspections.map((ins) => (
                  <V6TransactionRow
                    key={ins.id}
                    reference={ins.inspectionNo}
                    title={`${ins.type} QA · PO ${ins.poNumber}`}
                    subtitle={`${ins.inspector} · Scheduled: ${ins.scheduledDate}${ins.remarks ? ` · ${ins.remarks}` : ''}`}
                    accountName={getAccountName(ins.originAccountId)}
                    buyerName={ins.originBuyerName}
                    plantLocation={ins.plant}
                    accountCode={ins.originAccountCode}
                    statusText={ins.status}
                    statusTone={getInspStatusTone(ins.status)}
                  />
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Inline PO Confirmation Modal */}
      {poConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/45 backdrop-blur-[2px] vendx-backdrop-in"
          style={{ position: 'absolute' }}
          onClick={() => setPoConfirm(null)}
        >
          <div
            className="w-full bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 rounded-t-2xl p-4 space-y-3.5 shadow-xl vendx-sheet-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-9 h-1 rounded-full bg-slate-300 dark:bg-slate-700 mx-auto" />
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-[14px] font-bold text-slate-900 dark:text-slate-100">
                  {poConfirm.target === 'Accepted'
                    ? `Accept ${poConfirm.po.poNumber}`
                    : `Reject ${poConfirm.po.poNumber}`}
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {poConfirm.po.originBuyerName} · {poConfirm.po.totalValue}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPoConfirm(null)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {poConfirm.target === 'Accepted' && (
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  Sales Order Number (Optional)
                </label>
                <input
                  type="text"
                  value={poSalesOrder}
                  onChange={(e) => setPoSalesOrder(e.target.value)}
                  placeholder="e.g. SO-2026-4410"
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[12px]"
                />
              </div>
            )}

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                Remarks / Notes
              </label>
              <textarea
                rows={2}
                value={poRemarks}
                onChange={(e) => setPoRemarks(e.target.value)}
                placeholder="Enter remarks..."
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[12px]"
              />
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setPoConfirm(null)}
                className="flex-1 min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-[12px] font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmPo()}
                className={`flex-1 min-h-[42px] rounded-xl text-white text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 ${
                  poConfirm.target === 'Accepted'
                    ? 'bg-[#1F3965] hover:bg-[#172c50] dark:bg-blue-600'
                    : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                {poConfirm.target === 'Accepted' ? (
                  <CheckCircle2 className="w-4 h-4" />
                ) : (
                  <XCircle className="w-4 h-4" />
                )}
                Confirm {poConfirm.target}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create ASN Sheet */}
      {asnDraft && (
        <CreateAsnSheet
          invoiceRegisterEnabled={asnDraft.invoiceEnabled}
          initial={asnDraft.initial}
          onClose={() => setAsnDraft(null)}
          onSubmit={async (input) => {
            const targetAccountId =
              asnDraft.accountId || resolveAccountId(undefined, input.poNumber);
            await createAsn(targetAccountId, input);
          }}
        />
      )}

      {/* Raise Inspection Sheet */}
      {raiseInspOpen && (
        <RaiseInspectionSheet
          defaultType="External"
          onClose={() => setRaiseInspOpen(false)}
          onSubmit={async (input) => {
            const targetAccountId = resolveAccountId(undefined, input.poNumber);
            await raiseInspection(targetAccountId, input);
          }}
        />
      )}
    </div>
  );
};
