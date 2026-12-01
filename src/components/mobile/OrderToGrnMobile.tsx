import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarClock,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ClipboardCheck,
  FileText,
  FileUp,
  LayoutGrid,
  MailOpen,
  MessageSquare,
  PackageCheck,
  Plus,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  Truck,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import { HorizontalStrip } from './HorizontalStrip';
import {
  CreateAsnSheet,
  PoInspectionModal,
  RaiseInspectionSheet,
  SendMessageSheet,
} from './OtgActionSheets';
import {
  AsnRecord,
  DatasetMode,
  DeliveryScheduleRecord,
  InspectionRecord,
  MobileScreenId,
  OtgCreateAsnInput,
  OtgDashboardMetrics,
  OtgModuleFlags,
  OtgPendingAsnItem,
  OtgPoInspectionDetail,
  OtgRaiseInspectionInput,
  OtgSendMessageInput,
  PoStatus,
  PurchaseOrderRecord,
  VendorMessage,
} from '../../types/vendx';

interface OrderToGrnMobileProps {
  activeScreen: MobileScreenId;
  datasetMode: DatasetMode;
  moduleFlags: OtgModuleFlags;
  metrics: OtgDashboardMetrics;
  purchaseOrders: PurchaseOrderRecord[];
  pendingAsnItems: OtgPendingAsnItem[];
  selectedPo: PurchaseOrderRecord | null;
  deliverySchedules: DeliveryScheduleRecord[];
  asns: AsnRecord[];
  inspections: InspectionRecord[];
  messages: VendorMessage[];
  isSyncingOtg?: boolean;
  onSyncOtg?: () => void;
  onNavigate: (screen: MobileScreenId) => void;
  onSelectPo: (po: PurchaseOrderRecord | null) => void;
  onAcknowledgePo: (
    poId: string,
    status: PoStatus,
    body: string,
    sale?: string
  ) => Promise<void> | void;
  onCreateAsn: (input: OtgCreateAsnInput) => Promise<void> | void;
  onDeleteAsnInvoice?: (asnId: string) => Promise<void> | void;
  onRaiseInspection: (input: OtgRaiseInspectionInput) => Promise<void> | void;
  onSendMessage: (input: OtgSendMessageInput) => Promise<void> | void;
  onFetchPoInspectionDetails?: (po: PurchaseOrderRecord) => Promise<OtgPoInspectionDetail[]>;
  onNotify: (msg: string) => void;
}

function DonutChart({
  total,
  segments,
}: {
  total: number;
  segments: Array<{ label: string; value: number; color: string }>;
}) {
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const safeTotal = total > 0 ? total : 1;

  let cumulative = 0;
  return (
    <svg viewBox="0 0 100 100" className="w-24 h-24 shrink-0" aria-label={`Total ${total}`}>
      <circle
        cx="50"
        cy="50"
        r={radius}
        fill="none"
        stroke="currentColor"
        className="text-slate-100 dark:text-slate-800"
        strokeWidth="12"
      />
      {segments.map((seg) => {
        if (seg.value <= 0) return null;
        const fraction = seg.value / safeTotal;
        const dashArray = `${fraction * circumference} ${circumference}`;
        const dashOffset = -cumulative * circumference;
        cumulative += fraction;
        return (
          <circle
            key={seg.label}
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke={seg.color}
            strokeWidth="12"
            strokeDasharray={dashArray}
            strokeDashoffset={dashOffset}
            transform="rotate(-90 50 50)"
          />
        );
      })}
      <text
        x="50"
        y="48"
        textAnchor="middle"
        className="fill-slate-900 dark:fill-slate-100 text-[16px] font-bold tabular-nums"
      >
        {total}
      </text>
      <text
        x="50"
        y="61"
        textAnchor="middle"
        className="fill-slate-500 dark:fill-slate-400 text-[9px] font-medium"
      >
        Total
      </text>
    </svg>
  );
}

function OtgSkeletonCards() {
  return (
    <div className="flex-1 overflow-y-auto px-4 pt-3.5 pb-28 space-y-3" aria-busy="true">
      {[0, 1, 2].map((idx) => (
        <div
          key={idx}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-2.5"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="h-4 w-32 rounded-lg skeleton-shimmer" />
            <div className="h-3.5 w-16 rounded-lg skeleton-shimmer" />
          </div>
          <div className="h-3.5 w-3/4 rounded-lg skeleton-shimmer" />
          <div className="h-3 w-1/2 rounded-lg skeleton-shimmer" />
        </div>
      ))}
    </div>
  );
}

