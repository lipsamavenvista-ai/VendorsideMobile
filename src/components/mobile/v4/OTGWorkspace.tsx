import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  X,
  XCircle,
} from 'lucide-react';
import { useAccountContext } from '../../../context/AccountContext';
import {
  AsnRecord,
  OtgCreateAsnInput,
  OtgPendingAsnItem,
  PoStatus,
  PurchaseOrderRecord,
  V4OtgWorkflowTab,
} from '../../../types/vendx';
import { useReportOverlayOpen } from '../MobileChromeContext';
import { CreateAsnSheet, RaiseInspectionSheet } from '../OtgActionSheets';
import { AccountFilter } from './AccountFilter';
import { PermissionAwareModule } from './PermissionAwareModule';
import { TransactionCard } from './TransactionCard';

interface OTGWorkspaceProps {
  activeTab: V4OtgWorkflowTab;
  onChangeTab: (tab: V4OtgWorkflowTab) => void;
  initialGroupFilter?: string;
  onOpenPoDetail: (po: PurchaseOrderRecord) => void;
}

type PoGroupFilter = 'Pending' | 'Accepted' | 'Rejected' | 'All';
type DsGroupFilter = 'Overdue' | 'Today' | 'Future' | 'All';
type AsnGroupFilter = 'Draft' | 'Pending' | 'Dispatched' | 'In Transit' | 'GRN Completed' | 'All';
type QualitySubFilter = 'External' | 'Pending Internal' | 'Internal & Joint';

