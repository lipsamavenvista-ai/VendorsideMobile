import React, { useEffect, useMemo, useState } from 'react';
import {
  Box,
  Button,
  IconButton,
  InputAdornment,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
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
import { useReportOverlayOpen } from './MobileChromeContext';
import {
  MOBILE_BORDER,
  mobileCardActionBtnSx,
  mobileCardActionRowSx,
  mobileCardDangerBtnSx,
  mobileCancelBtnSx,
  mobileCardSx,
  mobileDangerBtnSx,
  mobileFilterTabSx,
  mobileHairlineTopSx,
  mobileListScrollSx,
  mobilePrimaryBtnSx,
  SHELL_OVERLAY_SX,
} from './mobileChromeSx';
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
  OtgSubPermissionKey,
  PoStatus,
  PurchaseOrderRecord,
  VendorMessage,
} from '../../types/vendx';

const iconSm = { width: 16, height: 16 } as const;
const iconXs = { width: 14, height: 14 } as const;
const iconLg = { width: 28, height: 28 } as const;

const cardSx = {
  ...mobileCardSx,
} as const;

const expandedPanelSx = {
  px: 1.75,
  pb: 1.75,
  pt: 1.25,
  ...mobileHairlineTopSx,
  bgcolor: (theme: { palette: { mode: string } }) =>
    theme.palette.mode === 'dark' ? 'rgba(30, 41, 59, 0.4)' : 'rgba(248, 250, 252, 0.7)',
  display: 'flex',
  flexDirection: 'column' as const,
  gap: 1,
  fontSize: 12,
};

const filterTabSx = mobileFilterTabSx;

const primaryBtnSx = mobilePrimaryBtnSx;

const navIconBtnSx = {
  width: 32,
  height: 32,
  borderRadius: '8px',
  border: '1px solid',
  borderColor: MOBILE_BORDER,
  bgcolor: 'background.paper',
  color: 'text.primary',
};

const poStatusColor = (status: string) => {
  if (status === 'Accepted') {
    return (t: { palette: { mode: string } }) =>
      t.palette.mode === 'dark' ? 'success.light' : 'success.dark';
  }
  if (status === 'Rejected') {
    return (t: { palette: { mode: string } }) =>
      t.palette.mode === 'dark' ? 'error.light' : 'error.dark';
  }
  return (t: { palette: { mode: string } }) =>
    t.palette.mode === 'dark' ? 'warning.light' : 'warning.dark';
};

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
  topHeaderSlot?: React.ReactNode;
  showOriginAccount?: boolean;
  unifiedSurface?: boolean;
  subPermissions?: Partial<Record<OtgSubPermissionKey, boolean>>;
  unavailableState?: { title: string; message: string } | null;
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
    <Box
      component="svg"
      viewBox="0 0 100 100"
      aria-label={`Total ${total}`}
      sx={{ width: 96, height: 96, flexShrink: 0 }}
    >
      <Box
        component="circle"
        cx="50"
        cy="50"
        r={radius}
        fill="none"
        strokeWidth="12"
        sx={{ stroke: (theme) => (theme.palette.mode === 'dark' ? '#1e293b' : '#f1f5f9') }}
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
      <Box
        component="text"
        x="50"
        y="48"
        textAnchor="middle"
        className="tabular-nums"
        sx={{
          fill: (theme) => (theme.palette.mode === 'dark' ? '#f1f5f9' : '#0f172a'),
          fontSize: 16,
          fontWeight: 700,
        }}
      >
        {total}
      </Box>
      <Box
        component="text"
        x="50"
        y="61"
        textAnchor="middle"
        sx={{
          fill: (theme) => (theme.palette.mode === 'dark' ? '#94a3b8' : '#64748b'),
          fontSize: 9,
          fontWeight: 500,
        }}
      >
        Total
      </Box>
    </Box>
  );
}