export const OrderToGrnMobile: React.FC<OrderToGrnMobileProps> = ({
  activeScreen,
  datasetMode,
  moduleFlags,
  metrics,
  purchaseOrders,
  pendingAsnItems,
  selectedPo,
  deliverySchedules,
  asns,
  inspections,
  messages,
  isSyncingOtg = false,
  onSyncOtg,
  onNavigate,
  onSelectPo,
  onAcknowledgePo,
  onCreateAsn,
  onDeleteAsnInvoice,
  onRaiseInspection,
  onSendMessage,
  onFetchPoInspectionDetails,
  onNotify,
}) => {
  const [poStageFilter, setPoStageFilter] = useState<'All' | PoStatus>('All');
  const [dsFilter, setDsFilter] = useState<'All' | 'Overdue' | 'Today' | 'Future'>('Overdue');
  const [asnFilter, setAsnFilter] = useState<string>('All');
  const [listSearch, setListSearch] = useState<string>('');

  const [confirmAction, setConfirmAction] = useState<null | {
    po: PurchaseOrderRecord;
    target: 'Accepted' | 'Rejected';
  }>(null);
  const [poActionBody, setPoActionBody] = useState('');
  const [poSalesOrder, setPoSalesOrder] = useState('');
  const [poActionError, setPoActionError] = useState<string | null>(null);

  const [asnDraft, setAsnDraft] = useState<(Partial<OtgCreateAsnInput> & { maxQty?: number }) | null>(null);
  const [raiseInspOpen, setRaiseInspOpen] = useState(false);
  const [composeMsgDraft, setComposeMsgDraft] = useState<{ poNumber?: string; subject?: string } | null>(null);
  const [poInspModal, setPoInspModal] = useState<{
    poNumber: string;
    details: OtgPoInspectionDetail[];
  } | null>(null);

  const [uploadedFiles, setUploadedFiles] = useState<string[]>([
    'Test_Certificate_Batch_441.pdf',
    'Packing_List_INV_1104.pdf',
  ]);

  const [bentoOpen, setBentoOpen] = useState(false);
  const [expandedCardIds, setExpandedCardIds] = useState<Record<string, boolean>>({});
  const toggleCard = (id: string) =>
    setExpandedCardIds((prev) => ({ ...prev, [id]: !prev[id] }));

  const effectiveOtgScreen: MobileScreenId =
    activeScreen === 'otg-po-detail' ? 'otg-purchase-orders' : activeScreen;

  const unreadMsgCount = messages.filter((m) => m.unread).length;
  const pendingAsnTitle =
    moduleFlags.invoiceRegister === 'Y' ? 'Pending ASN & Invoices' : 'Pending ASN';

  const otgSubMenus = useMemo(() => {
    const base: Array<{
      id: MobileScreenId;
      shortLabel: string;
      label: string;
      count?: number;
      badgeTone?: 'amber' | 'red' | 'blue' | 'neutral';
      subtitle: string;
      icon: React.ReactNode;
      enabled: boolean;
    }> = [
      {
        id: 'otg-dashboard',
        shortLabel: 'Overview',
        label: 'OTG Dashboard',
        subtitle: 'KPI summary',
        icon: <PackageCheck className="w-4 h-4" strokeWidth={1.9} />,
        enabled: true,
      },
      {
        id: 'otg-purchase-orders',
        shortLabel: 'Orders',
        label: 'Purchase Orders',
        count: metrics.poStages.total,
        badgeTone: 'amber',
        subtitle: `${metrics.poStages.pending} pending`,
        icon: <FileText className="w-4 h-4" strokeWidth={1.9} />,
        enabled: true,
      },
      {
        id: 'otg-pending-asn',
        shortLabel: moduleFlags.invoiceRegister === 'Y' ? 'Pend. ASN/Inv' : 'Pend. ASN',
        label: pendingAsnTitle,
        count: metrics.pendingAsn,
        badgeTone: 'amber',
        subtitle: `${pendingAsnItems.length} lines`,
        icon: <FileUp className="w-4 h-4" strokeWidth={1.9} />,
        enabled: true,
      },
      {
        id: 'otg-delivery-schedules',
        shortLabel: 'Schedules',
        label: 'Delivery Schedules',
        count: metrics.dsStages.overdue,
        badgeTone: 'red',
        subtitle: `${metrics.dsStages.overdue} overdue`,
        icon: <CalendarClock className="w-4 h-4" strokeWidth={1.9} />,
        enabled: true,
      },
      {
        id: 'otg-asn',
        shortLabel: 'ASN',
        label: 'ASN Management',
        count: metrics.asnStages.total,
        badgeTone: 'blue',
        subtitle: `${asns.length} active`,
        icon: <Truck className="w-4 h-4" strokeWidth={1.9} />,
        enabled: true,
      },
      {
        id: 'otg-external-inspection',
        shortLabel: 'Ext. QA',
        label: 'External Inspection',
        count: metrics.pendingExternal,
        badgeTone: 'neutral',
        subtitle: 'External QA',
        icon: <ClipboardCheck className="w-4 h-4" strokeWidth={1.9} />,
        enabled: moduleFlags.otgInspection === 'Y',
      },
      {
        id: 'otg-pending-internal-inspection',
        shortLabel: 'Int. QA',
        label: 'Pending Internal QA',
        count: metrics.pendingInternalInspection,
        badgeTone: 'neutral',
        subtitle: 'Internal QA',
        icon: <ClipboardCheck className="w-4 h-4" strokeWidth={1.9} />,
        enabled: moduleFlags.otgInspection === 'Y',
      },
      {
        id: 'otg-internal-joint-inspection',
        shortLabel: 'Joint QA',
        label: 'Internal & Joint QA',
        count: inspections.filter((i) => i.type === 'Internal & Joint').length,
        badgeTone: 'neutral',
        subtitle: 'Joint QA log',
        icon: <ShieldCheck className="w-4 h-4" strokeWidth={1.9} />,
        enabled: moduleFlags.otgInspection === 'Y',
      },
      {
        id: 'otg-messages',
        shortLabel: 'Messages',
        label: 'Buyer Messages',
        count: unreadMsgCount > 0 ? unreadMsgCount : messages.length,
        badgeTone: unreadMsgCount > 0 ? 'blue' : 'neutral',
        subtitle: `${unreadMsgCount} unread`,
        icon: <MessageSquare className="w-4 h-4" strokeWidth={1.9} />,
        enabled: true,
      },
      {
        id: 'otg-upload',
        shortLabel: 'Upload',
        label: 'Upload Documents',
        count: uploadedFiles.length,
        badgeTone: 'neutral',
        subtitle: 'Docs & MTC',
        icon: <Upload className="w-4 h-4" strokeWidth={1.9} />,
        enabled: true,
      },
    ];
    return base.filter((m) => m.enabled);
  }, [
    asns.length,
    inspections,
    messages.length,
    metrics.asnStages.total,
    metrics.dsStages.overdue,
    metrics.pendingAsn,
    metrics.pendingExternal,
    metrics.pendingInternalInspection,
    metrics.poStages.pending,
    metrics.poStages.total,
    moduleFlags.invoiceRegister,
    moduleFlags.otgInspection,
    pendingAsnItems.length,
    pendingAsnTitle,
    unreadMsgCount,
    uploadedFiles.length,
  ]);

  const currentIndex = Math.max(
    0,
    otgSubMenus.findIndex((m) => m.id === effectiveOtgScreen)
  );
  const currentMenu = otgSubMenus[currentIndex] ?? otgSubMenus[0];

  useEffect(() => {
    setBentoOpen(false);
    setExpandedCardIds({});
    setListSearch('');
  }, [activeScreen]);

  const jumpToOtgScreen = (target: MobileScreenId) => {
    setBentoOpen(false);
    onNavigate(target);
  };

  const stepOtgScreen = (delta: -1 | 1) => {
    const nextIdx = (currentIndex + delta + otgSubMenus.length) % otgSubMenus.length;
    jumpToOtgScreen(otgSubMenus[nextIdx].id);
  };

  const openPoConfirm = (po: PurchaseOrderRecord, target: 'Accepted' | 'Rejected') => {
    if (po.status !== 'Pending') {
      onNotify(`PO is already ${po.status}`);
      return;
    }
    setPoActionBody('');
    setPoSalesOrder('');
    setPoActionError(null);
    setConfirmAction({ po, target });
  };

  const handleOpenPoInspection = async (po: PurchaseOrderRecord) => {
    if (onFetchPoInspectionDetails) {
      const details = await onFetchPoInspectionDetails(po);
      setPoInspModal({ poNumber: po.poNumber, details });
      return;
    }
    const details: OtgPoInspectionDetail[] = (po.lineItems ?? [])
      .filter((li) => li.inspectionRequired || li.inspectionStatus)
      .map((li) => ({
        lineItemId: li.lineItemId,
        materialName: li.materialName,
        inspectionType: 'External / QA',
        agency: 'Godrej QA Desk',
        status: li.inspectionStatus ?? 'Scheduled',
        scheduledDate: po.deliveryDueDate,
        remarks: `Material ${li.materialCode} · ${li.qty} ${li.uom}`,
      }));
    setPoInspModal({ poNumber: po.poNumber, details });
  };

  const renderSearchBar = (placeholder: string) => (
    <div className="relative">
      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
      <input
        type="text"
        value={listSearch}
        onChange={(e) => setListSearch(e.target.value)}
        placeholder={placeholder}
        className="w-full h-10 pl-8 pr-8 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
      />
      {listSearch && (
        <button
          type="button"
          onClick={() => setListSearch('')}
          aria-label="Clear search"
          className="absolute right-1 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-slate-400"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );

  const renderSubScreenBody = () => {
    if (isSyncingOtg) {
      return <OtgSkeletonCards />;
    }

    // 1. PO Detail Screen
    if (activeScreen === 'otg-po-detail' && selectedPo) {
      return (
        <div className="flex-1 overflow-y-auto px-4 pt-4 pb-28 space-y-3.5 thin-scrollbar">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {selectedPo.plantName} ({selectedPo.plantCode})
                </div>
                <h2 className="text-lg font-bold tracking-tight tabular-nums mt-0.5">
                  {selectedPo.poNumber}
                </h2>
              </div>
              <span
                className={`text-xs font-semibold ${
                  selectedPo.status === 'Accepted'
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : selectedPo.status === 'Rejected'
                    ? 'text-red-700 dark:text-red-400'
                    : 'text-amber-700 dark:text-amber-400'
                }`}
              >
                {selectedPo.status}
              </span>
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-3 text-xs">
              <div>
                <div className="text-slate-500 dark:text-slate-400">Order Value</div>
                <div className="text-sm font-bold tabular-nums mt-0.5">{selectedPo.totalValue}</div>
              </div>
              <div>
                <div className="text-slate-500 dark:text-slate-400">Delivery Due</div>
                <div className="text-sm font-semibold tabular-nums mt-0.5">
                  {selectedPo.deliveryDueDate}
                </div>
              </div>
              <div>
                <div className="text-slate-500 dark:text-slate-400">PO Date</div>
                <div className="font-medium tabular-nums mt-0.5">{selectedPo.poDate}</div>
              </div>
              <div>
                <div className="text-slate-500 dark:text-slate-400">Incoterms</div>
                <div className="font-medium mt-0.5">{selectedPo.incoterms}</div>
              </div>
              {selectedPo.salesOrderNo && (
                <div className="col-span-2">
                  <div className="text-slate-500 dark:text-slate-400">Vendor Sales Order No.</div>
                  <div className="font-semibold tabular-nums mt-0.5">{selectedPo.salesOrderNo}</div>
                </div>
              )}
              {selectedPo.acceptanceRemarks && (
                <div className="col-span-2">
                  <div className="text-slate-500 dark:text-slate-400">Vendor Remarks</div>
                  <div className="font-medium mt-0.5">{selectedPo.acceptanceRemarks}</div>
                </div>
              )}
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                PO Line Items ({selectedPo.lineItems?.length ?? selectedPo.lineCount})
              </div>
              {moduleFlags.otgInspection === 'Y' && (
                <button
                  type="button"
                  onClick={() => handleOpenPoInspection(selectedPo)}
                  className="text-xs font-semibold text-blue-700 dark:text-blue-400"
                >
                  Inspection Details
                </button>
              )}
            </div>
            <div className="text-sm font-medium">{selectedPo.itemSummary}</div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Buyer Contact: {selectedPo.buyerContact}
              {selectedPo.vendorCode ? ` · Vendor ${selectedPo.vendorCode}` : ''}
            </div>

            {(selectedPo.lineItems ?? []).length > 0 && (
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                {selectedPo.lineItems!.map((li) => (
                  <div
                    key={li.lineItemId}
                    className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 space-y-1 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold truncate">
                        #{li.itemNo} · {li.materialName}
                      </span>
                      <span className="font-bold tabular-nums shrink-0">
                        {li.qty} {li.uom}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                      <span>
                        {li.materialCode} · Pending {li.pendingQty} {li.uom}
                      </span>
                      <span>{li.unitPrice}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {selectedPo.status === 'Pending' && (
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => openPoConfirm(selectedPo, 'Rejected')}
                className="min-h-[48px] rounded-xl border border-red-200 dark:border-red-900/60 bg-white dark:bg-slate-900 text-red-700 dark:text-red-400 text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <XCircle className="w-4 h-4" />
                Reject PO
              </button>
              <button
                type="button"
                onClick={() => openPoConfirm(selectedPo, 'Accepted')}
                className="min-h-[48px] rounded-xl bg-blue-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4" />
                Accept PO
              </button>
            </div>
          )}

          {selectedPo.status === 'Accepted' && (
            <button
              type="button"
              onClick={() => {
                const firstLi = selectedPo.lineItems?.[0];
                setAsnDraft({
                  poId: selectedPo.id,
                  poNumber: selectedPo.poNumber,
                  lineItemId: firstLi?.lineItemId ?? 'li-10',
                  materialCode: firstLi?.materialCode ?? 'MAT-001',
                  materialName: firstLi?.materialName ?? selectedPo.itemSummary,
                  dispatchQty: firstLi?.pendingQty || 100,
                  maxQty: firstLi?.pendingQty || undefined,
                  uom: firstLi?.uom ?? 'NOS',
                  companyId: selectedPo.companyId,
                  companyCode: selectedPo.companyCode,
                  purchaseOrgData: selectedPo.purchaseOrg,
                  purchaseGroupData: selectedPo.purchaseGroup,
                });
              }}
              className="w-full min-h-[48px] rounded-xl bg-blue-700 text-white text-xs font-semibold flex items-center justify-center gap-2"
            >
              <Truck className="w-4 h-4" />
              {moduleFlags.invoiceRegister === 'Y' ? 'Create Invoice + ASN' : 'Create ASN'}
            </button>
          )}

          {confirmAction && (
            <div className="absolute inset-0 z-50 bg-slate-950/55 flex items-center justify-center p-4">
              <div className="w-full max-w-[340px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3 shadow-xl">
                <h3 className="text-base font-bold">
                  {confirmAction.target === 'Accepted'
                    ? 'Accept Purchase Order'
                    : 'Reject Purchase Order'}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed tabular-nums">
                  {confirmAction.po.poNumber} · Provide justification (required, max 200 characters).
                </p>

                <label className="block space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    <span>Justification *</span>
                    <span className="tabular-nums text-slate-400">{poActionBody.length}/200</span>
                  </div>
                  <textarea
                    rows={3}
                    maxLength={200}
                    value={poActionBody}
                    onChange={(e) => setPoActionBody(e.target.value)}
                    placeholder={
                      confirmAction.target === 'Accepted'
                        ? 'Confirmed delivery timeline and price...'
                        : 'Reason for rejecting PO...'
                    }
                    className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
                  />
                </label>

                {confirmAction.target === 'Accepted' && (
                  <label className="block space-y-1">
                    <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                      Sales Order No. (Optional)
                    </span>
                    <input
                      type="text"
                      value={poSalesOrder}
                      onChange={(e) => setPoSalesOrder(e.target.value)}
                      placeholder="e.g., SO-2026-8901"
                      className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs tabular-nums"
                    />
                  </label>
                )}

                {poActionError && (
                  <div className="p-2 rounded-xl bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 text-xs">
                    {poActionError}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setConfirmAction(null)}
                    className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const trimmed = poActionBody.trim();
                      if (!trimmed) {
                        setPoActionError('Justification text is required.');
                        return;
                      }
                      await onAcknowledgePo(
                        confirmAction.po.id,
                        confirmAction.target,
                        trimmed,
                        poSalesOrder.trim() || undefined
                      );
                      setConfirmAction(null);
                    }}
                    className={`min-h-[44px] rounded-xl text-white text-xs font-semibold ${
                      confirmAction.target === 'Accepted' ? 'bg-blue-700' : 'bg-red-600'
                    }`}
                  >
                    Confirm
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      );
    }

    // 2. Purchase Orders List
    if (activeScreen === 'otg-purchase-orders') {
      const q = listSearch.trim().toLowerCase();
      const filteredPos = purchaseOrders
        .filter((p) => (poStageFilter === 'All' ? true : p.status === poStageFilter))
        .filter((p) =>
          !q
            ? true
            : p.poNumber.toLowerCase().includes(q) ||
              p.itemSummary.toLowerCase().includes(q) ||
              p.plantName.toLowerCase().includes(q)
        );
      return (
        <div className="flex-1 flex flex-col min-h-0">
          <div className="px-4 pt-3 pb-2 border-b border-slate-200 dark:border-slate-800 space-y-2">
            {renderSearchBar('Search PO number, plant, or material...')}
            <HorizontalStrip>
              {(['All', 'Pending', 'Accepted', 'Rejected', 'Cancelled'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setPoStageFilter(tab)}
                  className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    poStageFilter === tab
                      ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                      : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </HorizontalStrip>
          </div>

          <div className="flex-1 overflow-y-auto px-4 pt-3 pb-28 space-y-3 thin-scrollbar">
            {filteredPos.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 text-center text-xs text-slate-500">
                No Purchase Orders match the current filter.
              </div>
            ) : (
              filteredPos.map((po) => {
                const expanded = Boolean(expandedCardIds[po.id]);
                return (
                  <div
                    key={po.id}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => toggleCard(po.id)}
                      aria-expanded={expanded}
                      className="w-full text-left p-3.5 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold tabular-nums">{po.poNumber}</span>
                        <div className="flex items-center gap-2 shrink-0">
                          <span
                            className={`text-xs font-semibold ${
                              po.status === 'Accepted'
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : po.status === 'Rejected'
                                ? 'text-red-700 dark:text-red-400'
                                : 'text-amber-700 dark:text-amber-400'
                            }`}
                          >
                            {po.status}
                          </span>
                          {expanded ? (
                            <ChevronUp className="w-4 h-4 text-slate-400" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-slate-400" />
                          )}
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        <span>Due {po.deliveryDueDate}</span>
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                          {po.totalValue}
                        </span>
                      </div>
                    </button>

                    {expanded && (
                      <div className="px-3.5 pb-3.5 pt-2.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-2 text-xs">
                        <div className="text-slate-700 dark:text-slate-200 font-medium">
                          {po.itemSummary}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                          {po.plantName} ({po.plantCode}) · PO Date {po.poDate} · {po.incoterms}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectPo(po);
                            onNavigate('otg-po-detail');
                          }}
                          className="w-full min-h-[40px] rounded-xl bg-blue-700 text-white text-xs font-semibold"
                        >
                          Open PO Details
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      );
    }

    // 2B. Pending ASN / Invoices
    if (activeScreen === 'otg-pending-asn') {
      const q = listSearch.trim().toLowerCase();
      const filteredPending = pendingAsnItems.filter((item) =>
        !q
          ? true
          : item.poNumber.toLowerCase().includes(q) ||
            item.materialName.toLowerCase().includes(q) ||
            item.materialCode.toLowerCase().includes(q)
      );

      return (
        <div className="flex-1 flex flex-col min-h-0">
          <div className="px-4 pt-3 pb-2.5 border-b border-slate-200 dark:border-slate-800 space-y-1.5">
            {renderSearchBar('Search pending PO, material code, or plant...')}
            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 px-0.5 tabular-nums">
              <span>{pendingAsnTitle}</span>
              <span>{metrics.pendingAsn} total lines pending</span>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-4 pt-3 pb-28 space-y-3 thin-scrollbar">
            {filteredPending.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 text-center text-xs text-slate-500">
                No pending ASN lines match your search.
              </div>
            ) : (
              filteredPending.map((item) => {
                const expanded = Boolean(expandedCardIds[item.id]);
                return (
                  <div
                    key={item.id}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => toggleCard(item.id)}
                      aria-expanded={expanded}
                      className="w-full text-left p-3.5 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold tabular-nums">{item.poNumber}</span>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-xs font-semibold text-amber-700 dark:text-amber-400 tabular-nums">
                            {item.pendingQty} {item.uom} left
                          </span>
                          {expanded ? (
                            <ChevronUp className="w-4 h-4 text-slate-400" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-slate-400" />
                          )}
                        </div>
                      </div>
                      <div className="text-xs font-medium text-slate-700 dark:text-slate-200 truncate">
                        {item.materialName}
                      </div>
                    </button>

                    {expanded && (
                      <div className="px-3.5 pb-3.5 pt-2.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-2.5 text-xs">
                        <div className="grid grid-cols-3 gap-2 text-[11px] tabular-nums">
                          <div>
                            <div className="text-slate-400">PO Qty</div>
                            <div className="font-semibold">
                              {item.poQty} {item.uom}
                            </div>
                          </div>
                          <div>
                            <div className="text-slate-400">ASN Qty</div>
                            <div className="font-semibold">
                              {item.asnQty} {item.uom}
                            </div>
                          </div>
                          <div>
                            <div className="text-slate-400">Pending</div>
                            <div className="font-bold text-amber-700 dark:text-amber-400">
                              {item.pendingQty} {item.uom}
                            </div>
                          </div>
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                          {item.materialCode} · {item.plant} · PO {item.poDate}
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setAsnDraft({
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
                            })
                          }
                          className="w-full min-h-[42px] rounded-xl bg-blue-700 text-white text-xs font-semibold"
                        >
                          {moduleFlags.invoiceRegister === 'Y' ? 'Create Invoice + ASN' : 'Create ASN'}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      );
    }

    // 3. Delivery Schedules
    if (activeScreen === 'otg-delivery-schedules') {
      const q = listSearch.trim().toLowerCase();
      const filteredDs = deliverySchedules
        .filter((d) => (dsFilter === 'All' ? true : d.status === dsFilter))
        .filter((d) =>
          !q
            ? true
            : d.scheduleNo.toLowerCase().includes(q) ||
              d.poNumber.toLowerCase().includes(q) ||
              d.materialName.toLowerCase().includes(q)
        );
      return (
        <div className="flex-1 flex flex-col min-h-0">
          <div className="px-4 pt-3 pb-2.5 border-b border-slate-200 dark:border-slate-800 space-y-2">
            {renderSearchBar('Search schedule, PO, or material...')}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {(['Overdue', 'Today', 'Future', 'All'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setDsFilter(tab)}
                  className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold whitespace-nowrap ${
                    dsFilter === tab
                      ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                      : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>
          <div className="flex-1 overflow-y-auto px-4 pt-3 pb-28 space-y-3 thin-scrollbar">
            {filteredDs.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 text-center text-xs text-slate-500">
                No {dsFilter.toLowerCase()} delivery schedules found.
              </div>
            ) : (
              filteredDs.map((ds) => {
                const expanded = Boolean(expandedCardIds[ds.id]);
                return (
                  <div
                    key={ds.id}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => toggleCard(ds.id)}
                      aria-expanded={expanded}
                      className="w-full text-left p-3.5 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold tabular-nums">{ds.scheduleNo}</span>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-xs font-semibold text-red-600 dark:text-red-400">
                            {ds.status}
                          </span>
                          {expanded ? (
                            <ChevronUp className="w-4 h-4 text-slate-400" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-slate-400" />
                          )}
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-medium truncate">{ds.materialName}</span>
                        <span className="font-semibold tabular-nums shrink-0 text-slate-700 dark:text-slate-200">
                          {ds.pendingQty}/{ds.scheduledQty} {ds.uom}
                        </span>
                      </div>
                    </button>

                    {expanded && (
                      <div className="px-3.5 pb-3.5 pt-2.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-2.5">
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                          {ds.poNumber} · {ds.plant} · Due {ds.dueDate}
                        </div>

                        {(ds.schedules ?? []).length > 0 && (
                          <div className="space-y-1">
                            {ds.schedules!.map((line) => (
                              <div
                                key={line.id}
                                className="flex items-center justify-between text-[11px] px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 tabular-nums"
                              >
                                <span>{line.scheduleDate}</span>
                                <span>
                                  {line.dispatchedQty}/{line.qty} {ds.uom} · {line.status}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}

                        <button
                          type="button"
                          onClick={() =>
                            setAsnDraft({
                              poId: ds.poNumber,
                              poNumber: ds.poNumber,
                              lineItemId: ds.lineItemId ?? 'li-10',
                              materialCode: ds.materialCode,
                              materialName: ds.materialName,
                              dispatchQty: ds.pendingQty,
                              maxQty: ds.pendingQty,
                              uom: ds.uom,
                            })
                          }
                          className="w-full min-h-[40px] rounded-xl bg-blue-700 text-white text-xs font-semibold"
                        >
                          {moduleFlags.invoiceRegister === 'Y' ? 'Create Invoice + ASN' : 'Create ASN'}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      );
    }

    // 4. ASN Management
    if (activeScreen === 'otg-asn') {
      const q = listSearch.trim().toLowerCase();
      const stageTabs = [
        'All',
        'In transit',
        ...(moduleFlags.rr ? ['Pending for RR'] : []),
        ...(moduleFlags.grn ? ['Pending for GRN'] : []),
        'GRN created',
      ];
      const filteredAsn = asns
        .filter((a) => (asnFilter === 'All' ? true : a.status === asnFilter))
        .filter((a) =>
          !q
            ? true
            : a.asnNumber.toLowerCase().includes(q) ||
              a.poNumber.toLowerCase().includes(q) ||
              a.invoiceNo.toLowerCase().includes(q)
        );
      return (
        <div className="flex-1 flex flex-col min-h-0">
          <div className="px-4 pt-3 pb-2 border-b border-slate-200 dark:border-slate-800 space-y-2">
            <div className="flex items-center gap-2">
              <div className="flex-1">{renderSearchBar('Search ASN, PO, or invoice...')}</div>
              <button
                type="button"
                onClick={() => setAsnDraft({})}
                className="min-h-[40px] px-3 rounded-xl bg-blue-700 text-white text-xs font-semibold flex items-center gap-1 shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                ASN
              </button>
            </div>
            <HorizontalStrip>
              {stageTabs.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setAsnFilter(st)}
                  className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 ${
                    asnFilter === st
                      ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                      : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800'
                  }`}
                >
                  {st}
                </button>
              ))}
            </HorizontalStrip>
          </div>
          <div className="flex-1 overflow-y-auto px-4 pt-3 pb-28 space-y-3 thin-scrollbar">
            {filteredAsn.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 text-center text-xs text-slate-500">
                No ASNs in "{asnFilter}" stage.
              </div>
            ) : (
              filteredAsn.map((asn) => {
                const expanded = Boolean(expandedCardIds[asn.id]);
                return (
                  <div
                    key={asn.id}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => toggleCard(asn.id)}
                      aria-expanded={expanded}
                      className="w-full text-left p-3.5 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold tabular-nums">{asn.asnNumber}</span>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-xs font-semibold text-blue-700 dark:text-blue-400">
                            {asn.status}
                          </span>
                          {expanded ? (
                            <ChevronUp className="w-4 h-4 text-slate-400" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-slate-400" />
                          )}
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-xs tabular-nums">
                        <span className="text-slate-500 dark:text-slate-400">{asn.poNumber}</span>
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {asn.qtyDispatched} {asn.uom}
                        </span>
                      </div>
                    </button>

                    {expanded && (
                      <div className="px-3.5 pb-3.5 pt-2.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-2 text-[11px] text-slate-600 dark:text-slate-300 tabular-nums">
                        <div>
                          Invoice: {asn.invoiceNo} · Dispatched {asn.dispatchDate}
                        </div>
                        <div>
                          Transporter: {asn.transporter} · Vehicle: {asn.vehicleNo}
                        </div>
                        <div className="flex items-center gap-2 pt-1">
                          {asn.hasInvoicePdf && (
                            <button
                              type="button"
                              onClick={() => onNotify(`Downloaded ${asn.asnNumber} PDF receipt`)}
                              className="flex-1 min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold text-slate-800 dark:text-slate-100"
                            >
                              Download PDF
                            </button>
                          )}
                          {moduleFlags.invoiceRegister === 'Y' &&
                            asn.status !== 'GRN created' &&
                            asn.invoiceNo !== '-' &&
                            onDeleteAsnInvoice && (
                              <button
                                type="button"
                                onClick={() => onDeleteAsnInvoice(asn.id)}
                                className="min-h-[38px] px-3 rounded-xl border border-red-200 dark:border-red-900/60 text-red-700 dark:text-red-400 font-semibold flex items-center gap-1"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                Delete Invoice
                              </button>
                            )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      );
    }

    // 5. Inspection Screens
    if (
      activeScreen === 'otg-external-inspection' ||
      activeScreen === 'otg-pending-internal-inspection' ||
      activeScreen === 'otg-internal-joint-inspection'
    ) {
      const modeLabel: 'External' | 'Pending Internal' | 'Internal & Joint' =
        activeScreen === 'otg-external-inspection'
          ? 'External'
          : activeScreen === 'otg-pending-internal-inspection'
          ? 'Pending Internal'
          : 'Internal & Joint';
      const q = listSearch.trim().toLowerCase();
      const list = (
        datasetMode === 'captured' && activeScreen !== 'otg-internal-joint-inspection'
          ? []
          : inspections.filter((i) => i.type === modeLabel)
      ).filter((i) =>
        !q
          ? true
          : i.inspectionNo.toLowerCase().includes(q) ||
            i.poNumber.toLowerCase().includes(q) ||
            i.plant.toLowerCase().includes(q)
      );

      return (
        <div className="flex-1 flex flex-col min-h-0">
          <div className="px-4 pt-3 pb-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2">
            <div className="flex-1">{renderSearchBar('Search inspection or PO...')}</div>
            <button
              type="button"
              onClick={() => setRaiseInspOpen(true)}
              className="min-h-[40px] px-3 rounded-xl bg-blue-700 text-white text-xs font-semibold flex items-center gap-1 shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Raise QA
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-4 pt-3.5 pb-28 space-y-3 thin-scrollbar">
            {list.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 text-center space-y-2">
                <ClipboardCheck className="w-7 h-7 text-slate-400 mx-auto" />
                <div className="text-sm font-semibold">No Records Found</div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No {modeLabel.toLowerCase()} inspection requests are currently queued.
                </p>
              </div>
            ) : (
              list.map((ins) => {
                const expanded = Boolean(expandedCardIds[ins.id]);
                return (
                  <div
                    key={ins.id}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => toggleCard(ins.id)}
                      aria-expanded={expanded}
                      className="w-full text-left p-3.5 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold tabular-nums">{ins.inspectionNo}</span>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                            {ins.status}
                          </span>
                          {expanded ? (
                            <ChevronUp className="w-4 h-4 text-slate-400" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-slate-400" />
                          )}
                        </div>
                      </div>
                      <div className="text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                        {ins.poNumber}
                      </div>
                    </button>
                    {expanded && (
                      <div className="px-3.5 pb-3.5 pt-2.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-[11px] text-slate-600 dark:text-slate-300 space-y-1 tabular-nums">
                        <div>ASN: {ins.asnNumber}</div>
                        <div>
                          {ins.plant} · {ins.inspector} · {ins.scheduledDate}
                        </div>
                        {ins.remarks && <div>Remarks: {ins.remarks}</div>}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      );
    }

    // 6. Messages
    if (activeScreen === 'otg-messages') {
      const q = listSearch.trim().toLowerCase();
      const filteredMsgs = messages.filter((m) =>
        !q
          ? true
          : m.subject.toLowerCase().includes(q) ||
            m.referenceNo.toLowerCase().includes(q) ||
            m.preview.toLowerCase().includes(q)
      );

      return (
        <div className="flex-1 flex flex-col min-h-0">
          <div className="px-4 pt-3 pb-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2">
            <div className="flex-1">{renderSearchBar('Search PO messages...')}</div>
            <button
              type="button"
              onClick={() => setComposeMsgDraft({})}
              className="min-h-[40px] px-3 rounded-xl bg-blue-700 text-white text-xs font-semibold flex items-center gap-1 shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
              New
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-4 pt-3.5 pb-28 space-y-3 thin-scrollbar">
            {filteredMsgs.map((m) => {
              const expanded = Boolean(expandedCardIds[m.id]);
              return (
                <div
                  key={m.id}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => toggleCard(m.id)}
                    aria-expanded={expanded}
                    className="w-full text-left p-3.5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-blue-700 dark:text-blue-400 tabular-nums">
                        {m.referenceNo}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-[11px] text-slate-400 tabular-nums">{m.timestamp}</span>
                        {expanded ? (
                          <ChevronUp className="w-4 h-4 text-slate-400" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-slate-400" />
                        )}
                      </div>
                    </div>
                    <div className="text-sm font-semibold flex items-center gap-1.5">
                      <MailOpen className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{m.subject}</span>
                    </div>
                  </button>
                  {expanded && (
                    <div className="px-3.5 pb-3.5 pt-2.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-2.5">
                      <div className="text-[11px] text-slate-400">{m.sender}</div>
                      <p className="text-xs text-slate-600 dark:text-slate-300">{m.preview}</p>
                      <button
                        type="button"
                        onClick={() =>
                          setComposeMsgDraft({
                            poNumber: m.referenceNo,
                            subject: `RE: ${m.subject}`,
                          })
                        }
                        className="w-full min-h-[40px] rounded-xl bg-blue-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                      >
                        <Send className="w-3.5 h-3.5" />
                        Reply to Thread
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    // 7. Upload Center
    if (activeScreen === 'otg-upload') {
      return (
        <div className="flex-1 overflow-y-auto px-4 pt-4 pb-28 space-y-4 thin-scrollbar">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="text-sm font-bold">Upload OTG Documents</div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Attach signed invoices, e-Way bills, or material test certificates directly from device storage or camera.
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  const name = `Invoice_Dispatch_${Math.floor(100 + Math.random() * 899)}.pdf`;
                  setUploadedFiles((prev) => [name, ...prev]);
                  onNotify(`Attached ${name}`);
                }}
                className="min-h-[48px] rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <FileUp className="w-4 h-4" />
                Browse PDF
              </button>
              <button
                type="button"
                onClick={() => {
                  const name = `GatePass_Scan_${Math.floor(100 + Math.random() * 899)}.jpg`;
                  setUploadedFiles((prev) => [name, ...prev]);
                  onNotify(`Captured ${name}`);
                }}
                className="min-h-[48px] rounded-xl bg-blue-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <Camera className="w-4 h-4" />
                Scan Doc
              </button>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl divide-y divide-slate-100 dark:divide-slate-800">
            {uploadedFiles.map((file) => (
              <div key={file} className="px-4 py-3 flex items-center justify-between text-xs">
                <span className="font-medium truncate">{file}</span>
                <span className="text-emerald-700 dark:text-emerald-400 font-semibold shrink-0">
                  Uploaded
                </span>
              </div>
            ))}
          </div>
        </div>
      );
    }

    // 8. OTG Executive Dashboard
    const poPct = (v: number) => `${(v / Math.max(metrics.poStages.total, 1)) * 100}%`;

    return (
      <div className="flex-1 overflow-y-auto px-4 pt-3.5 pb-32 space-y-3.5 thin-scrollbar">
        {/* PO Stages Card */}
        <button
          type="button"
          onClick={() => onNavigate('otg-purchase-orders')}
          className="w-full text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
        >
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                PO Stages
              </div>
              <div className="text-2xl font-bold tracking-tight tabular-nums mt-0.5">
                {metrics.poStages.total}
              </div>
            </div>
            <span className="text-xs font-semibold text-blue-700 dark:text-blue-400 flex items-center gap-0.5">
              View POs <ChevronRight className="w-4 h-4" />
            </span>
          </div>

          <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden flex">
            <div style={{ width: poPct(metrics.poStages.pending) }} className="bg-amber-400" />
            <div style={{ width: poPct(metrics.poStages.accepted) }} className="bg-emerald-600" />
            <div style={{ width: poPct(metrics.poStages.rejected) }} className="bg-red-500" />
          </div>

          <div className="grid grid-cols-2 gap-y-2 gap-x-4 text-xs pt-0.5">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                <span className="w-2 h-2 rounded-full bg-amber-400" />
                Pending
              </span>
              <span className="font-bold tabular-nums">{metrics.poStages.pending}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                <span className="w-2 h-2 rounded-full bg-emerald-600" />
                Accepted
              </span>
              <span className="font-bold tabular-nums">{metrics.poStages.accepted}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                <span className="w-2 h-2 rounded-full bg-red-500" />
                Rejected
              </span>
              <span className="font-bold tabular-nums">{metrics.poStages.rejected}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-slate-400">
                <span className="w-2 h-2 rounded-full bg-slate-300 dark:bg-slate-600" />
                Cancelled
              </span>
              <span className="font-semibold text-slate-400 tabular-nums">
                {metrics.poStages.cancelled}
              </span>
            </div>
          </div>
        </button>

        {/* Action Counters Strip */}
        <div
          className={`grid gap-2 ${
            moduleFlags.otgInspection === 'Y' ? 'grid-cols-3' : 'grid-cols-1'
          }`}
        >
          {moduleFlags.otgInspection === 'Y' && (
            <button
              type="button"
              onClick={() => onNavigate('otg-external-inspection')}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 border-t-2 border-t-amber-500 rounded-xl p-3 text-left"
            >
              <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight">
                Pending External
              </div>
              <div className="text-xl font-bold tabular-nums mt-1">{metrics.pendingExternal}</div>
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('otg-pending-asn')}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 border-t-2 border-t-amber-500 rounded-xl p-3 text-left"
          >
            <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight">
              {pendingAsnTitle}
            </div>
            <div className="text-xl font-bold tabular-nums mt-1">{metrics.pendingAsn}</div>
          </button>
          {moduleFlags.otgInspection === 'Y' && (
            <button
              type="button"
              onClick={() => onNavigate('otg-pending-internal-inspection')}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 border-t-2 border-t-amber-500 rounded-xl p-3 text-left"
            >
              <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight">
                Pending Internal
              </div>
              <div className="text-xl font-bold tabular-nums mt-1">
                {metrics.pendingInternalInspection}
              </div>
            </button>
          )}
        </div>

        {/* DS Stages Donut Card */}
        <button
          type="button"
          onClick={() => onNavigate('otg-delivery-schedules')}
          className="w-full text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3"
        >
          <div className="flex items-center justify-between">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              DS Stages (Delivery Schedules)
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </div>
          <div className="flex items-center gap-4">
            <DonutChart
              total={metrics.dsStages.total}
              segments={[
                { label: 'Overdue', value: metrics.dsStages.overdue, color: '#EF4444' },
                { label: 'Today', value: metrics.dsStages.today, color: '#16A34A' },
                { label: 'Future', value: metrics.dsStages.future, color: '#0EA5E9' },
              ]}
            />
            <div className="flex-1 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-medium">
                  <span className="w-2 h-2 rounded-full bg-red-500" />
                  Overdue schedule
                </span>
                <span className="font-bold tabular-nums">{metrics.dsStages.overdue}</span>
              </div>
              <div className="flex items-center justify-between text-slate-400">
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500/60" />
                  Today schedule
                </span>
                <span className="tabular-nums">{metrics.dsStages.today}</span>
              </div>
              <div className="flex items-center justify-between text-slate-400">
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-sky-500/60" />
                  Future schedule
                </span>
                <span className="tabular-nums">{metrics.dsStages.future}</span>
              </div>
            </div>
          </div>
        </button>

        {/* ASN Stages Donut Card */}
        <button
          type="button"
          onClick={() => onNavigate('otg-asn')}
          className="w-full text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3"
        >
          <div className="flex items-center justify-between">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              ASN Stages
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </div>
          <div className="flex items-center gap-4">
            <DonutChart
              total={metrics.asnStages.total}
              segments={[
                { label: 'In transit', value: metrics.asnStages.inTransit, color: '#2563EB' },
                ...(moduleFlags.rr
                  ? [{ label: 'Pending for RR', value: metrics.asnStages.pendingForRr, color: '#EAB308' }]
                  : []),
                ...(moduleFlags.grn
                  ? [{ label: 'Pending for GRN', value: metrics.asnStages.pendingForGrn, color: '#FDBA74' }]
                  : []),
                { label: 'GRN created', value: metrics.asnStages.grnCreated, color: '#16A34A' },
              ]}
            />
            <div className="flex-1 space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-blue-600" />
                  In transit
                </span>
                <span className="font-bold tabular-nums">{metrics.asnStages.inTransit}</span>
              </div>
              {moduleFlags.rr && (
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-yellow-500" />
                    Pending for RR
                  </span>
                  <span className="font-bold tabular-nums">{metrics.asnStages.pendingForRr}</span>
                </div>
              )}
              {moduleFlags.grn && (
                <div className="flex items-center justify-between text-slate-400">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-orange-300" />
                    Pending for GRN
                  </span>
                  <span className="tabular-nums">{metrics.asnStages.pendingForGrn}</span>
                </div>
              )}
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-600" />
                  GRN created
                </span>
                <span className="font-bold tabular-nums">{metrics.asnStages.grnCreated}</span>
              </div>
            </div>
          </div>
        </button>

        {/* GRN Stages Card (when GRN module enabled) */}
        {moduleFlags.grn && (
          <button
            type="button"
            onClick={() => onNavigate('otg-asn')}
            className="w-full text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex items-center justify-between"
          >
            <div>
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                GRN Summary
              </div>
              <div className="text-sm font-semibold mt-1 tabular-nums">
                {metrics.grnStages?.grnCreated ?? metrics.asnStages.grnCreated} GRN Created ·{' '}
                {metrics.grnStages?.pendingGrn ?? metrics.asnStages.pendingForGrn} Pending GRN
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>
        )}

        {/* External Inspection Card */}
        {moduleFlags.otgInspection === 'Y' && (
          <button
            type="button"
            onClick={() => onNavigate('otg-external-inspection')}
            className="w-full text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex items-center justify-between"
          >
            <div>
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                External Inspection
              </div>
              <div className="text-sm font-medium mt-1">
                {metrics.externalInspectionCount === 0
                  ? 'No Records Found'
                  : `${metrics.externalInspectionCount} active inspections`}
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 relative">
      {/* Slim 1-Line OTG Context Switcher & Sync + Prev/Next Stepper */}
      <div className="shrink-0 h-11 px-3 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2 z-10">
        <button
          type="button"
          onClick={() => setBentoOpen((v) => !v)}
          aria-expanded={bentoOpen}
          className="min-h-[34px] px-2.5 rounded-xl bg-slate-100/90 dark:bg-slate-800/90 hover:bg-slate-200/70 dark:hover:bg-slate-700/80 flex items-center gap-2 min-w-0 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600/35"
        >
          <span className="text-blue-700 dark:text-blue-400 shrink-0">{currentMenu.icon}</span>
          <span className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
            {currentMenu.label}
          </span>
          {currentMenu.count !== undefined && (
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
              {currentMenu.count}
            </span>
          )}
          <ChevronDown
            className={`w-3.5 h-3.5 text-slate-500 shrink-0 transition-transform duration-150 ${
              bentoOpen ? 'rotate-180' : ''
            }`}
          />
        </button>

        <div className="flex items-center gap-1 shrink-0">
          {onSyncOtg && (
            <button
              type="button"
              onClick={onSyncOtg}
              aria-label="Sync OTG API"
              title="Sync OTG Data"
              className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 flex items-center justify-center hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncingOtg ? 'animate-spin' : ''}`} />
            </button>
          )}
          <button
            type="button"
            onClick={() => stepOtgScreen(-1)}
            aria-label="Previous OTG workflow"
            title="Previous OTG screen"
            className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 flex items-center justify-center hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => stepOtgScreen(1)}
            aria-label="Next OTG workflow"
            title="Next OTG screen"
            className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 flex items-center justify-center hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Full-Width Active OTG Sub-Screen */}
      {renderSubScreenBody()}



      {/* Thumb-Zone Frosted OTG Bento Hub Sheet */}
      {bentoOpen && (
        <>
          <button
            type="button"
            aria-label="Close OTG Bento Menu"
            onClick={() => setBentoOpen(false)}
            className="absolute inset-0 z-20 bg-slate-950/20 dark:bg-black/50 backdrop-blur-[2px]"
          />
          <div className="absolute bottom-[132px] left-3.5 right-3.5 z-30 rounded-[26px] bg-white/98 dark:bg-slate-900/98 backdrop-blur-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-[0_22px_50px_-12px_rgba(15,23,42,0.28)] p-3.5 space-y-2.5 max-h-[65%] overflow-y-auto thin-scrollbar">
            <div className="flex items-center justify-between px-1">
              <div>
                <div className="text-[10px] font-semibold text-blue-700 dark:text-blue-400 uppercase tracking-wider">
                  Order to GRN
                </div>
                <div className="text-xs font-bold">
                  Jump Anywhere ({otgSubMenus.length} Workflows)
                </div>
              </div>
              <span className="text-[11px] font-medium text-slate-400 tabular-nums">
                {currentIndex + 1} / {otgSubMenus.length}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {otgSubMenus.map((item) => {
                const active = effectiveOtgScreen === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => jumpToOtgScreen(item.id)}
                    className={`min-h-[74px] p-2.5 rounded-2xl border text-left flex flex-col justify-between transition-colors ${
                      active
                        ? 'bg-slate-900 dark:bg-slate-100 border-slate-900 dark:border-slate-100 text-white dark:text-slate-900'
                        : 'bg-slate-50/90 dark:bg-slate-800/70 border-slate-200/80 dark:border-slate-700/70 text-slate-900 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={
                          active
                            ? 'text-white dark:text-slate-900'
                            : 'text-blue-700 dark:text-blue-400'
                        }
                      >
                        {item.icon}
                      </span>
                      {item.count !== undefined && (
                        <span
                          className={`text-xs font-bold tabular-nums ${
                            active
                              ? 'text-slate-200 dark:text-slate-700'
                              : item.badgeTone === 'red'
                              ? 'text-red-600 dark:text-red-400'
                              : item.badgeTone === 'amber'
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          {item.count}
                        </span>
                      )}
                    </div>
                    <div className="mt-1.5">
                      <div className="text-[11px] font-semibold leading-tight truncate">
                        {item.shortLabel}
                      </div>
                      <div
                        className={`text-[9px] truncate mt-0.5 ${
                          active
                            ? 'text-slate-300 dark:text-slate-600'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {item.subtitle}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}

      {/* Action Bottom Sheets */}
      {asnDraft && (
        <CreateAsnSheet
          initial={asnDraft}
          invoiceRegisterEnabled={moduleFlags.invoiceRegister === 'Y'}
          onClose={() => setAsnDraft(null)}
          onSubmit={onCreateAsn}
        />
      )}

      {raiseInspOpen && (
        <RaiseInspectionSheet
          defaultType={
            activeScreen === 'otg-pending-internal-inspection'
              ? 'Pending Internal'
              : activeScreen === 'otg-internal-joint-inspection'
              ? 'Internal & Joint'
              : 'External'
          }
          onClose={() => setRaiseInspOpen(false)}
          onSubmit={onRaiseInspection}
        />
      )}

      {composeMsgDraft && (
        <SendMessageSheet
          initialPoNumber={composeMsgDraft.poNumber}
          initialSubject={composeMsgDraft.subject}
          onClose={() => setComposeMsgDraft(null)}
          onSend={onSendMessage}
        />
      )}

      {poInspModal && (
        <PoInspectionModal
          poNumber={poInspModal.poNumber}
          details={poInspModal.details}
          onClose={() => setPoInspModal(null)}
        />
      )}
    </div>
  );
};
