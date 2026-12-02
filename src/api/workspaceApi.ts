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
  AsnRecord,
  AuctionRecord,
  DeliveryScheduleRecord,
  InspectionRecord,
  ModuleAccessStatus,
  OtgDashboardMetrics,
  OtgModuleFlags,
  OtgPendingAsnItem,
  PurchaseOrderRecord,
  TransactionRecord,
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
      lastAction: idx < 2 ? 'Pending' : tx.lastAction,
      quotationRefNo: idx < 2 ? 'Submit Quote' : tx.quotationRefNo,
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
      inspections: account.permissions.orderToGrn ? PREVIEW_INSPECTIONS : [],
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

  const scopedTransactions = account.permissions.eSourcing ? transactions : [];
  const scopedOtgMetrics = account.permissions.orderToGrn ? otgMetrics : EMPTY_OTG_METRICS;
  const scopedPurchaseOrders = account.permissions.orderToGrn ? purchaseOrders : [];
  const scopedPendingAsn = account.permissions.orderToGrn ? pendingAsnItems : [];
  const scopedSchedules = account.permissions.orderToGrn ? deliverySchedules : [];
  const scopedAsns = account.permissions.orderToGrn ? asns : [];
  const scopedInspections = account.permissions.orderToGrn ? inspections : [];
  const scopedAuctions = account.permissions.auctions ? auctions : [];

  return {
    ...baseBundle,
    transactions: scopedTransactions,
    otgMetrics: scopedOtgMetrics,
    purchaseOrders: scopedPurchaseOrders,
    pendingAsnItems: scopedPendingAsn,
    deliverySchedules: scopedSchedules,
    asns: scopedAsns,
    inspections: scopedInspections,
    messages,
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
