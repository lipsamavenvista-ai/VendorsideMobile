import {
  CAPTURED_OTG_METRICS,
  PREVIEW_ASNS,
  PREVIEW_AUCTIONS,
  PREVIEW_DELIVERY_SCHEDULES,
  PREVIEW_INSPECTIONS,
  PREVIEW_MESSAGES,
  PREVIEW_PENDING_ASN,
  PREVIEW_PURCHASE_ORDERS,
  PREVIEW_TRANSACTIONS,
  PREVIEW_VENDOR_ACCOUNTS,
} from '../data/vendxData';
import {
  AccountDashboardMetrics,
  AccountPermission,
  AccountScopeFilter,
  AsnRecord,
  AuctionRecord,
  DeliveryScheduleRecord,
  InspectionRecord,
  ModuleAccessStatus,
  OtgDashboardMetrics,
  OtgModuleFlags,
  OtgPendingAsnItem,
  OtgSubPermissionKey,
  PurchaseOrderRecord,
  TransactionRecord,
  V3AggregatedDashboardData,
  V3NotificationItem,
  V3PendingActionItem,
  V3RecentActivityItem,
  V4QuickActionCandidate,
  V4QuickActionType,
  V4SearchResultItem,
  V4WorkItem,
  V5ActivityTimelineItem,
  V5AttentionBucket,
  V5AttentionTask,
  V5ControlCenterData,
  V5InboxItem,
  V5JourneyStage,
  VendorAccount,
  VendorMessage,
  VendorUserProfile,
  VendorWorkspaceDirectoryResponse,
  WorkspaceAccountDataBundle,
  WorkspaceModuleKey,
} from '../types/vendx';
import {
  fetchCompletedAuctions,
  fetchOngoingAuctions,
  getDefaultAuctionHost,
  resolveAuctionEntryParams,
} from './auctionApi';
import { getOtgSessionId, syncLiveOtgData } from './otgApi';
import {
  getDefaultVendxApiHost,
  getStoredVendorSessionId,
  loadLiveTransactionRegister,
  VendxApiHost,
} from './vendxTransactionApi';

/**
 * @integration-placeholder
 * Backend Multi-Account Workspace API contract:
 *
 * 1) GET ${apiHost}/v1/vendor/workspaces
 *    Headers: Authorization: Bearer <vendorListSession>
 *    Expected JSON response shape:
 *    {
 *      profile: {
 *        user_id: string,
 *        full_name: string,
 *        email: string,
 *        phone: string,
 *        designation: string,
 *        login_credential_label: string
 *      },
 *      accounts: Array<{
 *        id: string,
 *        vendor_company_name: string,
 *        account_id: string,
 *        buyer_org_name: string,
 *        buyer_org_code?: string,
 *        plant_location: string,
 *        status: 'Active' | 'Inactive' | 'Suspended',
 *        tenant_host?: 'demo.vendx.com' | 'vendor-testing187.vend-x.com',
 *        permissions: {
 *          e_sourcing: boolean,
 *          order_to_grn: boolean,
 *          auctions: boolean,
 *          notifications: boolean
 *        },
 *        module_access_status?: {
 *          e_sourcing?: 'enabled' | 'not_enabled' | 'no_access',
 *          order_to_grn?: 'enabled' | 'not_enabled' | 'no_access',
 *          auctions?: 'enabled' | 'not_enabled' | 'no_access',
 *          notifications?: 'enabled' | 'not_enabled' | 'no_access'
 *        },
 *        reasons_no_access?: {
 *          e_sourcing?: string,
 *          order_to_grn?: string,
 *          auctions?: string,
 *          notifications?: string
 *        },
 *        activity: {
 *          pending_rfqs: number,
 *          active_auctions: number,
 *          pending_purchase_orders: number,
 *          pending_asn: number,
 *          pending_actions: number
 *        },
 *        otg_flags?: {
 *          otg_inspection: 'Y' | 'N',
 *          rr: boolean,
 *          grn: boolean,
 *          invoice_register: 'Y' | 'N'
 *        },
 *        unread_notifications?: number
 *      }>
 *    }
 *
 * 2) POST ${apiHost}/v1/vendor/workspaces/switch
 *    Body: { account_id: string }
 *    Updates server-side active vendor tenant context without rotating user login credentials.
 */

interface RawBackendWorkspaceAccount {
  id?: string | number;
  vendor_company_name?: string;
  vendorCompanyName?: string;
  account_id?: string;
  accountId?: string;
  buyer_org_name?: string;
  buyerOrgName?: string;
  buyer_org_code?: string;
  buyerOrgCode?: string;
  plant_location?: string;
  plantLocation?: string;
  status?: string;
  tenant_host?: 'demo.vendx.com' | 'vendor-testing187.vend-x.com';
  permissions?: Record<string, boolean>;
  module_access_status?: Record<string, ModuleAccessStatus>;
  reasons_no_access?: Record<string, string>;
  activity?: Record<string, number>;
  otg_flags?: {
    otg_inspection?: 'Y' | 'N';
    rr?: boolean;
    grn?: boolean;
    invoice_register?: 'Y' | 'N';
  };
  unread_notifications?: number;
}

const EMPTY_OTG_METRICS: OtgDashboardMetrics = {
  poStages: { total: 0, pending: 0, accepted: 0, rejected: 0, cancelled: 0 },
  dsStages: { total: 0, overdue: 0, today: 0, future: 0 },
  pendingExternal: 0,
  pendingAsn: 0,
  pendingInternalInspection: 0,
  asnStages: { total: 0, inTransit: 0, pendingForRr: 0, pendingForGrn: 0, grnCreated: 0 },
  grnStages: { total: 0, pendingGrn: 0, grnCreated: 0 },
  externalInspectionCount: 0,
};

const DEFAULT_FALLBACK_PROFILE: VendorUserProfile = {
  userId: 'RP00002-USR',
  fullName: 'Rakesh Patel',
  initials: 'RP',
  email: 'rakesh.mavenvista@yahoo.com',
  phone: '+91 98250 11204',
  designation: 'Vendor Representative · Key Accounts',
  loginCredentialLabel: 'rakesh.mavenvista@yahoo.com',
  sessionSource: 'preview',
};

function normalizeStatus(raw?: string): VendorAccount['status'] {
  const lower = (raw ?? '').trim().toLowerCase();
  if (lower === 'suspended') return 'Suspended';
  if (lower === 'inactive' || lower === 'disabled') return 'Inactive';
  return 'Active';
}

function normalizeBackendAccount(raw: RawBackendWorkspaceAccount, idx: number): VendorAccount {
  const p = raw.permissions ?? {};
  const perms: Record<WorkspaceModuleKey, boolean> = {
    eSourcing: Boolean(p.eSourcing ?? p.e_sourcing),
    orderToGrn: Boolean(p.orderToGrn ?? p.order_to_grn),
    auctions: Boolean(p.auctions),
    notifications: Boolean(p.notifications ?? true),
  };

  const mas = raw.module_access_status;
  const moduleAccessStatus: Partial<Record<WorkspaceModuleKey, ModuleAccessStatus>> | undefined = mas
    ? {
        ...(mas.e_sourcing ? { eSourcing: mas.e_sourcing } : {}),
        ...(mas.order_to_grn ? { orderToGrn: mas.order_to_grn } : {}),
        ...(mas.auctions ? { auctions: mas.auctions } : {}),
        ...(mas.notifications ? { notifications: mas.notifications } : {}),
      }
    : undefined;

  const rna = raw.reasons_no_access;
  const reasonsNoAccess: Partial<Record<WorkspaceModuleKey, string>> | undefined = rna
    ? {
        ...(rna.e_sourcing ? { eSourcing: rna.e_sourcing } : {}),
        ...(rna.order_to_grn ? { orderToGrn: rna.order_to_grn } : {}),
        ...(rna.auctions ? { auctions: rna.auctions } : {}),
        ...(rna.notifications ? { notifications: rna.notifications } : {}),
      }
    : undefined;

  const act = raw.activity ?? {};
  const pendingRfqs = perms.eSourcing ? Number(act.pending_rfqs ?? act.pendingRfqs ?? 0) : 0;
  const activeAuctions = perms.auctions ? Number(act.active_auctions ?? act.activeAuctions ?? 0) : 0;
  const pendingPurchaseOrders = perms.orderToGrn
    ? Number(act.pending_purchase_orders ?? act.pendingPurchaseOrders ?? 0)
    : 0;
  const pendingAsn = perms.orderToGrn ? Number(act.pending_asn ?? act.pendingAsn ?? 0) : 0;
  const pendingActions = Number(
    act.pending_actions ??
      act.pendingActions ??
      pendingRfqs + activeAuctions + pendingPurchaseOrders + pendingAsn
  );

  return {
    id: String(raw.id ?? `ws-${idx}`),
    vendorCompanyName: String(raw.vendorCompanyName ?? raw.vendor_company_name ?? 'Vendor Account'),
    accountId: String(raw.accountId ?? raw.account_id ?? `ACC-${idx}`),
    buyerOrgName: String(raw.buyerOrgName ?? raw.buyer_org_name ?? 'Buyer Organization'),
    buyerOrgCode: raw.buyerOrgCode ?? raw.buyer_org_code,
    plantLocation: String(raw.plantLocation ?? raw.plant_location ?? 'Primary Plant'),
    status: normalizeStatus(raw.status),
    tenantHost: raw.tenant_host,
    permissions: perms,
    moduleAccessStatus,
    reasonsNoAccess,
    activity: {
      pendingRfqs,
      activeAuctions,
      pendingPurchaseOrders,
      pendingAsn,
      pendingActions,
    },
    otgFlags: raw.otg_flags
      ? {
          otgInspection: raw.otg_flags.otg_inspection ?? 'Y',
          rr: Boolean(raw.otg_flags.rr ?? true),
          grn: Boolean(raw.otg_flags.grn ?? true),
          invoiceRegister: raw.otg_flags.invoice_register ?? 'Y',
        }
      : undefined,
    unreadNotifications: raw.unread_notifications,
  };
}

