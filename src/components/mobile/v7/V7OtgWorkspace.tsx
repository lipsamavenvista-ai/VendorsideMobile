import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  PackageCheck,
  Plus,
  RefreshCw,
  Truck,
  X,
  XCircle,
} from 'lucide-react';
import { useAccountContext } from '../../../context/AccountContext';
import { PurchaseOrderRecord } from '../../../types/vendx';
import { useReportOverlayOpen } from '../MobileChromeContext';
import { CreateAsnSheet, RaiseInspectionSheet } from '../OtgActionSheets';
import { AccountFilter } from '../v3/AccountFilter';
import { V6StatusTone, V6TransactionRow } from '../v6/V6TransactionRow';
import {
  ContextualSecondaryNavigation,
  PermissionAwareSubFilter,
} from './ContextualSecondaryNavigation';
import { WorkspaceHeader } from './WorkspaceHeader';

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
    getScopedOtgSubPermissions,
    isLoading,
    isRefreshing,
    refreshAllBundles,
    acknowledgePo,
    createAsn,
    raiseInspection,
  } = useAccountContext();

  const otgFilter = moduleFilters.otg;
  const otgData = useMemo(() => getScopedOtgData(otgFilter), [getScopedOtgData, otgFilter]);
  const otgSubPerms = useMemo(
    () => getScopedOtgSubPermissions(otgFilter),
    [getScopedOtgSubPermissions, otgFilter]
  );

  const availableMainTabs = useMemo(() => {
    const tabs: Array<{ id: OtgMainTab; label: string; count?: number }> = [
      { id: 'overview', label: 'Overview' },
    ];
    if (otgSubPerms.po) {
      tabs.push({ id: 'po', label: 'Purchase Orders', count: otgData.purchaseOrders.length });
    }
    if (otgSubPerms.ds) {
      tabs.push({ id: 'delivery', label: 'Delivery', count: otgData.deliverySchedules.length });
    }
    if (otgSubPerms.asn) {
      tabs.push({ id: 'asn', label: 'ASN', count: otgData.asns.length });
    }
    if (otgSubPerms.externalInspection || otgSubPerms.internalQA || otgSubPerms.jointQA) {
      tabs.push({ id: 'quality', label: 'Quality', count: otgData.inspections.length });
    }
    return tabs;
  }, [otgData, otgSubPerms]);

  const [mainTab, setMainTab] = useState<OtgMainTab>(initialTab);

  useEffect(() => {
    if (!availableMainTabs.some((t) => t.id === mainTab)) {
      setMainTab(availableMainTabs[0]?.id ?? 'overview');
    }
  }, [availableMainTabs, mainTab]);

  // Sub-filters (labels match contextual workspace spec)
  const [poSubFilter, setPoSubFilter] = useState<'all' | 'Pending' | 'Accepted' | 'Rejected'>('all');
  const [deliverySubFilter, setDeliverySubFilter] = useState<'all' | 'Upcoming' | 'Due' | 'Overdue'>('all');
  const [asnSubFilter, setAsnSubFilter] = useState<
    'all' | 'Draft' | 'Pending' | 'Dispatched' | 'In Transit' | 'GRN Completed'
  >('all');
  const [qualitySubFilter, setQualitySubFilter] = useState<
    'all' | 'External' | 'Internal' | 'Joint'
  >('all');

  const matchDeliveryStatus = (status: string, filter: typeof deliverySubFilter) => {
    if (filter === 'all') return true;
    const s = status.toLowerCase();
    if (filter === 'Due') return s === 'due' || s === 'today';
    if (filter === 'Upcoming') return s === 'upcoming' || s === 'future';
    if (filter === 'Overdue') return s === 'overdue';
    return false;
  };

  const matchAsnStatus = (status: string, filter: typeof asnSubFilter) => {
    if (filter === 'all') return true;
    const s = status.toLowerCase();
    if (filter === 'Draft') return s === 'draft';
    if (filter === 'Pending') return s.includes('pending');
    if (filter === 'Dispatched') return s === 'dispatched';
    if (filter === 'In Transit') return s === 'in transit';
    if (filter === 'GRN Completed') return s === 'grn created';
    return false;
  };

  const matchQualityType = (
    type: 'External' | 'Pending Internal' | 'Internal & Joint',
    filter: typeof qualitySubFilter
  ) => {
    if (filter === 'all') {
      return (
        (type === 'External' && otgSubPerms.externalInspection) ||
        (type === 'Pending Internal' && otgSubPerms.internalQA) ||
        (type === 'Internal & Joint' && otgSubPerms.jointQA)
      );
    }
    if (filter === 'External') return type === 'External';
    if (filter === 'Internal') return type === 'Pending Internal';
    if (filter === 'Joint') return type === 'Internal & Joint';
    return false;
  };

  const overviewStats = useMemo(() => {
    const pendingPos = otgData.purchaseOrders.filter((p) => p.status === 'Pending').length;
    const acceptedPos = otgData.purchaseOrders.filter((p) => p.status === 'Accepted').length;
    const rejectedPos = otgData.purchaseOrders.filter((p) => p.status === 'Rejected').length;
    const overdueDelivery = otgData.deliverySchedules.filter((d) => d.status === 'Overdue').length;
    const pendingAsn = otgData.asns.filter((a) => /pending/i.test(a.status)).length;
    const inspectionPending = otgData.inspections.filter(
      (i) => !/passed|approved|failed|rejected/i.test(i.status)
    ).length;
    const grnCompleted = otgData.asns.filter((a) => /grn/i.test(a.status)).length;
    return {
      pendingPos,
      acceptedPos,
      rejectedPos,
      overdueDelivery,
      pendingAsn,
      inspectionPending,
      grnCompleted,
    };
  }, [otgData]);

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
      <WorkspaceHeader
        title="Order to GRN"
        subtitle={`${otgData.purchaseOrders.length} POs · ${otgData.deliverySchedules.length} schedules`}
        mobileDark={mobileDark}
        onToggleMobileDark={onToggleMobileDark}
        onRefresh={() => void refreshAllBundles()}
        isRefreshing={isRefreshing}
      >
        <AccountFilter
          value={otgFilter}
          onChange={(accId) => setModuleFilter('otg', accId)}
          moduleScope="orderToGrn"
          compact
          fullWidth
        />
        <ContextualSecondaryNavigation
          ariaLabel="OTG contextual navigation"
          activeId={mainTab}
          onChange={(id) => setMainTab(id as OtgMainTab)}
          tabs={availableMainTabs}
        />
      </WorkspaceHeader>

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
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              {otgSubPerms.po && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setPoSubFilter('Pending');
                      setMainTab('po');
                    }}
                    className="text-left bg-slate-50/70 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 rounded-xl p-3 hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-colors"
                  >
                    <div className="flex items-center justify-between text-slate-500 text-[11px] font-medium">
                      <span>Pending POs</span>
                      <PackageCheck className="w-3.5 h-3.5 text-amber-600" />
                    </div>
                    <div className="text-[20px] font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-1">
                      {overviewStats.pendingPos}
                    </div>
                    <div className="text-[10px] text-amber-600 mt-1.5 font-medium">Awaiting acknowledgment</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPoSubFilter('Accepted');
                      setMainTab('po');
                    }}
                    className="text-left bg-slate-50/70 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 rounded-xl p-3 hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-colors"
                  >
                    <div className="text-slate-500 text-[11px] font-medium">Accepted POs</div>
                    <div className="text-[20px] font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-1">
                      {overviewStats.acceptedPos}
                    </div>
                    <div className="text-[10px] text-emerald-600 mt-1.5 font-medium">
                      {overviewStats.rejectedPos} rejected
                    </div>
                  </button>
                </>
              )}
              {otgSubPerms.ds && (
                <button
                  type="button"
                  onClick={() => setMainTab('delivery')}
                  className="text-left bg-slate-50/70 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 rounded-xl p-3 hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-colors"
                >
                  <div className="flex items-center justify-between text-slate-500 text-[11px] font-medium">
                    <span>Delivery status</span>
                    <CalendarClock className="w-3.5 h-3.5 text-rose-600" />
                  </div>
                  <div className="text-[20px] font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-1">
                    {otgData.deliverySchedules.length}
                  </div>
                  <div className="text-[10px] text-rose-600 mt-1.5 font-medium">
                    {overviewStats.overdueDelivery} overdue
                  </div>
                </button>
              )}
              {otgSubPerms.asn && (
                <button
                  type="button"
                  onClick={() => setMainTab('asn')}
                  className="text-left bg-slate-50/70 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 rounded-xl p-3 hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-colors"
                >
                  <div className="flex items-center justify-between text-slate-500 text-[11px] font-medium">
                    <span>Pending ASN</span>
                    <Truck className="w-3.5 h-3.5 text-blue-600" />
                  </div>
                  <div className="text-[20px] font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-1">
                    {overviewStats.pendingAsn}
                  </div>
                  <div className="text-[10px] text-blue-600 mt-1.5 font-medium">
                    {overviewStats.grnCompleted} GRN completed
                  </div>
                </button>
              )}
              {(otgSubPerms.externalInspection || otgSubPerms.internalQA || otgSubPerms.jointQA) && (
                <button
                  type="button"
                  onClick={() => setMainTab('quality')}
                  className="text-left bg-slate-50/70 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 rounded-xl p-3 hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-colors"
                >
                  <div className="text-slate-500 text-[11px] font-medium">Inspection status</div>
                  <div className="text-[20px] font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-1">
                    {overviewStats.inspectionPending}
                  </div>
                  <div className="text-[10px] text-slate-500 mt-1.5">
                    {otgData.inspections.length} total · GRN {overviewStats.grnCompleted}
                  </div>
                </button>
              )}
            </div>
          </div>
        )}

        {!isLoading && mainTab === 'po' && (
          <div className="space-y-3">
            <PermissionAwareSubFilter
              activeId={poSubFilter}
              onChange={(id) => setPoSubFilter(id as typeof poSubFilter)}
              options={[
                { id: 'all', label: 'All', count: otgData.purchaseOrders.length },
                {
                  id: 'Pending',
                  label: 'Pending',
                  count: otgData.purchaseOrders.filter((p) => p.status === 'Pending').length,
                },
                {
                  id: 'Accepted',
                  label: 'Accepted',
                  count: otgData.purchaseOrders.filter((p) => p.status === 'Accepted').length,
                },
                {
                  id: 'Rejected',
                  label: 'Rejected',
                  count: otgData.purchaseOrders.filter((p) => p.status === 'Rejected').length,
                },
              ]}
            />

            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
              {otgData.purchaseOrders
                .filter((p) => (poSubFilter === 'all' ? true : p.status === poSubFilter))
                .map((po) => (
                  <V6TransactionRow
                    key={po.id}
                    reference={po.poNumber}
                    title={po.itemSummary || 'Purchase Order Item'}
                    subtitle={`${po.lineCount} lines · ${po.totalValue} · Due: ${po.deliveryDueDate}`}
                    accountName={getAccountName(po.originAccountId)}
                    buyerName={po.originBuyerName}
                    plantLocation={po.originPlant || po.plantName}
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
            <PermissionAwareSubFilter
              activeId={deliverySubFilter}
              onChange={(id) => setDeliverySubFilter(id as typeof deliverySubFilter)}
              options={[
                { id: 'all', label: 'All', count: otgData.deliverySchedules.length },
                {
                  id: 'Upcoming',
                  label: 'Upcoming',
                  count: otgData.deliverySchedules.filter((d) => matchDeliveryStatus(d.status, 'Upcoming')).length,
                },
                {
                  id: 'Due',
                  label: 'Due',
                  count: otgData.deliverySchedules.filter((d) => matchDeliveryStatus(d.status, 'Due')).length,
                },
                {
                  id: 'Overdue',
                  label: 'Overdue',
                  count: otgData.deliverySchedules.filter((d) => matchDeliveryStatus(d.status, 'Overdue')).length,
                },
              ]}
            />

            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
              {otgData.deliverySchedules
                .filter((d) => matchDeliveryStatus(d.status, deliverySubFilter))
                .map((ds) => (
                  <V6TransactionRow
                    key={ds.id}
                    reference={ds.scheduleNo || ds.poNumber}
                    title={ds.materialName || ds.materialCode}
                    subtitle={`PO ${ds.poNumber} · Due: ${ds.dueDate} · Qty: ${ds.scheduledQty} ${ds.uom}`}
                    accountName={getAccountName(ds.originAccountId)}
                    buyerName={ds.originBuyerName}
                    plantLocation={ds.originPlant || ds.plant}
                    accountCode={ds.originAccountCode}
                    statusText={ds.status === 'Today' ? 'Due' : ds.status === 'Future' ? 'Upcoming' : ds.status}
                    statusTone={getDeliveryTone(ds.status)}
                    actionsSlot={
                      <div className="flex items-center gap-2 pt-1 w-full">
                        <button
                          type="button"
                          onClick={() =>
                            setAsnDraft({
                              poNumber: ds.poNumber,
                              accountId: ds.originAccountId,
                              invoiceEnabled: true,
                            })
                          }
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
            <PermissionAwareSubFilter
              activeId={asnSubFilter}
              onChange={(id) => setAsnSubFilter(id as typeof asnSubFilter)}
              options={[
                { id: 'all', label: 'All', count: otgData.asns.length },
                {
                  id: 'Draft',
                  label: 'Draft',
                  count: otgData.asns.filter((a) => matchAsnStatus(a.status, 'Draft')).length,
                },
                {
                  id: 'Pending',
                  label: 'Pending',
                  count: otgData.asns.filter((a) => matchAsnStatus(a.status, 'Pending')).length,
                },
                {
                  id: 'Dispatched',
                  label: 'Dispatched',
                  count: otgData.asns.filter((a) => matchAsnStatus(a.status, 'Dispatched')).length,
                },
                {
                  id: 'In Transit',
                  label: 'In Transit',
                  count: otgData.asns.filter((a) => matchAsnStatus(a.status, 'In Transit')).length,
                },
                {
                  id: 'GRN Completed',
                  label: 'GRN Completed',
                  count: otgData.asns.filter((a) => matchAsnStatus(a.status, 'GRN Completed')).length,
                },
              ]}
            />

            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
              {otgData.asns
                .filter((a) => matchAsnStatus(a.status, asnSubFilter))
                .map((asn) => (
                  <V6TransactionRow
                    key={asn.id}
                    reference={asn.asnNumber}
                    title={`PO ${asn.poNumber} · Invoice ${asn.invoiceNo}`}
                    subtitle={`Dispatched: ${asn.dispatchDate} · Qty: ${asn.qtyDispatched} ${asn.uom}`}
                    accountName={getAccountName(asn.originAccountId)}
                    buyerName={asn.originBuyerName}
                    plantLocation={asn.originPlant}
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
              <div className="min-w-0 flex-1">
                <PermissionAwareSubFilter
                  activeId={qualitySubFilter}
                  onChange={(id) => setQualitySubFilter(id as typeof qualitySubFilter)}
                  options={[
                    { id: 'all', label: 'All' },
                    ...(otgSubPerms.externalInspection
                      ? [{ id: 'External', label: 'External Inspection' }]
                      : []),
                    ...(otgSubPerms.internalQA ? [{ id: 'Internal', label: 'Internal QA' }] : []),
                    ...(otgSubPerms.jointQA ? [{ id: 'Joint', label: 'Joint QA' }] : []),
                  ]}
                />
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
                .filter((ins) => matchQualityType(ins.type, qualitySubFilter))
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
