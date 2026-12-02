import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Moon,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Sun,
  X,
  XCircle,
} from 'lucide-react';
import { useAccountContext } from '../../../context/AccountContext';
import {
  AsnRecord,
  DeliveryScheduleRecord,
  InspectionRecord,
  OtgCreateAsnInput,
  OtgPendingAsnItem,
  PoStatus,
  PurchaseOrderRecord,
  V5OtgStatusTab,
  V5OtgWorkflowSectionKey,
} from '../../../types/vendx';
import { useReportOverlayOpen } from '../MobileChromeContext';
import { CreateAsnSheet, RaiseInspectionSheet } from '../OtgActionSheets';
import { AccountFilter } from '../v3/AccountFilter';
import { AccountAwareTransactionCard } from './AccountAwareTransactionCard';
import { PermissionAwareWorkflow } from './PermissionAwareWorkflow';
import { WorkflowStatusTabs } from './WorkflowStatusTabs';

interface OtgStatusControlCenterProps {
  mobileDark: boolean;
  onToggleMobileDark: () => void;
  initialStatusTab?: V5OtgStatusTab;
  initialWorkflow?: V5OtgWorkflowSectionKey;
  onOpenPoDetail: (po: PurchaseOrderRecord) => void;
}

type WorkflowFilterChoice = 'all' | 'po' | 'ds' | 'asn' | 'quality';

function classifyPoStatus(po: PurchaseOrderRecord): V5OtgStatusTab {
  if (po.status === 'Pending') return 'needs_action';
  if (po.status === 'Accepted') return 'in_progress';
  return 'completed';
}

function classifyDsStatus(ds: DeliveryScheduleRecord): V5OtgStatusTab {
  if (ds.pendingQty <= 0) return 'completed';
  if (ds.status === 'Overdue' || ds.status === 'Today') return 'needs_action';
  return 'in_progress';
}

function classifyAsnStatus(asn: AsnRecord): V5OtgStatusTab {
  if (asn.status === 'GRN created') return 'completed';
  if (!asn.invoiceNo || asn.invoiceNo === '-') return 'needs_action';
  if (asn.status === 'In transit') return 'in_progress';
  return 'waiting'; // Pending for RR / Pending for GRN
}

function classifyInspectionStatus(ins: InspectionRecord): V5OtgStatusTab {
  if (ins.status === 'Cleared') return 'completed';
  if (ins.status === 'Hold' || ins.status === 'Scheduled') return 'needs_action';
  return 'in_progress';
}