function OtgSkeletonCards() {
  return (
    <Box
      aria-busy="true"
      sx={{
        flex: 1,
        overflowY: 'auto',
        px: 2,
        pt: 1.75,
        pb: 14,
        display: 'flex',
        flexDirection: 'column',
        gap: 1.5,
      }}
    >
      {[0, 1, 2].map((idx) => (
        <Paper
          key={idx}
          elevation={0}
          sx={{ ...cardSx, p: 2, display: 'flex', flexDirection: 'column', gap: 1.25 }}
        >
          <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1.5}>
            <Box className="skeleton-shimmer" sx={{ height: 16, width: 128, borderRadius: '8px' }} />
            <Box className="skeleton-shimmer" sx={{ height: 14, width: 64, borderRadius: '8px' }} />
          </Stack>
          <Box className="skeleton-shimmer" sx={{ height: 14, width: '75%', borderRadius: '8px' }} />
          <Box className="skeleton-shimmer" sx={{ height: 12, width: '50%', borderRadius: '8px' }} />
        </Paper>
      ))}
    </Box>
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
  topHeaderSlot,
  showOriginAccount = false,
  unifiedSurface: _unifiedSurface = false,
  subPermissions,
  unavailableState = null,
}) => {
  void _unifiedSurface;
  const allowPo = subPermissions?.po ?? true;
  const allowDs = subPermissions?.ds ?? true;
  const allowAsn = subPermissions?.asn ?? true;
  const allowExtQa = (subPermissions?.externalInspection ?? true) && moduleFlags.otgInspection === 'Y';
  const allowIntQa = (subPermissions?.internalQA ?? true) && moduleFlags.otgInspection === 'Y';
  const allowJointQa = (subPermissions?.jointQA ?? true) && moduleFlags.otgInspection === 'Y';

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

  useReportOverlayOpen(
    Boolean(confirmAction || asnDraft || raiseInspOpen || composeMsgDraft || poInspModal)
  );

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
        icon: <PackageCheck style={iconSm} strokeWidth={1.9} />,
        enabled: true,
      },
      {
        id: 'otg-purchase-orders',
        shortLabel: 'Orders',
        label: 'Purchase Orders',
        count: metrics.poStages.total,
        badgeTone: 'amber',
        subtitle: `${metrics.poStages.pending} pending`,
        icon: <FileText style={iconSm} strokeWidth={1.9} />,
        enabled: allowPo,
      },
      {
        id: 'otg-pending-asn',
        shortLabel: moduleFlags.invoiceRegister === 'Y' ? 'Pend. ASN/Inv' : 'Pend. ASN',
        label: pendingAsnTitle,
        count: metrics.pendingAsn,
        badgeTone: 'amber',
        subtitle: `${pendingAsnItems.length} lines`,
        icon: <FileUp style={iconSm} strokeWidth={1.9} />,
        enabled: allowAsn,
      },
      {
        id: 'otg-delivery-schedules',
        shortLabel: 'Schedules',
        label: 'Delivery Schedules',
        count: metrics.dsStages.overdue,
        badgeTone: 'red',
        subtitle: `${metrics.dsStages.overdue} overdue`,
        icon: <CalendarClock style={iconSm} strokeWidth={1.9} />,
        enabled: allowDs,
      },
      {
        id: 'otg-asn',
        shortLabel: 'ASN',
        label: 'ASN Management',
        count: metrics.asnStages.total,
        badgeTone: 'blue',
        subtitle: `${asns.length} active`,
        icon: <Truck style={iconSm} strokeWidth={1.9} />,
        enabled: allowAsn,
      },
      {
        id: 'otg-external-inspection',
        shortLabel: 'Ext. QA',
        label: 'External Inspection',
        count: metrics.pendingExternal,
        badgeTone: 'neutral',
        subtitle: 'External QA',
        icon: <ClipboardCheck style={iconSm} strokeWidth={1.9} />,
        enabled: allowExtQa,
      },
      {
        id: 'otg-pending-internal-inspection',
        shortLabel: 'Int. QA',
        label: 'Pending Internal QA',
        count: metrics.pendingInternalInspection,
        badgeTone: 'neutral',
        subtitle: 'Internal QA',
        icon: <ClipboardCheck style={iconSm} strokeWidth={1.9} />,
        enabled: allowIntQa,
      },
      {
        id: 'otg-internal-joint-inspection',
        shortLabel: 'Joint QA',
        label: 'Internal & Joint QA',
        count: inspections.filter((i) => i.type === 'Internal & Joint').length,
        badgeTone: 'neutral',
        subtitle: 'Joint QA log',
        icon: <ShieldCheck style={iconSm} strokeWidth={1.9} />,
        enabled: allowJointQa,
      },
      {
        id: 'otg-messages',
        shortLabel: 'Messages',
        label: 'Buyer Messages',
        count: unreadMsgCount > 0 ? unreadMsgCount : messages.length,
        badgeTone: unreadMsgCount > 0 ? 'blue' : 'neutral',
        subtitle: `${unreadMsgCount} unread`,
        icon: <MessageSquare style={iconSm} strokeWidth={1.9} />,
        enabled: true,
      },
      {
        id: 'otg-upload',
        shortLabel: 'Upload',
        label: 'Upload Documents',
        count: uploadedFiles.length,
        badgeTone: 'neutral',
        subtitle: 'Docs & MTC',
        icon: <Upload style={iconSm} strokeWidth={1.9} />,
        enabled: allowPo || allowAsn,
      },
    ];
    return base.filter((m) => m.enabled);
  }, [
    allowAsn,
    allowDs,
    allowExtQa,
    allowIntQa,
    allowJointQa,
    allowPo,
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
    if (
      !unavailableState &&
      effectiveOtgScreen !== 'otg-dashboard' &&
      !otgSubMenus.some((m) => m.id === effectiveOtgScreen)
    ) {
      onNavigate('otg-dashboard');
    }
  }, [effectiveOtgScreen, onNavigate, otgSubMenus, unavailableState]);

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
    <TextField
      fullWidth
      value={listSearch}
      onChange={(e) => setListSearch(e.target.value)}
      placeholder={placeholder}
      slotProps={{
        input: {
          startAdornment: (
            <InputAdornment position="start">
              <Search style={{ ...iconXs, color: '#94a3b8' }} />
            </InputAdornment>
          ),
          endAdornment: listSearch ? (
            <InputAdornment position="end">
              <IconButton
                size="small"
                aria-label="Clear search"
                onClick={() => setListSearch('')}
                sx={{ color: 'text.secondary' }}
              >
                <X style={iconXs} />
              </IconButton>
            </InputAdornment>
          ) : undefined,
          sx: {
            height: 40,
            borderRadius: '12px',
            fontSize: 12,
            bgcolor: (theme) => (theme.palette.mode === 'dark' ? '#1e293b' : '#f8fafc'),
          },
        },
      }}
    />
  );

  const emptyCard = (message: string) => (
    <Paper elevation={0} sx={{ ...cardSx, p: 3, textAlign: 'center' }}>
      <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>{message}</Typography>
    </Paper>
  );

  const renderSubScreenBody = () => {
    if (isSyncingOtg) {
      return <OtgSkeletonCards />;
    }

    if (unavailableState) {
      return (
        <Box sx={{ flex: 1, px: 2, pt: 2.5 }}>
          <Paper elevation={0} sx={{ ...cardSx, p: 3, textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 1, alignItems: 'center' }}>
            <PackageCheck style={{ ...iconLg, color: '#94a3b8' }} />
            <Typography sx={{ fontSize: 14, fontWeight: 700 }}>{unavailableState.title}</Typography>
            <Typography sx={{ fontSize: 12, color: 'text.secondary', lineHeight: 1.5 }}>
              {unavailableState.message}
            </Typography>
          </Paper>
        </Box>
      );
    }

    if (activeScreen === 'otg-po-detail' && selectedPo) {
      return (
        <Box
          className="thin-scrollbar"
          sx={{
            flex: 1,
            overflowY: 'auto',
            px: 2,
            pt: 2,
            pb: 14,
            display: 'flex',
            flexDirection: 'column',
            gap: 1.75,
            position: 'relative',
          }}
        >
          <Paper elevation={0} sx={{ ...cardSx, p: 2, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            <Stack direction="row" alignItems="flex-start" justifyContent="space-between" spacing={1}>
              <Box>
                {showOriginAccount && selectedPo.originBuyerName && (
                  <Typography sx={{ fontSize: 11, fontWeight: 600, color: 'primary.main', mb: 0.25 }}>
                    {selectedPo.originBuyerName} · {selectedPo.originAccountCode}
                  </Typography>
                )}
                <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
                  {selectedPo.plantName} ({selectedPo.plantCode})
                </Typography>
                <Typography className="tabular-nums" sx={{ fontSize: 18, fontWeight: 700, letterSpacing: '-0.02em', mt: 0.25 }}>
                  {selectedPo.poNumber}
                </Typography>
              </Box>
              <Typography sx={{ fontSize: 12, fontWeight: 600, color: poStatusColor(selectedPo.status) }}>
                {selectedPo.status}
              </Typography>
            </Stack>

            <Box
              sx={{
                pt: 1.5,
                borderTop: 1,
                borderColor: MOBILE_BORDER,
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 1.5,
                fontSize: 12,
              }}
            >
              <Box>
                <Typography sx={{ color: 'text.secondary', fontSize: 12 }}>Order Value</Typography>
                <Typography className="tabular-nums" sx={{ fontSize: 14, fontWeight: 700, mt: 0.25 }}>
                  {selectedPo.totalValue}
                </Typography>
              </Box>
              <Box>
                <Typography sx={{ color: 'text.secondary', fontSize: 12 }}>Delivery Due</Typography>
                <Typography className="tabular-nums" sx={{ fontSize: 14, fontWeight: 600, mt: 0.25 }}>
                  {selectedPo.deliveryDueDate}
                </Typography>
              </Box>
              <Box>
                <Typography sx={{ color: 'text.secondary', fontSize: 12 }}>PO Date</Typography>
                <Typography className="tabular-nums" sx={{ fontWeight: 500, mt: 0.25, fontSize: 12 }}>
                  {selectedPo.poDate}
                </Typography>
              </Box>
              <Box>
                <Typography sx={{ color: 'text.secondary', fontSize: 12 }}>Incoterms</Typography>
                <Typography sx={{ fontWeight: 500, mt: 0.25, fontSize: 12 }}>{selectedPo.incoterms}</Typography>
              </Box>
              {selectedPo.salesOrderNo && (
                <Box sx={{ gridColumn: '1 / -1' }}>
                  <Typography sx={{ color: 'text.secondary', fontSize: 12 }}>Vendor Sales Order No.</Typography>
                  <Typography className="tabular-nums" sx={{ fontWeight: 600, mt: 0.25, fontSize: 12 }}>
                    {selectedPo.salesOrderNo}
                  </Typography>
                </Box>
              )}
              {selectedPo.acceptanceRemarks && (
                <Box sx={{ gridColumn: '1 / -1' }}>
                  <Typography sx={{ color: 'text.secondary', fontSize: 12 }}>Vendor Remarks</Typography>
                  <Typography sx={{ fontWeight: 500, mt: 0.25, fontSize: 12 }}>
                    {selectedPo.acceptanceRemarks}
                  </Typography>
                </Box>
              )}
            </Box>
          </Paper>

          <Paper elevation={0} sx={{ ...cardSx, p: 2, display: 'flex', flexDirection: 'column', gap: 1.25 }}>
            <Stack direction="row" alignItems="center" justifyContent="space-between">
              <Typography sx={{ fontSize: 12, fontWeight: 600, color: 'text.secondary' }}>
                PO Line Items ({selectedPo.lineItems?.length ?? selectedPo.lineCount})
              </Typography>
              {moduleFlags.otgInspection === 'Y' && (
                <Button
                  type="button"
                  onClick={() => handleOpenPoInspection(selectedPo)}
                  sx={{
                    fontSize: 12,
                    fontWeight: 600,
                    color: (t) => (t.palette.mode === 'dark' ? 'primary.light' : 'primary.dark'),
                    textTransform: 'none',
                    minWidth: 0,
                    p: 0,
                  }}
                >
                  Inspection Details
                </Button>
              )}
            </Stack>
            <Typography sx={{ fontSize: 14, fontWeight: 500 }}>{selectedPo.itemSummary}</Typography>
            <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
              Buyer Contact: {selectedPo.buyerContact}
              {selectedPo.vendorCode ? ` · Vendor ${selectedPo.vendorCode}` : ''}
            </Typography>

            {(selectedPo.lineItems ?? []).length > 0 && (
              <Stack spacing={1} sx={{ pt: 1, borderTop: 1, borderColor: MOBILE_BORDER }}>
                {selectedPo.lineItems!.map((li) => (
                  <Box
                    key={li.lineItemId}
                    sx={{
                      p: 1.25,
                      borderRadius: '12px',
                      bgcolor: (theme) =>
                        theme.palette.mode === 'dark' ? 'rgba(30, 41, 59, 0.6)' : '#f8fafc',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 0.5,
                      fontSize: 12,
                    }}
                  >
                    <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
                      <Typography noWrap sx={{ fontWeight: 600, fontSize: 12 }}>
                        #{li.itemNo} · {li.materialName}
                      </Typography>
                      <Typography className="tabular-nums" sx={{ fontWeight: 700, fontSize: 12, flexShrink: 0 }}>
                        {li.qty} {li.uom}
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
                        {li.materialCode} · Pending {li.pendingQty} {li.uom}
                      </span>
                      <span>{li.unitPrice}</span>
                    </Stack>
                  </Box>
                ))}
              </Stack>
            )}
          </Paper>

          {selectedPo.status === 'Pending' && (
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.25, pt: 0.5 }}>
              <Button
                type="button"
                onClick={() => openPoConfirm(selectedPo, 'Rejected')}
                sx={{
                  minHeight: 48,
                  borderRadius: '12px',
                  border: 1,
                  borderColor: (theme) =>
                    theme.palette.mode === 'dark' ? 'rgba(127, 29, 29, 0.6)' : '#fecaca',
                  bgcolor: 'background.paper',
                  color: 'error.dark',
                  fontSize: 12,
                  fontWeight: 600,
                  textTransform: 'none',
                  gap: 0.75,
                }}
              >
                <XCircle style={iconSm} />
                Reject PO
              </Button>
              <Button
                type="button"
                onClick={() => openPoConfirm(selectedPo, 'Accepted')}
                sx={{ ...primaryBtnSx, minHeight: 48 }}
              >
                <CheckCircle2 style={iconSm} />
                Accept PO
              </Button>
            </Box>
          )}

          {selectedPo.status === 'Accepted' && (
            <Button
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
              sx={{ ...primaryBtnSx, width: '100%', minHeight: 48 }}
            >
              <Truck style={iconSm} />
              {moduleFlags.invoiceRegister === 'Y' ? 'Create Invoice + ASN' : 'Create ASN'}
            </Button>
          )}

          {confirmAction && (
            <Box
              className="vendx-backdrop-in"
              sx={{
                ...SHELL_OVERLAY_SX,
                alignItems: 'center',
                justifyContent: 'center',
                bgcolor: 'rgba(2, 6, 23, 0.55)',
                p: 2,
              }}
            >
              <Paper
                className="vendx-dialog-pop"
                elevation={8}
                sx={{
                  width: '100%',
                  maxWidth: 340,
                  ...cardSx,
                  p: 2,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 1.5,
                }}
              >
                <Typography sx={{ fontSize: 16, fontWeight: 700 }}>
                  {confirmAction.target === 'Accepted'
                    ? 'Accept Purchase Order'
                    : 'Reject Purchase Order'}
                </Typography>
                <Typography className="tabular-nums" sx={{ fontSize: 12, color: 'text.secondary', lineHeight: 1.6 }}>
                  {confirmAction.po.poNumber} · Provide justification (required, max 200 characters).
                </Typography>

                <Stack spacing={0.5} component="label">
                  <Stack direction="row" alignItems="center" justifyContent="space-between">
                    <Typography sx={{ fontSize: 11, fontWeight: 600, color: 'text.secondary' }}>
                      Justification *
                    </Typography>
                    <Typography className="tabular-nums" sx={{ fontSize: 11, color: 'text.disabled' }}>
                      {poActionBody.length}/200
                    </Typography>
                  </Stack>
                  <TextField
                    fullWidth
                    multiline
                    rows={3}
                    inputProps={{ maxLength: 200 }}
                    value={poActionBody}
                    onChange={(e) => setPoActionBody(e.target.value)}
                    placeholder={
                      confirmAction.target === 'Accepted'
                        ? 'Confirmed delivery timeline and price...'
                        : 'Reason for rejecting PO...'
                    }
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        borderRadius: '12px',
                        bgcolor: (theme) => (theme.palette.mode === 'dark' ? '#1e293b' : '#f8fafc'),
                        fontSize: 12,
                      },
                    }}
                  />
                </Stack>

                {confirmAction.target === 'Accepted' && (
                  <Stack spacing={0.5} component="label">
                    <Typography sx={{ fontSize: 11, fontWeight: 600, color: 'text.secondary' }}>
                      Sales Order No. (Optional)
                    </Typography>
                    <TextField
                      fullWidth
                      value={poSalesOrder}
                      onChange={(e) => setPoSalesOrder(e.target.value)}
                      placeholder="e.g., SO-2026-8901"
                      className="tabular-nums"
                      slotProps={{
                        input: {
                          sx: {
                            height: 40,
                            borderRadius: '12px',
                            fontSize: 12,
                            bgcolor: (theme) =>
                              theme.palette.mode === 'dark' ? '#1e293b' : '#f8fafc',
                          },
                        },
                      }}
                    />
                  </Stack>
                )}

                {poActionError && (
                  <Box
                    sx={{
                      p: 1,
                      borderRadius: '12px',
                      bgcolor: (theme) =>
                        theme.palette.mode === 'dark' ? 'rgba(69, 10, 10, 0.4)' : '#fef2f2',
                      color: 'error.dark',
                      fontSize: 12,
                    }}
                  >
                    {poActionError}
                  </Box>
                )}

                <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1, pt: 0.5 }}>
                  <Button
                    type="button"
                    onClick={() => setConfirmAction(null)}
                    sx={{ ...mobileCancelBtnSx, minHeight: 44, borderRadius: '12px' }}
                  >
                    Cancel
                  </Button>
                  <Button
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
                    sx={
                      confirmAction.target === 'Accepted'
                        ? { ...mobilePrimaryBtnSx, minHeight: 44, borderRadius: '12px' }
                        : { ...mobileDangerBtnSx, minHeight: 44, borderRadius: '12px' }
                    }
                  >
                    Confirm
                  </Button>
                </Box>
              </Paper>
            </Box>
          )}
        </Box>
      );
    }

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
        <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
          <Stack
            spacing={1}
            sx={{ px: 2, pt: 1.5, pb: 1, borderBottom: 1, borderColor: MOBILE_BORDER }}
          >
            {renderSearchBar('Search PO number, plant, or material...')}
            <HorizontalStrip>
              {(['All', 'Pending', 'Accepted', 'Rejected', 'Cancelled'] as const).map((tab) => (
                <Button
                  key={tab}
                  type="button"
                  onClick={() => setPoStageFilter(tab)}
                  sx={filterTabSx(poStageFilter === tab)}
                >
                  {tab}
                </Button>
              ))}
            </HorizontalStrip>
          </Stack>

          <Box className="thin-scrollbar vendx-stagger" sx={mobileListScrollSx}>
            {filteredPos.length === 0
              ? emptyCard('No Purchase Orders match the current filter.')
              : filteredPos.map((po) => {
                  const expanded = Boolean(expandedCardIds[po.id]);
                  return (
                    <Paper key={po.id} elevation={0} sx={{ ...cardSx, overflow: 'hidden' }}>
                      <Box
                        component="button"
                        type="button"
                        onClick={() => toggleCard(po.id)}
                        aria-expanded={expanded}
                        sx={{
                          width: '100%',
                          textAlign: 'left',
                          p: 1.75,
                          border: 0,
                          bgcolor: 'transparent',
                          cursor: 'pointer',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 0.75,
                        }}
                      >
                        <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
                          <Typography className="tabular-nums" sx={{ fontSize: 14, fontWeight: 700 }}>
                            {po.poNumber}
                          </Typography>
                          <Stack direction="row" alignItems="center" spacing={1} sx={{ flexShrink: 0 }}>
                            <Typography sx={{ fontSize: 12, fontWeight: 600, color: poStatusColor(po.status) }}>
                              {po.status}
                            </Typography>
                            {expanded ? (
                              <ChevronUp style={{ ...iconSm, color: '#94a3b8' }} />
                            ) : (
                              <ChevronDown style={{ ...iconSm, color: '#94a3b8' }} />
                            )}
                          </Stack>
                        </Stack>
                        <Stack
                          direction="row"
                          alignItems="center"
                          justifyContent="space-between"
                          className="tabular-nums"
                          sx={{ fontSize: 12, color: 'text.secondary' }}
                        >
                          <span>Due {po.deliveryDueDate}</span>
                          <Typography component="span" sx={{ fontWeight: 600, color: 'text.primary', fontSize: 12 }}>
                            {po.totalValue}
                          </Typography>
                        </Stack>
                        {showOriginAccount && po.originBuyerName && (
                          <Typography noWrap sx={{ fontSize: 11, fontWeight: 600, color: 'primary.main' }}>
                            {po.originBuyerName} · {po.originAccountCode}
                          </Typography>
                        )}
                      </Box>

                      {expanded && (
                        <Box className="vendx-expand-in" sx={expandedPanelSx}>
                          <Typography sx={{ fontWeight: 500, color: 'text.primary' }}>{po.itemSummary}</Typography>
                          <Typography className="tabular-nums" sx={{ fontSize: 11, color: 'text.secondary' }}>
                            {po.plantName} ({po.plantCode}) · PO Date {po.poDate} · {po.incoterms}
                          </Typography>
                          <Button
                            type="button"
                            onClick={() => {
                              onSelectPo(po);
                              onNavigate('otg-po-detail');
                            }}
                            sx={{ ...primaryBtnSx, width: '100%' }}
                          >
                            Open PO Details
                          </Button>
                        </Box>
                      )}
                    </Paper>
                  );
                })}
          </Box>
        </Box>
      );
    }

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
        <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
          <Stack spacing={0.75} sx={{ px: 2, pt: 1.5, pb: 1.25, borderBottom: 1, borderColor: MOBILE_BORDER }}>
            {renderSearchBar('Search pending PO, material code, or plant...')}
            <Stack
              direction="row"
              alignItems="center"
              justifyContent="space-between"
              className="tabular-nums"
              sx={{ fontSize: 11, color: 'text.secondary', px: 0.25 }}
            >
              <span>{pendingAsnTitle}</span>
              <span>{metrics.pendingAsn} total lines pending</span>
            </Stack>
          </Stack>

          <Box className="thin-scrollbar vendx-stagger" sx={mobileListScrollSx}>
            {filteredPending.length === 0
              ? emptyCard('No pending ASN lines match your search.')
              : filteredPending.map((item) => {
                  const expanded = Boolean(expandedCardIds[item.id]);
                  return (
                    <Paper key={item.id} elevation={0} sx={{ ...cardSx, overflow: 'hidden' }}>
                      <Box
                        component="button"
                        type="button"
                        onClick={() => toggleCard(item.id)}
                        aria-expanded={expanded}
                        sx={{
                          width: '100%',
                          textAlign: 'left',
                          p: 1.75,
                          border: 0,
                          bgcolor: 'transparent',
                          cursor: 'pointer',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 0.75,
                        }}
                      >
                        <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
                          <Typography className="tabular-nums" sx={{ fontSize: 14, fontWeight: 700 }}>
                            {item.poNumber}
                          </Typography>
                          <Stack direction="row" alignItems="center" spacing={1} sx={{ flexShrink: 0 }}>
                            <Typography className="tabular-nums" sx={{ fontSize: 12, fontWeight: 600, color: 'warning.dark' }}>
                              {item.pendingQty} {item.uom} left
                            </Typography>
                            {expanded ? (
                              <ChevronUp style={{ ...iconSm, color: '#94a3b8' }} />
                            ) : (
                              <ChevronDown style={{ ...iconSm, color: '#94a3b8' }} />
                            )}
                          </Stack>
                        </Stack>
                        <Typography noWrap sx={{ fontSize: 12, fontWeight: 500 }}>
                          {item.materialName}
                        </Typography>
                        {showOriginAccount && item.originBuyerName && (
                          <Typography noWrap sx={{ fontSize: 11, fontWeight: 600, color: 'primary.main' }}>
                            {item.originBuyerName} · {item.originAccountCode}
                          </Typography>
                        )}
                      </Box>

                      {expanded && (
                        <Box className="vendx-expand-in" sx={{ ...expandedPanelSx, gap: 1.25 }}>
                          <Box
                            className="tabular-nums"
                            sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 1, fontSize: 11 }}
                          >
                            <Box>
                              <Typography sx={{ color: 'text.disabled', fontSize: 11 }}>PO Qty</Typography>
                              <Typography sx={{ fontWeight: 600, fontSize: 11 }}>
                                {item.poQty} {item.uom}
                              </Typography>
                            </Box>
                            <Box>
                              <Typography sx={{ color: 'text.disabled', fontSize: 11 }}>ASN Qty</Typography>
                              <Typography sx={{ fontWeight: 600, fontSize: 11 }}>
                                {item.asnQty} {item.uom}
                              </Typography>
                            </Box>
                            <Box>
                              <Typography sx={{ color: 'text.disabled', fontSize: 11 }}>Pending</Typography>
                              <Typography sx={{ fontWeight: 700, fontSize: 11, color: 'warning.dark' }}>
                                {item.pendingQty} {item.uom}
                              </Typography>
                            </Box>
                          </Box>
                          <Typography className="tabular-nums" sx={{ fontSize: 11, color: 'text.secondary' }}>
                            {item.materialCode} · {item.plant} · PO {item.poDate}
                          </Typography>
                          <Button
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
                            sx={{ ...primaryBtnSx, width: '100%', minHeight: 42 }}
                          >
                            {moduleFlags.invoiceRegister === 'Y' ? 'Create Invoice + ASN' : 'Create ASN'}
                          </Button>
                        </Box>
                      )}
                    </Paper>
                  );
                })}
          </Box>
        </Box>
      );
    }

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
        <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
          <Stack spacing={1} sx={{ px: 2, pt: 1.5, pb: 1.25, borderBottom: 1, borderColor: MOBILE_BORDER }}>
            {renderSearchBar('Search schedule, PO, or material...')}
            <Box
              className="no-scrollbar"
              sx={{ display: 'flex', alignItems: 'center', gap: 0.75, overflowX: 'auto' }}
            >
              {(['Overdue', 'Today', 'Future', 'All'] as const).map((tab) => (
                <Button
                  key={tab}
                  type="button"
                  onClick={() => setDsFilter(tab)}
                  sx={filterTabSx(dsFilter === tab)}
                >
                  {tab}
                </Button>
              ))}
            </Box>
          </Stack>
          <Box className="thin-scrollbar vendx-stagger" sx={mobileListScrollSx}>
            {filteredDs.length === 0
              ? emptyCard(`No ${dsFilter.toLowerCase()} delivery schedules found.`)
              : filteredDs.map((ds) => {
                  const expanded = Boolean(expandedCardIds[ds.id]);
                  return (
                    <Paper key={ds.id} elevation={0} sx={{ ...cardSx, overflow: 'hidden' }}>
                      <Box
                        component="button"
                        type="button"
                        onClick={() => toggleCard(ds.id)}
                        aria-expanded={expanded}
                        sx={{
                          width: '100%',
                          textAlign: 'left',
                          p: 1.75,
                          border: 0,
                          bgcolor: 'transparent',
                          cursor: 'pointer',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 0.75,
                        }}
                      >
                        <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
                          <Typography className="tabular-nums" sx={{ fontSize: 14, fontWeight: 700 }}>
                            {ds.scheduleNo}
                          </Typography>
                          <Stack direction="row" alignItems="center" spacing={1} sx={{ flexShrink: 0 }}>
                            <Typography sx={{ fontSize: 12, fontWeight: 600, color: 'error.main' }}>
                              {ds.status}
                            </Typography>
                            {expanded ? (
                              <ChevronUp style={{ ...iconSm, color: '#94a3b8' }} />
                            ) : (
                              <ChevronDown style={{ ...iconSm, color: '#94a3b8' }} />
                            )}
                          </Stack>
                        </Stack>
                        <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1} sx={{ fontSize: 12 }}>
                          <Typography noWrap sx={{ fontWeight: 500, fontSize: 12 }}>
                            {ds.materialName}
                          </Typography>
                          <Typography className="tabular-nums" sx={{ fontWeight: 600, flexShrink: 0, fontSize: 12 }}>
                            {ds.pendingQty}/{ds.scheduledQty} {ds.uom}
                          </Typography>
                        </Stack>
                        {showOriginAccount && ds.originBuyerName && (
                          <Typography noWrap sx={{ fontSize: 11, fontWeight: 600, color: 'primary.main' }}>
                            {ds.originBuyerName} · {ds.originAccountCode}
                          </Typography>
                        )}
                      </Box>

                      {expanded && (
                        <Box className="vendx-expand-in" sx={{ ...expandedPanelSx, gap: 1.25 }}>
                          <Typography className="tabular-nums" sx={{ fontSize: 11, color: 'text.secondary' }}>
                            {ds.poNumber} · {ds.plant} · Due {ds.dueDate}
                          </Typography>

                          {(ds.schedules ?? []).length > 0 && (
                            <Stack spacing={0.5}>
                              {ds.schedules!.map((line) => (
                                <Stack
                                  key={line.id}
                                  direction="row"
                                  alignItems="center"
                                  justifyContent="space-between"
                                  className="tabular-nums"
                                  sx={{
                                    fontSize: 11,
                                    px: 1.25,
                                    py: 0.75,
                                    borderRadius: '8px',
                                    bgcolor: 'background.paper',
                                    border: 1,
                                    borderColor: MOBILE_BORDER,
                                  }}
                                >
                                  <span>{line.scheduleDate}</span>
                                  <span>
                                    {line.dispatchedQty}/{line.qty} {ds.uom} · {line.status}
                                  </span>
                                </Stack>
                              ))}
                            </Stack>
                          )}

                          <Button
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
                            sx={{ ...primaryBtnSx, width: '100%' }}
                          >
                            {moduleFlags.invoiceRegister === 'Y' ? 'Create Invoice + ASN' : 'Create ASN'}
                          </Button>
                        </Box>
                      )}
                    </Paper>
                  );
                })}
          </Box>
        </Box>
      );
    }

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
        <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
          <Stack spacing={1} sx={{ px: 2, pt: 1.5, pb: 1, borderBottom: 1, borderColor: MOBILE_BORDER }}>
            <Stack direction="row" alignItems="center" spacing={1}>
              <Box sx={{ flex: 1 }}>{renderSearchBar('Search ASN, PO, or invoice...')}</Box>
              <Button type="button" onClick={() => setAsnDraft({})} sx={{ ...primaryBtnSx, flexShrink: 0, px: 1.5 }}>
                <Plus style={iconXs} />
                ASN
              </Button>
            </Stack>
            <HorizontalStrip>
              {stageTabs.map((st) => (
                <Button key={st} type="button" onClick={() => setAsnFilter(st)} sx={filterTabSx(asnFilter === st)}>
                  {st}
                </Button>
              ))}
            </HorizontalStrip>
          </Stack>
          <Box className="thin-scrollbar vendx-stagger" sx={mobileListScrollSx}>
            {filteredAsn.length === 0
              ? emptyCard(`No ASNs in "${asnFilter}" stage.`)
              : filteredAsn.map((asn) => {
                  const expanded = Boolean(expandedCardIds[asn.id]);
                  return (
                    <Paper key={asn.id} elevation={0} sx={{ ...cardSx, overflow: 'hidden' }}>
                      <Box
                        component="button"
                        type="button"
                        onClick={() => toggleCard(asn.id)}
                        aria-expanded={expanded}
                        sx={{
                          width: '100%',
                          textAlign: 'left',
                          p: 1.75,
                          border: 0,
                          bgcolor: 'transparent',
                          cursor: 'pointer',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 0.75,
                        }}
                      >
                        <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
                          <Typography className="tabular-nums" sx={{ fontSize: 14, fontWeight: 700 }}>
                            {asn.asnNumber}
                          </Typography>
                          <Stack direction="row" alignItems="center" spacing={1} sx={{ flexShrink: 0 }}>
                            <Typography
                              sx={{
                                fontSize: 12,
                                fontWeight: 600,
                                color: (t) =>
                                  t.palette.mode === 'dark' ? 'primary.light' : 'primary.dark',
                              }}
                            >
                              {asn.status}
                            </Typography>
                            {expanded ? (
                              <ChevronUp style={{ ...iconSm, color: '#94a3b8' }} />
                            ) : (
                              <ChevronDown style={{ ...iconSm, color: '#94a3b8' }} />
                            )}
                          </Stack>
                        </Stack>
                        <Stack
                          direction="row"
                          alignItems="center"
                          justifyContent="space-between"
                          className="tabular-nums"
                          sx={{ fontSize: 12 }}
                        >
                          <Typography component="span" sx={{ color: 'text.secondary', fontSize: 12 }}>
                            {asn.poNumber}
                          </Typography>
                          <Typography component="span" sx={{ fontWeight: 600, fontSize: 12 }}>
                            {asn.qtyDispatched} {asn.uom}
                          </Typography>
                        </Stack>
                        {showOriginAccount && asn.originBuyerName && (
                          <Typography noWrap sx={{ fontSize: 11, fontWeight: 600, color: 'primary.main' }}>
                            {asn.originBuyerName} · {asn.originAccountCode}
                          </Typography>
                        )}
                      </Box>

                      {expanded && (
                        <Box sx={{ ...expandedPanelSx, fontSize: 11, color: 'text.secondary' }} className="tabular-nums vendx-expand-in">
                          <Box sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            Invoice: {asn.invoiceNo} · Dispatched {asn.dispatchDate}
                          </Box>
                          <Box sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            Transporter: {asn.transporter} · Vehicle: {asn.vehicleNo}
                          </Box>
                          {(() => {
                            const canDownload = Boolean(asn.hasInvoicePdf);
                            const canDelete =
                              moduleFlags.invoiceRegister === 'Y' &&
                              asn.status !== 'GRN created' &&
                              asn.invoiceNo !== '-' &&
                              Boolean(onDeleteAsnInvoice);
                            if (!canDownload && !canDelete) return null;
                            const columns = canDownload && canDelete ? 2 : 1;
                            return (
                              <Box sx={mobileCardActionRowSx(columns)}>
                                {canDownload && (
                                  <Button
                                    type="button"
                                    onClick={() => onNotify(`Downloaded ${asn.asnNumber} PDF receipt`)}
                                    sx={mobileCardActionBtnSx}
                                  >
                                    Download PDF
                                  </Button>
                                )}
                                {canDelete && (
                                  <Button
                                    type="button"
                                    onClick={() => onDeleteAsnInvoice?.(asn.id)}
                                    sx={mobileCardDangerBtnSx}
                                  >
                                    <Trash2 style={iconXs} />
                                    Delete
                                  </Button>
                                )}
                              </Box>
                            );
                          })()}
                        </Box>
                      )}
                    </Paper>
                  );
                })}
          </Box>
        </Box>
      );
    }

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
        <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
          <Stack
            direction="row"
            alignItems="center"
            spacing={1}
            sx={{ px: 2, pt: 1.5, pb: 1.25, borderBottom: 1, borderColor: MOBILE_BORDER }}
          >
            <Box sx={{ flex: 1 }}>{renderSearchBar('Search inspection or PO...')}</Box>
            <Button type="button" onClick={() => setRaiseInspOpen(true)} sx={{ ...primaryBtnSx, flexShrink: 0, px: 1.5 }}>
              <Plus style={iconXs} />
              Raise QA
            </Button>
          </Stack>

          <Box className="thin-scrollbar vendx-stagger" sx={mobileListScrollSx}>
            {list.length === 0 ? (
              <Paper
                elevation={0}
                sx={{ ...cardSx, p: 3, textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 1, alignItems: 'center' }}
              >
                <ClipboardCheck style={{ ...iconLg, color: '#94a3b8' }} />
                <Typography sx={{ fontSize: 14, fontWeight: 600 }}>No Records Found</Typography>
                <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
                  No {modeLabel.toLowerCase()} inspection requests are currently queued.
                </Typography>
              </Paper>
            ) : (
              list.map((ins) => {
                const expanded = Boolean(expandedCardIds[ins.id]);
                return (
                  <Paper key={ins.id} elevation={0} sx={{ ...cardSx, overflow: 'hidden' }}>
                    <Box
                      component="button"
                      type="button"
                      onClick={() => toggleCard(ins.id)}
                      aria-expanded={expanded}
                      sx={{
                        width: '100%',
                        textAlign: 'left',
                        p: 1.75,
                        border: 0,
                        bgcolor: 'transparent',
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 0.5,
                      }}
                    >
                      <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
                        <Typography className="tabular-nums" sx={{ fontSize: 14, fontWeight: 700 }}>
                          {ins.inspectionNo}
                        </Typography>
                        <Stack direction="row" alignItems="center" spacing={1} sx={{ flexShrink: 0 }}>
                          <Typography sx={{ fontSize: 12, fontWeight: 600, color: 'warning.dark' }}>
                            {ins.status}
                          </Typography>
                          {expanded ? (
                            <ChevronUp style={{ ...iconSm, color: '#94a3b8' }} />
                          ) : (
                            <ChevronDown style={{ ...iconSm, color: '#94a3b8' }} />
                          )}
                        </Stack>
                      </Stack>
                      <Typography className="tabular-nums" sx={{ fontSize: 12, color: 'text.secondary' }}>
                        {ins.poNumber}
                      </Typography>
                      {showOriginAccount && ins.originBuyerName && (
                        <Typography noWrap sx={{ fontSize: 11, fontWeight: 600, color: 'primary.main' }}>
                          {ins.originBuyerName} · {ins.originAccountCode}
                        </Typography>
                      )}
                    </Box>
                    {expanded && (
                      <Box
                        className="tabular-nums vendx-expand-in"
                        sx={{ ...expandedPanelSx, fontSize: 11, color: 'text.secondary', gap: 0.5 }}
                      >
                        <Box>ASN: {ins.asnNumber}</Box>
                        <Box>
                          {ins.plant} · {ins.inspector} · {ins.scheduledDate}
                        </Box>
                        {ins.remarks && <Box>Remarks: {ins.remarks}</Box>}
                      </Box>
                    )}
                  </Paper>
                );
              })
            )}
          </Box>
        </Box>
      );
    }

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
        <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
          <Stack
            direction="row"
            alignItems="center"
            spacing={1}
            sx={{ px: 2, pt: 1.5, pb: 1.25, borderBottom: 1, borderColor: MOBILE_BORDER }}
          >
            <Box sx={{ flex: 1 }}>{renderSearchBar('Search PO messages...')}</Box>
            <Button type="button" onClick={() => setComposeMsgDraft({})} sx={{ ...primaryBtnSx, flexShrink: 0, px: 1.5 }}>
              <Send style={iconXs} />
              New
            </Button>
          </Stack>
          <Box className="thin-scrollbar vendx-stagger" sx={mobileListScrollSx}>
            {filteredMsgs.map((m) => {
              const expanded = Boolean(expandedCardIds[m.id]);
              return (
                <Paper key={m.id} elevation={0} sx={{ ...cardSx, overflow: 'hidden' }}>
                  <Box
                    component="button"
                    type="button"
                    onClick={() => toggleCard(m.id)}
                    aria-expanded={expanded}
                    sx={{
                      width: '100%',
                      textAlign: 'left',
                      p: 1.75,
                      border: 0,
                      bgcolor: 'transparent',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 0.75,
                    }}
                  >
                    <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
                      <Typography
                        className="tabular-nums"
                        sx={{
                          fontSize: 12,
                          fontWeight: 600,
                          color: (t) =>
                            t.palette.mode === 'dark' ? 'primary.light' : 'primary.dark',
                        }}
                      >
                        {m.referenceNo}
                      </Typography>
                      <Stack direction="row" alignItems="center" spacing={0.75} sx={{ flexShrink: 0 }}>
                        <Typography className="tabular-nums" sx={{ fontSize: 11, color: 'text.disabled' }}>
                          {m.timestamp}
                        </Typography>
                        {expanded ? (
                          <ChevronUp style={{ ...iconSm, color: '#94a3b8' }} />
                        ) : (
                          <ChevronDown style={{ ...iconSm, color: '#94a3b8' }} />
                        )}
                      </Stack>
                    </Stack>
                    <Stack direction="row" alignItems="center" spacing={0.75} sx={{ fontSize: 14, fontWeight: 600 }}>
                      <MailOpen style={{ ...iconXs, color: '#94a3b8', flexShrink: 0 }} />
                      <Typography noWrap sx={{ fontSize: 14, fontWeight: 600 }}>
                        {m.subject}
                      </Typography>
                    </Stack>
                  </Box>
                  {expanded && (
                    <Box className="vendx-expand-in" sx={{ ...expandedPanelSx, gap: 1.25 }}>
                      <Typography sx={{ fontSize: 11, color: 'text.disabled' }}>{m.sender}</Typography>
                      <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>{m.preview}</Typography>
                      <Button
                        type="button"
                        onClick={() =>
                          setComposeMsgDraft({
                            poNumber: m.referenceNo,
                            subject: `RE: ${m.subject}`,
                          })
                        }
                        sx={{ ...primaryBtnSx, width: '100%' }}
                      >
                        <Send style={iconXs} />
                        Reply to Thread
                      </Button>
                    </Box>
                  )}
                </Paper>
              );
            })}
          </Box>
        </Box>
      );
    }

    if (activeScreen === 'otg-upload') {
      return (
        <Box
          className="thin-scrollbar"
          sx={{
            flex: 1,
            overflowY: 'auto',
            px: 2,
            pt: 2,
            pb: 14,
            display: 'flex',
            flexDirection: 'column',
            gap: 2,
          }}
        >
          <Paper elevation={0} sx={{ ...cardSx, p: 2, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            <Typography sx={{ fontSize: 14, fontWeight: 700 }}>Upload OTG Documents</Typography>
            <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
              Attach signed invoices, e-Way bills, or material test certificates directly from device storage or camera.
            </Typography>
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.25 }}>
              <Button
                type="button"
                onClick={() => {
                  const name = `Invoice_Dispatch_${Math.floor(100 + Math.random() * 899)}.pdf`;
                  setUploadedFiles((prev) => [name, ...prev]);
                  onNotify(`Attached ${name}`);
                }}
                sx={{
                  minHeight: 48,
                  borderRadius: '12px',
                  border: 1,
                  borderColor: MOBILE_BORDER,
                  fontSize: 12,
                  fontWeight: 600,
                  textTransform: 'none',
                  color: 'text.primary',
                  gap: 0.75,
                }}
              >
                <FileUp style={iconSm} />
                Browse PDF
              </Button>
              <Button type="button" onClick={() => {
                const name = `GatePass_Scan_${Math.floor(100 + Math.random() * 899)}.jpg`;
                setUploadedFiles((prev) => [name, ...prev]);
                onNotify(`Captured ${name}`);
              }} sx={{ ...primaryBtnSx, minHeight: 48 }}>
                <Camera style={iconSm} />
                Scan Doc
              </Button>
            </Box>
          </Paper>

          <Paper elevation={0} sx={{ ...cardSx, overflow: 'hidden' }}>
            {uploadedFiles.map((file, idx) => (
              <Stack
                key={file}
                direction="row"
                alignItems="center"
                justifyContent="space-between"
                sx={{
                  px: 2,
                  py: 1.5,
                  fontSize: 12,
                  borderTop: idx === 0 ? 0 : 1,
                  borderColor: MOBILE_BORDER,
                }}
              >
                <Typography noWrap sx={{ fontWeight: 500, fontSize: 12 }}>
                  {file}
                </Typography>
                <Typography sx={{ fontWeight: 600, color: 'success.dark', flexShrink: 0, fontSize: 12 }}>
                  Uploaded
                </Typography>
              </Stack>
            ))}
          </Paper>
        </Box>
      );
    }

    const poPct = (v: number) => `${(v / Math.max(metrics.poStages.total, 1)) * 100}%`;
    const dot = (color: string) => (
      <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: color, flexShrink: 0 }} />
    );

    return (
      <Box
        className="thin-scrollbar"
        sx={{
          flex: 1,
          overflowY: 'auto',
          px: 2,
          pt: 1.75,
          pb: 16,
          display: 'flex',
          flexDirection: 'column',
          gap: 1.75,
        }}
      >
        {allowPo && (
        <Box
          component="button"
          type="button"
          onClick={() => onNavigate('otg-purchase-orders')}
          sx={{
            width: '100%',
            textAlign: 'left',
            ...cardSx,
            p: 2,
            display: 'flex',
            flexDirection: 'column',
            gap: 1.5,
            cursor: 'pointer',
            '&:hover': { borderColor: 'text.disabled' },
          }}
        >
          <Stack direction="row" alignItems="center" justifyContent="space-between">
            <Box>
              <Typography sx={{ fontSize: 12, fontWeight: 600, color: 'text.secondary' }}>PO Stages</Typography>
              <Typography className="tabular-nums" sx={{ fontSize: 24, fontWeight: 700, letterSpacing: '-0.02em', mt: 0.25 }}>
                {metrics.poStages.total}
              </Typography>
            </Box>
            <Stack
              direction="row"
              alignItems="center"
              spacing={0.25}
              sx={{
                fontSize: 12,
                fontWeight: 600,
                color: (t) => (t.palette.mode === 'dark' ? 'primary.light' : 'primary.dark'),
              }}
            >
              View POs <ChevronRight style={iconSm} />
            </Stack>
          </Stack>

          <Box
            sx={{
              height: 10,
              width: '100%',
              borderRadius: 999,
              bgcolor: (theme) => (theme.palette.mode === 'dark' ? '#1e293b' : '#f1f5f9'),
              overflow: 'hidden',
              display: 'flex',
            }}
          >
            <Box sx={{ width: poPct(metrics.poStages.pending), bgcolor: '#fbbf24' }} />
            <Box sx={{ width: poPct(metrics.poStages.accepted), bgcolor: '#059669' }} />
            <Box sx={{ width: poPct(metrics.poStages.rejected), bgcolor: '#ef4444' }} />
          </Box>

          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', rowGap: 1, columnGap: 2, fontSize: 12, pt: 0.25 }}>
            {[
              { label: 'Pending', value: metrics.poStages.pending, color: '#fbbf24', muted: false },
              { label: 'Accepted', value: metrics.poStages.accepted, color: '#059669', muted: false },
              { label: 'Rejected', value: metrics.poStages.rejected, color: '#ef4444', muted: false },
              { label: 'Cancelled', value: metrics.poStages.cancelled, color: '#cbd5e1', muted: true },
            ].map((row) => (
              <Stack key={row.label} direction="row" alignItems="center" justifyContent="space-between">
                <Stack
                  direction="row"
                  alignItems="center"
                  spacing={0.75}
                  sx={{ color: row.muted ? 'text.disabled' : 'text.secondary' }}
                >
                  {dot(row.color)}
                  {row.label}
                </Stack>
                <Typography
                  className="tabular-nums"
                  sx={{ fontWeight: row.muted ? 600 : 700, color: row.muted ? 'text.disabled' : 'inherit', fontSize: 12 }}
                >
                  {row.value}
                </Typography>
              </Stack>
            ))}
          </Box>
        </Box>
        )}

        {(allowExtQa || allowAsn || allowIntQa) && (
        <Box
          sx={{
            display: 'grid',
            gap: 1,
            gridTemplateColumns: `repeat(${[allowExtQa, allowAsn, allowIntQa].filter(Boolean).length}, minmax(0, 1fr))`,
          }}
        >
          {allowExtQa && (
            <Box
              component="button"
              type="button"
              onClick={() => onNavigate('otg-external-inspection')}
              sx={{
                ...cardSx,
                borderRadius: '12px',
                p: 1.5,
                textAlign: 'left',
                borderTop: 2,
                borderTopColor: '#f59e0b',
                cursor: 'pointer',
              }}
            >
              <Typography sx={{ fontSize: 11, color: 'text.secondary', lineHeight: 1.25 }}>
                Pending External
              </Typography>
              <Typography className="tabular-nums" sx={{ fontSize: 20, fontWeight: 700, mt: 0.5 }}>
                {metrics.pendingExternal}
              </Typography>
            </Box>
          )}
          {allowAsn && (
          <Box
            component="button"
            type="button"
            onClick={() => onNavigate('otg-pending-asn')}
            sx={{
              ...cardSx,
              borderRadius: '12px',
              p: 1.5,
              textAlign: 'left',
              borderTop: 2,
              borderTopColor: '#f59e0b',
              cursor: 'pointer',
            }}
          >
            <Typography sx={{ fontSize: 11, color: 'text.secondary', lineHeight: 1.25 }}>
              {pendingAsnTitle}
            </Typography>
            <Typography className="tabular-nums" sx={{ fontSize: 20, fontWeight: 700, mt: 0.5 }}>
              {metrics.pendingAsn}
            </Typography>
          </Box>
          )}
          {allowIntQa && (
            <Box
              component="button"
              type="button"
              onClick={() => onNavigate('otg-pending-internal-inspection')}
              sx={{
                ...cardSx,
                borderRadius: '12px',
                p: 1.5,
                textAlign: 'left',
                borderTop: 2,
                borderTopColor: '#f59e0b',
                cursor: 'pointer',
              }}
            >
              <Typography sx={{ fontSize: 11, color: 'text.secondary', lineHeight: 1.25 }}>
                Pending Internal
              </Typography>
              <Typography className="tabular-nums" sx={{ fontSize: 20, fontWeight: 700, mt: 0.5 }}>
                {metrics.pendingInternalInspection}
              </Typography>
            </Box>
          )}
        </Box>
        )}

        {allowDs && (
        <Box
          component="button"
          type="button"
          onClick={() => onNavigate('otg-delivery-schedules')}
          sx={{
            width: '100%',
            textAlign: 'left',
            ...cardSx,
            p: 2,
            display: 'flex',
            flexDirection: 'column',
            gap: 1.5,
            cursor: 'pointer',
          }}
        >
          <Stack direction="row" alignItems="center" justifyContent="space-between">
            <Typography sx={{ fontSize: 12, fontWeight: 600, color: 'text.secondary' }}>
              DS Stages (Delivery Schedules)
            </Typography>
            <ChevronRight style={{ ...iconSm, color: '#94a3b8' }} />
          </Stack>
          <Stack direction="row" alignItems="center" spacing={2}>
            <DonutChart
              total={metrics.dsStages.total}
              segments={[
                { label: 'Overdue', value: metrics.dsStages.overdue, color: '#EF4444' },
                { label: 'Today', value: metrics.dsStages.today, color: '#16A34A' },
                { label: 'Future', value: metrics.dsStages.future, color: '#0EA5E9' },
              ]}
            />
            <Stack spacing={1} sx={{ flex: 1, fontSize: 12 }}>
              <Stack direction="row" alignItems="center" justifyContent="space-between">
                <Stack direction="row" alignItems="center" spacing={0.75} sx={{ fontWeight: 500 }}>
                  {dot('#ef4444')} Overdue schedule
                </Stack>
                <Typography className="tabular-nums" sx={{ fontWeight: 700, fontSize: 12 }}>
                  {metrics.dsStages.overdue}
                </Typography>
              </Stack>
              <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ color: 'text.disabled' }}>
                <Stack direction="row" alignItems="center" spacing={0.75}>
                  {dot('rgba(16, 185, 129, 0.6)')} Today schedule
                </Stack>
                <Typography className="tabular-nums" sx={{ fontSize: 12 }}>
                  {metrics.dsStages.today}
                </Typography>
              </Stack>
              <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ color: 'text.disabled' }}>
                <Stack direction="row" alignItems="center" spacing={0.75}>
                  {dot('rgba(14, 165, 233, 0.6)')} Future schedule
                </Stack>
                <Typography className="tabular-nums" sx={{ fontSize: 12 }}>
                  {metrics.dsStages.future}
                </Typography>
              </Stack>
            </Stack>
          </Stack>
        </Box>
        )}

        {allowAsn && (
        <Box
          component="button"
          type="button"
          onClick={() => onNavigate('otg-asn')}
          sx={{
            width: '100%',
            textAlign: 'left',
            ...cardSx,
            p: 2,
            display: 'flex',
            flexDirection: 'column',
            gap: 1.5,
            cursor: 'pointer',
          }}
        >
          <Stack direction="row" alignItems="center" justifyContent="space-between">
            <Typography sx={{ fontSize: 12, fontWeight: 600, color: 'text.secondary' }}>ASN Stages</Typography>
            <ChevronRight style={{ ...iconSm, color: '#94a3b8' }} />
          </Stack>
          <Stack direction="row" alignItems="center" spacing={2}>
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
            <Stack spacing={0.75} sx={{ flex: 1, fontSize: 12 }}>
              <Stack direction="row" alignItems="center" justifyContent="space-between">
                <Stack direction="row" alignItems="center" spacing={0.75}>
                  {dot('#2563eb')} In transit
                </Stack>
                <Typography className="tabular-nums" sx={{ fontWeight: 700, fontSize: 12 }}>
                  {metrics.asnStages.inTransit}
                </Typography>
              </Stack>
              {moduleFlags.rr && (
                <Stack direction="row" alignItems="center" justifyContent="space-between">
                  <Stack direction="row" alignItems="center" spacing={0.75}>
                    {dot('#eab308')} Pending for RR
                  </Stack>
                  <Typography className="tabular-nums" sx={{ fontWeight: 700, fontSize: 12 }}>
                    {metrics.asnStages.pendingForRr}
                  </Typography>
                </Stack>
              )}
              {moduleFlags.grn && (
                <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ color: 'text.disabled' }}>
                  <Stack direction="row" alignItems="center" spacing={0.75}>
                    {dot('#fdba74')} Pending for GRN
                  </Stack>
                  <Typography className="tabular-nums" sx={{ fontSize: 12 }}>
                    {metrics.asnStages.pendingForGrn}
                  </Typography>
                </Stack>
              )}
              <Stack direction="row" alignItems="center" justifyContent="space-between">
                <Stack direction="row" alignItems="center" spacing={0.75}>
                  {dot('#059669')} GRN created
                </Stack>
                <Typography className="tabular-nums" sx={{ fontWeight: 700, fontSize: 12 }}>
                  {metrics.asnStages.grnCreated}
                </Typography>
              </Stack>
            </Stack>
          </Stack>
        </Box>
        )}

        {allowAsn && moduleFlags.grn && (
          <Box
            component="button"
            type="button"
            onClick={() => onNavigate('otg-asn')}
            sx={{
              width: '100%',
              textAlign: 'left',
              ...cardSx,
              p: 2,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              cursor: 'pointer',
            }}
          >
            <Box>
              <Typography sx={{ fontSize: 12, fontWeight: 600, color: 'text.secondary' }}>GRN Summary</Typography>
              <Typography className="tabular-nums" sx={{ fontSize: 14, fontWeight: 600, mt: 0.5 }}>
                {metrics.grnStages?.grnCreated ?? metrics.asnStages.grnCreated} GRN Created ·{' '}
                {metrics.grnStages?.pendingGrn ?? metrics.asnStages.pendingForGrn} Pending GRN
              </Typography>
            </Box>
            <ChevronRight style={{ ...iconSm, color: '#94a3b8' }} />
          </Box>
        )}

        {allowExtQa && (
          <Box
            component="button"
            type="button"
            onClick={() => onNavigate('otg-external-inspection')}
            sx={{
              width: '100%',
              textAlign: 'left',
              ...cardSx,
              p: 2,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              cursor: 'pointer',
            }}
          >
            <Box>
              <Typography sx={{ fontSize: 12, fontWeight: 600, color: 'text.secondary' }}>
                External Inspection
              </Typography>
              <Typography sx={{ fontSize: 14, fontWeight: 500, mt: 0.5 }}>
                {metrics.externalInspectionCount === 0
                  ? 'No Records Found'
                  : `${metrics.externalInspectionCount} active inspections`}
              </Typography>
            </Box>
            <ChevronRight style={{ ...iconSm, color: '#94a3b8' }} />
          </Box>
        )}
      </Box>
    );
  };

  return (
    <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0, position: 'relative' }}>
      {topHeaderSlot && (
        <Box
          sx={{
            flexShrink: 0,
            px: 2,
            py: 1.25,
            bgcolor: 'background.paper',
            borderBottom: 1,
            borderColor: MOBILE_BORDER,
          }}
        >
          {topHeaderSlot}
        </Box>
      )}
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        spacing={1}
        sx={{
          flexShrink: 0,
          height: 44,
          px: 1.5,
          bgcolor: (theme) =>
            theme.palette.mode === 'dark' ? 'rgba(15, 23, 42, 0.95)' : 'rgba(255, 255, 255, 0.95)',
          backdropFilter: 'blur(12px)',
          borderBottom: 1,
          borderColor: MOBILE_BORDER,
          zIndex: 10,
        }}
      >
        <Button
          type="button"
          onClick={() => setBentoOpen((v) => !v)}
          aria-expanded={bentoOpen}
          sx={{
            minHeight: 34,
            px: 1.25,
            borderRadius: '12px',
            bgcolor: (theme) =>
              theme.palette.mode === 'dark' ? 'rgba(30, 41, 59, 0.9)' : 'rgba(241, 245, 249, 0.9)',
            textTransform: 'none',
            gap: 1,
            minWidth: 0,
            color: 'text.primary',
          }}
        >
          <Box sx={{ color: (t) => (t.palette.mode === 'dark' ? 'primary.light' : 'primary.dark'), flexShrink: 0, display: 'flex' }}>{currentMenu.icon}</Box>
          <Typography noWrap sx={{ fontSize: 12, fontWeight: 700 }}>
            {currentMenu.label}
          </Typography>
          {currentMenu.count !== undefined && (
            <Typography className="tabular-nums" sx={{ fontSize: 11, fontWeight: 600, color: 'text.secondary', flexShrink: 0 }}>
              {currentMenu.count}
            </Typography>
          )}
          <ChevronDown
            style={{
              ...iconXs,
              color: '#64748b',
              flexShrink: 0,
              transform: bentoOpen ? 'rotate(180deg)' : 'none',
              transition: 'transform 150ms',
            }}
          />
        </Button>

        <Stack direction="row" alignItems="center" spacing={0.5} sx={{ flexShrink: 0 }}>
          {onSyncOtg && (
            <IconButton type="button" onClick={onSyncOtg} aria-label="Sync OTG API" title="Sync OTG Data" sx={navIconBtnSx}>
              <RefreshCw style={iconXs} className={isSyncingOtg ? 'animate-spin' : undefined} />
            </IconButton>
          )}
          <IconButton
            type="button"
            onClick={() => stepOtgScreen(-1)}
            aria-label="Previous OTG workflow"
            title="Previous OTG screen"
            sx={navIconBtnSx}
          >
            <ChevronLeft style={iconSm} />
          </IconButton>
          <IconButton
            type="button"
            onClick={() => stepOtgScreen(1)}
            aria-label="Next OTG workflow"
            title="Next OTG screen"
            sx={navIconBtnSx}
          >
            <ChevronRight style={iconSm} />
          </IconButton>
        </Stack>
      </Stack>

      <Box
        key={activeScreen}
        className="vendx-screen-tab"
        sx={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0, overflow: 'hidden' }}
      >
        {renderSubScreenBody()}
      </Box>

      {bentoOpen && (
        <>
          <Box
            component="button"
            type="button"
            aria-label="Close OTG Bento Menu"
            className="vendx-backdrop-in"
            onClick={() => setBentoOpen(false)}
            sx={{
              position: 'absolute',
              inset: 0,
              zIndex: 20,
              bgcolor: (theme) =>
                theme.palette.mode === 'dark' ? 'rgba(0,0,0,0.5)' : 'rgba(2, 6, 23, 0.2)',
              backdropFilter: 'blur(2px)',
              border: 0,
              cursor: 'pointer',
            }}
          />
          <Box
            className="thin-scrollbar vendx-pop-in"
            sx={{
              position: 'absolute',
              bottom: 132,
              left: 14,
              right: 14,
              zIndex: 30,
              borderRadius: '26px',
              bgcolor: (theme) =>
                theme.palette.mode === 'dark' ? 'rgba(15, 23, 42, 0.98)' : 'rgba(255, 255, 255, 0.98)',
              backdropFilter: 'blur(24px)',
              border: 1,
              borderColor: MOBILE_BORDER,
              boxShadow: '0 22px 50px -12px rgba(15,23,42,0.28)',
              p: 1.75,
              display: 'flex',
              flexDirection: 'column',
              gap: 1.25,
              maxHeight: '65%',
              overflowY: 'auto',
            }}
          >
            <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ px: 0.5 }}>
              <Box>
                <Typography
                  sx={{
                    fontSize: 10,
                    fontWeight: 600,
                    color: (t) => (t.palette.mode === 'dark' ? 'primary.light' : 'primary.dark'),
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                  }}
                >
                  Order to GRN
                </Typography>
                <Typography sx={{ fontSize: 12, fontWeight: 700 }}>
                  Jump Anywhere ({otgSubMenus.length} Workflows)
                </Typography>
              </Box>
              <Typography className="tabular-nums" sx={{ fontSize: 11, fontWeight: 500, color: 'text.disabled' }}>
                {currentIndex + 1} / {otgSubMenus.length}
              </Typography>
            </Stack>

            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 1 }}>
              {otgSubMenus.map((item) => {
                const active = effectiveOtgScreen === item.id;
                return (
                  <Button
                    key={item.id}
                    type="button"
                    onClick={() => jumpToOtgScreen(item.id)}
                    sx={{
                      minHeight: 74,
                      p: 1.25,
                      borderRadius: '16px',
                      border: 1,
                      textAlign: 'left',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      alignItems: 'stretch',
                      textTransform: 'none',
                      bgcolor: active ? 'text.primary' : (theme) =>
                        theme.palette.mode === 'dark' ? 'rgba(30, 41, 59, 0.7)' : 'rgba(248, 250, 252, 0.9)',
                      borderColor: active ? 'text.primary' : 'divider',
                      color: active ? 'background.paper' : 'text.primary',
                    }}
                  >
                    <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={0.5}>
                      <Box sx={{ color: active ? 'inherit' : (t) => (t.palette.mode === 'dark' ? 'primary.light' : 'primary.dark'), display: 'flex' }}>{item.icon}</Box>
                      {item.count !== undefined && (
                        <Typography
                          className="tabular-nums"
                          sx={{
                            fontSize: 12,
                            fontWeight: 700,
                            color: active
                              ? 'inherit'
                              : item.badgeTone === 'red'
                                ? 'error.main'
                                : item.badgeTone === 'amber'
                                  ? 'warning.dark'
                                  : 'text.primary',
                            opacity: active ? 0.85 : 1,
                          }}
                        >
                          {item.count}
                        </Typography>
                      )}
                    </Stack>
                    <Box sx={{ mt: 0.75 }}>
                      <Typography noWrap sx={{ fontSize: 11, fontWeight: 600, lineHeight: 1.25 }}>
                        {item.shortLabel}
                      </Typography>
                      <Typography
                        noWrap
                        sx={{
                          fontSize: 9,
                          mt: 0.25,
                          color: active ? 'inherit' : 'text.secondary',
                          opacity: active ? 0.7 : 1,
                        }}
                      >
                        {item.subtitle}
                      </Typography>
                    </Box>
                  </Button>
                );
              })}
            </Box>
          </Box>
        </>
      )}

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
    </Box>
  );
};