export const OTGWorkspace: React.FC<OTGWorkspaceProps> = ({
  activeTab,
  onChangeTab,
  initialGroupFilter,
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
    isRefreshing,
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

  const [search, setSearch] = useState('');
  const [showFiltersPanel, setShowFiltersPanel] = useState(false);

  const [poGroup, setPoGroup] = useState<PoGroupFilter>('Pending');
  const [dsGroup, setDsGroup] = useState<DsGroupFilter>('Overdue');
  const [asnGroup, setAsnGroup] = useState<AsnGroupFilter>('Pending');
  const [qualityType, setQualityType] = useState<QualitySubFilter>('External');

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

  useReportOverlayOpen(Boolean(poConfirm || asnDraft || raiseInspOpen));

  // Sync deep-linked sub-group when arriving from Home / Search / Notifications
  useEffect(() => {
    if (!initialGroupFilter) return;
    if (
      activeTab === 'po' &&
      (initialGroupFilter === 'Pending' ||
        initialGroupFilter === 'Accepted' ||
        initialGroupFilter === 'Rejected' ||
        initialGroupFilter === 'All')
    ) {
      setPoGroup(initialGroupFilter);
    } else if (
      activeTab === 'ds' &&
      (initialGroupFilter === 'Overdue' ||
        initialGroupFilter === 'Today' ||
        initialGroupFilter === 'Future' ||
        initialGroupFilter === 'All')
    ) {
      setDsGroup(initialGroupFilter);
    } else if (
      activeTab === 'asn' &&
      (initialGroupFilter === 'Draft' ||
        initialGroupFilter === 'Pending' ||
        initialGroupFilter === 'Dispatched' ||
        initialGroupFilter === 'In Transit' ||
        initialGroupFilter === 'GRN Completed' ||
        initialGroupFilter === 'All')
    ) {
      setAsnGroup(initialGroupFilter);
    } else if (
      activeTab === 'quality' &&
      (initialGroupFilter === 'External' ||
        initialGroupFilter === 'Pending Internal' ||
        initialGroupFilter === 'Internal & Joint')
    ) {
      setQualityType(initialGroupFilter);
    }
  }, [activeTab, initialGroupFilter]);

  const anyQualityAllowed = subPerms.externalInspection || subPerms.internalQA || subPerms.jointQA;

  const workflowTabs = useMemo(() => {
    const items: Array<{ id: V4OtgWorkflowTab; label: string; enabled: boolean }> = [
      { id: 'overview', label: 'Overview', enabled: true },
      { id: 'po', label: 'Purchase Orders', enabled: subPerms.po },
      { id: 'ds', label: 'Delivery Schedules', enabled: subPerms.ds },
      { id: 'asn', label: 'ASN & Invoices', enabled: subPerms.asn },
      { id: 'quality', label: 'Quality', enabled: anyQualityAllowed },
    ];
    return items.filter((item) => item.enabled);
  }, [anyQualityAllowed, subPerms.asn, subPerms.ds, subPerms.po]);

  // If current account filter doesn't support current workflow tab, return cleanly to Overview
  useEffect(() => {
    if (activeTab !== 'overview' && !workflowTabs.some((t) => t.id === activeTab)) {
      onChangeTab('overview');
    }
  }, [activeTab, onChangeTab, workflowTabs]);

  // Keep selected Quality sub-tab synced to permitted quality sub-permissions
  useEffect(() => {
    if (qualityType === 'External' && !subPerms.externalInspection) {
      if (subPerms.internalQA) setQualityType('Pending Internal');
      else if (subPerms.jointQA) setQualityType('Internal & Joint');
    } else if (qualityType === 'Pending Internal' && !subPerms.internalQA) {
      if (subPerms.externalInspection) setQualityType('External');
      else if (subPerms.jointQA) setQualityType('Internal & Joint');
    } else if (qualityType === 'Internal & Joint' && !subPerms.jointQA) {
      if (subPerms.externalInspection) setQualityType('External');
      else if (subPerms.internalQA) setQualityType('Pending Internal');
    }
  }, [qualityType, subPerms.externalInspection, subPerms.internalQA, subPerms.jointQA]);

  const q = search.trim().toLowerCase();
  const matchesQuery = (...vals: Array<string | undefined | null>) =>
    !q || vals.some((v) => (v ?? '').toLowerCase().includes(q));

  const getAccountName = (accountId?: string) =>
    accounts.find((a) => a.id === accountId)?.vendorCompanyName ?? '';

  // Overall OTG availability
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

  // Purchase Orders filtered
  const filteredPos = useMemo(() => {
    return otgData.purchaseOrders.filter((po) => {
      if (poGroup !== 'All' && po.status !== poGroup) return false;
      return matchesQuery(
        po.poNumber,
        po.itemSummary,
        po.plantName,
        po.originBuyerName,
        po.originAccountCode
      );
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [otgData.purchaseOrders, poGroup, q]);

  // Delivery Schedules filtered
  const filteredSchedules = useMemo(() => {
    return otgData.deliverySchedules.filter((ds) => {
      if (dsGroup !== 'All' && ds.status !== dsGroup) return false;
      return matchesQuery(
        ds.scheduleNo,
        ds.poNumber,
        ds.materialName,
        ds.plant,
        ds.originBuyerName,
        ds.originAccountCode
      );
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [otgData.deliverySchedules, dsGroup, q]);

  // ASN & Invoices buckets
  const asnBuckets = useMemo(() => {
    const draft = otgData.asns.filter(
      (a) => (!a.invoiceNo || a.invoiceNo === '-') && a.status !== 'GRN created'
    );
    const dispatched = otgData.asns.filter(
      (a) => a.status === 'Pending for RR' || a.status === 'Pending for GRN'
    );
    const inTransit = otgData.asns.filter((a) => a.status === 'In transit');
    const completed = otgData.asns.filter((a) => a.status === 'GRN created');
    return {
      draft,
      pending: otgData.pendingAsnItems,
      dispatched,
      inTransit,
      completed,
    };
  }, [otgData.asns, otgData.pendingAsnItems]);

  const filteredPendingAsn = useMemo(
    () =>
      asnBuckets.pending.filter((item) =>
        matchesQuery(
          item.poNumber,
          item.materialName,
          item.materialCode,
          item.plant,
          item.originBuyerName,
          item.originAccountCode
        )
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [asnBuckets.pending, q]
  );

  const filterAsnList = (list: AsnRecord[]) =>
    list.filter((a) =>
      matchesQuery(
        a.asnNumber,
        a.poNumber,
        a.invoiceNo,
        a.transporter,
        a.originBuyerName,
        a.originAccountCode
      )
    );

  // Quality inspections filtered
  const filteredInspections = useMemo(() => {
    return otgData.inspections.filter((ins) => {
      if (ins.type !== qualityType) return false;
      return matchesQuery(
        ins.inspectionNo,
        ins.poNumber,
        ins.asnNumber,
        ins.plant,
        ins.originBuyerName,
        ins.originAccountCode
      );
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [otgData.inspections, qualityType, q]);

  const resolveAccountId = (preferred?: string, poNumber?: string): string => {
    if (preferred) return preferred;
    if (poNumber) {
      const poMatch = otgData.purchaseOrders.find((p) => p.poNumber === poNumber);
      if (poMatch?.originAccountId) return poMatch.originAccountId;
    }
    if (otgFilter !== 'all') return otgFilter;
    return getAuthorizedAccounts('orderToGrn')[0]?.id ?? accounts[0]?.id ?? '';
  };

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
      target === 'Accepted'
        ? `Accepted ${po.poNumber} for delivery schedule`
        : ''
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

  const overviewMetrics = [
    {
      label: 'Pending POs',
      value: otgData.metrics.poStages.pending,
      tone: 'text-amber-700 dark:text-amber-400',
      tab: 'po' as V4OtgWorkflowTab,
      group: 'Pending',
      enabled: subPerms.po,
    },
    {
      label: 'Accepted POs',
      value: otgData.metrics.poStages.accepted,
      tone: 'text-emerald-700 dark:text-emerald-400',
      tab: 'po' as V4OtgWorkflowTab,
      group: 'Accepted',
      enabled: subPerms.po,
    },
    {
      label: 'Rejected POs',
      value: otgData.metrics.poStages.rejected,
      tone: 'text-rose-700 dark:text-rose-400',
      tab: 'po' as V4OtgWorkflowTab,
      group: 'Rejected',
      enabled: subPerms.po,
    },
    {
      label: 'Upcoming Deliveries',
      value: otgData.metrics.dsStages.future + otgData.metrics.dsStages.today,
      tone: 'text-[#1F3965] dark:text-blue-400',
      tab: 'ds' as V4OtgWorkflowTab,
      group: 'Future',
      enabled: subPerms.ds,
    },
    {
      label: 'Overdue Deliveries',
      value: otgData.metrics.dsStages.overdue,
      tone: 'text-rose-700 dark:text-rose-400',
      tab: 'ds' as V4OtgWorkflowTab,
      group: 'Overdue',
      enabled: subPerms.ds,
    },
    {
      label: 'Pending ASN',
      value: otgData.metrics.pendingAsn,
      tone: 'text-blue-700 dark:text-blue-400',
      tab: 'asn' as V4OtgWorkflowTab,
      group: 'Pending',
      enabled: subPerms.asn,
    },
    {
      label: 'GRN Completed',
      value: otgData.metrics.grnStages?.grnCreated ?? otgData.metrics.asnStages.grnCreated,
      tone: 'text-emerald-700 dark:text-emerald-400',
      tab: 'asn' as V4OtgWorkflowTab,
      group: 'GRN Completed',
      enabled: subPerms.asn,
    },
    {
      label: 'Pending Inspections',
      value:
        otgData.metrics.pendingExternal +
        otgData.metrics.pendingInternalInspection,
      tone: 'text-slate-900 dark:text-slate-100',
      tab: 'quality' as V4OtgWorkflowTab,
      group: 'External',
      enabled: anyQualityAllowed,
    },
  ].filter((m) => m.enabled);

  const poAvailability = getModuleAvailability(
    'orderToGrn',
    otgFilter,
    filteredPos.length,
    'po'
  );
  const dsAvailability = getModuleAvailability(
    'orderToGrn',
    otgFilter,
    filteredSchedules.length,
    'ds'
  );
  const asnAvailability = getModuleAvailability(
    'orderToGrn',
    otgFilter,
    filteredPendingAsn.length + otgData.asns.length,
    'asn'
  );
  const qualitySubKey =
    qualityType === 'External'
      ? 'externalInspection'
      : qualityType === 'Pending Internal'
        ? 'internalQA'
        : 'jointQA';
  const qualityAvailability = getModuleAvailability(
    'orderToGrn',
    otgFilter,
    filteredInspections.length,
    qualitySubKey
  );

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[#f8fafc] dark:bg-slate-950">
      {/* OTG Unified Header: Title, All Accounts Filter, Search, Filter Controls */}
      <header className="shrink-0 bg-white dark:bg-slate-900 border-b border-[#e5e9f2] dark:border-slate-800 px-3.5 pt-[max(0.75rem,env(safe-area-inset-top))] pb-2.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 className="text-[16px] font-bold text-slate-900 dark:text-slate-100 leading-tight">
              Order to GRN
            </h1>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Unified fulfillment, dispatch & quality workspace
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowFiltersPanel((v) => !v)}
              aria-label="Toggle OTG filters"
              className={`w-10 h-10 rounded-lg border flex items-center justify-center transition-colors vendx-press ${
                showFiltersPanel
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

        {/* Account Filter + Search Row */}
        <div className="space-y-2">
          <AccountFilter
            value={otgFilter}
            onChange={(next) => setModuleFilter('otg', next)}
            moduleScope="orderToGrn"
            compact
            fullWidth
          />
          {activeTab !== 'overview' && (
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search PO, ASN, schedule, material, buyer, plant..."
                className="w-full h-10 pl-9 pr-8 rounded-xl border border-[#e5e9f2] dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[12px] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#1F3965] dark:focus:border-blue-500"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Clear OTG search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Workflow Navigation Tabs directly inside OTG Workspace */}
        {!isOtgBlocked && (
          <nav
            aria-label="OTG Workflows"
            className="flex gap-1.5 overflow-x-auto thin-scrollbar pt-0.5"
          >
            {workflowTabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onChangeTab(tab.id)}
                  className={`min-h-[38px] px-3 rounded-lg border text-[12px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-[#1F3965] text-white border-[#1F3965] dark:bg-blue-600 dark:border-blue-500'
                      : 'bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-[#e5e9f2] dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>
        )}
      </header>

      {/* Main Unified OTG Content */}
      <div className="flex-1 overflow-y-auto thin-scrollbar px-3.5 py-3.5 space-y-3 pb-8">
        {isOtgBlocked ? (
          <PermissionAwareModule
            availability={otgAvailability}
            showResetToAll={otgFilter !== 'all'}
            onResetFilter={() => setModuleFilter('otg', 'all')}
          >
            {null}
          </PermissionAwareModule>
        ) : (
          <>
            {activeTab === 'overview' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between px-0.5">
                  <h2 className="text-[13px] font-bold text-slate-900 dark:text-slate-100">
                    Fulfillment Overview
                  </h2>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Tap any stage to act
                  </span>
                </div>

                {overviewMetrics.length === 0 ? (
                  <PermissionAwareModule
                    availability={{
                      state: 'no_permission',
                      title: 'No OTG Workflows Authorized',
                      message:
                        'The selected account does not have PO, Delivery Schedule, ASN, or Quality permissions enabled.',
                      authorizedAccountsCount: 0,
                    }}
                    showResetToAll={otgFilter !== 'all'}
                    onResetFilter={() => setModuleFilter('otg', 'all')}
                  >
                    {null}
                  </PermissionAwareModule>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5">
                    {overviewMetrics.map((m) => (
                      <button
                        key={m.label}
                        type="button"
                        onClick={() => {
                          if (m.tab === 'po') setPoGroup(m.group as PoGroupFilter);
                          if (m.tab === 'ds') setDsGroup(m.group as DsGroupFilter);
                          if (m.tab === 'asn') setAsnGroup(m.group as AsnGroupFilter);
                          if (m.tab === 'quality') setQualityType(m.group as QualitySubFilter);
                          onChangeTab(m.tab);
                        }}
                        className="bg-white dark:bg-slate-900 border border-[#e5e9f2] dark:border-slate-800 rounded-xl p-3 text-left hover:border-slate-300 dark:hover:border-slate-700 transition-colors vendx-press"
                      >
                        <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          {m.label}
                        </div>
                        <div className={`text-[22px] font-bold tabular-nums mt-1 leading-none ${m.tone}`}>
                          {m.value}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'po' && (
              <div className="space-y-3">
                {(showFiltersPanel || true) && (
                  <div className="flex gap-1.5 overflow-x-auto thin-scrollbar">
                    {(
                      [
                        {
                          id: 'Pending' as const,
                          count: otgData.purchaseOrders.filter((p) => p.status === 'Pending').length,
                        },
                        {
                          id: 'Accepted' as const,
                          count: otgData.purchaseOrders.filter((p) => p.status === 'Accepted').length,
                        },
                        {
                          id: 'Rejected' as const,
                          count: otgData.purchaseOrders.filter((p) => p.status === 'Rejected').length,
                        },
                        { id: 'All' as const, count: otgData.purchaseOrders.length },
                      ]
                    ).map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => setPoGroup(g.id)}
                        className={`min-h-[36px] px-3 rounded-lg border text-[12px] font-semibold whitespace-nowrap shrink-0 tabular-nums transition-colors ${
                          poGroup === g.id
                            ? 'bg-[#1F3965] text-white border-[#1F3965] dark:bg-blue-600 dark:border-blue-500'
                            : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-[#e5e9f2] dark:border-slate-800'
                        }`}
                      >
                        {g.id} ({g.count})
                      </button>
                    ))}
                  </div>
                )}

                <PermissionAwareModule
                  availability={poAvailability}
                  showResetToAll={otgFilter !== 'all'}
                  onResetFilter={() => setModuleFilter('otg', 'all')}
                >
                  <div className="space-y-2.5">
                    {filteredPos.map((po) => {
                      const statusTone =
                        po.status === 'Accepted'
                          ? 'success'
                          : po.status === 'Rejected'
                            ? 'danger'
                            : 'warning';
                      return (
                        <TransactionCard
                          key={po.id}
                          title={po.itemSummary}
                          subtitle={`${po.lineCount} line items · ${po.totalValue} · ${po.incoterms}`}
                          referenceNo={po.poNumber}
                          statusText={po.status}
                          statusTone={statusTone}
                          deadlineText={`Due ${po.deliveryDueDate}`}
                          buyerName={po.originBuyerName}
                          accountName={getAccountName(po.originAccountId)}
                          accountCode={po.originAccountCode}
                          plantLocation={po.plantName}
                          onClick={() => onOpenPoDetail(po)}
                          secondaryActionLabel={po.status === 'Pending' ? 'Reject' : undefined}
                          onSecondaryAction={
                            po.status === 'Pending'
                              ? () => openPoConfirmSheet(po, 'Rejected')
                              : undefined
                          }
                          primaryActionLabel={po.status === 'Pending' ? 'Accept PO' : 'Review PO'}
                          onPrimaryAction={() =>
                            po.status === 'Pending'
                              ? openPoConfirmSheet(po, 'Accepted')
                              : onOpenPoDetail(po)
                          }
                        />
                      );
                    })}
                  </div>
                </PermissionAwareModule>
              </div>
            )}

            {activeTab === 'ds' && (
              <div className="space-y-3">
                <div className="flex gap-1.5 overflow-x-auto thin-scrollbar">
                  {(
                    [
                      {
                        id: 'Overdue' as const,
                        label: 'Overdue',
                        count: otgData.deliverySchedules.filter((d) => d.status === 'Overdue').length,
                      },
                      {
                        id: 'Today' as const,
                        label: 'Due',
                        count: otgData.deliverySchedules.filter((d) => d.status === 'Today').length,
                      },
                      {
                        id: 'Future' as const,
                        label: 'Upcoming',
                        count: otgData.deliverySchedules.filter((d) => d.status === 'Future').length,
                      },
                      {
                        id: 'All' as const,
                        label: 'All',
                        count: otgData.deliverySchedules.length,
                      },
                    ]
                  ).map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setDsGroup(g.id)}
                      className={`min-h-[36px] px-3 rounded-lg border text-[12px] font-semibold whitespace-nowrap shrink-0 tabular-nums transition-colors ${
                        dsGroup === g.id
                          ? 'bg-[#1F3965] text-white border-[#1F3965] dark:bg-blue-600 dark:border-blue-500'
                          : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-[#e5e9f2] dark:border-slate-800'
                      }`}
                    >
                      {g.label} ({g.count})
                    </button>
                  ))}
                </div>

                <PermissionAwareModule
                  availability={dsAvailability}
                  showResetToAll={otgFilter !== 'all'}
                  onResetFilter={() => setModuleFilter('otg', 'all')}
                >
                  <div className="space-y-2.5">
                    {filteredSchedules.map((ds) => {
                      const accPerm = ds.originAccountId
                        ? permissionsByAccountId[ds.originAccountId]
                        : undefined;
                      const canDispatchAsn = (accPerm?.asn ?? subPerms.asn) && ds.pendingQty > 0;
                      const statusLabel =
                        ds.status === 'Today'
                          ? 'Due'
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
                        <TransactionCard
                          key={ds.id}
                          title={ds.materialName}
                          subtitle={`PO ${ds.poNumber} · Pending ${ds.pendingQty} of ${ds.scheduledQty} ${ds.uom}`}
                          referenceNo={ds.scheduleNo}
                          statusText={statusLabel}
                          statusTone={statusTone}
                          deadlineText={`Due ${ds.dueDate}`}
                          buyerName={ds.originBuyerName}
                          accountName={getAccountName(ds.originAccountId)}
                          accountCode={ds.originAccountCode}
                          plantLocation={ds.plant}
                          primaryActionLabel={canDispatchAsn ? 'Create ASN' : undefined}
                          onPrimaryAction={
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
                  </div>
                </PermissionAwareModule>
              </div>
            )}

            {activeTab === 'asn' && (
              <div className="space-y-3">
                <div className="flex gap-1.5 overflow-x-auto thin-scrollbar">
                  {(
                    [
                      { id: 'Pending' as const, count: asnBuckets.pending.length },
                      { id: 'Draft' as const, count: asnBuckets.draft.length },
                      { id: 'Dispatched' as const, count: asnBuckets.dispatched.length },
                      { id: 'In Transit' as const, count: asnBuckets.inTransit.length },
                      { id: 'GRN Completed' as const, count: asnBuckets.completed.length },
                      {
                        id: 'All' as const,
                        count: asnBuckets.pending.length + otgData.asns.length,
                      },
                    ]
                  ).map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setAsnGroup(g.id)}
                      className={`min-h-[36px] px-3 rounded-lg border text-[12px] font-semibold whitespace-nowrap shrink-0 tabular-nums transition-colors ${
                        asnGroup === g.id
                          ? 'bg-[#1F3965] text-white border-[#1F3965] dark:bg-blue-600 dark:border-blue-500'
                          : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-[#e5e9f2] dark:border-slate-800'
                      }`}
                    >
                      {g.id} ({g.count})
                    </button>
                  ))}
                </div>

                <PermissionAwareModule
                  availability={asnAvailability}
                  showResetToAll={otgFilter !== 'all'}
                  onResetFilter={() => setModuleFilter('otg', 'all')}
                >
                  <div className="space-y-2.5">
                    {(asnGroup === 'Pending' || asnGroup === 'All') &&
                      filteredPendingAsn.map((item) => {
                        const acc = accounts.find((a) => a.id === item.originAccountId);
                        const invEnabled = (acc?.otgFlags?.invoiceRegister ?? 'Y') === 'Y';
                        return (
                          <TransactionCard
                            key={item.id}
                            title={item.materialName}
                            subtitle={`Pending ${item.pendingQty} of ${item.poQty} ${item.uom} · Code ${item.materialCode}`}
                            referenceNo={item.poNumber}
                            statusText="Pending Dispatch"
                            statusTone="warning"
                            deadlineText={`PO ${item.poDate}`}
                            buyerName={item.originBuyerName}
                            accountName={getAccountName(item.originAccountId)}
                            accountCode={item.originAccountCode}
                            plantLocation={item.plant}
                            primaryActionLabel={invEnabled ? 'Upload Invoice & ASN' : 'Create ASN'}
                            onPrimaryAction={() => openAsnSheetForPendingItem(item)}
                          />
                        );
                      })}

                    {(() => {
                      const list =
                        asnGroup === 'Draft'
                          ? filterAsnList(asnBuckets.draft)
                          : asnGroup === 'Dispatched'
                            ? filterAsnList(asnBuckets.dispatched)
                            : asnGroup === 'In Transit'
                              ? filterAsnList(asnBuckets.inTransit)
                              : asnGroup === 'GRN Completed'
                                ? filterAsnList(asnBuckets.completed)
                                : asnGroup === 'All'
                                  ? filterAsnList(otgData.asns)
                                  : [];

                      if (
                        list.length === 0 &&
                        (asnGroup !== 'Pending' && asnGroup !== 'All')
                      ) {
                        return (
                          <div className="bg-white dark:bg-slate-900 border border-[#e5e9f2] dark:border-slate-800 rounded-xl p-5 text-center space-y-1">
                            <div className="text-[13px] font-bold text-slate-900 dark:text-slate-100">
                              No {asnGroup} records
                            </div>
                            <p className="text-[12px] text-slate-500 dark:text-slate-400">
                              Switch groups above to review other ASN & Invoice stages.
                            </p>
                          </div>
                        );
                      }

                      return list.map((asn) => {
                        const isDraft = !asn.invoiceNo || asn.invoiceNo === '-';
                        const statusTone =
                          asn.status === 'GRN created'
                            ? 'success'
                            : asn.status === 'In transit'
                              ? 'info'
                              : 'warning';
                        const targetAccountId = resolveAccountId(
                          asn.originAccountId,
                          asn.poNumber
                        );
                        return (
                          <TransactionCard
                            key={asn.id}
                            title={`PO ${asn.poNumber} · ${asn.qtyDispatched} ${asn.uom}`}
                            subtitle={
                              isDraft
                                ? `${asn.transporter} · Vehicle ${asn.vehicleNo} · Invoice pending`
                                : `Invoice ${asn.invoiceNo} · ${asn.transporter} (${asn.vehicleNo})`
                            }
                            referenceNo={asn.asnNumber}
                            statusText={isDraft ? 'Draft (No Invoice)' : asn.status}
                            statusTone={statusTone}
                            deadlineText={asn.dispatchDate}
                            buyerName={asn.originBuyerName}
                            accountName={getAccountName(asn.originAccountId)}
                            accountCode={asn.originAccountCode}
                            plantLocation={asn.originPlant}
                            secondaryActionLabel={
                              !isDraft && asn.status !== 'GRN created'
                                ? 'Remove Invoice'
                                : undefined
                            }
                            onSecondaryAction={
                              !isDraft && asn.status !== 'GRN created'
                                ? () => void removeAsnInvoice(targetAccountId, asn.id)
                                : undefined
                            }
                          />
                        );
                      });
                    })()}
                  </div>
                </PermissionAwareModule>
              </div>
            )}

            {activeTab === 'quality' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex gap-1.5 overflow-x-auto thin-scrollbar">
                    {(
                      [
                        {
                          id: 'External' as const,
                          label: 'External Inspection',
                          enabled: subPerms.externalInspection,
                        },
                        {
                          id: 'Pending Internal' as const,
                          label: 'Internal QA',
                          enabled: subPerms.internalQA,
                        },
                        {
                          id: 'Internal & Joint' as const,
                          label: 'Joint QA',
                          enabled: subPerms.jointQA,
                        },
                      ]
                    )
                      .filter((t) => t.enabled)
                      .map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setQualityType(t.id)}
                          className={`min-h-[36px] px-3 rounded-lg border text-[12px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
                            qualityType === t.id
                              ? 'bg-[#1F3965] text-white border-[#1F3965] dark:bg-blue-600 dark:border-blue-500'
                              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-[#e5e9f2] dark:border-slate-800'
                          }`}
                        >
                          {t.label}
                        </button>
                      ))}
                  </div>

                  {qualityAvailability.state !== 'no_permission' &&
                    qualityAvailability.state !== 'not_enabled' &&
                    qualityAvailability.state !== 'account_inactive' && (
                      <button
                        type="button"
                        onClick={() => setRaiseInspOpen(true)}
                        className="min-h-[36px] px-3 rounded-lg bg-[#1F3965] hover:bg-[#172c50] dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-[12px] font-semibold inline-flex items-center gap-1 shrink-0 whitespace-nowrap vendx-press"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Raise QA
                      </button>
                    )}
                </div>

                <PermissionAwareModule
                  availability={qualityAvailability}
                  showResetToAll={otgFilter !== 'all'}
                  onResetFilter={() => setModuleFilter('otg', 'all')}
                >
                  <div className="space-y-2.5">
                    {filteredInspections.map((ins) => (
                      <TransactionCard
                        key={ins.id}
                        title={`${ins.type} · PO ${ins.poNumber}`}
                        subtitle={`${ins.inspector}${ins.remarks ? ` · ${ins.remarks}` : ''}`}
                        referenceNo={ins.inspectionNo}
                        statusText={ins.status}
                        statusTone={
                          ins.status === 'Cleared'
                            ? 'success'
                            : ins.status === 'Hold'
                              ? 'danger'
                              : 'info'
                        }
                        deadlineText={ins.scheduledDate}
                        buyerName={ins.originBuyerName}
                        accountName={getAccountName(ins.originAccountId)}
                        accountCode={ins.originAccountCode}
                        plantLocation={ins.plant}
                      />
                    ))}
                  </div>
                </PermissionAwareModule>
              </div>
            )}
          </>
        )}
      </div>

      {/* Inline PO Accept / Reject Confirmation Sheet */}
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
            <div className="px-4 pt-3 pb-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                {poConfirm.target === 'Accepted' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                ) : (
                  <XCircle className="w-4 h-4 text-rose-600" />
                )}
                <div>
                  <h3 className="text-[14px] font-bold text-slate-900 dark:text-slate-100">
                    {poConfirm.target === 'Accepted' ? 'Accept' : 'Reject'} {poConfirm.po.poNumber}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {poConfirm.po.originBuyerName} · {poConfirm.po.originAccountCode}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPoConfirm(null)}
                aria-label="Close PO confirmation"
                className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-3 overflow-y-auto thin-scrollbar">
              {poConfirm.target === 'Accepted' && (
                <label className="block space-y-1">
                  <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    Vendor Sales Order Ref (Optional)
                  </span>
                  <input
                    type="text"
                    value={poSalesOrder}
                    onChange={(e) => setPoSalesOrder(e.target.value)}
                    placeholder="e.g. SO-2026-4410"
                    className="w-full h-11 px-3 rounded-xl border border-[#e5e9f2] dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[13px] text-slate-900 dark:text-slate-100"
                  />
                </label>
              )}

              <label className="block space-y-1">
                <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  {poConfirm.target === 'Rejected' ? 'Rejection Reason *' : 'Acknowledgement Remarks'}
                </span>
                <textarea
                  rows={3}
                  value={poRemarks}
                  onChange={(e) => setPoRemarks(e.target.value)}
                  placeholder="Enter delivery commitment or reason..."
                  className="w-full p-3 rounded-xl border border-[#e5e9f2] dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[13px] text-slate-900 dark:text-slate-100"
                />
              </label>

              {poActionError && (
                <div className="text-[12px] font-semibold text-rose-600 dark:text-rose-400">
                  {poActionError}
                </div>
              )}
            </div>

            <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setPoConfirm(null)}
                className="min-h-[44px] rounded-xl border border-[#e5e9f2] dark:border-slate-700 text-[13px] font-semibold text-slate-700 dark:text-slate-200"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmPoAction()}
                className={`min-h-[44px] rounded-xl text-[13px] font-semibold text-white ${
                  poConfirm.target === 'Accepted'
                    ? 'bg-[#1F3965] hover:bg-[#172c50] dark:bg-blue-600 dark:hover:bg-blue-500'
                    : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                Confirm {poConfirm.target}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create ASN / Upload Invoice Sheet */}
      {asnDraft && (
        <CreateAsnSheet
          initial={asnDraft.initial}
          invoiceRegisterEnabled={asnDraft.invoiceEnabled}
          onClose={() => setAsnDraft(null)}
          onSubmit={(input) => createAsn(asnDraft.accountId, input)}
        />
      )}

      {/* Raise Inspection Sheet */}
      {raiseInspOpen && (
        <RaiseInspectionSheet
          defaultType={qualityType}
          onClose={() => setRaiseInspOpen(false)}
          onSubmit={(input) => {
            const targetAccId =
              otgFilter !== 'all'
                ? otgFilter
                : getAuthorizedAccounts('orderToGrn', qualitySubKey)[0]?.id ?? accounts[0]?.id ?? '';
            return raiseInspection(targetAccId, input);
          }}
        />
      )}
    </div>
  );
};