export async function fetchVendorWorkspaces(
  apiHost: VendxApiHost = getDefaultVendxApiHost()
): Promise<VendorWorkspaceDirectoryResponse> {
  const sessionId = getStoredVendorSessionId();
  const otgSession = getOtgSessionId();

  // Attempt live multi-account workspace endpoint when an authenticated session is available
  if (sessionId) {
    try {
      const res = await fetch(`${apiHost}/v1/vendor/workspaces`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${sessionId}`,
          Accept: 'application/json',
        },
      });
      if (res.ok) {
        const json = (await res.json()) as {
          profile?: Record<string, string>;
          accounts?: RawBackendWorkspaceAccount[];
        };
        if (Array.isArray(json.accounts)) {
          const fullName = json.profile?.full_name ?? DEFAULT_FALLBACK_PROFILE.fullName;
          const initials = fullName
            .split(/\s+/)
            .filter(Boolean)
            .slice(0, 2)
            .map((p) => p[0]?.toUpperCase() ?? '')
            .join('') || 'RP';
          return {
            profile: {
              userId: String(json.profile?.user_id ?? DEFAULT_FALLBACK_PROFILE.userId),
              fullName,
              initials,
              email: json.profile?.email ?? DEFAULT_FALLBACK_PROFILE.email,
              phone: json.profile?.phone ?? DEFAULT_FALLBACK_PROFILE.phone,
              designation: json.profile?.designation ?? DEFAULT_FALLBACK_PROFILE.designation,
              loginCredentialLabel:
                json.profile?.login_credential_label ??
                json.profile?.email ??
                DEFAULT_FALLBACK_PROFILE.loginCredentialLabel,
              sessionSource: 'live',
            },
            accounts: json.accounts.map(normalizeBackendAccount),
            source: 'live_api',
          };
        }
      }
    } catch {
      // Fall back cleanly to documented workspace configuration below
    }
  }

  // Simulated short async boundary so UI loading skeletons and retry transitions remain authentic
  await new Promise((resolve) => setTimeout(resolve, 260));

  return {
    profile: {
      ...DEFAULT_FALLBACK_PROFILE,
      sessionSource: sessionId || otgSession ? 'live' : 'preview',
    },
    accounts: PREVIEW_VENDOR_ACCOUNTS,
    source: 'preview_fallback',
  };
}

export function deriveAccountDashboardMetrics(
  account: VendorAccount,
  transactions: TransactionRecord[],
  otgMetrics: OtgDashboardMetrics,
  otgFlags: OtgModuleFlags,
  inspections: InspectionRecord[],
  auctions: AuctionRecord[]
): AccountDashboardMetrics {
  const totalRfqs = account.permissions.eSourcing ? transactions.length : 0;
  const ongoingRfqs = account.permissions.eSourcing
    ? transactions.filter((t) => t.transactionStatus === 'Ongoing').length
    : 0;
  const closedRfqs = account.permissions.eSourcing
    ? transactions.filter(
        (t) =>
          t.transactionStatus === 'Closed' ||
          t.transactionStatus === 'Expired' ||
          t.transactionStatus === 'EXPIRED'
      ).length
    : 0;
  const pendingQuotations = account.permissions.eSourcing
    ? transactions.filter(
        (t) =>
          t.lastAction.toLowerCase() === 'pending' ||
          t.quotationRefNo.toLowerCase() === 'submit quote'
      ).length
    : 0;

  const ongoingAuctions = account.permissions.auctions
    ? auctions.filter((a) => a.status === 'Live').length
    : 0;
  const upcomingAuctions = account.permissions.auctions
    ? auctions.filter((a) => a.status === 'Scheduled' || a.status === 'Paused').length
    : 0;
  const completedAuctions = account.permissions.auctions
    ? auctions.filter((a) => a.status === 'Closed' || a.status === 'Awarded').length
    : 0;

  const jointCount =
    account.permissions.orderToGrn && otgFlags.otgInspection === 'Y'
      ? inspections.filter((i) => i.type === 'Internal & Joint').length
      : 0;

  return {
    eSourcing: {
      totalRfqs,
      ongoingRfqs,
      closedRfqs,
      pendingQuotations,
    },
    auctions: {
      ongoingAuctions,
      upcomingAuctions,
      completedAuctions,
      liveBiddingAccess: account.permissions.auctions && account.status === 'Active',
    },
    orderToGrn: {
      pendingPos: account.permissions.orderToGrn ? otgMetrics.poStages.pending : 0,
      acceptedPos: account.permissions.orderToGrn ? otgMetrics.poStages.accepted : 0,
      rejectedPos: account.permissions.orderToGrn ? otgMetrics.poStages.rejected : 0,
      deliverySchedules: account.permissions.orderToGrn ? otgMetrics.dsStages.total : 0,
      pendingAsn: account.permissions.orderToGrn ? otgMetrics.pendingAsn : 0,
      grnCreated: account.permissions.orderToGrn
        ? otgMetrics.grnStages?.grnCreated ?? otgMetrics.asnStages.grnCreated
        : 0,
      grnPending: account.permissions.orderToGrn
        ? otgMetrics.grnStages?.pendingGrn ?? otgMetrics.asnStages.pendingForGrn
        : 0,
    },
    quality: {
      externalInspections:
        account.permissions.orderToGrn && otgFlags.otgInspection === 'Y'
          ? otgMetrics.pendingExternal || otgMetrics.externalInspectionCount
          : 0,
      pendingInternalQa:
        account.permissions.orderToGrn && otgFlags.otgInspection === 'Y'
          ? otgMetrics.pendingInternalInspection
          : 0,
      jointQa: jointCount,
      enabled: account.permissions.orderToGrn && otgFlags.otgInspection !== 'N',
    },
  };
}

function buildAccountScopedPreviewBundle(
  account: VendorAccount
): Omit<WorkspaceAccountDataBundle, 'dashboardMetrics'> {
  const defaultFlags: OtgModuleFlags = account.otgFlags ?? {
    otgInspection: account.permissions.orderToGrn ? 'Y' : 'N',
    rr: account.permissions.orderToGrn,
    grn: account.permissions.orderToGrn,
    invoiceRegister: account.permissions.orderToGrn ? 'Y' : 'N',
  };

  if (account.id === 'acc-godrej-vikhroli') {
    const transactions: TransactionRecord[] = PREVIEW_TRANSACTIONS.slice(0, 5).map((tx, idx) => ({
      ...tx,
      id: `vk-${tx.id}`,
      rfqNo: tx.rfqNo.replace('AHMVendx RM', 'GODREJ-VK'),
      destinationName: 'Godrej Agrovet Ltd · Vikhroli Plant-GVP01',
      destinationCode: 'GVP01',
      transactionStatus: idx < 2 ? 'Ongoing' : idx === 2 ? 'Closed' : tx.transactionStatus,
      rfqDate: idx < 2 ? `2${8 - idx}/11/2026` : tx.rfqDate,
      validityDate: idx < 2 ? `1${8 + idx}/12/2026` : tx.validityDate,
      lastAction: idx < 2 ? 'Pending' : idx === 2 ? 'Off. Quoted' : tx.lastAction,
      quotationRefNo: idx < 2 ? 'Submit Quote' : idx === 2 ? 'QT-2026-VK-8841' : tx.quotationRefNo,
    }));

    const purchaseOrders: PurchaseOrderRecord[] = [
      {
        ...PREVIEW_PURCHASE_ORDERS[0],
        id: 'vk-po-1',
        poNumber: 'PO-46002190',
        plantName: 'Godrej Agrovet · Vikhroli Plant',
        plantCode: 'GVP-01',
        itemSummary: 'Corrugated Outer Shipping Boxes · 5-Ply',
        totalValue: 'INR 9,15,400',
        status: 'Pending',
        vendorCode: account.accountId,
      },
      {
        ...PREVIEW_PURCHASE_ORDERS[2],
        id: 'vk-po-2',
        poNumber: 'PO-46002175',
        plantName: 'Godrej Agrovet · Vikhroli Plant',
        plantCode: 'GVP-01',
        itemSummary: 'Food-Grade HDPE Jerry Cans · 25L',
        totalValue: 'INR 6,48,000',
        status: 'Accepted',
        vendorCode: account.accountId,
      },
    ];

    const pendingAsnItems: OtgPendingAsnItem[] = PREVIEW_PENDING_ASN.slice(1, 3).map((item) => ({
      ...item,
      id: `vk-${item.id}`,
      poNumber: item.poNumber.replace('PO-4500', 'PO-4600'),
      plant: 'Godrej Agrovet Vikhroli Plant (GVP-01)',
      vendorCode: account.accountId,
    }));

    const deliverySchedules: DeliveryScheduleRecord[] = PREVIEW_DELIVERY_SCHEDULES.slice(0, 2).map(
      (ds) => ({
        ...ds,
        id: `vk-${ds.id}`,
        poNumber: ds.poNumber.replace('PO-4500', 'PO-4600'),
        plant: 'Godrej Agrovet Vikhroli Plant',
      })
    );

    const asns: AsnRecord[] = PREVIEW_ASNS.slice(0, 2).map((asn) => ({
      ...asn,
      id: `vk-${asn.id}`,
      asnNumber: asn.asnNumber.replace('550', '610').replace('548', '609'),
      poNumber: asn.poNumber.replace('PO-4500', 'PO-4600'),
    }));

    const messages: VendorMessage[] = [
      {
        id: 'vk-msg-1',
        subject: 'Vikhroli Plant Dispatch Window · PO-46002190',
        referenceNo: 'PO-46002190',
        sender: 'Godrej Agrovet Receiving Desk',
        timestamp: 'Today · 09:30',
        unread: true,
        preview: 'Please confirm acknowledgement for PO-46002190 before end of shift.',
      },
    ];

    return {
      accountId: account.id,
      transactions: account.permissions.eSourcing ? transactions : [],
      otgMetrics: account.permissions.orderToGrn
        ? {
            poStages: { total: 18, pending: 12, accepted: 6, rejected: 0, cancelled: 0 },
            dsStages: { total: 6, overdue: 2, today: 2, future: 2 },
            pendingExternal: 1,
            pendingAsn: 8,
            pendingInternalInspection: 0,
            asnStages: { total: 10, inTransit: 3, pendingForRr: 4, pendingForGrn: 1, grnCreated: 2 },
            grnStages: { total: 10, pendingGrn: 1, grnCreated: 2 },
            externalInspectionCount: 1,
          }
        : EMPTY_OTG_METRICS,
      otgFlags: defaultFlags,
      purchaseOrders: account.permissions.orderToGrn ? purchaseOrders : [],
      pendingAsnItems: account.permissions.orderToGrn ? pendingAsnItems : [],
      deliverySchedules: account.permissions.orderToGrn ? deliverySchedules : [],
      asns: account.permissions.orderToGrn ? asns : [],
      inspections:
        account.permissions.orderToGrn && defaultFlags.otgInspection === 'Y'
          ? PREVIEW_INSPECTIONS
          : [],
      messages,
      auctions: [], // Explicitly empty when auctions permission is false
      unreadNotifications: account.unreadNotifications ?? 2,
    };
  }

  if (account.id === 'acc-tata-sanand') {
    const purchaseOrders: PurchaseOrderRecord[] = [
      {
        id: 'tml-po-1',
        poNumber: 'PO-TML-890412',
        poDate: '29/11/2026',
        plantName: 'Tata Motors · Sanand PV Complex',
        plantCode: 'TML-SND',
        itemSummary: 'Stamped Chassis Cross-Member Sub-Assembly',
        lineCount: 6,
        totalValue: 'INR 34,90,000',
        status: 'Pending',
        deliveryDueDate: '06/12/2026',
        incoterms: 'JIT Plant Gate 3',
        buyerContact: 'Siddharth Joshi',
        vendorCode: account.accountId,
        companyCode: 'TML-PV',
      },
      {
        id: 'tml-po-2',
        poNumber: 'PO-TML-890398',
        poDate: '24/11/2026',
        plantName: 'Tata Motors · Sanand PV Complex',
        plantCode: 'TML-SND',
        itemSummary: 'E-Coated Battery Tray Mounting Bracket Set',
        lineCount: 4,
        totalValue: 'INR 15,20,000',
        status: 'Accepted',
        deliveryDueDate: '03/12/2026',
        incoterms: 'DAP Sanand Line 2',
        buyerContact: 'Siddharth Joshi',
        vendorCode: account.accountId,
        companyCode: 'TML-PV',
        salesOrderNo: 'SO-TML-4410',
        acceptanceRemarks: 'Committed lot dispatch via dedicated milk-run carrier',
      },
    ];

    const pendingAsnItems: OtgPendingAsnItem[] = [
      {
        id: 'tml-pasn-1',
        poId: 'tml-po-2',
        poNumber: 'PO-TML-890398',
        poDate: '24/11/2026',
        lineItemId: 'tml-li-10',
        materialCode: 'TML-EV-BKT-04',
        materialName: 'E-Coated Battery Tray Mounting Bracket Set',
        poQty: 1000,
        asnQty: 400,
        pendingQty: 600,
        uom: 'SET',
        plant: 'Tata Motors Sanand Complex (TML-SND)',
        vendorCode: account.accountId,
      },
    ];

    const deliverySchedules: DeliveryScheduleRecord[] = [
      {
        id: 'tml-ds-1',
        scheduleNo: 'DS-TML-4012',
        poNumber: 'PO-TML-890398',
        lineItemId: 'tml-li-10',
        materialCode: 'TML-EV-BKT-04',
        materialName: 'E-Coated Battery Tray Mounting Bracket Set',
        scheduledQty: 600,
        pendingQty: 600,
        uom: 'SET',
        dueDate: '02/12/2026',
        status: 'Today',
        plant: 'Tata Motors · Sanand PV Complex',
      },
    ];

    const asns: AsnRecord[] = [
      {
        id: 'tml-asn-1',
        asnNumber: 'ASN-TML-26-901',
        poNumber: 'PO-TML-890398',
        invoiceNo: 'INV/TML/26/884',
        dispatchDate: '29/11/2026',
        vehicleNo: 'GJ-01-HT-9021',
        transporter: 'Safexpress Auto',
        qtyDispatched: 400,
        uom: 'SET',
        status: 'Pending for RR',
        hasInvoicePdf: true,
      },
    ];

    const messages: VendorMessage[] = [
      {
        id: 'tml-msg-1',
        subject: 'JIT Gate Pass & Invoice Match · PO-TML-890398',
        referenceNo: 'PO-TML-890398',
        sender: 'Tata Motors Sanand Supply Chain',
        timestamp: 'Today · 08:15',
        unread: true,
        preview: 'Submit remaining 600 SET ASN with GST e-Invoice PDF prior to Gate 3 arrival.',
      },
    ];

    return {
      accountId: account.id,
      transactions: [], // No eSourcing access
      otgMetrics: {
        poStages: { total: 24, pending: 19, accepted: 5, rejected: 0, cancelled: 0 },
        dsStages: { total: 9, overdue: 1, today: 5, future: 3 },
        pendingExternal: 0,
        pendingAsn: 14,
        pendingInternalInspection: 0,
        asnStages: { total: 11, inTransit: 4, pendingForRr: 5, pendingForGrn: 1, grnCreated: 1 },
        grnStages: { total: 11, pendingGrn: 1, grnCreated: 1 },
        externalInspectionCount: 0,
      },
      otgFlags: defaultFlags,
      purchaseOrders,
      pendingAsnItems,
      deliverySchedules,
      asns,
      inspections: [],
      messages,
      auctions: [], // No auction access
      unreadNotifications: account.unreadNotifications ?? 1,
    };
  }

  if (account.status !== 'Active') {
    return {
      accountId: account.id,
      transactions: [],
      otgMetrics: EMPTY_OTG_METRICS,
      otgFlags: defaultFlags,
      purchaseOrders: [],
      pendingAsnItems: [],
      deliverySchedules: [],
      asns: [],
      inspections: [],
      messages: [
        {
          id: `${account.id}-msg`,
          subject: `${account.buyerOrgName} · Account ${account.status}`,
          referenceNo: account.accountId,
          sender: 'Vendor Compliance & Onboarding Desk',
          timestamp: 'Today',
          unread: account.status === 'Suspended',
          preview:
            account.reasonsNoAccess?.auctions ??
            `Workspace ${account.accountId} is currently ${account.status.toLowerCase()}.`,
        },
      ],
      auctions: [],
      unreadNotifications: account.unreadNotifications ?? 0,
    };
  }

  // Primary full-access workspace (Godrej Consumer Products Ltd · Matoda)
  return {
    accountId: account.id,
    transactions: account.permissions.eSourcing ? PREVIEW_TRANSACTIONS : [],
    otgMetrics: account.permissions.orderToGrn ? CAPTURED_OTG_METRICS : EMPTY_OTG_METRICS,
    otgFlags: defaultFlags,
    purchaseOrders: account.permissions.orderToGrn ? PREVIEW_PURCHASE_ORDERS : [],
    pendingAsnItems: account.permissions.orderToGrn ? PREVIEW_PENDING_ASN : [],
    deliverySchedules: account.permissions.orderToGrn ? PREVIEW_DELIVERY_SCHEDULES : [],
    asns: account.permissions.orderToGrn ? PREVIEW_ASNS : [],
    inspections: account.permissions.orderToGrn ? PREVIEW_INSPECTIONS : [],
    messages: PREVIEW_MESSAGES,
    auctions: account.permissions.auctions ? PREVIEW_AUCTIONS : [],
    unreadNotifications: account.unreadNotifications ?? 3,
  };
}

export async function loadWorkspaceAccountBundle(
  account: VendorAccount,
  apiHost: VendxApiHost = getDefaultVendxApiHost()
): Promise<WorkspaceAccountDataBundle> {
  const baseBundle = buildAccountScopedPreviewBundle(account);
  const otgSession = getOtgSessionId();
  const trSession = getStoredVendorSessionId();
  const auctionEntry = resolveAuctionEntryParams();

  // Optional live enrichment strictly gated by the account's backend permissions
  const [trRes, otgRes, aucRes] = await Promise.allSettled([
    account.permissions.eSourcing && trSession
      ? loadLiveTransactionRegister(apiHost)
      : Promise.resolve(null),
    account.permissions.orderToGrn && otgSession && account.tenantHost
      ? syncLiveOtgData(account.tenantHost, baseBundle.otgFlags, baseBundle.otgMetrics)
      : Promise.resolve(null),
    account.permissions.auctions && (auctionEntry.id || auctionEntry.v)
      ? Promise.all([
          fetchOngoingAuctions(getDefaultAuctionHost()),
          fetchCompletedAuctions(getDefaultAuctionHost()),
        ])
      : Promise.resolve(null),
  ]);

  let transactions = baseBundle.transactions;
  if (trRes.status === 'fulfilled' && trRes.value && trRes.value.records.length > 0) {
    transactions = trRes.value.records;
  }

  let otgMetrics = baseBundle.otgMetrics;
  let purchaseOrders = baseBundle.purchaseOrders;
  let pendingAsnItems = baseBundle.pendingAsnItems;
  let deliverySchedules = baseBundle.deliverySchedules;
  let asns = baseBundle.asns;
  let inspections = baseBundle.inspections;
  let messages = baseBundle.messages;

  if (otgRes.status === 'fulfilled' && otgRes.value) {
    otgMetrics = otgRes.value.metrics;
    if (otgRes.value.purchaseOrders) purchaseOrders = otgRes.value.purchaseOrders;
    if (otgRes.value.pendingAsn) pendingAsnItems = otgRes.value.pendingAsn;
    if (otgRes.value.deliverySchedules) deliverySchedules = otgRes.value.deliverySchedules;
    if (otgRes.value.asns) asns = otgRes.value.asns;
    if (otgRes.value.inspections) inspections = otgRes.value.inspections;
    if (otgRes.value.messages) messages = otgRes.value.messages;
  }

  let auctions = baseBundle.auctions;
  if (aucRes.status === 'fulfilled' && aucRes.value) {
    const combined = [...aucRes.value[0], ...aucRes.value[1]];
    if (combined.length > 0 && account.permissions.auctions) {
      auctions = combined;
    }
  }

  const stampOrigin = <T extends object>(item: T): T => ({
    ...item,
    originAccountId: account.id,
    originAccountCode: account.accountId,
    originBuyerName: account.buyerOrgName,
    originPlant: account.plantLocation,
  });

  const scopedTransactions = (account.permissions.eSourcing ? transactions : []).map((t) => ({
    ...t,
    originAccountId: account.id,
    originAccountCode: account.accountId,
    originVendorName: account.vendorCompanyName,
    originBuyerName: account.buyerOrgName,
    originPlant: account.plantLocation,
  }));
  const scopedOtgMetrics = account.permissions.orderToGrn ? otgMetrics : EMPTY_OTG_METRICS;
  const scopedPurchaseOrders = (account.permissions.orderToGrn ? purchaseOrders : []).map(stampOrigin);
  const scopedPendingAsn = (account.permissions.orderToGrn ? pendingAsnItems : []).map(stampOrigin);
  const scopedSchedules = (account.permissions.orderToGrn ? deliverySchedules : []).map(stampOrigin);
  const scopedAsns = (account.permissions.orderToGrn ? asns : []).map(stampOrigin);
  const scopedInspections = (account.permissions.orderToGrn ? inspections : []).map(stampOrigin);
  const scopedMessages = messages.map(stampOrigin);
  const scopedAuctions = (account.permissions.auctions ? auctions : []).map(stampOrigin);

  return {
    ...baseBundle,
    transactions: scopedTransactions,
    otgMetrics: scopedOtgMetrics,
    purchaseOrders: scopedPurchaseOrders,
    pendingAsnItems: scopedPendingAsn,
    deliverySchedules: scopedSchedules,
    asns: scopedAsns,
    inspections: scopedInspections,
    messages: scopedMessages,
    auctions: scopedAuctions,
    dashboardMetrics: deriveAccountDashboardMetrics(
      account,
      scopedTransactions,
      scopedOtgMetrics,
      baseBundle.otgFlags,
      scopedInspections,
      scopedAuctions
    ),
  };
}

export function resolveAccountPermissions(account: VendorAccount): AccountPermission {
  const isActive = account.status === 'Active';
  const otgEnabled = isActive && account.permissions.orderToGrn;
  const inspEnabled =
    otgEnabled && (account.otgFlags?.otgInspection ?? (otgEnabled ? 'Y' : 'N')) === 'Y';
  const sub = account.otgPermissions ?? {};

  return {
    accountId: account.id,
    status: account.status,
    esourcing: isActive && account.permissions.eSourcing,
    otg: otgEnabled,
    po: otgEnabled && (sub.po ?? true),
    ds: otgEnabled && (sub.ds ?? true),
    asn: otgEnabled && (sub.asn ?? true),
    externalInspection: otgEnabled && (sub.externalInspection ?? inspEnabled),
    internalQA: otgEnabled && (sub.internalQA ?? inspEnabled),
    jointQA: otgEnabled && (sub.jointQA ?? inspEnabled),
    auctions: isActive && account.permissions.auctions,
    notifications: account.status !== 'Inactive' && account.permissions.notifications,
  };
}

export async function loadAllWorkspaceBundles(
  accounts: VendorAccount[],
  apiHost: VendxApiHost = getDefaultVendxApiHost()
): Promise<Record<string, WorkspaceAccountDataBundle>> {
  const entries = await Promise.all(
    accounts.map(async (acc) => {
      const bundle = await loadWorkspaceAccountBundle(acc, apiHost);
      return [acc.id, bundle] as const;
    })
  );
  return Object.fromEntries(entries);
}

export function deriveV3Notifications(
  accounts: VendorAccount[],
  permissionsByAccountId: Record<string, AccountPermission>,
  bundlesByAccountId: Record<string, WorkspaceAccountDataBundle>,
  readNotificationIds: Record<string, boolean>,
  scopeFilter: AccountScopeFilter = 'all'
): V3NotificationItem[] {
  const targetAccounts =
    scopeFilter === 'all' ? accounts : accounts.filter((a) => a.id === scopeFilter);

  const items: V3NotificationItem[] = [];

  for (const acc of targetAccounts) {
    const perm = permissionsByAccountId[acc.id] ?? resolveAccountPermissions(acc);
    if (!perm.notifications) continue;
    const bundle = bundlesByAccountId[acc.id];
    if (!bundle) continue;

    if (perm.esourcing) {
      const pendingRfq = bundle.transactions.find(
        (t) =>
          t.lastAction.toLowerCase() === 'pending' ||
          t.quotationRefNo.toLowerCase() === 'submit quote'
      );
      if (pendingRfq) {
        const id = `v3-notif-rfq-${acc.id}-${pendingRfq.id}`;
        items.push({
          id,
          type: 'RFQ',
          title: `Quotation Pending · ${pendingRfq.rfqNo}`,
          description: `${pendingRfq.categoryName ?? 'Material Supply'} due ${pendingRfq.validityDate}`,
          accountId: acc.id,
          accountCode: acc.accountId,
          buyerOrgName: acc.buyerOrgName,
          plantLocation: acc.plantLocation,
          transactionRef: pendingRfq.rfqNo,
          timestamp: 'Today · 10:40',
          unread: !readNotificationIds[id],
          targetScreen: 'transaction-detail',
          targetModule: 'esourcing',
          recordId: pendingRfq.id,
          requiredModule: 'eSourcing',
        });
      }
    }

    if (perm.po) {
      const pendingPo = bundle.purchaseOrders.find((p) => p.status === 'Pending');
      if (pendingPo) {
        const id = `v3-notif-po-${acc.id}-${pendingPo.id}`;
        items.push({
          id,
          type: 'PO',
          title: `PO Acknowledgement Required · ${pendingPo.poNumber}`,
          description: `${pendingPo.itemSummary} (${pendingPo.totalValue})`,
          accountId: acc.id,
          accountCode: acc.accountId,
          buyerOrgName: acc.buyerOrgName,
          plantLocation: acc.plantLocation,
          transactionRef: pendingPo.poNumber,
          timestamp: 'Today · 09:50',
          unread: !readNotificationIds[id],
          targetScreen: 'otg-po-detail',
          targetModule: 'otg',
          recordId: pendingPo.id,
          requiredModule: 'orderToGrn',
          requiredOtgSub: 'po',
        });
      }
    }

    if (perm.ds && bundle.otgMetrics.dsStages.overdue > 0) {
      const overdueDs = bundle.deliverySchedules.find((d) => d.status === 'Overdue') ?? bundle.deliverySchedules[0];
      const id = `v3-notif-ds-${acc.id}`;
      items.push({
        id,
        type: 'Delivery',
        title: `${bundle.otgMetrics.dsStages.overdue} Overdue Delivery Schedule${bundle.otgMetrics.dsStages.overdue > 1 ? 's' : ''}`,
        description: overdueDs
          ? `${overdueDs.scheduleNo} · ${overdueDs.materialName} (${overdueDs.pendingQty} ${overdueDs.uom})`
          : `${bundle.otgMetrics.dsStages.today} due today across plant schedules`,
        accountId: acc.id,
        accountCode: acc.accountId,
        buyerOrgName: acc.buyerOrgName,
        plantLocation: acc.plantLocation,
        transactionRef: overdueDs?.scheduleNo ?? acc.accountId,
        timestamp: 'Today · 09:15',
        unread: !readNotificationIds[id],
        targetScreen: 'otg-delivery-schedules',
        targetModule: 'otg',
        recordId: overdueDs?.id,
        requiredModule: 'orderToGrn',
        requiredOtgSub: 'ds',
      });
    }

    if (perm.asn && bundle.pendingAsnItems.length > 0) {
      const pasn = bundle.pendingAsnItems[0];
      const id = `v3-notif-asn-${acc.id}-${pasn.id}`;
      items.push({
        id,
        type: 'ASN',
        title: `Pending ASN Dispatch · ${pasn.poNumber}`,
        description: `${pasn.pendingQty} ${pasn.uom} ready for ASN / Invoice submission`,
        accountId: acc.id,
        accountCode: acc.accountId,
        buyerOrgName: acc.buyerOrgName,
        plantLocation: acc.plantLocation,
        transactionRef: pasn.poNumber,
        timestamp: 'Yesterday · 17:20',
        unread: !readNotificationIds[id],
        targetScreen: 'otg-pending-asn',
        targetModule: 'otg',
        recordId: pasn.id,
        requiredModule: 'orderToGrn',
        requiredOtgSub: 'asn',
      });
    }

    if (perm.auctions) {
      const liveAuc = bundle.auctions.find((a) => a.status === 'Live' && a.vendorStatus !== 20);
      if (liveAuc) {
        const id = `v3-notif-auc-${acc.id}-${liveAuc.id}`;
        items.push({
          id,
          type: 'Auction',
          title: `Live Auction Active · ${liveAuc.auctionNumber}`,
          description: `${liveAuc.auctionName} (${liveAuc.auctionCategory})`,
          accountId: acc.id,
          accountCode: acc.accountId,
          buyerOrgName: acc.buyerOrgName,
          plantLocation: acc.plantLocation,
          transactionRef: liveAuc.auctionNumber,
          timestamp: 'Live Now',
          unread: !readNotificationIds[id],
          targetScreen: 'auction-detail',
          targetModule: 'auction',
          recordId: liveAuc.id,
          requiredModule: 'auctions',
        });
      }
    }

    if (perm.externalInspection || perm.internalQA || perm.jointQA) {
      const ins = bundle.inspections.find((i) => i.status === 'Scheduled' || i.status === 'In Progress');
      if (ins) {
        const id = `v3-notif-ins-${acc.id}-${ins.id}`;
        items.push({
          id,
          type: 'Inspection',
          title: `Inspection Scheduled · ${ins.inspectionNo}`,
          description: `${ins.type} QA for ${ins.poNumber} · ${ins.scheduledDate}`,
          accountId: acc.id,
          accountCode: acc.accountId,
          buyerOrgName: acc.buyerOrgName,
          plantLocation: acc.plantLocation,
          transactionRef: ins.inspectionNo,
          timestamp: 'Yesterday · 14:10',
          unread: !readNotificationIds[id],
          targetScreen:
            ins.type === 'External'
              ? 'otg-external-inspection'
              : ins.type === 'Pending Internal'
                ? 'otg-pending-internal-inspection'
                : 'otg-internal-joint-inspection',
          targetModule: 'otg',
          recordId: ins.id,
          requiredModule: 'orderToGrn',
          requiredOtgSub:
            ins.type === 'External'
              ? 'externalInspection'
              : ins.type === 'Pending Internal'
                ? 'internalQA'
                : 'jointQA',
        });
      }
    }

    for (const msg of bundle.messages.slice(0, 2)) {
      const id = `v3-notif-msg-${acc.id}-${msg.id}`;
      items.push({
        id,
        type: 'Message',
        title: msg.subject,
        description: msg.preview,
        accountId: acc.id,
        accountCode: acc.accountId,
        buyerOrgName: acc.buyerOrgName,
        plantLocation: acc.plantLocation,
        transactionRef: msg.referenceNo,
        timestamp: msg.timestamp,
        unread: msg.unread && !readNotificationIds[id],
        targetScreen: perm.otg ? 'otg-messages' : 'notifications',
        targetModule: perm.otg ? 'otg' : 'home',
        recordId: msg.id,
        requiredModule: perm.otg ? 'orderToGrn' : 'notifications',
      });
    }
  }

  return items;
}

export function deriveV3DashboardData(
  accounts: VendorAccount[],
  permissionsByAccountId: Record<string, AccountPermission>,
  bundlesByAccountId: Record<string, WorkspaceAccountDataBundle>,
  scopeFilter: AccountScopeFilter,
  readNotificationIds: Record<string, boolean>
): V3AggregatedDashboardData {
  const scopedAccounts =
    scopeFilter === 'all' ? accounts : accounts.filter((a) => a.id === scopeFilter);

  let totalRfqs = 0;
  let pendingQuotations = 0;
  let rfqOngoing = 0;
  let rfqClosed = 0;
  let rfqExpired = 0;

  let activeAuctions = 0;

  let pendingPurchaseOrders = 0;
  let poAccepted = 0;
  let poRejected = 0;

  let dsUpcoming = 0;
  let dsDue = 0;
  let dsOverdue = 0;

  let pendingAsn = 0;
  let asnDispatched = 0;
  let asnInTransit = 0;
  let asnCompleted = 0;

  const pendingActions: V3PendingActionItem[] = [];
  const recentActivity: V3RecentActivityItem[] = [];

  for (const acc of scopedAccounts) {
    const perm = permissionsByAccountId[acc.id] ?? resolveAccountPermissions(acc);
    const bundle = bundlesByAccountId[acc.id];
    if (!bundle) continue;

    if (perm.esourcing) {
      totalRfqs += bundle.transactions.length;
      for (const tx of bundle.transactions) {
        const isPendingQuote =
          tx.lastAction.toLowerCase() === 'pending' ||
          tx.quotationRefNo.toLowerCase() === 'submit quote';
        if (isPendingQuote) {
          pendingQuotations += 1;
        }
        if (tx.transactionStatus === 'Ongoing') {
          rfqOngoing += 1;
        } else if (tx.transactionStatus === 'Closed') {
          rfqClosed += 1;
        } else {
          rfqExpired += 1;
        }
      }

      const firstPendingTx = bundle.transactions.find(
        (t) =>
          t.lastAction.toLowerCase() === 'pending' ||
          t.quotationRefNo.toLowerCase() === 'submit quote'
      );
      if (firstPendingTx) {
        pendingActions.push({
          id: `pa-rfq-${acc.id}-${firstPendingTx.id}`,
          type: firstPendingTx.transactionStatus === 'Ongoing' ? 'submit_quotation' : 'respond_rfq',
          title:
            firstPendingTx.transactionStatus === 'Ongoing'
              ? `Submit quotation for ${firstPendingTx.rfqNo}`
              : `Respond to RFQ ${firstPendingTx.rfqNo}`,
          subtitle: firstPendingTx.categoryName ?? firstPendingTx.destinationName,
          accountId: acc.id,
          accountCode: acc.accountId,
          buyerOrgName: acc.buyerOrgName,
          plantLocation: acc.plantLocation,
          referenceNo: firstPendingTx.rfqNo,
          dueLabel: `Due ${firstPendingTx.validityDate}`,
          priority: firstPendingTx.transactionStatus === 'Ongoing' ? 'high' : 'medium',
          targetScreen: 'transaction-detail',
          targetModule: 'esourcing',
          recordId: firstPendingTx.id,
        });
      }

      const quotedTx = bundle.transactions.find((t) => t.lastAction.includes('Quoted'));
      if (firstPendingTx) {
        recentActivity.push({
          id: `ra-new-rfq-${acc.id}-${firstPendingTx.id}`,
          type: 'new_rfq',
          title: 'New RFQ received',
          detail: `${firstPendingTx.rfqNo} · ${firstPendingTx.categoryName ?? 'Procurement'}`,
          accountId: acc.id,
          accountCode: acc.accountId,
          buyerOrgName: acc.buyerOrgName,
          referenceNo: firstPendingTx.rfqNo,
          timestamp: firstPendingTx.rfqDate,
          targetScreen: 'transaction-detail',
          targetModule: 'esourcing',
          recordId: firstPendingTx.id,
        });
      }
      if (quotedTx) {
        recentActivity.push({
          id: `ra-quoted-${acc.id}-${quotedTx.id}`,
          type: 'quotation_submitted',
          title: 'Quotation submitted',
          detail: `${quotedTx.quotationRefNo} against ${quotedTx.rfqNo}`,
          accountId: acc.id,
          accountCode: acc.accountId,
          buyerOrgName: acc.buyerOrgName,
          referenceNo: quotedTx.quotationRefNo,
          timestamp: quotedTx.lastActionDate,
          targetScreen: 'transaction-detail',
          targetModule: 'esourcing',
          recordId: quotedTx.id,
        });
      }
    }

    if (perm.auctions) {
      const eligibleLive = bundle.auctions.filter(
        (a) => a.status === 'Live' && a.vendorStatus !== 20
      );
      activeAuctions += eligibleLive.length;
      if (eligibleLive[0]) {
        pendingActions.push({
          id: `pa-auc-${acc.id}-${eligibleLive[0].id}`,
          type: 'participate_auction',
          title: `Participate in ${eligibleLive[0].auctionNumber}`,
          subtitle: `${eligibleLive[0].auctionName} · ${eligibleLive[0].auctionCategory}`,
          accountId: acc.id,
          accountCode: acc.accountId,
          buyerOrgName: acc.buyerOrgName,
          plantLocation: acc.plantLocation,
          referenceNo: eligibleLive[0].auctionNumber,
          dueLabel: 'Live Now',
          priority: 'high',
          targetScreen: 'auction-detail',
          targetModule: 'auction',
          recordId: eligibleLive[0].id,
        });
      }
    }

    if (perm.po) {
      pendingPurchaseOrders += bundle.otgMetrics.poStages.pending;
      poAccepted += bundle.otgMetrics.poStages.accepted;
      poRejected += bundle.otgMetrics.poStages.rejected;

      const pendingPo = bundle.purchaseOrders.find((p) => p.status === 'Pending');
      if (pendingPo) {
        pendingActions.push({
          id: `pa-po-${acc.id}-${pendingPo.id}`,
          type: 'accept_po',
          title: `Accept PO ${pendingPo.poNumber}`,
          subtitle: `${pendingPo.itemSummary} (${pendingPo.totalValue})`,
          accountId: acc.id,
          accountCode: acc.accountId,
          buyerOrgName: acc.buyerOrgName,
          plantLocation: acc.plantLocation,
          referenceNo: pendingPo.poNumber,
          dueLabel: `Due ${pendingPo.deliveryDueDate}`,
          priority: 'high',
          targetScreen: 'otg-po-detail',
          targetModule: 'otg',
          recordId: pendingPo.id,
        });
      }

      const updatedPo = bundle.purchaseOrders.find((p) => p.status === 'Accepted') ?? bundle.purchaseOrders[0];
      if (updatedPo) {
        recentActivity.push({
          id: `ra-po-${acc.id}-${updatedPo.id}`,
          type: 'po_updated',
          title: 'PO updated',
          detail: `${updatedPo.poNumber} · Status: ${updatedPo.status}`,
          accountId: acc.id,
          accountCode: acc.accountId,
          buyerOrgName: acc.buyerOrgName,
          referenceNo: updatedPo.poNumber,
          timestamp: updatedPo.poDate,
          targetScreen: 'otg-po-detail',
          targetModule: 'otg',
          recordId: updatedPo.id,
        });
      }
    }

    if (perm.ds) {
      dsUpcoming += bundle.otgMetrics.dsStages.future;
      dsDue += bundle.otgMetrics.dsStages.today;
      dsOverdue += bundle.otgMetrics.dsStages.overdue;

      const ds = bundle.deliverySchedules[0];
      if (ds) {
        recentActivity.push({
          id: `ra-ds-${acc.id}-${ds.id}`,
          type: 'delivery_status_changed',
          title: 'Delivery status changed',
          detail: `${ds.scheduleNo} (${ds.poNumber}) marked ${ds.status}`,
          accountId: acc.id,
          accountCode: acc.accountId,
          buyerOrgName: acc.buyerOrgName,
          referenceNo: ds.scheduleNo,
          timestamp: ds.dueDate,
          targetScreen: 'otg-delivery-schedules',
          targetModule: 'otg',
          recordId: ds.id,
        });
      }
    }

    if (perm.asn) {
      pendingAsn += bundle.otgMetrics.pendingAsn;
      asnInTransit += bundle.otgMetrics.asnStages.inTransit;
      asnDispatched +=
        bundle.otgMetrics.asnStages.pendingForRr + bundle.otgMetrics.asnStages.pendingForGrn;
      asnCompleted += bundle.otgMetrics.asnStages.grnCreated;

      const pasn = bundle.pendingAsnItems[0];
      if (pasn) {
        const useInvoice = (acc.otgFlags?.invoiceRegister ?? 'Y') === 'Y';
        pendingActions.push({
          id: `pa-asn-${acc.id}-${pasn.id}`,
          type: useInvoice ? 'upload_invoice' : 'create_asn',
          title: useInvoice
            ? `Upload invoice & ASN for ${pasn.poNumber}`
            : `Create ASN for ${pasn.poNumber}`,
          subtitle: `${pasn.materialName} · ${pasn.pendingQty} ${pasn.uom} pending`,
          accountId: acc.id,
          accountCode: acc.accountId,
          buyerOrgName: acc.buyerOrgName,
          plantLocation: acc.plantLocation,
          referenceNo: pasn.poNumber,
          dueLabel: `${pasn.pendingQty} ${pasn.uom}`,
          priority: 'medium',
          targetScreen: 'otg-pending-asn',
          targetModule: 'otg',
          recordId: pasn.id,
        });
      }

      const asn = bundle.asns[0];
      if (asn) {
        recentActivity.push({
          id: `ra-asn-${acc.id}-${asn.id}`,
          type: 'asn_created',
          title: 'ASN created',
          detail: `${asn.asnNumber} · ${asn.qtyDispatched} ${asn.uom} (${asn.status})`,
          accountId: acc.id,
          accountCode: acc.accountId,
          buyerOrgName: acc.buyerOrgName,
          referenceNo: asn.asnNumber,
          timestamp: asn.dispatchDate,
          targetScreen: 'otg-asn',
          targetModule: 'otg',
          recordId: asn.id,
        });
      }
    }

    if (perm.externalInspection || perm.internalQA || perm.jointQA) {
      const insp = bundle.inspections.find((i) => i.status === 'Scheduled' || i.status === 'In Progress') ?? bundle.inspections[0];
      if (insp) {
        pendingActions.push({
          id: `pa-ins-${acc.id}-${insp.id}`,
          type: 'complete_inspection',
          title: `Complete inspection documentation · ${insp.inspectionNo}`,
          subtitle: `${insp.type} QA for ${insp.poNumber} · ${insp.plant}`,
          accountId: acc.id,
          accountCode: acc.accountId,
          buyerOrgName: acc.buyerOrgName,
          plantLocation: acc.plantLocation,
          referenceNo: insp.inspectionNo,
          dueLabel: insp.scheduledDate,
          priority: 'normal',
          targetScreen:
            insp.type === 'External'
              ? 'otg-external-inspection'
              : insp.type === 'Pending Internal'
                ? 'otg-pending-internal-inspection'
                : 'otg-internal-joint-inspection',
          targetModule: 'otg',
          recordId: insp.id,
        });

        recentActivity.push({
          id: `ra-ins-${acc.id}-${insp.id}`,
          type: 'inspection_scheduled',
          title: 'Inspection scheduled',
          detail: `${insp.inspectionNo} (${insp.type}) · ${insp.poNumber}`,
          accountId: acc.id,
          accountCode: acc.accountId,
          buyerOrgName: acc.buyerOrgName,
          referenceNo: insp.inspectionNo,
          timestamp: insp.scheduledDate,
          targetScreen:
            insp.type === 'External'
              ? 'otg-external-inspection'
              : insp.type === 'Pending Internal'
                ? 'otg-pending-internal-inspection'
                : 'otg-internal-joint-inspection',
          targetModule: 'otg',
          recordId: insp.id,
        });
      }
    }
  }

  const notifs = deriveV3Notifications(
    accounts,
    permissionsByAccountId,
    bundlesByAccountId,
    readNotificationIds,
    scopeFilter
  );

  const priorityRank: Record<V3PendingActionItem['priority'], number> = {
    high: 0,
    medium: 1,
    normal: 2,
  };
  pendingActions.sort((a, b) => priorityRank[a.priority] - priorityRank[b.priority]);

  return {
    kpis: {
      totalRfqs,
      pendingQuotations,
      activeAuctions,
      pendingPurchaseOrders,
      pendingAsn,
      overdueDeliverySchedules: dsOverdue,
    },
    charts: {
      poStatus: {
        total: pendingPurchaseOrders + poAccepted + poRejected,
        pending: pendingPurchaseOrders,
        accepted: poAccepted,
        rejected: poRejected,
      },
      rfqStatus: {
        total: rfqOngoing + rfqClosed + rfqExpired,
        ongoing: rfqOngoing,
        closed: rfqClosed,
        expired: rfqExpired,
      },
      deliverySchedules: {
        total: dsUpcoming + dsDue + dsOverdue,
        upcoming: dsUpcoming,
        due: dsDue,
        overdue: dsOverdue,
      },
      asnStatus: {
        total: pendingAsn + asnDispatched + asnInTransit + asnCompleted,
        pending: pendingAsn,
        dispatched: asnDispatched,
        inTransit: asnInTransit,
        completed: asnCompleted,
      },
    },
    pendingActions,
    recentActivity,
    unreadNotifications: notifs.filter((n) => n.unread).length,
    activeAccountsCount: accounts.filter((a) => a.status === 'Active').length,
    totalAccountsCount: accounts.length,
  };
}

export function getAuthorizedOtgSubPermissions(
  accounts: VendorAccount[],
  permissionsByAccountId: Record<string, AccountPermission>,
  scopeFilter: AccountScopeFilter
): Record<OtgSubPermissionKey, boolean> {
  const scoped =
    scopeFilter === 'all' ? accounts : accounts.filter((a) => a.id === scopeFilter);
  const check = (key: OtgSubPermissionKey) =>
    scoped.some((acc) => {
      const p = permissionsByAccountId[acc.id] ?? resolveAccountPermissions(acc);
      return p.otg && p[key];
    });
  return {
    po: check('po'),
    ds: check('ds'),
    asn: check('asn'),
    externalInspection: check('externalInspection'),
    internalQA: check('internalQA'),
    jointQA: check('jointQA'),
  };
}

export function parseVendxDateMs(raw?: string): number | null {
  if (!raw) return null;
  const match = raw.match(/(\d{2})\/(\d{2})\/(\d{4})(?:\s+(\d{2}):(\d{2}))?/);
  if (!match) return null;
  const day = Number(match[1]);
  const month = Number(match[2]) - 1;
  const year = Number(match[3]);
  const hour = match[4] ? Number(match[4]) : 23;
  const min = match[5] ? Number(match[5]) : 59;
  const dt = new Date(year, month, day, hour, min);
  return Number.isNaN(dt.getTime()) ? null : dt.getTime();
}

export function deriveV4WorkQueue(
  accounts: VendorAccount[],
  permissionsByAccountId: Record<string, AccountPermission>,
  bundlesByAccountId: Record<string, WorkspaceAccountDataBundle>,
  scopeFilter: AccountScopeFilter = 'all'
): V4WorkItem[] {
  const scopedAccounts =
    scopeFilter === 'all' ? accounts : accounts.filter((a) => a.id === scopeFilter);
  const nowMs = Date.now();
  const threeDaysMs = 3 * 24 * 60 * 60 * 1000;
  const items: V4WorkItem[] = [];

  for (const acc of scopedAccounts) {
    const perm = permissionsByAccountId[acc.id] ?? resolveAccountPermissions(acc);
    if (perm.status !== 'Active') continue;
    const bundle = bundlesByAccountId[acc.id];
    if (!bundle) continue;

    // 1. E-Sourcing: Pending RFQs / Quotations
    if (perm.esourcing) {
      for (const tx of bundle.transactions) {
        const isPendingQuote =
          tx.lastAction.toLowerCase() === 'pending' ||
          tx.quotationRefNo.toLowerCase() === 'submit quote';
        const isOngoing = tx.transactionStatus === 'Ongoing';
        if (!isPendingQuote && !isOngoing) continue;

        const deadlineMs = parseVendxDateMs(tx.validityDate);
        const isPast = deadlineMs !== null && deadlineMs < nowMs;
        const isApproaching = deadlineMs !== null && !isPast && deadlineMs - nowMs <= threeDaysMs;
        const urgencyRank = isPast ? 1 : isApproaching ? 1 : isOngoing ? 2 : 3;
        const priorityLabel: V4WorkItem['priorityLabel'] =
          urgencyRank === 1 ? 'Urgent' : urgencyRank === 2 ? 'High' : 'Normal';

        items.push({
          id: `v4-work-rfq-${acc.id}-${tx.id}`,
          type: isPendingQuote ? 'submit_quotation' : 'respond_rfq',
          title: isPendingQuote ? `Submit Quotation · ${tx.rfqNo}` : `Review RFQ · ${tx.rfqNo}`,
          subtitle: tx.categoryName ?? tx.destinationName,
          accountId: acc.id,
          accountCode: acc.accountId,
          vendorCompanyName: acc.vendorCompanyName,
          buyerOrgName: acc.buyerOrgName,
          plantLocation: acc.plantLocation,
          referenceNo: tx.rfqNo,
          dueLabel: tx.validityDate ? `Validity ${tx.validityDate}` : 'No deadline specified',
          deadlineText: tx.validityDate || 'Not specified',
          deadlineMs,
          urgencyRank,
          priority: urgencyRank === 1 ? 'high' : urgencyRank === 2 ? 'medium' : 'normal',
          priorityLabel,
          actionLabel: isPendingQuote ? 'Submit Quote' : 'Review RFQ',
          targetScreen: 'transaction-detail',
          targetModule: 'esourcing',
          recordId: tx.id,
        });
      }
    }

    // 2. Auctions: Eligible Live / Scheduled Auctions
    if (perm.auctions) {
      for (const auc of bundle.auctions) {
        if (auc.vendorStatus === 20) continue;
        if (auc.status !== 'Live' && auc.status !== 'Scheduled') continue;
        const isLive = auc.status === 'Live';
        const deadlineMs = isLive
          ? nowMs + Math.max(0, auc.timeRemainingSeconds) * 1000
          : parseVendxDateMs(auc.auctionStartDate);
        const urgencyRank = isLive ? 0 : 2;
        items.push({
          id: `v4-work-auc-${acc.id}-${auc.id}`,
          type: 'participate_auction',
          title: isLive
            ? `Participate in Live Auction · ${auc.auctionNumber}`
            : `Upcoming Auction · ${auc.auctionNumber}`,
          subtitle: `${auc.auctionName} · ${auc.auctionCategory}`,
          accountId: acc.id,
          accountCode: acc.accountId,
          vendorCompanyName: acc.vendorCompanyName,
          buyerOrgName: acc.buyerOrgName,
          plantLocation: acc.plantLocation,
          referenceNo: auc.auctionNumber,
          dueLabel: isLive
            ? auc.auctionEndDate ?? 'Live Bidding'
            : auc.auctionStartDate ?? 'Scheduled',
          deadlineText: isLive
            ? auc.auctionEndDate ?? 'Live Now'
            : auc.auctionStartDate ?? 'Scheduled',
          deadlineMs,
          urgencyRank,
          priority: isLive ? 'high' : 'medium',
          priorityLabel: isLive ? 'Urgent' : 'High',
          actionLabel: isLive ? 'Enter Bid Room' : 'Review Terms',
          targetScreen: 'auction-detail',
          targetModule: 'auction',
          recordId: auc.id,
        });
      }
    }

    // 3. Purchase Orders pending acceptance
    if (perm.po) {
      for (const po of bundle.purchaseOrders) {
        if (po.status !== 'Pending') continue;
        const deadlineMs = parseVendxDateMs(po.deliveryDueDate);
        const isUrgent = deadlineMs !== null && deadlineMs - nowMs <= threeDaysMs;
        items.push({
          id: `v4-work-po-${acc.id}-${po.id}`,
          type: 'accept_po',
          title: `Accept PO · ${po.poNumber}`,
          subtitle: `${po.itemSummary} (${po.totalValue})`,
          accountId: acc.id,
          accountCode: acc.accountId,
          vendorCompanyName: acc.vendorCompanyName,
          buyerOrgName: acc.buyerOrgName,
          plantLocation: po.plantName || acc.plantLocation,
          referenceNo: po.poNumber,
          dueLabel: `Delivery Due ${po.deliveryDueDate}`,
          deadlineText: po.deliveryDueDate || 'Not specified',
          deadlineMs,
          urgencyRank: isUrgent ? 1 : 2,
          priority: isUrgent ? 'high' : 'medium',
          priorityLabel: isUrgent ? 'Urgent' : 'High',
          actionLabel: 'Review & Accept',
          targetScreen: 'otg-po-detail',
          targetModule: 'otg',
          otgTab: 'po',
          otgSubPermission: 'po',
          recordId: po.id,
        });
      }
    }

    // 4. Overdue & Due Today Delivery Schedules
    if (perm.ds) {
      for (const ds of bundle.deliverySchedules) {
        if (ds.status !== 'Overdue' && ds.status !== 'Today') continue;
        const deadlineMs = parseVendxDateMs(ds.dueDate);
        const isOverdue = ds.status === 'Overdue';
        items.push({
          id: `v4-work-ds-${acc.id}-${ds.id}`,
          type: 'create_asn',
          title: isOverdue
            ? `Overdue Delivery · ${ds.scheduleNo}`
            : `Delivery Due Today · ${ds.scheduleNo}`,
          subtitle: `${ds.materialName} · ${ds.pendingQty} ${ds.uom} pending (${ds.poNumber})`,
          accountId: acc.id,
          accountCode: acc.accountId,
          vendorCompanyName: acc.vendorCompanyName,
          buyerOrgName: acc.buyerOrgName,
          plantLocation: ds.plant || acc.plantLocation,
          referenceNo: ds.scheduleNo,
          dueLabel: ds.dueDate,
          deadlineText: `${ds.dueDate} (${ds.status})`,
          deadlineMs,
          urgencyRank: isOverdue ? 0 : 1,
          priority: 'high',
          priorityLabel: 'Urgent',
          actionLabel: perm.asn ? 'Dispatch ASN' : 'View Schedule',
          targetScreen: 'v4-otg',
          targetModule: 'otg',
          otgTab: 'ds',
          otgSubPermission: 'ds',
          recordId: ds.id,
        });
      }
    }

    // 5. Pending ASN & Invoice Upload
    if (perm.asn) {
      const useInvoice = (acc.otgFlags?.invoiceRegister ?? 'Y') === 'Y';
      for (const pasn of bundle.pendingAsnItems) {
        const linkedPo = bundle.purchaseOrders.find((p) => p.poNumber === pasn.poNumber);
        const deadlineMs = parseVendxDateMs(linkedPo?.deliveryDueDate);
        items.push({
          id: `v4-work-asn-${acc.id}-${pasn.id}`,
          type: useInvoice ? 'upload_invoice' : 'create_asn',
          title: useInvoice
            ? `Upload Invoice & ASN · ${pasn.poNumber}`
            : `Create ASN · ${pasn.poNumber}`,
          subtitle: `${pasn.materialName} · ${pasn.pendingQty} ${pasn.uom} pending`,
          accountId: acc.id,
          accountCode: acc.accountId,
          vendorCompanyName: acc.vendorCompanyName,
          buyerOrgName: acc.buyerOrgName,
          plantLocation: pasn.plant || acc.plantLocation,
          referenceNo: pasn.poNumber,
          dueLabel: linkedPo?.deliveryDueDate ? `Due ${linkedPo.deliveryDueDate}` : `PO Date ${pasn.poDate}`,
          deadlineText: linkedPo?.deliveryDueDate ?? pasn.poDate,
          deadlineMs,
          urgencyRank: 2,
          priority: 'medium',
          priorityLabel: 'High',
          actionLabel: useInvoice ? 'Upload Invoice' : 'Create ASN',
          targetScreen: 'v4-otg',
          targetModule: 'otg',
          otgTab: 'asn',
          otgSubPermission: 'asn',
          recordId: pasn.id,
        });
      }
    }

    // 6. Pending Quality / Inspection documentation
    if (perm.externalInspection || perm.internalQA || perm.jointQA) {
      for (const insp of bundle.inspections) {
        if (insp.status === 'Cleared') continue;
        const allowed =
          (insp.type === 'External' && perm.externalInspection) ||
          (insp.type === 'Pending Internal' && perm.internalQA) ||
          (insp.type === 'Internal & Joint' && perm.jointQA);
        if (!allowed) continue;
        const deadlineMs = parseVendxDateMs(insp.scheduledDate);
        items.push({
          id: `v4-work-ins-${acc.id}-${insp.id}`,
          type: 'complete_inspection',
          title: `Complete Inspection · ${insp.inspectionNo}`,
          subtitle: `${insp.type} QA for ${insp.poNumber} · ${insp.status}`,
          accountId: acc.id,
          accountCode: acc.accountId,
          vendorCompanyName: acc.vendorCompanyName,
          buyerOrgName: acc.buyerOrgName,
          plantLocation: insp.plant || acc.plantLocation,
          referenceNo: insp.inspectionNo,
          dueLabel: insp.scheduledDate,
          deadlineText: insp.scheduledDate || 'Scheduled',
          deadlineMs,
          urgencyRank: insp.status === 'Hold' ? 1 : 3,
          priority: insp.status === 'Hold' ? 'high' : 'normal',
          priorityLabel: insp.status === 'Hold' ? 'Urgent' : 'Normal',
          actionLabel: 'Open Quality',
          targetScreen: 'v4-otg',
          targetModule: 'otg',
          otgTab: 'quality',
          otgSubPermission:
            insp.type === 'External'
              ? 'externalInspection'
              : insp.type === 'Pending Internal'
                ? 'internalQA'
                : 'jointQA',
          recordId: insp.id,
        });
      }
    }
  }

  return items.sort((a, b) => {
    if (a.urgencyRank !== b.urgencyRank) return a.urgencyRank - b.urgencyRank;
    if (a.deadlineMs !== null && b.deadlineMs !== null && a.deadlineMs !== b.deadlineMs) {
      return a.deadlineMs - b.deadlineMs;
    }
    if (a.deadlineMs !== null && b.deadlineMs === null) return -1;
    if (a.deadlineMs === null && b.deadlineMs !== null) return 1;
    return a.title.localeCompare(b.title);
  });
}

export function searchAllAuthorizedAccounts(
  query: string,
  accounts: VendorAccount[],
  permissionsByAccountId: Record<string, AccountPermission>,
  bundlesByAccountId: Record<string, WorkspaceAccountDataBundle>
): V4SearchResultItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];

  const matches = (...fields: Array<string | undefined | null>) =>
    fields.some((f) => (f ?? '').toLowerCase().includes(q));

  const results: V4SearchResultItem[] = [];

  for (const acc of accounts) {
    const perm = permissionsByAccountId[acc.id] ?? resolveAccountPermissions(acc);
    if (perm.status !== 'Active') continue;
    const bundle = bundlesByAccountId[acc.id];
    if (!bundle) continue;

    if (perm.esourcing) {
      for (const tx of bundle.transactions) {
        const itemText = tx.rfqForm?.items.map((i) => `${i.itemName} ${i.itemCode}`).join(' ') ?? '';
        if (
          matches(
            tx.rfqNo,
            tx.groupRfqNo,
            tx.categoryName,
            tx.destinationName,
            tx.destinationCode,
            tx.quotationRefNo,
            itemText,
            acc.buyerOrgName,
            acc.plantLocation,
            acc.accountId
          )
        ) {
          results.push({
            id: `sr-rfq-${acc.id}-${tx.id}`,
            group: 'esourcing',
            title: tx.rfqNo,
            subtitle: tx.categoryName ?? tx.destinationName,
            transactionRef: tx.rfqNo,
            statusText: `${tx.transactionStatus} · ${tx.lastAction}`,
            accountId: acc.id,
            accountCode: acc.accountId,
            vendorCompanyName: acc.vendorCompanyName,
            buyerOrgName: acc.buyerOrgName,
            plantLocation: tx.destinationName || acc.plantLocation,
            targetScreen: 'transaction-detail',
            targetModule: 'esourcing',
            recordId: tx.id,
          });
        }
      }
    }

    if (perm.auctions) {
      for (const auc of bundle.auctions) {
        if (auc.vendorStatus === 20) continue;
        const itemText = auc.items?.map((i) => `${i.itemName} ${i.materialCode}`).join(' ') ?? '';
        if (
          matches(
            auc.auctionNumber,
            auc.auctionName,
            auc.categoryProduct,
            auc.inquiryRfqNumber,
            itemText,
            acc.buyerOrgName,
            acc.plantLocation,
            acc.accountId
          )
        ) {
          results.push({
            id: `sr-auc-${acc.id}-${auc.id}`,
            group: 'auctions',
            title: auc.auctionNumber,
            subtitle: auc.auctionName,
            transactionRef: auc.auctionNumber,
            statusText: `${auc.status} · ${auc.auctionCategory}`,
            accountId: acc.id,
            accountCode: acc.accountId,
            vendorCompanyName: acc.vendorCompanyName,
            buyerOrgName: acc.buyerOrgName,
            plantLocation: acc.plantLocation,
            targetScreen: 'auction-detail',
            targetModule: 'auction',
            recordId: auc.id,
          });
        }
      }
    }

    if (perm.po) {
      for (const po of bundle.purchaseOrders) {
        const lineText =
          po.lineItems?.map((l) => `${l.materialName} ${l.materialCode}`).join(' ') ?? '';
        if (
          matches(
            po.poNumber,
            po.itemSummary,
            po.plantName,
            po.plantCode,
            po.buyerContact,
            lineText,
            acc.buyerOrgName,
            acc.plantLocation,
            acc.accountId
          )
        ) {
          results.push({
            id: `sr-po-${acc.id}-${po.id}`,
            group: 'po',
            title: po.poNumber,
            subtitle: `${po.itemSummary} (${po.totalValue})`,
            transactionRef: po.poNumber,
            statusText: `${po.status} · Due ${po.deliveryDueDate}`,
            accountId: acc.id,
            accountCode: acc.accountId,
            vendorCompanyName: acc.vendorCompanyName,
            buyerOrgName: acc.buyerOrgName,
            plantLocation: po.plantName || acc.plantLocation,
            targetScreen: 'otg-po-detail',
            targetModule: 'otg',
            otgTab: 'po',
            recordId: po.id,
          });
        }
      }
    }

    if (perm.asn) {
      for (const asn of bundle.asns) {
        if (
          matches(
            asn.asnNumber,
            asn.poNumber,
            asn.invoiceNo,
            asn.transporter,
            acc.buyerOrgName,
            acc.plantLocation,
            acc.accountId
          )
        ) {
          results.push({
            id: `sr-asn-${acc.id}-${asn.id}`,
            group: 'asn',
            title: asn.asnNumber,
            subtitle: `${asn.poNumber} · ${asn.qtyDispatched} ${asn.uom}`,
            transactionRef: asn.asnNumber,
            statusText: asn.status,
            accountId: acc.id,
            accountCode: acc.accountId,
            vendorCompanyName: acc.vendorCompanyName,
            buyerOrgName: acc.buyerOrgName,
            plantLocation: acc.plantLocation,
            targetScreen: 'v4-otg',
            targetModule: 'otg',
            otgTab: 'asn',
            recordId: asn.id,
          });
        }
      }

      for (const pasn of bundle.pendingAsnItems) {
        if (
          matches(
            pasn.poNumber,
            pasn.materialName,
            pasn.materialCode,
            pasn.plant,
            acc.buyerOrgName,
            acc.plantLocation,
            acc.accountId
          )
        ) {
          results.push({
            id: `sr-pasn-${acc.id}-${pasn.id}`,
            group: 'asn',
            title: `${pasn.poNumber} · Pending ASN`,
            subtitle: `${pasn.materialName} (${pasn.pendingQty} ${pasn.uom})`,
            transactionRef: pasn.poNumber,
            statusText: 'Pending ASN',
            accountId: acc.id,
            accountCode: acc.accountId,
            vendorCompanyName: acc.vendorCompanyName,
            buyerOrgName: acc.buyerOrgName,
            plantLocation: pasn.plant || acc.plantLocation,
            targetScreen: 'v4-otg',
            targetModule: 'otg',
            otgTab: 'asn',
            recordId: pasn.id,
          });
        }
      }
    }

    if (perm.ds) {
      for (const ds of bundle.deliverySchedules) {
        if (
          matches(
            ds.scheduleNo,
            ds.poNumber,
            ds.materialName,
            ds.materialCode,
            ds.plant,
            acc.buyerOrgName,
            acc.plantLocation,
            acc.accountId
          )
        ) {
          results.push({
            id: `sr-ds-${acc.id}-${ds.id}`,
            group: 'ds',
            title: ds.scheduleNo,
            subtitle: `${ds.materialName} · ${ds.poNumber}`,
            transactionRef: ds.scheduleNo,
            statusText: `${ds.status} · Due ${ds.dueDate}`,
            accountId: acc.id,
            accountCode: acc.accountId,
            vendorCompanyName: acc.vendorCompanyName,
            buyerOrgName: acc.buyerOrgName,
            plantLocation: ds.plant || acc.plantLocation,
            targetScreen: 'v4-otg',
            targetModule: 'otg',
            otgTab: 'ds',
            recordId: ds.id,
          });
        }
      }
    }
  }

  return results;
}

export function getQuickActionCandidates(
  actionType: V4QuickActionType,
  accounts: VendorAccount[],
  permissionsByAccountId: Record<string, AccountPermission>,
  bundlesByAccountId: Record<string, WorkspaceAccountDataBundle>
): V4QuickActionCandidate[] {
  const candidates: V4QuickActionCandidate[] = [];

  for (const acc of accounts) {
    const perm = permissionsByAccountId[acc.id] ?? resolveAccountPermissions(acc);
    if (perm.status !== 'Active') continue;
    const bundle = bundlesByAccountId[acc.id];
    if (!bundle) continue;

    if (actionType === 'submit_quotation' && perm.esourcing) {
      for (const tx of bundle.transactions) {
        const pending =
          tx.lastAction.toLowerCase() === 'pending' ||
          tx.quotationRefNo.toLowerCase() === 'submit quote' ||
          tx.transactionStatus === 'Ongoing';
        if (!pending) continue;
        candidates.push({
          id: `qa-rfq-${acc.id}-${tx.id}`,
          title: tx.rfqNo,
          subtitle: tx.categoryName ?? tx.destinationName,
          referenceNo: tx.rfqNo,
          deadlineText: `Validity ${tx.validityDate}`,
          accountId: acc.id,
          accountCode: acc.accountId,
          vendorCompanyName: acc.vendorCompanyName,
          buyerOrgName: acc.buyerOrgName,
          plantLocation: acc.plantLocation,
          targetScreen: 'transaction-detail',
          targetModule: 'esourcing',
          recordId: tx.id,
        });
      }
    }

    if (actionType === 'view_auctions' && perm.auctions) {
      for (const auc of bundle.auctions) {
        if (auc.vendorStatus === 20 || (auc.status !== 'Live' && auc.status !== 'Scheduled')) {
          continue;
        }
        candidates.push({
          id: `qa-auc-${acc.id}-${auc.id}`,
          title: auc.auctionNumber,
          subtitle: `${auc.auctionName} (${auc.auctionCategory})`,
          referenceNo: auc.auctionNumber,
          deadlineText: auc.status === 'Live' ? 'Live Now' : auc.auctionStartDate ?? 'Scheduled',
          accountId: acc.id,
          accountCode: acc.accountId,
          vendorCompanyName: acc.vendorCompanyName,
          buyerOrgName: acc.buyerOrgName,
          plantLocation: acc.plantLocation,
          targetScreen: 'auction-detail',
          targetModule: 'auction',
          recordId: auc.id,
        });
      }
    }

    if (actionType === 'accept_po' && perm.po) {
      for (const po of bundle.purchaseOrders) {
        if (po.status !== 'Pending') continue;
        candidates.push({
          id: `qa-po-${acc.id}-${po.id}`,
          title: po.poNumber,
          subtitle: `${po.itemSummary} · ${po.totalValue}`,
          referenceNo: po.poNumber,
          deadlineText: `Due ${po.deliveryDueDate}`,
          accountId: acc.id,
          accountCode: acc.accountId,
          vendorCompanyName: acc.vendorCompanyName,
          buyerOrgName: acc.buyerOrgName,
          plantLocation: po.plantName || acc.plantLocation,
          targetScreen: 'otg-po-detail',
          targetModule: 'otg',
          otgTab: 'po',
          recordId: po.id,
        });
      }
    }

    if (
      (actionType === 'create_asn' || actionType === 'upload_invoice') &&
      perm.asn
    ) {
      const invoiceEnabled = (acc.otgFlags?.invoiceRegister ?? 'Y') === 'Y';
      if (actionType === 'upload_invoice' && !invoiceEnabled) continue;
      for (const pasn of bundle.pendingAsnItems) {
        candidates.push({
          id: `qa-asn-${actionType}-${acc.id}-${pasn.id}`,
          title: `${pasn.poNumber} · ${pasn.materialName}`,
          subtitle: `${pasn.pendingQty} ${pasn.uom} pending dispatch`,
          referenceNo: pasn.poNumber,
          deadlineText: `PO Date ${pasn.poDate}`,
          accountId: acc.id,
          accountCode: acc.accountId,
          vendorCompanyName: acc.vendorCompanyName,
          buyerOrgName: acc.buyerOrgName,
          plantLocation: pasn.plant || acc.plantLocation,
          targetScreen: 'v4-otg',
          targetModule: 'otg',
          otgTab: 'asn',
          recordId: pasn.id,
        });
      }
    }
  }

  return candidates;
}

function classifyAttentionBucket(
  deadlineMs: number | null,
  explicitFlag?: 'urgent' | 'today' | 'upcoming'
): V5AttentionBucket {
  if (explicitFlag === 'urgent') return 'urgent';
  if (explicitFlag === 'today') return 'due_today';
  if (explicitFlag === 'upcoming') return 'upcoming';

  if (deadlineMs === null) return 'upcoming';

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0).getTime();
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999).getTime();
  const urgentHorizonMs = endOfToday + 24 * 60 * 60 * 1000;

  if (deadlineMs < startOfToday) return 'urgent';
  if (deadlineMs <= endOfToday) return 'due_today';
  if (deadlineMs <= urgentHorizonMs) return 'urgent';
  return 'upcoming';
}

export function deriveV5InboxItems(
  accounts: VendorAccount[],
  permissionsByAccountId: Record<string, AccountPermission>,
  bundlesByAccountId: Record<string, WorkspaceAccountDataBundle>,
  readNotificationIds: Record<string, boolean>,
  scopeFilter: AccountScopeFilter = 'all'
): V5InboxItem[] {
  const targetAccounts =
    scopeFilter === 'all' ? accounts : accounts.filter((a) => a.id === scopeFilter);

  const items: V5InboxItem[] = [];

  for (const acc of targetAccounts) {
    const perm = permissionsByAccountId[acc.id] ?? resolveAccountPermissions(acc);
    if (!perm.notifications) continue;
    const bundle = bundlesByAccountId[acc.id];
    if (!bundle) continue;

    if (perm.esourcing) {
      for (const tx of bundle.transactions.filter(
        (t) =>
          t.lastAction.toLowerCase() === 'pending' ||
          t.quotationRefNo.toLowerCase() === 'submit quote'
      )) {
        const id = `v5-inbox-rfq-${acc.id}-${tx.id}`;
        items.push({
          id,
          type: 'RFQ',
          title: `Submit Quotation · ${tx.rfqNo}`,
          description: `${tx.categoryName ?? tx.destinationName} · Valid until ${tx.validityDate}`,
          accountId: acc.id,
          accountCode: acc.accountId,
          vendorCompanyName: acc.vendorCompanyName,
          buyerOrgName: acc.buyerOrgName,
          plantLocation: acc.plantLocation,
          transactionRef: tx.rfqNo,
          timestamp: tx.rfqDate || 'Today',
          unread: !readNotificationIds[id],
          targetScreen: 'transaction-detail',
          targetModule: 'esourcing',
          recordId: tx.id,
          requiredModule: 'eSourcing',
          inboxCategory: 'orders',
          actionRequired: true,
          actionLabel: 'Quote RFQ',
        });
      }
    }

    if (perm.auctions) {
      for (const auc of bundle.auctions.filter(
        (a) => a.vendorStatus !== 20 && (a.status === 'Live' || a.status === 'Scheduled')
      )) {
        const id = `v5-inbox-auc-${acc.id}-${auc.id}`;
        const isLive = auc.status === 'Live';
        items.push({
          id,
          type: 'Auction',
          title: isLive
            ? `Live Auction Now · ${auc.auctionNumber}`
            : `Upcoming Auction · ${auc.auctionNumber}`,
          description: `${auc.auctionName} · ${auc.auctionCategory}`,
          accountId: acc.id,
          accountCode: acc.accountId,
          vendorCompanyName: acc.vendorCompanyName,
          buyerOrgName: acc.buyerOrgName,
          plantLocation: acc.plantLocation,
          transactionRef: auc.auctionNumber,
          timestamp: isLive ? 'Live Now' : auc.auctionStartDate ?? 'Scheduled',
          unread: !readNotificationIds[id],
          targetScreen: 'auction-detail',
          targetModule: 'auction',
          recordId: auc.id,
          requiredModule: 'auctions',
          inboxCategory: 'auctions',
          actionRequired: isLive || auc.tcStatus !== 20,
          actionLabel: isLive ? 'Bid Room' : 'View Event',
        });
      }
    }

    if (perm.po) {
      for (const po of bundle.purchaseOrders) {
        const id = `v5-inbox-po-${acc.id}-${po.id}`;
        const isPending = po.status === 'Pending';
        items.push({
          id,
          type: 'PO',
          title: isPending
            ? `Accept Purchase Order · ${po.poNumber}`
            : `PO ${po.status} · ${po.poNumber}`,
          description: `${po.itemSummary} (${po.totalValue})`,
          accountId: acc.id,
          accountCode: acc.accountId,
          vendorCompanyName: acc.vendorCompanyName,
          buyerOrgName: acc.buyerOrgName,
          plantLocation: po.plantName || acc.plantLocation,
          transactionRef: po.poNumber,
          timestamp: po.poDate,
          unread: isPending && !readNotificationIds[id],
          targetScreen: 'otg-po-detail',
          targetModule: 'otg',
          recordId: po.id,
          requiredModule: 'orderToGrn',
          requiredOtgSub: 'po',
          inboxCategory: 'orders',
          actionRequired: isPending,
          actionLabel: isPending ? 'Accept / Reject' : 'Review PO',
          v5OtgStatusTab: isPending ? 'needs_action' : po.status === 'Accepted' ? 'in_progress' : 'completed',
          v5OtgWorkflow: 'po',
        });
      }
    }

    if (perm.ds) {
      for (const ds of bundle.deliverySchedules.filter(
        (d) => d.status === 'Overdue' || d.status === 'Today'
      )) {
        const id = `v5-inbox-ds-${acc.id}-${ds.id}`;
        items.push({
          id,
          type: 'Delivery',
          title:
            ds.status === 'Overdue'
              ? `Overdue Delivery · ${ds.scheduleNo}`
              : `Delivery Due Today · ${ds.scheduleNo}`,
          description: `${ds.materialName} · ${ds.pendingQty} ${ds.uom} pending (${ds.poNumber})`,
          accountId: acc.id,
          accountCode: acc.accountId,
          vendorCompanyName: acc.vendorCompanyName,
          buyerOrgName: acc.buyerOrgName,
          plantLocation: ds.plant || acc.plantLocation,
          transactionRef: ds.scheduleNo,
          timestamp: ds.dueDate,
          unread: !readNotificationIds[id],
          targetScreen: 'v5-otg',
          targetModule: 'otg',
          recordId: ds.id,
          requiredModule: 'orderToGrn',
          requiredOtgSub: 'ds',
          inboxCategory: 'deliveries',
          actionRequired: true,
          actionLabel: perm.asn ? 'Create ASN' : 'View Schedule',
          v5OtgStatusTab: 'needs_action',
          v5OtgWorkflow: 'ds',
        });
      }
    }

    if (perm.asn) {
      for (const pasn of bundle.pendingAsnItems.slice(0, 3)) {
        const id = `v5-inbox-pasn-${acc.id}-${pasn.id}`;
        const useInv = (acc.otgFlags?.invoiceRegister ?? 'Y') === 'Y';
        items.push({
          id,
          type: 'ASN',
          title: useInv
            ? `Upload Invoice & ASN · ${pasn.poNumber}`
            : `Create ASN · ${pasn.poNumber}`,
          description: `${pasn.materialName} · ${pasn.pendingQty} ${pasn.uom} ready for dispatch`,
          accountId: acc.id,
          accountCode: acc.accountId,
          vendorCompanyName: acc.vendorCompanyName,
          buyerOrgName: acc.buyerOrgName,
          plantLocation: pasn.plant || acc.plantLocation,
          transactionRef: pasn.poNumber,
          timestamp: pasn.poDate,
          unread: !readNotificationIds[id],
          targetScreen: 'v5-otg',
          targetModule: 'otg',
          recordId: pasn.id,
          requiredModule: 'orderToGrn',
          requiredOtgSub: 'asn',
          inboxCategory: 'deliveries',
          actionRequired: true,
          actionLabel: useInv ? 'Upload Invoice' : 'Create ASN',
          v5OtgStatusTab: 'needs_action',
          v5OtgWorkflow: 'asn',
        });
      }
    }

    if (perm.externalInspection || perm.internalQA || perm.jointQA) {
      for (const ins of bundle.inspections) {
        const id = `v5-inbox-ins-${acc.id}-${ins.id}`;
        const actionable = ins.status === 'Hold' || ins.status === 'Scheduled';
        items.push({
          id,
          type: 'Inspection',
          title: `${ins.type} QA ${ins.status} · ${ins.inspectionNo}`,
          description: `PO ${ins.poNumber} · ${ins.inspector}`,
          accountId: acc.id,
          accountCode: acc.accountId,
          vendorCompanyName: acc.vendorCompanyName,
          buyerOrgName: acc.buyerOrgName,
          plantLocation: ins.plant || acc.plantLocation,
          transactionRef: ins.inspectionNo,
          timestamp: ins.scheduledDate,
          unread: actionable && !readNotificationIds[id],
          targetScreen: 'v5-otg',
          targetModule: 'otg',
          recordId: ins.id,
          requiredModule: 'orderToGrn',
          requiredOtgSub:
            ins.type === 'External'
              ? 'externalInspection'
              : ins.type === 'Pending Internal'
                ? 'internalQA'
                : 'jointQA',
          inboxCategory: 'deliveries',
          actionRequired: actionable,
          actionLabel: 'Review QA',
          v5OtgStatusTab:
            actionable
              ? 'needs_action'
              : ins.status === 'In Progress'
                ? 'in_progress'
                : 'completed',
          v5OtgWorkflow:
            ins.type === 'External'
              ? 'externalInspection'
              : ins.type === 'Pending Internal'
                ? 'internalQA'
                : 'jointQA',
        });
      }
    }

    for (const msg of bundle.messages) {
      const id = `v5-inbox-msg-${acc.id}-${msg.id}`;
      items.push({
        id,
        type: 'Message',
        title: msg.subject,
        description: msg.preview,
        accountId: acc.id,
        accountCode: acc.accountId,
        vendorCompanyName: acc.vendorCompanyName,
        buyerOrgName: acc.buyerOrgName,
        plantLocation: acc.plantLocation,
        transactionRef: msg.referenceNo,
        timestamp: msg.timestamp,
        unread: msg.unread && !readNotificationIds[id],
        targetScreen: perm.otg ? 'otg-messages' : 'notifications',
        targetModule: perm.otg ? 'otg' : 'home',
        recordId: msg.id,
        requiredModule: perm.otg ? 'orderToGrn' : 'notifications',
        inboxCategory: 'messages',
        actionRequired: msg.unread,
        actionLabel: perm.otg ? 'Reply' : 'Read',
      });
    }
  }

  return items.sort((a, b) => {
    if (a.actionRequired !== b.actionRequired) return a.actionRequired ? -1 : 1;
    if (a.unread !== b.unread) return a.unread ? -1 : 1;
    return 0;
  });
}

export function deriveV5ControlCenterData(
  accounts: VendorAccount[],
  permissionsByAccountId: Record<string, AccountPermission>,
  bundlesByAccountId: Record<string, WorkspaceAccountDataBundle>,
  scopeFilter: AccountScopeFilter,
  readNotificationIds: Record<string, boolean>
): V5ControlCenterData {
  const baseDashboard = deriveV3DashboardData(
    accounts,
    permissionsByAccountId,
    bundlesByAccountId,
    scopeFilter,
    readNotificationIds
  );

  const scopedAccounts =
    scopeFilter === 'all' ? accounts : accounts.filter((a) => a.id === scopeFilter);

  const rawWork = deriveV4WorkQueue(
    accounts,
    permissionsByAccountId,
    bundlesByAccountId,
    scopeFilter
  );

  const urgent: V5AttentionTask[] = [];
  const dueToday: V5AttentionTask[] = [];
  const upcoming: V5AttentionTask[] = [];

  for (const w of rawWork) {
    let explicitFlag: 'urgent' | 'today' | 'upcoming' | undefined;
    if (w.type === 'participate_auction') {
      explicitFlag = w.urgencyRank === 0 ? 'urgent' : 'upcoming';
    } else if (w.otgTab === 'ds') {
      explicitFlag = w.urgencyRank === 0 ? 'urgent' : 'today';
    } else if (w.type === 'complete_inspection' && w.priorityLabel === 'Urgent') {
      explicitFlag = 'urgent';
    }
    const bucket = classifyAttentionBucket(w.deadlineMs, explicitFlag);
    const task: V5AttentionTask = { ...w, bucket };
    if (bucket === 'urgent') urgent.push(task);
    else if (bucket === 'due_today') dueToday.push(task);
    else upcoming.push(task);
  }

  // Stage metrics & timeline across authorized accounts
  let rfqOngoingPending = 0;
  let aucLiveOrScheduledPending = 0;
  let aucInProgress = 0;
  let aucCompleted = 0;
  let aucTotal = 0;

  let inspScheduledOrHold = 0;
  let inspInProgress = 0;
  let inspCleared = 0;
  let inspTotal = 0;

  let grnPending = 0;
  let grnCreated = 0;

  let anyEsourcing = false;
  let anyAuctions = false;
  let anyPo = false;
  let anyDelivery = false;
  let anyQuality = false;

  const timeline: V5ActivityTimelineItem[] = [];

  for (const acc of scopedAccounts) {
    const perm = permissionsByAccountId[acc.id] ?? resolveAccountPermissions(acc);
    const bundle = bundlesByAccountId[acc.id];
    if (!bundle) continue;

    if (perm.esourcing) {
      anyEsourcing = true;
      for (const tx of bundle.transactions) {
        const isPendingQuote =
          tx.lastAction.toLowerCase() === 'pending' ||
          tx.quotationRefNo.toLowerCase() === 'submit quote';
        if (tx.transactionStatus === 'Ongoing' && isPendingQuote) {
          rfqOngoingPending += 1;
        }
        if (isPendingQuote) {
          timeline.push({
            id: `v5-act-rfq-rx-${acc.id}-${tx.id}`,
            type: 'rfq_received',
            title: `RFQ received · ${tx.rfqNo}`,
            detail: `${tx.categoryName ?? tx.destinationName} · Valid till ${tx.validityDate}`,
            referenceNo: tx.rfqNo,
            accountId: acc.id,
            accountCode: acc.accountId,
            vendorCompanyName: acc.vendorCompanyName,
            buyerOrgName: acc.buyerOrgName,
            plantLocation: acc.plantLocation,
            timestamp: tx.rfqDate,
            sortMs: parseVendxDateMs(tx.rfqDate) ?? 0,
            targetScreen: 'transaction-detail',
            targetModule: 'esourcing',
            recordId: tx.id,
          });
        } else if (tx.lastAction.toLowerCase().includes('quoted')) {
          timeline.push({
            id: `v5-act-rfq-qt-${acc.id}-${tx.id}`,
            type: 'quotation_submitted',
            title: `Quotation submitted · ${tx.quotationRefNo}`,
            detail: `Against ${tx.rfqNo} (${tx.lastAction})`,
            referenceNo: tx.quotationRefNo,
            accountId: acc.id,
            accountCode: acc.accountId,
            vendorCompanyName: acc.vendorCompanyName,
            buyerOrgName: acc.buyerOrgName,
            plantLocation: acc.plantLocation,
            timestamp: tx.lastActionDate,
            sortMs: parseVendxDateMs(tx.lastActionDate) ?? parseVendxDateMs(tx.rfqDate) ?? 0,
            targetScreen: 'transaction-detail',
            targetModule: 'esourcing',
            recordId: tx.id,
          });
        }
      }
    }

    if (perm.auctions) {
      anyAuctions = true;
      for (const auc of bundle.auctions) {
        if (auc.vendorStatus === 20) continue;
        aucTotal += 1;
        if (auc.status === 'Closed' || auc.status === 'Awarded') {
          aucCompleted += 1;
        } else if (auc.status === 'Live') {
          if (auc.tcStatus !== 20 || auc.myLastBid === undefined || auc.myLastBid === null) {
            aucLiveOrScheduledPending += 1;
          } else {
            aucInProgress += 1;
          }
          timeline.push({
            id: `v5-act-auc-${acc.id}-${auc.id}`,
            type: 'auction_started',
            title: `Auction started · ${auc.auctionNumber}`,
            detail: `${auc.auctionName} (${auc.auctionCategory})`,
            referenceNo: auc.auctionNumber,
            accountId: acc.id,
            accountCode: acc.accountId,
            vendorCompanyName: acc.vendorCompanyName,
            buyerOrgName: acc.buyerOrgName,
            plantLocation: acc.plantLocation,
            timestamp: auc.auctionStartDate ?? 'Live Now',
            sortMs: parseVendxDateMs(auc.auctionStartDate) ?? Date.now(),
            targetScreen: 'auction-detail',
            targetModule: 'auction',
            recordId: auc.id,
          });
        } else {
          aucLiveOrScheduledPending += 1;
        }
      }
    }

    if (perm.po) {
      anyPo = true;
      for (const po of bundle.purchaseOrders) {
        timeline.push({
          id: `v5-act-po-${acc.id}-${po.id}`,
          type: 'po_received',
          title: po.status === 'Pending' ? `PO received · ${po.poNumber}` : `PO ${po.status} · ${po.poNumber}`,
          detail: `${po.itemSummary} (${po.totalValue})`,
          referenceNo: po.poNumber,
          accountId: acc.id,
          accountCode: acc.accountId,
          vendorCompanyName: acc.vendorCompanyName,
          buyerOrgName: acc.buyerOrgName,
          plantLocation: po.plantName || acc.plantLocation,
          timestamp: po.poDate,
          sortMs: parseVendxDateMs(po.poDate) ?? 0,
          targetScreen: 'otg-po-detail',
          targetModule: 'otg',
          v5OtgStatusTab: po.status === 'Pending' ? 'needs_action' : po.status === 'Accepted' ? 'in_progress' : 'completed',
          v5OtgWorkflow: 'po',
          recordId: po.id,
        });
      }
    }

    if (perm.ds || perm.asn) {
      anyDelivery = true;
      if (perm.asn) {
        grnPending += bundle.otgMetrics.grnStages?.pendingGrn ?? bundle.otgMetrics.asnStages.pendingForGrn;
        grnCreated += bundle.otgMetrics.grnStages?.grnCreated ?? bundle.otgMetrics.asnStages.grnCreated;
      }

      for (const asn of bundle.asns) {
        timeline.push({
          id: `v5-act-asn-${acc.id}-${asn.id}`,
          type: 'asn_dispatched',
          title: `ASN dispatched · ${asn.asnNumber}`,
          detail: `${asn.poNumber} · ${asn.qtyDispatched} ${asn.uom} (${asn.status})`,
          referenceNo: asn.asnNumber,
          accountId: acc.id,
          accountCode: acc.accountId,
          vendorCompanyName: acc.vendorCompanyName,
          buyerOrgName: acc.buyerOrgName,
          plantLocation: acc.plantLocation,
          timestamp: asn.dispatchDate,
          sortMs: parseVendxDateMs(asn.dispatchDate) ?? 0,
          targetScreen: 'v5-otg',
          targetModule: 'otg',
          v5OtgStatusTab:
            asn.status === 'GRN created'
              ? 'completed'
              : asn.status === 'In transit'
                ? 'in_progress'
                : 'waiting',
          v5OtgWorkflow: 'asn',
          recordId: asn.id,
        });
      }

      if (perm.ds) {
        for (const ds of bundle.deliverySchedules.slice(0, 2)) {
          timeline.push({
            id: `v5-act-ds-${acc.id}-${ds.id}`,
            type: 'delivery_updated',
            title: `Delivery ${ds.status.toLowerCase()} · ${ds.scheduleNo}`,
            detail: `${ds.materialName} · ${ds.pendingQty} ${ds.uom} (${ds.poNumber})`,
            referenceNo: ds.scheduleNo,
            accountId: acc.id,
            accountCode: acc.accountId,
            vendorCompanyName: acc.vendorCompanyName,
            buyerOrgName: acc.buyerOrgName,
            plantLocation: ds.plant || acc.plantLocation,
            timestamp: ds.dueDate,
            sortMs: parseVendxDateMs(ds.dueDate) ?? 0,
            targetScreen: 'v5-otg',
            targetModule: 'otg',
            v5OtgStatusTab: ds.status === 'Future' ? 'in_progress' : 'needs_action',
            v5OtgWorkflow: 'ds',
            recordId: ds.id,
          });
        }
      }
    }

    if (perm.externalInspection || perm.internalQA || perm.jointQA) {
      anyQuality = true;
      for (const ins of bundle.inspections) {
        const allowed =
          (ins.type === 'External' && perm.externalInspection) ||
          (ins.type === 'Pending Internal' && perm.internalQA) ||
          (ins.type === 'Internal & Joint' && perm.jointQA);
        if (!allowed) continue;
        inspTotal += 1;
        if (ins.status === 'Cleared') inspCleared += 1;
        else if (ins.status === 'In Progress') inspInProgress += 1;
        else inspScheduledOrHold += 1;

        timeline.push({
          id: `v5-act-ins-${acc.id}-${ins.id}`,
          type: 'inspection_completed',
          title:
            ins.status === 'Cleared'
              ? `Inspection completed · ${ins.inspectionNo}`
              : `Inspection ${ins.status.toLowerCase()} · ${ins.inspectionNo}`,
          detail: `${ins.type} QA for ${ins.poNumber} · ${ins.plant}`,
          referenceNo: ins.inspectionNo,
          accountId: acc.id,
          accountCode: acc.accountId,
          vendorCompanyName: acc.vendorCompanyName,
          buyerOrgName: acc.buyerOrgName,
          plantLocation: ins.plant || acc.plantLocation,
          timestamp: ins.scheduledDate,
          sortMs: parseVendxDateMs(ins.scheduledDate) ?? 0,
          targetScreen: 'v5-otg',
          targetModule: 'otg',
          v5OtgStatusTab:
            ins.status === 'Cleared'
              ? 'completed'
              : ins.status === 'In Progress'
                ? 'in_progress'
                : 'needs_action',
          v5OtgWorkflow:
            ins.type === 'External'
              ? 'externalInspection'
              : ins.type === 'Pending Internal'
                ? 'internalQA'
                : 'jointQA',
          recordId: ins.id,
        });
      }
    }
  }

  timeline.sort((a, b) => b.sortMs - a.sortMs);

  const rfqCharts = baseDashboard.charts.rfqStatus;
  const poCharts = baseDashboard.charts.poStatus;
  const dsCharts = baseDashboard.charts.deliverySchedules;
  const asnCharts = baseDashboard.charts.asnStatus;

  const journey: V5JourneyStage[] = [
    {
      key: 'sourcing',
      step: 1,
      title: 'Sourcing',
      subtitle: 'RFQs & Quotations',
      total: rfqCharts.total,
      pending: baseDashboard.kpis.pendingQuotations,
      inProgress: Math.max(0, rfqCharts.ongoing - rfqOngoingPending),
      completed: rfqCharts.closed + rfqCharts.expired,
      enabled: anyEsourcing,
      targetScreen: 'transaction-register',
      targetModule: 'esourcing',
    },
    {
      key: 'auctions',
      step: 2,
      title: 'Auctions',
      subtitle: 'Live & Scheduled Events',
      total: aucTotal,
      pending: aucLiveOrScheduledPending,
      inProgress: aucInProgress,
      completed: aucCompleted,
      enabled: anyAuctions,
      targetScreen: 'auction-list',
      targetModule: 'auction',
    },
    {
      key: 'orders',
      step: 3,
      title: 'Order Management',
      subtitle: 'Purchase Order Acknowledgement',
      total: poCharts.total,
      pending: poCharts.pending,
      inProgress: poCharts.accepted,
      completed: poCharts.rejected,
      enabled: anyPo,
      targetScreen: 'v5-otg',
      targetModule: 'otg',
      v5OtgStatusTab: poCharts.pending > 0 ? 'needs_action' : 'in_progress',
      v5OtgWorkflow: 'po',
    },
    {
      key: 'delivery',
      step: 4,
      title: 'Delivery',
      subtitle: 'Schedules, ASN & Invoices',
      total: dsCharts.total + asnCharts.total,
      pending: dsCharts.overdue + dsCharts.due + asnCharts.pending,
      inProgress: dsCharts.upcoming + asnCharts.inTransit + asnCharts.dispatched,
      completed: asnCharts.completed,
      enabled: anyDelivery,
      targetScreen: 'v5-otg',
      targetModule: 'otg',
      v5OtgStatusTab:
        dsCharts.overdue + dsCharts.due + asnCharts.pending > 0 ? 'needs_action' : 'in_progress',
      v5OtgWorkflow: 'asn',
    },
    {
      key: 'quality',
      step: 5,
      title: 'Quality & GRN',
      subtitle: 'Inspections & Receipt Clearance',
      total: inspTotal + grnPending + grnCreated,
      pending: inspScheduledOrHold + grnPending,
      inProgress: inspInProgress,
      completed: inspCleared + grnCreated,
      enabled: anyQuality || anyDelivery,
      targetScreen: 'v5-otg',
      targetModule: 'otg',
      v5OtgStatusTab: inspScheduledOrHold + grnPending > 0 ? 'needs_action' : 'completed',
      v5OtgWorkflow: 'externalInspection',
    },
  ];

  const inboxItems = deriveV5InboxItems(
    accounts,
    permissionsByAccountId,
    bundlesByAccountId,
    readNotificationIds,
    scopeFilter
  );

  return {
    overview: {
      totalRfqs: baseDashboard.kpis.totalRfqs,
      pendingQuotations: baseDashboard.kpis.pendingQuotations,
      activeAuctions: baseDashboard.kpis.activeAuctions,
      pendingPos: baseDashboard.kpis.pendingPurchaseOrders,
      pendingAsn: baseDashboard.kpis.pendingAsn,
      overdueDeliveries: baseDashboard.kpis.overdueDeliverySchedules,
      charts: baseDashboard.charts,
      qualitySummary: {
        total: inspTotal,
        scheduledOrHold: inspScheduledOrHold,
        inProgress: inspInProgress,
        cleared: inspCleared,
      },
    },
    needsAttention: {
      urgent,
      dueToday,
      upcoming,
      totalCount: urgent.length + dueToday.length + upcoming.length,
    },
    journey,
    recentActivity: timeline.slice(0, 18),
    unreadInboxCount: inboxItems.filter((n) => n.unread).length,
    activeAccountsCount: baseDashboard.activeAccountsCount,
    totalAccountsCount: baseDashboard.totalAccountsCount,
  };
}


