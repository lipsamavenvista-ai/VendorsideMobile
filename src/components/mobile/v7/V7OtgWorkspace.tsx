import React, { useMemo, useRef, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  Moon,
  PackageCheck,
  Plus,
  RefreshCw,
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
  PurchaseOrderRecord,
} from '../../../types/vendx';
import { useReportOverlayOpen } from '../MobileChromeContext';
import { CreateAsnSheet, RaiseInspectionSheet } from '../OtgActionSheets';
import { AccountFilter } from '../v3/AccountFilter';
import { V6StatusTone, V6TransactionRow } from '../v6/V6TransactionRow';

interface V7OtgWorkspaceProps {
  mobileDark: boolean;
  onToggleMobileDark: () => void;
  initialTab?: 'overview' | 'po' | 'delivery' | 'asn' | 'quality';
  onOpenPoDetail: (po: PurchaseOrderRecord) => void;
}

type OtgMainTab = 'overview' | 'po' | 'delivery' | 'asn' | 'quality';

export const V7OtgWorkspace: React.FC<V7OtgWorkspaceProps> = ({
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

  // Sub-filters
  const [poSubFilter, setPoSubFilter] = useState<'all' | 'Pending' | 'Accepted' | 'Rejected'>('all');
  const [deliverySubFilter, setDeliverySubFilter] = useState<'all' | 'Upcoming' | 'Today' | 'Overdue'>('all');
  const [asnSubFilter, setAsnSubFilter] = useState<'all' | 'Draft' | 'Pending' | 'In transit' | 'GRN created'>('all');
  const [qualitySubFilter, setQualitySubFilter] = useState<'all' | 'External' | 'Internal' | 'Joint'>('all');

  // Interactive Action Sheets & Modals
  const [poConfirm, setPoConfirm] = useState<{ po: PurchaseOrderRecord; target: 'Accepted' | 'Rejected' } | null>(null);
  const [poSalesOrder, setPoSalesOrder] = useState('');
  const [poRemarks, setPoRemarks] = useState('');
  const [asnDraft, setAsnDraft] = useState<{ poNumber: string; accountId?: string; invoiceEnabled: boolean; initial?: any } | null>(null);
  const [raiseInspOpen, setRaiseInspOpen] = useState(false);

  const isModalOpen = Boolean(poConfirm || asnDraft || raiseInspOpen);
  useReportOverlayOpen(isModalOpen);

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
    if (diff > 0) {
      setPullOffset(Math.min(diff * 0.45, 50));
    }
  };

  const handleTouchEnd = () => {
    if (pullOffset > 38 && !isRefreshing) {
      void refreshAllBundles();
    }
    setPullOffset(0);
    touchStartYRef.current = null;
  };

  const getAccountName = (accId?: string) => {
    if (!accId) return 'Vendor Account';
    const acc = accounts.find((a) => a.id === accId);
    return acc ? acc.buyerOrgName : 'Vendor Account';
  };

  const getPoStatusTone = (st: string): V6StatusTone => {
    switch (st?.toLowerCase()) {
      case 'accepted':
        return 'success';
      case 'rejected':
      case 'cancelled':
        return 'danger';
      case 'pending':
        return 'warning';
      default:
        return 'neutral';
    }
  };

  const getDeliveryTone = (st: string): V6StatusTone => {
    switch (st?.toLowerCase()) {
      case 'overdue':
        return 'danger';
      case 'today':
        return 'warning';
      default:
        return 'info';
    }
  };

  const getAsnTone = (st: string): V6StatusTone => {
    switch (st?.toLowerCase()) {
      case 'grn created':
      case 'completed':
        return 'success';
      case 'in transit':
      case 'dispatched':
        return 'info';
      case 'pending':
        return 'warning';
      default:
        return 'neutral';
    }
  };

  const getInspTone = (st: string): V6StatusTone => {
    switch (st?.toLowerCase()) {
      case 'passed':
      case 'approved':
        return 'success';
      case 'failed':
      case 'rejected':
        return 'danger';
      default:
        return 'warning';
    }
  };

  const handleConfirmPo = async () => {
    if (!poConfirm) return;
    const targetAccountId = poConfirm.po.originAccountId || accounts[0]?.id || '';
    await acknowledgePo(
      targetAccountId,
      poConfirm.po.id,
      poConfirm.target === 'Accepted' ? 'Accepted' : 'Rejected',
      poRemarks || (poConfirm.target === 'Accepted' ? 'PO Accepted by vendor' : 'PO rejected'),
      poSalesOrder
    );
    setPoConfirm(null);
    setPoSalesOrder('');
    setPoRemarks('');
  };

  const resolveAccountId = (poId?: string, poNumber?: string) => {
    if (poId) {
      const match = otgData.purchaseOrders.find((p) => p.id === poId || p.poNumber === poId);
      if (match?.originAccountId) return match.originAccountId;
    }
    if (poNumber) {
      const match = otgData.purchaseOrders.find((p) => p.poNumber === poNumber);
      if (match?.originAccountId) return match.originAccountId;
    }
    return otgFilter !== 'all' ? otgFilter : accounts[0]?.id || '';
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
                Order to GRN (OTG)
              </h1>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight mt-0.5">
                {otgData.purchaseOrders.length} POs · {otgData.deliverySchedules.length} Schedules
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => void refreshAllBundles()}
              disabled={isRefreshing}
              aria-label="Refresh OTG"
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

        {/* Account Filter */}
        <div>
          <AccountFilter
            value={otgFilter}
            onChange={(accId) => setModuleFilter('otg', accId)}
            moduleScope="orderToGrn"
            compact
            fullWidth
          />
        </div>

        {/* Contextual Secondary Navigation (Horizontally Scrollable Tabs) */}
        <div className="flex items-center gap-1.5 overflow-x-auto thin-scrollbar pb-1 -mx-4 px-4 border-b border-slate-200 dark:border-slate-800">
          {[
            { id: 'overview' as const, label: 'Overview' },
            { id: 'po' as const, label: `Purchase Orders (${otgData.purchaseOrders.length})` },
            { id: 'delivery' as const, label: `Delivery (${otgData.deliverySchedules.length})` },
            { id: 'asn' as const, label: `ASN (${otgData.asns.length})` },
            { id: 'quality' as const, label: `Quality (${otgData.inspections.length})` },
          ].map((tab) => {
            const isActive = mainTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMainTab(tab.id)}
                className={`px-3 py-1.5 text-[12px] font-semibold whitespace-nowrap rounded-lg transition-colors shrink-0 ${
                  isActive
                    ? 'bg-[#1F3965] text-white dark:bg-blue-600'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Body Content */}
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
            <div className="grid grid-cols-2 gap-2.5">
              <div
                onClick={() => setMainTab('po')}
                className="bg-slate-50/70 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 rounded-xl p-3 cursor-pointer select-none hover:bg-slate-100 transition-colors"
              >
                <div className="flex items-center justify-between text-slate-500 text-[11px] font-medium">
                  <span>Purchase Orders</span>
                  <PackageCheck className="w-3.5 h-3.5 text-[#1F3965] dark:text-blue-400" />
                </div>
                <div className="text-[20px] font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-1">
                  {otgData.purchaseOrders.length}
                </div>
                <div className="text-[10px] text-amber-600 mt-2 font-medium">
                  {otgData.purchaseOrders.filter((p) => p.status === 'Pending').length} Pending acknowledgment
                </div>
              </div>

              <div
                onClick={() => setMainTab('delivery')}
                className="bg-slate-50/70 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 rounded-xl p-3 cursor-pointer select-none hover:bg-slate-100 transition-colors"
              >
                <div className="flex items-center justify-between text-slate-500 text-[11px] font-medium">
                  <span>Delivery Schedules</span>
                  <CalendarClock className="w-3.5 h-3.5 text-rose-600" />
                </div>
                <div className="text-[20px] font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-1">
                  {otgData.deliverySchedules.length}
                </div>
                <div className="text-[10px] text-rose-600 mt-2 font-medium">
                  {otgData.deliverySchedules.filter((d) => d.status === 'Overdue').length} Overdue schedules
                </div>
              </div>

              <div
                onClick={() => setMainTab('asn')}
                className="bg-slate-50/70 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 rounded-xl p-3 cursor-pointer select-none hover:bg-slate-100 transition-colors"
              >
                <div className="flex items-center justify-between text-slate-500 text-[11px] font-medium">
                  <span>ASN & Invoices</span>
                  <Truck className="w-3.5 h-3.5 text-blue-600" />
                </div>
                <div className="text-[20px] font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-1">
                  {otgData.asns.length}
                </div>
                <div className="text-[10px] text-blue-600 mt-2 font-medium">
                  {otgData.asns.filter((a) => a.status === 'In transit').length} In transit
                </div>
              </div>

              <div
                onClick={() => setMainTab('quality')}
                className="bg-slate-50/70 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 rounded-xl p-3 cursor-pointer select-none hover:bg-slate-100 transition-colors"
              >
                <div className="flex items-center justify-between text-slate-500 text-[11px] font-medium">
                  <span>Quality & QA</span>
                  <PackageCheck className="w-3.5 h-3.5 text-emerald-600" />
                </div>
                <div className="text-[20px] font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-1">
                  {otgData.inspections.length}
                </div>
                <div className="text-[10px] text-slate-500 mt-2">
                  External & Internal inspections
                </div>
              </div>
            </div>
          </div>
        )}

        {!isLoading && mainTab === 'po' && (
          <div className="space-y-3">
            {/* Sub-filters */}
            <div className="flex items-center gap-1.5 overflow-x-auto thin-scrollbar pb-1">
              {(['all', 'Pending', 'Accepted', 'Rejected'] as const).map((sf) => (
                <button
                  key={sf}
                  type="button"
                  onClick={() => setPoSubFilter(sf)}
                  className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg transition-colors whitespace-nowrap ${
                    poSubFilter === sf
                      ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {sf} ({sf === 'all' ? otgData.purchaseOrders.length : otgData.purchaseOrders.filter((p) => p.status === sf).length})
                </button>
              ))}
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
              {otgData.purchaseOrders
                .filter((p) => (poSubFilter === 'all' ? true : p.status === poSubFilter))
                .map((po) => (
                  <V6TransactionRow
                    key={po.id}
                    reference={po.poNumber}
                    title={po.materialDescription || po.categoryName || 'Purchase Order Item'}
                    subtitle={`${po.quantity} · ${po.totalValue} · Delivery: ${po.deliveryDate}`}
                    accountName={getAccountName(po.originAccountId)}
                    buyerName={po.originBuyerName}
                    plantLocation={po.originPlant}
                    accountCode={po.originAccountCode}
                    statusText={po.status}
                    statusTone={getPoStatusTone(po.status)}
                    onClick={() => onOpenPoDetail(po)}
                    actionsSlot={
                      <div className="flex items-center gap-2 pt-1 w-full">
                        {po.status === 'Pending' && (
                          <>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setPoConfirm({ po, target: 'Accepted' });
                              }}
                              className="px-2.5 py-1 text-[11px] font-semibold bg-[#1F3965] text-white rounded hover:bg-[#16294a]"
                            >
                              Accept PO
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setPoConfirm({ po, target: 'Rejected' });
                              }}
                              className="px-2.5 py-1 text-[11px] font-medium border border-rose-200 text-rose-700 dark:text-rose-400 rounded hover:bg-rose-50"
                            >
                              Reject
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => onOpenPoDetail(po)}
                          className="ml-auto text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-0.5"
                        >
                          View PO Details
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    }
                  />
                ))}
            </div>
          </div>
        )}

        {!isLoading && mainTab === 'delivery' && (
          <div className="space-y-3">
            <div className="flex items-center gap-1.5 overflow-x-auto thin-scrollbar pb-1">
              {(['all', 'Upcoming', 'Today', 'Overdue'] as const).map((sf) => (
                <button
                  key={sf}
                  type="button"
                  onClick={() => setDeliverySubFilter(sf)}
                  className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg transition-colors whitespace-nowrap ${
                    deliverySubFilter === sf
                      ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {sf} ({sf === 'all' ? otgData.deliverySchedules.length : otgData.deliverySchedules.filter((d) => d.status === sf).length})
                </button>
              ))}
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
              {otgData.deliverySchedules
                .filter((d) => (deliverySubFilter === 'all' ? true : d.status === deliverySubFilter))
                .map((ds) => (
                  <V6TransactionRow
                    key={ds.id}
                    reference={ds.poNumber}
                    title={ds.materialDescription}
                    subtitle={`Scheduled: ${ds.scheduleDate} · Qty: ${ds.qty}`}
                    accountName={getAccountName(ds.originAccountId)}
                    buyerName={ds.originBuyerName}
                    plantLocation={ds.plant}
                    accountCode={ds.originAccountCode}
                    statusText={ds.status}
                    statusTone={getDeliveryTone(ds.status)}
                    actionsSlot={
                      <div className="flex items-center gap-2 pt-1 w-full">
                        <button
                          type="button"
                          onClick={() => setAsnDraft({ poNumber: ds.poNumber, accountId: ds.originAccountId, invoiceEnabled: true })}
                          className="px-2.5 py-1 text-[11px] font-semibold bg-[#1F3965] text-white rounded hover:bg-[#16294a]"
                        >
                          Create ASN
                        </button>
                      </div>
                    }
                  />
                ))}
            </div>
          </div>
        )}

        {!isLoading && mainTab === 'asn' && (
          <div className="space-y-3">
            <div className="flex items-center gap-1.5 overflow-x-auto thin-scrollbar pb-1">
              {(['all', 'Draft', 'Pending', 'In transit', 'GRN created'] as const).map((sf) => (
                <button
                  key={sf}
                  type="button"
                  onClick={() => setAsnSubFilter(sf)}
                  className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg transition-colors whitespace-nowrap ${
                    asnSubFilter === sf
                      ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {sf} ({sf === 'all' ? otgData.asns.length : otgData.asns.filter((a) => a.status === sf).length})
                </button>
              ))}
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
              {otgData.asns
                .filter((a) => (asnSubFilter === 'all' ? true : a.status === asnSubFilter))
                .map((asn) => (
                  <V6TransactionRow
                    key={asn.id}
                    reference={asn.asnNumber}
                    title={`PO ${asn.poNumber} · Invoice ${asn.invoiceNo}`}
                    subtitle={`Dispatched: ${asn.dispatchDate} · Qty: ${asn.qty}`}
                    accountName={getAccountName(asn.originAccountId)}
                    buyerName={asn.originBuyerName}
                    plantLocation={asn.plant}
                    accountCode={asn.originAccountCode}
                    statusText={asn.status}
                    statusTone={getAsnTone(asn.status)}
                  />
                ))}
            </div>
          </div>
        )}

        {!isLoading && mainTab === 'quality' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 overflow-x-auto thin-scrollbar pb-1">
                {(['all', 'External', 'Internal', 'Joint'] as const).map((sf) => (
                  <button
                    key={sf}
                    type="button"
                    onClick={() => setQualitySubFilter(sf)}
                    className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg transition-colors whitespace-nowrap ${
                      qualitySubFilter === sf
                        ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {sf}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setRaiseInspOpen(true)}
                className="px-3 py-1 rounded-lg bg-[#1F3965] dark:bg-blue-600 text-white text-[11px] font-semibold inline-flex items-center gap-1 shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                Raise QA
              </button>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
              {otgData.inspections
                .filter((ins) => (qualitySubFilter === 'all' ? true : ins.type === qualitySubFilter))
                .map((ins) => (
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
                    statusTone={getInspTone(ins.status)}
                  />
                ))}
            </div>
          </div>
        )}
      </div>

      {/* PO Confirmation Modal */}
      {poConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/45 backdrop-blur-[2px]"
          onClick={() => setPoConfirm(null)}
        >
          <div
            className="w-full bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 rounded-t-2xl p-4 space-y-3.5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-9 h-1 rounded-full bg-slate-300 dark:bg-slate-700 mx-auto" />
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-[14px] font-bold text-slate-900 dark:text-slate-100">
                  {poConfirm.target === 'Accepted' ? `Accept ${poConfirm.po.poNumber}` : `Reject ${poConfirm.po.poNumber}`}
                </h3>
                <p className="text-[11px] text-slate-500">{poConfirm.po.originBuyerName} · {poConfirm.po.totalValue}</p>
              </div>
              <button type="button" onClick={() => setPoConfirm(null)} className="p-1 text-slate-400 hover:text-slate-600">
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
              <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">Remarks / Notes</label>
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
                className="flex-1 min-h-[42px] rounded-xl border border-slate-200 text-slate-700 text-[12px] font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmPo()}
                className={`flex-1 min-h-[42px] rounded-xl text-white text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 ${
                  poConfirm.target === 'Accepted' ? 'bg-[#1F3965]' : 'bg-rose-600'
                }`}
              >
                {poConfirm.target === 'Accepted' ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                Confirm {poConfirm.target}
              </button>
            </div>
          </div>
        </div>
      )}

      {asnDraft && (
        <CreateAsnSheet
          invoiceRegisterEnabled={asnDraft.invoiceEnabled}
          initial={asnDraft.initial}
          onClose={() => setAsnDraft(null)}
          onSubmit={async (input) => {
            const targetAccountId = asnDraft.accountId || resolveAccountId(undefined, input.poNumber);
            await createAsn(targetAccountId, input);
          }}
        />
      )}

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