export const OtgStatusControlCenter: React.FC<OtgStatusControlCenterProps> = ({
  mobileDark,
  onToggleMobileDark,
  initialStatusTab,
  initialWorkflow,
  onOpenPoDetail,
}) => {
  const {
    accounts,
    permissionsByAccountId,
    moduleFilters,
    setModuleFilter,
    getModuleAvailability,
    getScopedOtgSubPermissions,
    getScopedOtgData,
    getAuthorizedAccounts,
    isLoading,
    isRefreshing,
    error,
    refreshAllBundles,
    acknowledgePo,
    createAsn,
    removeAsnInvoice,
    raiseInspection,
  } = useAccountContext();

  const otgFilter = moduleFilters.otg;
  const subPerms = useMemo(
    () => getScopedOtgSubPermissions(otgFilter),
    [getScopedOtgSubPermissions, otgFilter]
  );
  const otgData = useMemo(() => getScopedOtgData(otgFilter), [getScopedOtgData, otgFilter]);

  const [statusTab, setStatusTab] = useState<V5OtgStatusTab>(initialStatusTab ?? 'needs_action');
  const [search, setSearch] = useState('');
  const [workflowFilter, setWorkflowFilter] = useState<WorkflowFilterChoice>('all');
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);

  const [expandedSections, setExpandedSections] = useState<Record<V5OtgWorkflowSectionKey, boolean>>({
    po: true,
    ds: true,
    asn: true,
    externalInspection: true,
    internalQA: false,
    jointQA: false,
  });

  // Inline PO Accept/Reject confirmation sheet
  const [poConfirm, setPoConfirm] = useState<{
    po: PurchaseOrderRecord;
    target: 'Accepted' | 'Rejected';
  } | null>(null);
  const [poRemarks, setPoRemarks] = useState('');
  const [poSalesOrder, setPoSalesOrder] = useState('');
  const [poActionError, setPoActionError] = useState<string | null>(null);

  // ASN & Inspection action sheets bound automatically to originating account
  const [asnDraft, setAsnDraft] = useState<{
    accountId: string;
    invoiceEnabled: boolean;
    initial: Partial<OtgCreateAsnInput> & { maxQty?: number };
  } | null>(null);
  const [raiseInspOpen, setRaiseInspOpen] = useState(false);

  useReportOverlayOpen(Boolean(poConfirm || asnDraft || raiseInspOpen || filterSheetOpen));

  // Pull-to-refresh touch tracking
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const touchStartYRef = useRef<number | null>(null);
  const [pullOffset, setPullOffset] = useState(0);

  useEffect(() => {
    if (initialStatusTab) {
      setStatusTab(initialStatusTab);
    }
    if (initialWorkflow) {
      setExpandedSections((prev) => ({ ...prev, [initialWorkflow]: true }));
    }
  }, [initialStatusTab, initialWorkflow]);

  const q = search.trim().toLowerCase();
  const matchesQuery = (...vals: Array<string | undefined | null>) =>
    !q || vals.some((v) => (v ?? '').toLowerCase().includes(q));

  const getAccountName = (accountId?: string) =>
    accounts.find((a) => a.id === accountId)?.vendorCompanyName ?? '';

  const resolveAccountId = (preferred?: string, poNumber?: string): string => {
    if (preferred) return preferred;
    if (poNumber) {
      const poMatch = otgData.purchaseOrders.find((p) => p.poNumber === poNumber);
      if (poMatch?.originAccountId) return poMatch.originAccountId;
    }
    if (otgFilter !== 'all') return otgFilter;
    return getAuthorizedAccounts('orderToGrn')[0]?.id ?? accounts[0]?.id ?? '';
  };

  // Search-filtered records across all OTG workflows
  const searchMatchedPos = useMemo(
    () =>
      otgData.purchaseOrders.filter((po) =>
        matchesQuery(po.poNumber, po.itemSummary, po.plantName, po.originBuyerName, po.originAccountCode)
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [otgData.purchaseOrders, q]
  );

  const searchMatchedDs = useMemo(
    () =>
      otgData.deliverySchedules.filter((ds) =>
        matchesQuery(ds.scheduleNo, ds.poNumber, ds.materialName, ds.plant, ds.originBuyerName, ds.originAccountCode)
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [otgData.deliverySchedules, q]
  );

  const searchMatchedPendingAsn = useMemo(
    () =>
      otgData.pendingAsnItems.filter((item) =>
        matchesQuery(item.poNumber, item.materialName, item.materialCode, item.plant, item.originBuyerName, item.originAccountCode)
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [otgData.pendingAsnItems, q]
  );

  const searchMatchedAsns = useMemo(
    () =>
      otgData.asns.filter((asn) =>
        matchesQuery(asn.asnNumber, asn.poNumber, asn.invoiceNo, asn.transporter, asn.originBuyerName, asn.originAccountCode)
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [otgData.asns, q]
  );

  const searchMatchedInspections = useMemo(
    () =>
      otgData.inspections.filter((ins) =>
        matchesQuery(ins.inspectionNo, ins.poNumber, ins.asnNumber, ins.plant, ins.originBuyerName, ins.originAccountCode)
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [otgData.inspections, q]
  );

  // Totals for the 4 operational status tabs
  const statusTabCounts = useMemo<Record<V5OtgStatusTab, number>>(() => {
    const counts: Record<V5OtgStatusTab, number> = {
      needs_action: 0,
      in_progress: 0,
      waiting: 0,
      completed: 0,
    };
    if (subPerms.po) {
      for (const po of searchMatchedPos) counts[classifyPoStatus(po)] += 1;
    }
    if (subPerms.ds) {
      for (const ds of searchMatchedDs) counts[classifyDsStatus(ds)] += 1;
    }
    if (subPerms.asn) {
      counts.needs_action += searchMatchedPendingAsn.length;
      for (const asn of searchMatchedAsns) counts[classifyAsnStatus(asn)] += 1;
    }
    for (const ins of searchMatchedInspections) {
      counts[classifyInspectionStatus(ins)] += 1;
    }
    return counts;
  }, [
    searchMatchedAsns,
    searchMatchedDs,
    searchMatchedInspections,
    searchMatchedPendingAsn.length,
    searchMatchedPos,
    subPerms.asn,
    subPerms.ds,
    subPerms.po,
  ]);

  // Records inside the currently selected statusTab
  const statusPos = useMemo(
    () => searchMatchedPos.filter((po) => classifyPoStatus(po) === statusTab),
    [searchMatchedPos, statusTab]
  );
  const statusDs = useMemo(
    () => searchMatchedDs.filter((ds) => classifyDsStatus(ds) === statusTab),
    [searchMatchedDs, statusTab]
  );
  const statusPendingAsn = useMemo(
    () => (statusTab === 'needs_action' ? searchMatchedPendingAsn : []),
    [searchMatchedPendingAsn, statusTab]
  );
  const statusAsns = useMemo(
    () => searchMatchedAsns.filter((asn) => classifyAsnStatus(asn) === statusTab),
    [searchMatchedAsns, statusTab]
  );
  const statusExtInsp = useMemo(
    () =>
      searchMatchedInspections.filter(
        (i) => i.type === 'External' && classifyInspectionStatus(i) === statusTab
      ),
    [searchMatchedInspections, statusTab]
  );
  const statusIntInsp = useMemo(
    () =>
      searchMatchedInspections.filter(
        (i) => i.type === 'Pending Internal' && classifyInspectionStatus(i) === statusTab
      ),
    [searchMatchedInspections, statusTab]
  );
  const statusJointInsp = useMemo(
    () =>
      searchMatchedInspections.filter(
        (i) => i.type === 'Internal & Joint' && classifyInspectionStatus(i) === statusTab
      ),
    [searchMatchedInspections, statusTab]
  );

  // Permission & availability check per workflow
  const otgAvailability = getModuleAvailability(
    'orderToGrn',
    otgFilter,
    otgData.purchaseOrders.length +
      otgData.deliverySchedules.length +
      otgData.asns.length +
      otgData.pendingAsnItems.length +
      otgData.inspections.length
  );
  const isOtgBlocked =
    otgAvailability.state === 'account_inactive' ||
    otgAvailability.state === 'not_enabled' ||
    otgAvailability.state === 'no_permission';

  const poAvailability = getModuleAvailability('orderToGrn', otgFilter, statusPos.length, 'po');
  const dsAvailability = getModuleAvailability('orderToGrn', otgFilter, statusDs.length, 'ds');
  const asnAvailability = getModuleAvailability(
    'orderToGrn',
    otgFilter,
    statusPendingAsn.length + statusAsns.length,
    'asn'
  );
  const extAvailability = getModuleAvailability(
    'orderToGrn',
    otgFilter,
    statusExtInsp.length,
    'externalInspection'
  );
  const intAvailability = getModuleAvailability(
    'orderToGrn',
    otgFilter,
    statusIntInsp.length,
    'internalQA'
  );
  const jointAvailability = getModuleAvailability(
    'orderToGrn',
    otgFilter,
    statusJointInsp.length,
    'jointQA'
  );

  const openAsnSheetForPendingItem = (item: OtgPendingAsnItem) => {
    const accountId = resolveAccountId(item.originAccountId, item.poNumber);
    const acc = accounts.find((a) => a.id === accountId);
    const invoiceEnabled = (acc?.otgFlags?.invoiceRegister ?? 'Y') === 'Y';
    setAsnDraft({
      accountId,
      invoiceEnabled,
      initial: {
        mode: invoiceEnabled ? 'invoice_and_asn' : 'asn_only',
        poId: item.poId,
        poNumber: item.poNumber,
        lineItemId: item.lineItemId,
        materialCode: item.materialCode,
        materialName: item.materialName,
        dispatchQty: item.pendingQty,
        maxQty: item.pendingQty,
        uom: item.uom,
        companyId: item.companyId,
        companyCode: item.companyCode,
      },
    });
  };

  const openPoConfirmSheet = (po: PurchaseOrderRecord, target: 'Accepted' | 'Rejected') => {
    setPoRemarks(
      target === 'Accepted' ? `Accepted ${po.poNumber} for delivery schedule` : ''
    );
    setPoSalesOrder(po.salesOrderNo ?? '');
    setPoActionError(null);
    setPoConfirm({ po, target });
  };

  const handleConfirmPoAction = async () => {
    if (!poConfirm) return;
    if (poConfirm.target === 'Rejected' && !poRemarks.trim()) {
      setPoActionError('Rejection remarks are required.');
      return;
    }
    const targetAccountId = resolveAccountId(poConfirm.po.originAccountId, poConfirm.po.poNumber);
    await acknowledgePo(
      targetAccountId,
      poConfirm.po.id,
      poConfirm.target as PoStatus,
      poRemarks.trim() || `${poConfirm.target} by vendor`,
      poSalesOrder.trim() || undefined
    );
    setPoConfirm(null);
  };

  const toggleSection = (key: V5OtgWorkflowSectionKey) =>
    setExpandedSections((prev) => ({ ...prev, [key]: !prev[key] }));

  const showSection = (group: Exclude<WorkflowFilterChoice, 'all'>) =>
    workflowFilter === 'all' || workflowFilter === group;

  const anyQualityPerm = subPerms.externalInspection || subPerms.internalQA || subPerms.jointQA;

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[#f8fafc] dark:bg-slate-950">
      {/* Header: Order to GRN, Account Filter, Search, Status Tabs */}
      <header className="shrink-0 bg-white dark:bg-slate-900 border-b border-[#e5e9f2] dark:border-slate-800 px-3.5 pt-[max(0.75rem,env(safe-area-inset-top))] pb-2.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h1 className="text-[16px] font-bold text-slate-900 dark:text-slate-100 leading-tight">
              Order to GRN
            </h1>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              Status-first fulfillment & dispatch control
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onToggleMobileDark}
              aria-label={mobileDark ? 'Switch to light theme' : 'Switch to dark theme'}
              className="w-10 h-10 rounded-lg border border-[#e5e9f2] dark:border-slate-700 bg-white dark:bg-slate-900 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 vendx-press"
            >
              {mobileDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => setFilterSheetOpen(true)}
              aria-label="Open workflow filter sheet"
              className={`w-10 h-10 rounded-lg border flex items-center justify-center transition-colors vendx-press ${
                workflowFilter !== 'all'
                  ? 'border-[#1F3965] bg-[#1F3965]/10 text-[#1F3965] dark:border-blue-500 dark:bg-blue-500/15 dark:text-blue-400'
                  : 'border-[#e5e9f2] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => void refreshAllBundles()}
              aria-label="Refresh OTG data"
              className="w-10 h-10 rounded-lg border border-[#e5e9f2] dark:border-slate-700 bg-white dark:bg-slate-900 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 vendx-press"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        <div className="space-y-2">
          <AccountFilter
            value={otgFilter}
            onChange={(next) => setModuleFilter('otg', next)}
            moduleScope="orderToGrn"
            compact
            fullWidth
          />
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search PO, schedule, ASN, material, buyer, plant..."
              className="w-full h-10 pl-9 pr-8 rounded-xl border border-[#e5e9f2] dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[12px] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#1F3965] dark:focus:border-blue-500"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {!isOtgBlocked && (
          <WorkflowStatusTabs
            activeTab={statusTab}
            onChangeTab={setStatusTab}
            counts={statusTabCounts}
          />
        )}
      </header>

      {/* Scrollable Status-First Workflows */}
      <div
        ref={scrollRef}
        onTouchStart={(e) => {
          if (scrollRef.current && scrollRef.current.scrollTop <= 0) {
            touchStartYRef.current = e.touches[0]?.clientY ?? null;
          }
        }}
        onTouchMove={(e) => {
          if (touchStartYRef.current === null) return;
          const delta = (e.touches[0]?.clientY ?? 0) - touchStartYRef.current;
          if (delta > 0 && scrollRef.current && scrollRef.current.scrollTop <= 0) {
            setPullOffset(Math.min(60, delta * 0.45));
          }
        }}
        onTouchEnd={() => {
          if (pullOffset > 44 && !isRefreshing) {
            void refreshAllBundles();
          }
          touchStartYRef.current = null;
          setPullOffset(0);
        }}
        className="flex-1 overflow-y-auto thin-scrollbar px-3.5 py-3.5 space-y-3 pb-8"
      >
        {(pullOffset > 12 || isRefreshing) && (
          <div className="text-center text-[11px] font-semibold text-[#1F3965] dark:text-blue-400">
            {isRefreshing ? 'Refreshing Order to GRN...' : 'Release to refresh'}
          </div>
        )}

        {isOtgBlocked ? (
          <div className="bg-white dark:bg-slate-900 border border-[#e5e9f2] dark:border-slate-800 rounded-xl p-5 text-center space-y-2">
            <div className="text-[13px] font-bold text-slate-900 dark:text-slate-100">
              {otgAvailability.title}
            </div>
            <p className="text-[12px] text-slate-600 dark:text-slate-300">
              {otgAvailability.message}
            </p>
            {otgFilter !== 'all' && (
              <button
                type="button"
                onClick={() => setModuleFilter('otg', 'all')}
                className="min-h-[40px] px-4 rounded-xl bg-[#1F3965] dark:bg-blue-600 text-white text-[12px] font-semibold"
              >
                View All Authorized Accounts
              </button>
            )}
          </div>
        ) : (
          <>
            {workflowFilter !== 'all' && (
              <div className="flex items-center justify-between px-1 text-[11px] text-slate-600 dark:text-slate-300">
                <span>Filtered workflow: {workflowFilter.toUpperCase()}</span>
                <button
                  type="button"
                  onClick={() => setWorkflowFilter('all')}
                  className="font-semibold text-[#1F3965] dark:text-blue-400"
                >
                  Show all workflows
                </button>
              </div>
            )}

            {/* 1. Purchase Orders */}
            {showSection('po') && (
              <PermissionAwareWorkflow
                title="Purchase Orders"
                count={statusPos.length}
                availability={poAvailability}
                expanded={expandedSections.po}
                onToggleExpand={() => toggleSection('po')}
                isLoading={isLoading}
                error={error}
                onRetry={() => void refreshAllBundles()}
                showResetToAll={otgFilter !== 'all'}
                onResetFilter={() => setModuleFilter('otg', 'all')}
              >
                {statusPos.map((po) => {
                  const statusTone =
                    po.status === 'Accepted'
                      ? 'success'
                      : po.status === 'Rejected'
                        ? 'danger'
                        : 'warning';
                  return (
                    <AccountAwareTransactionCard
                      key={po.id}
                      transactionRef={po.poNumber}
                      title={po.itemSummary}
                      subtitle={`${po.lineCount} line items · ${po.totalValue} · ${po.incoterms}`}
                      statusText={po.status}
                      statusTone={statusTone}
                      deadlineText={`Due ${po.deliveryDueDate}`}
                      accountName={getAccountName(po.originAccountId)}
                      buyerName={po.originBuyerName}
                      plantLocation={po.plantName}
                      accountCode={po.originAccountCode}
                      onClick={() => onOpenPoDetail(po)}
                      secondaryActionLabel={po.status === 'Pending' ? 'Reject' : undefined}
                      onSecondaryAction={
                        po.status === 'Pending'
                          ? () => openPoConfirmSheet(po, 'Rejected')
                          : undefined
                      }
                      actionLabel={po.status === 'Pending' ? 'Accept PO' : 'Review PO'}
                      onAction={() =>
                        po.status === 'Pending'
                          ? openPoConfirmSheet(po, 'Accepted')
                          : onOpenPoDetail(po)
                      }
                    />
                  );
                })}
              </PermissionAwareWorkflow>
            )}

            {/* 2. Delivery Schedules */}
            {showSection('ds') && (
              <PermissionAwareWorkflow
                title="Delivery Schedules"
                count={statusDs.length}
                availability={dsAvailability}
                expanded={expandedSections.ds}
                onToggleExpand={() => toggleSection('ds')}
                isLoading={isLoading}
                error={error}
                onRetry={() => void refreshAllBundles()}
                showResetToAll={otgFilter !== 'all'}
                onResetFilter={() => setModuleFilter('otg', 'all')}
              >
                {statusDs.map((ds) => {
                  const accPerm = ds.originAccountId
                    ? permissionsByAccountId[ds.originAccountId]
                    : undefined;
                  const canDispatchAsn = (accPerm?.asn ?? subPerms.asn) && ds.pendingQty > 0;
                  const statusLabel =
                    ds.status === 'Today'
                      ? 'Due Today'
                      : ds.status === 'Future'
                        ? 'Upcoming'
                        : 'Overdue';
                  const statusTone =
                    ds.status === 'Overdue'
                      ? 'danger'
                      : ds.status === 'Today'
                        ? 'warning'
                        : 'info';
                  return (
                    <AccountAwareTransactionCard
                      key={ds.id}
                      transactionRef={ds.scheduleNo}
                      title={ds.materialName}
                      subtitle={`PO ${ds.poNumber} · Pending ${ds.pendingQty} of ${ds.scheduledQty} ${ds.uom}`}
                      statusText={statusLabel}
                      statusTone={statusTone}
                      deadlineText={`Due ${ds.dueDate}`}
                      accountName={getAccountName(ds.originAccountId)}
                      buyerName={ds.originBuyerName}
                      plantLocation={ds.plant}
                      accountCode={ds.originAccountCode}
                      actionLabel={canDispatchAsn ? 'Create ASN' : undefined}
                      onAction={
                        canDispatchAsn
                          ? () => {
                              const accountId = resolveAccountId(ds.originAccountId, ds.poNumber);
                              const acc = accounts.find((a) => a.id === accountId);
                              const invoiceEnabled =
                                (acc?.otgFlags?.invoiceRegister ?? 'Y') === 'Y';
                              setAsnDraft({
                                accountId,
                                invoiceEnabled,
                                initial: {
                                  mode: invoiceEnabled ? 'invoice_and_asn' : 'asn_only',
                                  poId: ds.poNumber,
                                  poNumber: ds.poNumber,
                                  lineItemId: ds.lineItemId ?? 'li-1',
                                  materialCode: ds.materialCode,
                                  materialName: ds.materialName,
                                  dispatchQty: ds.pendingQty,
                                  maxQty: ds.pendingQty,
                                  uom: ds.uom,
                                },
                              });
                            }
                          : undefined
                      }
                    />
                  );
                })}
              </PermissionAwareWorkflow>
            )}

            {/* 3. ASN & Invoices */}
            {showSection('asn') && (
              <PermissionAwareWorkflow
                title="ASN & Invoices"
                count={statusPendingAsn.length + statusAsns.length}
                availability={asnAvailability}
                expanded={expandedSections.asn}
                onToggleExpand={() => toggleSection('asn')}
                isLoading={isLoading}
                error={error}
                onRetry={() => void refreshAllBundles()}
                showResetToAll={otgFilter !== 'all'}
                onResetFilter={() => setModuleFilter('otg', 'all')}
              >
                {statusPendingAsn.map((item) => {
                  const acc = accounts.find((a) => a.id === item.originAccountId);
                  const invEnabled = (acc?.otgFlags?.invoiceRegister ?? 'Y') === 'Y';
                  return (
                    <AccountAwareTransactionCard
                      key={item.id}
                      transactionRef={item.poNumber}
                      title={item.materialName}
                      subtitle={`Pending ${item.pendingQty} of ${item.poQty} ${item.uom} · Code ${item.materialCode}`}
                      statusText="Pending Dispatch"
                      statusTone="warning"
                      deadlineText={`PO ${item.poDate}`}
                      accountName={getAccountName(item.originAccountId)}
                      buyerName={item.originBuyerName}
                      plantLocation={item.plant}
                      accountCode={item.originAccountCode}
                      actionLabel={invEnabled ? 'Upload Invoice & ASN' : 'Create ASN'}
                      onAction={() => openAsnSheetForPendingItem(item)}
                    />
                  );
                })}

                {statusAsns.map((asn) => {
                  const isDraft = !asn.invoiceNo || asn.invoiceNo === '-';
                  const statusTone =
                    asn.status === 'GRN created'
                      ? 'success'
                      : asn.status === 'In transit'
                        ? 'info'
                        : 'warning';
                  const targetAccountId = resolveAccountId(asn.originAccountId, asn.poNumber);
                  return (
                    <AccountAwareTransactionCard
                      key={asn.id}
                      transactionRef={asn.asnNumber}
                      title={`PO ${asn.poNumber} · ${asn.qtyDispatched} ${asn.uom}`}
                      subtitle={
                        isDraft
                          ? `${asn.transporter} · Vehicle ${asn.vehicleNo} · Invoice pending`
                          : `Invoice ${asn.invoiceNo} · ${asn.transporter} (${asn.vehicleNo})`
                      }
                      statusText={isDraft ? 'Draft (No Invoice)' : asn.status}
                      statusTone={statusTone}
                      deadlineText={asn.dispatchDate}
                      accountName={getAccountName(asn.originAccountId)}
                      buyerName={asn.originBuyerName}
                      plantLocation={asn.originPlant}
                      accountCode={asn.originAccountCode}
                      secondaryActionLabel={
                        !isDraft && asn.status !== 'GRN created' ? 'Remove Invoice' : undefined
                      }
                      onSecondaryAction={
                        !isDraft && asn.status !== 'GRN created'
                          ? () => void removeAsnInvoice(targetAccountId, asn.id)
                          : undefined
                      }
                    />
                  );
                })}
              </PermissionAwareWorkflow>
            )}

            {/* 4. External Inspection */}
            {showSection('quality') && (
              <PermissionAwareWorkflow
                title="External Inspection"
                count={statusExtInsp.length}
                availability={extAvailability}
                expanded={expandedSections.externalInspection}
                onToggleExpand={() => toggleSection('externalInspection')}
                isLoading={isLoading}
                error={error}
                onRetry={() => void refreshAllBundles()}
                showResetToAll={otgFilter !== 'all'}
                onResetFilter={() => setModuleFilter('otg', 'all')}
                headerAction={
                  anyQualityPerm ? (
                    <button
                      type="button"
                      onClick={() => setRaiseInspOpen(true)}
                      className="min-h-[34px] px-2.5 rounded-lg bg-[#1F3965] dark:bg-blue-600 text-white text-[11px] font-semibold inline-flex items-center gap-1 vendx-press"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Raise QA
                    </button>
                  ) : undefined
                }
              >
                {statusExtInsp.map((ins) => (
                  <AccountAwareTransactionCard
                    key={ins.id}
                    transactionRef={ins.inspectionNo}
                    title={`External QA · PO ${ins.poNumber}`}
                    subtitle={`${ins.inspector}${ins.remarks ? ` · ${ins.remarks}` : ''}`}
                    statusText={ins.status}
                    statusTone={
                      ins.status === 'Cleared'
                        ? 'success'
                        : ins.status === 'Hold'
                          ? 'danger'
                          : 'info'
                    }
                    deadlineText={ins.scheduledDate}
                    accountName={getAccountName(ins.originAccountId)}
                    buyerName={ins.originBuyerName}
                    plantLocation={ins.plant}
                    accountCode={ins.originAccountCode}
                  />
                ))}
              </PermissionAwareWorkflow>
            )}

            {/* 5. Internal QA */}
            {showSection('quality') && (
              <PermissionAwareWorkflow
                title="Internal QA"
                count={statusIntInsp.length}
                availability={intAvailability}
                expanded={expandedSections.internalQA}
                onToggleExpand={() => toggleSection('internalQA')}
                isLoading={isLoading}
                error={error}
                onRetry={() => void refreshAllBundles()}
                showResetToAll={otgFilter !== 'all'}
                onResetFilter={() => setModuleFilter('otg', 'all')}
              >
                {statusIntInsp.map((ins) => (
                  <AccountAwareTransactionCard
                    key={ins.id}
                    transactionRef={ins.inspectionNo}
                    title={`Internal QA · PO ${ins.poNumber}`}
                    subtitle={`${ins.inspector}${ins.remarks ? ` · ${ins.remarks}` : ''}`}
                    statusText={ins.status}
                    statusTone={
                      ins.status === 'Cleared'
                        ? 'success'
                        : ins.status === 'Hold'
                          ? 'danger'
                          : 'info'
                    }
                    deadlineText={ins.scheduledDate}
                    accountName={getAccountName(ins.originAccountId)}
                    buyerName={ins.originBuyerName}
                    plantLocation={ins.plant}
                    accountCode={ins.originAccountCode}
                  />
                ))}
              </PermissionAwareWorkflow>
            )}

            {/* 6. Joint QA */}
            {showSection('quality') && (
              <PermissionAwareWorkflow
                title="Joint QA"
                count={statusJointInsp.length}
                availability={jointAvailability}
                expanded={expandedSections.jointQA}
                onToggleExpand={() => toggleSection('jointQA')}
                isLoading={isLoading}
                error={error}
                onRetry={() => void refreshAllBundles()}
                showResetToAll={otgFilter !== 'all'}
                onResetFilter={() => setModuleFilter('otg', 'all')}
              >
                {statusJointInsp.map((ins) => (
                  <AccountAwareTransactionCard
                    key={ins.id}
                    transactionRef={ins.inspectionNo}
                    title={`Joint QA · PO ${ins.poNumber}`}
                    subtitle={`${ins.inspector}${ins.remarks ? ` · ${ins.remarks}` : ''}`}
                    statusText={ins.status}
                    statusTone={
                      ins.status === 'Cleared'
                        ? 'success'
                        : ins.status === 'Hold'
                          ? 'danger'
                          : 'info'
                    }
                    deadlineText={ins.scheduledDate}
                    accountName={getAccountName(ins.originAccountId)}
                    buyerName={ins.originBuyerName}
                    plantLocation={ins.plant}
                    accountCode={ins.originAccountCode}
                  />
                ))}
              </PermissionAwareWorkflow>
            )}
          </>
        )}
      </div>

      {/* Filter Bottom Sheet */}
      {filterSheetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 backdrop-blur-[2px] vendx-backdrop-in"
          style={{ position: 'absolute' }}
          onClick={() => setFilterSheetOpen(false)}
        >
          <div
            className="w-full bg-white dark:bg-slate-900 border-t border-[#e5e9f2] dark:border-slate-800 rounded-t-[24px] p-4 space-y-3 shadow-xl vendx-sheet-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700 mx-auto" />
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-[14px] font-bold text-slate-900 dark:text-slate-100">
                  Filter OTG Workflows
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Focus status view on a specific fulfillment workflow
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFilterSheetOpen(false)}
                aria-label="Close filter sheet"
                className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-1.5">
              {(
                [
                  { id: 'all' as const, label: 'All Workflows' },
                  { id: 'po' as const, label: 'Purchase Orders' },
                  { id: 'ds' as const, label: 'Delivery Schedules' },
                  { id: 'asn' as const, label: 'ASN & Invoices' },
                  { id: 'quality' as const, label: 'External, Internal & Joint QA' },
                ]
              ).map((opt) => {
                const active = workflowFilter === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setWorkflowFilter(opt.id);
                      setFilterSheetOpen(false);
                    }}
                    className={`min-h-[44px] px-3.5 rounded-xl border text-left text-[13px] font-semibold flex items-center justify-between transition-colors ${
                      active
                        ? 'bg-[#1F3965] text-white border-[#1F3965] dark:bg-blue-600 dark:border-blue-500'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-[#e5e9f2] dark:border-slate-700'
                    }`}
                  >
                    <span>{opt.label}</span>
                    {active && <CheckCircle2 className="w-4 h-4" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Inline PO Accept / Reject Sheet */}
      {poConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 backdrop-blur-[2px] vendx-backdrop-in"
          style={{ position: 'absolute' }}
          onClick={() => setPoConfirm(null)}
        >
          <div
            className="w-full max-h-[82%] bg-white dark:bg-slate-900 border-t border-[#e5e9f2] dark:border-slate-800 rounded-t-[24px] flex flex-col overflow-hidden shadow-xl vendx-sheet-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700 mx-auto mt-2.5" />
            <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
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
                aria-label="Close PO confirmation"
                className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-3 overflow-y-auto thin-scrollbar">
              {poConfirm.target === 'Accepted' && (
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                    Sales Order Reference (Optional)
                  </label>
                  <input
                    type="text"
                    value={poSalesOrder}
                    onChange={(e) => setPoSalesOrder(e.target.value)}
                    placeholder="e.g. SO-2026-4410"
                    className="w-full h-11 px-3 rounded-xl border border-[#e5e9f2] dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[13px] text-slate-900 dark:text-slate-100"
                  />
                </div>
              )}

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                  {poConfirm.target === 'Rejected'
                    ? 'Rejection Remarks (Required)'
                    : 'Acknowledgement Remarks'}
                </label>
                <textarea
                  rows={3}
                  value={poRemarks}
                  onChange={(e) => {
                    setPoRemarks(e.target.value);
                    setPoActionError(null);
                  }}
                  placeholder={
                    poConfirm.target === 'Rejected'
                      ? 'Specify reason for rejecting this PO...'
                      : 'Delivery commitment or dispatch note...'
                  }
                  className="w-full p-3 rounded-xl border border-[#e5e9f2] dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[13px] text-slate-900 dark:text-slate-100"
                />
              </div>

              {poActionError && (
                <div className="text-[12px] text-rose-600 dark:text-rose-400 font-medium">
                  {poActionError}
                </div>
              )}
            </div>

            <div className="p-4 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPoConfirm(null)}
                className="flex-1 min-h-[44px] rounded-xl border border-[#e5e9f2] dark:border-slate-700 text-[13px] font-semibold text-slate-700 dark:text-slate-200"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmPoAction()}
                className={`flex-1 min-h-[44px] rounded-xl text-white text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 ${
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

      {/* Account-bound Create ASN / Upload Invoice Sheet */}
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

      {/* Account-bound Raise QA Inspection Sheet */}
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
