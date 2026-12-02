import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  acceptKnockOutBid,
  acceptVendorTcStatus,
  AuctionHost,
  getDefaultAuctionHost,
  insertAuctionChatLog,
  resolveAuctionEntryParams,
  saveAuctionBid,
  saveDutchBidAccept,
  toggleMuteNotifications,
} from '../api/auctionApi';
import {
  acceptPurchaseOrder,
  checkPoDetailForAsn,
  deleteAsnInvoice,
  fetchPoInspectionDetails,
  getDefaultOtgTenantHost,
  getOtgSessionId,
  rejectPurchaseOrder,
  sendPoMessage,
  submitRaiseOrReadyLotInspection,
  uploadAsnOnly,
  uploadAsnWithInvoice,
} from '../api/otgApi';
import { getDefaultVendxApiHost, VendxApiHost } from '../api/vendxTransactionApi';
import {
  deriveV3DashboardData,
  deriveV3Notifications,
  deriveV4WorkQueue,
  deriveV5ControlCenterData,
  deriveV5InboxItems,
  getAuthorizedOtgSubPermissions,
  getQuickActionCandidates,
  loadAllWorkspaceBundles,
  resolveAccountPermissions,
  searchAllAuthorizedAccounts,
} from '../api/workspaceApi';
import {
  AccountPermission,
  AccountScopeFilter,
  AsnRecord,
  AuctionRecord,
  DeliveryScheduleRecord,
  InspectionRecord,
  ModuleAvailabilityResult,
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
  TransactionRecord,
  V3AggregatedDashboardData,
  V3ModuleKey,
  V3NotificationItem,
  V4QuickActionCandidate,
  V4QuickActionType,
  V4SearchResultItem,
  V4WorkItem,
  V5ControlCenterData,
  V5InboxItem,
  VendorAccount,
  VendorMessage,
  VendorUserProfile,
  WorkspaceAccountDataBundle,
  WorkspaceModuleKey,
} from '../types/vendx';

interface AccountContextValue {
  userProfile: VendorUserProfile;
  accounts: VendorAccount[];
  permissionsByAccountId: Record<string, AccountPermission>;
  bundlesByAccountId: Record<string, WorkspaceAccountDataBundle>;
  isLoading: boolean;
  isRefreshing: boolean;
  error: string | null;
  moduleFilters: Record<V3ModuleKey, AccountScopeFilter>;
  setModuleFilter: (module: V3ModuleKey, filter: AccountScopeFilter) => void;
  resetAllModuleFilters: () => void;
  refreshAllBundles: () => Promise<void>;
  hasAnyModuleAccess: (module: WorkspaceModuleKey) => boolean;
  getAuthorizedAccounts: (
    module: WorkspaceModuleKey,
    otgSub?: OtgSubPermissionKey
  ) => VendorAccount[];
  getModuleAvailability: (
    module: WorkspaceModuleKey,
    filter: AccountScopeFilter,
    recordCount?: number,
    otgSub?: OtgSubPermissionKey
  ) => ModuleAvailabilityResult;
  getDashboardData: (filter: AccountScopeFilter) => V3AggregatedDashboardData;
  getScopedTransactions: (filter: AccountScopeFilter) => TransactionRecord[];
  getScopedOtgSubPermissions: (
    filter: AccountScopeFilter
  ) => Record<OtgSubPermissionKey, boolean>;
  getScopedOtgData: (filter: AccountScopeFilter) => {
    metrics: OtgDashboardMetrics;
    moduleFlags: OtgModuleFlags;
    purchaseOrders: PurchaseOrderRecord[];
    pendingAsnItems: OtgPendingAsnItem[];
    deliverySchedules: DeliveryScheduleRecord[];
    asns: AsnRecord[];
    inspections: InspectionRecord[];
    messages: VendorMessage[];
  };
  getScopedAuctions: (filter: AccountScopeFilter) => AuctionRecord[];
  getScopedNotifications: (filter: AccountScopeFilter) => V3NotificationItem[];
  getV4WorkQueue: (filter: AccountScopeFilter) => V4WorkItem[];
  searchV4Global: (query: string) => V4SearchResultItem[];
  getV4QuickActionCandidates: (actionType: V4QuickActionType) => V4QuickActionCandidate[];
  getV5ControlCenterData: (filter: AccountScopeFilter) => V5ControlCenterData;
  getV5InboxItems: (filter: AccountScopeFilter) => V5InboxItem[];
  globalUnreadNotifications: number;
  markNotificationRead: (notificationId: string) => void;
  markAllNotificationsRead: (filter: AccountScopeFilter) => void;
  // Account-aware mutations bound automatically to originating accountId
  submitQuotation: (accountId: string, rfqId: string, quoteRef: string) => void;
  submitRegret: (accountId: string, rfqId: string, justification: string) => void;
  acknowledgePo: (
    accountId: string,
    poId: string,
    status: PoStatus,
    body: string,
    sale?: string
  ) => Promise<void>;
  createAsn: (accountId: string, input: OtgCreateAsnInput) => Promise<void>;
  removeAsnInvoice: (accountId: string, asnId: string) => Promise<void>;
  raiseInspection: (accountId: string, input: OtgRaiseInspectionInput) => Promise<void>;
  sendMessage: (accountId: string, input: OtgSendMessageInput) => Promise<void>;
  fetchPoInspectionDetailsForAccount: (
    accountId: string,
    po: PurchaseOrderRecord
  ) => Promise<OtgPoInspectionDetail[]>;
  acceptAuctionTerms: (accountId: string, auctionId: string) => Promise<void>;
  toggleAuctionMute: (accountId: string, auctionId: string, mute: boolean) => Promise<void>;
  submitAuctionBid: (
    accountId: string,
    auctionId: string,
    payload: {
      mode: 'lot' | 'itemize' | 'dutch' | 'knockout';
      amount: number;
      itemRates?: Record<string, number>;
    }
  ) => Promise<void>;
  sendAuctionChat: (
    accountId: string,
    auctionId: string,
    chatType: 10 | 20,
    message: string
  ) => Promise<void>;
}

const DEFAULT_MODULE_FILTERS: Record<V3ModuleKey, AccountScopeFilter> = {
  home: 'all',
  register: 'all',
  otg: 'all',
  auctions: 'all',
  notifications: 'all',
};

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

const AccountContext = createContext<AccountContextValue | null>(null);

interface AccountProviderProps {
  accounts: VendorAccount[];
  userProfile: VendorUserProfile;
  apiHost?: VendxApiHost;
  auctionHost?: AuctionHost;
  onNotify: (message: string) => void;
  children: React.ReactNode;
}

export const AccountProvider: React.FC<AccountProviderProps> = ({
  accounts,
  userProfile,
  apiHost = getDefaultVendxApiHost(),
  auctionHost = getDefaultAuctionHost(),
  onNotify,
  children,
}) => {
  const [bundlesByAccountId, setBundlesByAccountId] = useState<
    Record<string, WorkspaceAccountDataBundle>
  >({});
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [moduleFilters, setModuleFilters] =
    useState<Record<V3ModuleKey, AccountScopeFilter>>(DEFAULT_MODULE_FILTERS);
  const [readNotificationIds, setReadNotificationIds] = useState<Record<string, boolean>>({});

  // Monotonically increasing sequence counter to cancel/ignore stale async responses
  const fetchSeqRef = useRef<number>(0);

  const permissionsByAccountId = useMemo<Record<string, AccountPermission>>(() => {
    const map: Record<string, AccountPermission> = {};
    for (const acc of accounts) {
      map[acc.id] = resolveAccountPermissions(acc);
    }
    return map;
  }, [accounts]);

  const hydrateBundles = useCallback(
    async (isManualRefresh = false) => {
      if (accounts.length === 0) return;
      const reqSeq = ++fetchSeqRef.current;
      if (isManualRefresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setError(null);
      try {
        const nextBundles = await loadAllWorkspaceBundles(accounts, apiHost);
        if (fetchSeqRef.current !== reqSeq) {
          // Stale request ignored cleanly
          return;
        }
        setBundlesByAccountId(nextBundles);
      } catch (err) {
        if (fetchSeqRef.current !== reqSeq) return;
        setError(err instanceof Error ? err.message : 'Unable to sync vendor accounts.');
      } finally {
        if (fetchSeqRef.current === reqSeq) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
      }
    },
    [accounts, apiHost]
  );

  useEffect(() => {
    void hydrateBundles(false);
  }, [hydrateBundles]);

  const setModuleFilter = useCallback((module: V3ModuleKey, filter: AccountScopeFilter) => {
    setModuleFilters((prev) => ({
      ...prev,
      [module]: filter,
    }));
  }, []);

  const resetAllModuleFilters = useCallback(() => {
    setModuleFilters(DEFAULT_MODULE_FILTERS);
  }, []);

  const refreshAllBundles = useCallback(async () => {
    await hydrateBundles(true);
  }, [hydrateBundles]);

  const hasPermission = useCallback(
    (account: VendorAccount, module: WorkspaceModuleKey, otgSub?: OtgSubPermissionKey) => {
      const p = permissionsByAccountId[account.id] ?? resolveAccountPermissions(account);
      if (module === 'eSourcing') return p.esourcing;
      if (module === 'auctions') return p.auctions;
      if (module === 'notifications') return p.notifications;
      if (!p.otg) return false;
      return otgSub ? p[otgSub] : true;
    },
    [permissionsByAccountId]
  );

  const hasAnyModuleAccess = useCallback(
    (module: WorkspaceModuleKey) => accounts.some((acc) => hasPermission(acc, module)),
    [accounts, hasPermission]
  );

  const getAuthorizedAccounts = useCallback(
    (module: WorkspaceModuleKey, otgSub?: OtgSubPermissionKey) =>
      accounts.filter((acc) => hasPermission(acc, module, otgSub)),
    [accounts, hasPermission]
  );

  const getModuleAvailability = useCallback(
    (
      module: WorkspaceModuleKey,
      filter: AccountScopeFilter,
      recordCount = 0,
      otgSub?: OtgSubPermissionKey
    ): ModuleAvailabilityResult => {
      const moduleTitle =
        module === 'eSourcing'
          ? 'E-Sourcing'
          : module === 'orderToGrn'
            ? 'Order to GRN'
            : module === 'auctions'
              ? 'Auctions'
              : 'Notifications';

      if (filter !== 'all') {
        const target = accounts.find((a) => a.id === filter);
        if (!target) {
          return {
            state: 'no_permission',
            title: 'Account unavailable',
            message: 'The selected vendor account is no longer linked to your user profile.',
            authorizedAccountsCount: 0,
          };
        }
        if (target.status !== 'Active' && (module !== 'notifications' || target.status === 'Inactive')) {
          return {
            state: 'account_inactive',
            title: `Account ${target.status}`,
            message:
              target.reasonsNoAccess?.[module] ??
              `${target.buyerOrgName} (${target.accountId}) is ${target.status.toLowerCase()}.`,
            authorizedAccountsCount: 0,
          };
        }
        if (!hasPermission(target, module, otgSub)) {
          const explicitStatus = target.moduleAccessStatus?.[module];
          if (explicitStatus === 'not_enabled') {
            return {
              state: 'not_enabled',
              title: `${moduleTitle} Not Enabled`,
              message:
                target.reasonsNoAccess?.[module] ??
                `${moduleTitle} is not enabled for ${target.buyerOrgName} (${target.accountId}).`,
              authorizedAccountsCount: 0,
            };
          }
          return {
            state: 'no_permission',
            title: 'No Permission',
            message:
              target.reasonsNoAccess?.[module] ??
              `You do not have permission to access ${otgSub ? `${otgSub.toUpperCase()} in ` : ''}${moduleTitle} for ${target.buyerOrgName}.`,
            authorizedAccountsCount: 0,
          };
        }
        if (recordCount === 0) {
          return {
            state: 'no_records',
            title: 'No records available',
            message: `No records available for ${target.buyerOrgName} (${target.accountId}).`,
            authorizedAccountsCount: 1,
          };
        }
        return {
          state: 'available',
          title: 'Available',
          message: '',
          authorizedAccountsCount: 1,
        };
      }

      const authorized = getAuthorizedAccounts(module, otgSub);
      if (authorized.length === 0) {
        return {
          state: 'no_permission',
          title: `${moduleTitle} Unavailable`,
          message: `None of your active linked accounts have access to ${moduleTitle}.`,
          authorizedAccountsCount: 0,
        };
      }
      if (recordCount === 0) {
        return {
          state: 'no_records',
          title: 'No records available',
          message: `No records found across ${authorized.length} authorized account${authorized.length > 1 ? 's' : ''}.`,
          authorizedAccountsCount: authorized.length,
        };
      }
      return {
        state: 'available',
        title: 'Available',
        message: '',
        authorizedAccountsCount: authorized.length,
      };
    },
    [accounts, getAuthorizedAccounts, hasPermission]
  );

  const getDashboardData = useCallback(
    (filter: AccountScopeFilter) =>
      deriveV3DashboardData(
        accounts,
        permissionsByAccountId,
        bundlesByAccountId,
        filter,
        readNotificationIds
      ),
    [accounts, bundlesByAccountId, permissionsByAccountId, readNotificationIds]
  );

  const getScopedTransactions = useCallback(
    (filter: AccountScopeFilter): TransactionRecord[] => {
      const targetAccounts =
        filter === 'all' ? accounts : accounts.filter((a) => a.id === filter);
      const list: TransactionRecord[] = [];
      for (const acc of targetAccounts) {
        const perm = permissionsByAccountId[acc.id];
        if (!perm?.esourcing) continue;
        const bundle = bundlesByAccountId[acc.id];
        if (bundle) {
          list.push(...bundle.transactions);
        }
      }
      return list;
    },
    [accounts, bundlesByAccountId, permissionsByAccountId]
  );

  const getScopedOtgSubPermissions = useCallback(
    (filter: AccountScopeFilter) =>
      getAuthorizedOtgSubPermissions(accounts, permissionsByAccountId, filter),
    [accounts, permissionsByAccountId]
  );

  const getScopedOtgData = useCallback(
    (filter: AccountScopeFilter) => {
      const targetAccounts =
        filter === 'all' ? accounts : accounts.filter((a) => a.id === filter);
      const subPerms = getAuthorizedOtgSubPermissions(accounts, permissionsByAccountId, filter);

      const metrics: OtgDashboardMetrics = {
        poStages: { total: 0, pending: 0, accepted: 0, rejected: 0, cancelled: 0 },
        dsStages: { total: 0, overdue: 0, today: 0, future: 0 },
        pendingExternal: 0,
        pendingAsn: 0,
        pendingInternalInspection: 0,
        asnStages: { total: 0, inTransit: 0, pendingForRr: 0, pendingForGrn: 0, grnCreated: 0 },
        grnStages: { total: 0, pendingGrn: 0, grnCreated: 0 },
        externalInspectionCount: 0,
      };

      const purchaseOrders: PurchaseOrderRecord[] = [];
      const pendingAsnItems: OtgPendingAsnItem[] = [];
      const deliverySchedules: DeliveryScheduleRecord[] = [];
      const asns: AsnRecord[] = [];
      const inspections: InspectionRecord[] = [];
      const messages: VendorMessage[] = [];
      let anyInvoiceRegister = false;
      let anyRr = false;
      let anyGrn = false;

      for (const acc of targetAccounts) {
        const perm = permissionsByAccountId[acc.id];
        const bundle = bundlesByAccountId[acc.id];
        if (!perm?.otg || !bundle) continue;

        if (perm.po) {
          metrics.poStages.total += bundle.otgMetrics.poStages.total;
          metrics.poStages.pending += bundle.otgMetrics.poStages.pending;
          metrics.poStages.accepted += bundle.otgMetrics.poStages.accepted;
          metrics.poStages.rejected += bundle.otgMetrics.poStages.rejected;
          metrics.poStages.cancelled += bundle.otgMetrics.poStages.cancelled;
          purchaseOrders.push(...bundle.purchaseOrders);
        }

        if (perm.ds) {
          metrics.dsStages.total += bundle.otgMetrics.dsStages.total;
          metrics.dsStages.overdue += bundle.otgMetrics.dsStages.overdue;
          metrics.dsStages.today += bundle.otgMetrics.dsStages.today;
          metrics.dsStages.future += bundle.otgMetrics.dsStages.future;
          deliverySchedules.push(...bundle.deliverySchedules);
        }

        if (perm.asn) {
          metrics.pendingAsn += bundle.otgMetrics.pendingAsn;
          metrics.asnStages.total += bundle.otgMetrics.asnStages.total;
          metrics.asnStages.inTransit += bundle.otgMetrics.asnStages.inTransit;
          metrics.asnStages.pendingForRr += bundle.otgMetrics.asnStages.pendingForRr;
          metrics.asnStages.pendingForGrn += bundle.otgMetrics.asnStages.pendingForGrn;
          metrics.asnStages.grnCreated += bundle.otgMetrics.asnStages.grnCreated;
          if (bundle.otgMetrics.grnStages && metrics.grnStages) {
            metrics.grnStages.total += bundle.otgMetrics.grnStages.total;
            metrics.grnStages.pendingGrn += bundle.otgMetrics.grnStages.pendingGrn;
            metrics.grnStages.grnCreated += bundle.otgMetrics.grnStages.grnCreated;
          }
          pendingAsnItems.push(...bundle.pendingAsnItems);
          asns.push(...bundle.asns);
          if (bundle.otgFlags.invoiceRegister === 'Y') anyInvoiceRegister = true;
          if (bundle.otgFlags.rr) anyRr = true;
          if (bundle.otgFlags.grn) anyGrn = true;
        }

        if (perm.externalInspection) {
          metrics.pendingExternal += bundle.otgMetrics.pendingExternal;
          metrics.externalInspectionCount += bundle.otgMetrics.externalInspectionCount;
        }
        if (perm.internalQA) {
          metrics.pendingInternalInspection += bundle.otgMetrics.pendingInternalInspection;
        }
        if (perm.externalInspection || perm.internalQA || perm.jointQA) {
          inspections.push(
            ...bundle.inspections.filter(
              (ins) =>
                (ins.type === 'External' && perm.externalInspection) ||
                (ins.type === 'Pending Internal' && perm.internalQA) ||
                (ins.type === 'Internal & Joint' && perm.jointQA)
            )
          );
        }

        messages.push(...bundle.messages);
      }

      const moduleFlags: OtgModuleFlags = {
        otgInspection:
          subPerms.externalInspection || subPerms.internalQA || subPerms.jointQA ? 'Y' : 'N',
        rr: anyRr,
        grn: anyGrn,
        invoiceRegister: anyInvoiceRegister ? 'Y' : 'N',
      };

      return {
        metrics: targetAccounts.length === 0 ? EMPTY_OTG_METRICS : metrics,
        moduleFlags,
        purchaseOrders,
        pendingAsnItems,
        deliverySchedules,
        asns,
        inspections,
        messages,
      };
    },
    [accounts, bundlesByAccountId, permissionsByAccountId]
  );

  const getScopedAuctions = useCallback(
    (filter: AccountScopeFilter): AuctionRecord[] => {
      const targetAccounts =
        filter === 'all' ? accounts : accounts.filter((a) => a.id === filter);
      const list: AuctionRecord[] = [];
      for (const acc of targetAccounts) {
        const perm = permissionsByAccountId[acc.id];
        if (!perm?.auctions) continue;
        const bundle = bundlesByAccountId[acc.id];
        if (bundle) {
          // Only eligible auctions for this account
          list.push(...bundle.auctions.filter((a) => a.vendorStatus !== 20));
        }
      }
      return list;
    },
    [accounts, bundlesByAccountId, permissionsByAccountId]
  );

  const getScopedNotifications = useCallback(
    (filter: AccountScopeFilter) =>
      deriveV3Notifications(
        accounts,
        permissionsByAccountId,
        bundlesByAccountId,
        readNotificationIds,
        filter
      ),
    [accounts, bundlesByAccountId, permissionsByAccountId, readNotificationIds]
  );

  const getV4WorkQueue = useCallback(
    (filter: AccountScopeFilter) =>
      deriveV4WorkQueue(accounts, permissionsByAccountId, bundlesByAccountId, filter),
    [accounts, bundlesByAccountId, permissionsByAccountId]
  );

  const searchV4Global = useCallback(
    (query: string) =>
      searchAllAuthorizedAccounts(query, accounts, permissionsByAccountId, bundlesByAccountId),
    [accounts, bundlesByAccountId, permissionsByAccountId]
  );

  const getV4QuickActionCandidates = useCallback(
    (actionType: V4QuickActionType) =>
      getQuickActionCandidates(actionType, accounts, permissionsByAccountId, bundlesByAccountId),
    [accounts, bundlesByAccountId, permissionsByAccountId]
  );

  const getV5ControlCenterData = useCallback(
    (filter: AccountScopeFilter) =>
      deriveV5ControlCenterData(
        accounts,
        permissionsByAccountId,
        bundlesByAccountId,
        filter,
        readNotificationIds
      ),
    [accounts, bundlesByAccountId, permissionsByAccountId, readNotificationIds]
  );

  const getV5InboxItems = useCallback(
    (filter: AccountScopeFilter) =>
      deriveV5InboxItems(
        accounts,
        permissionsByAccountId,
        bundlesByAccountId,
        readNotificationIds,
        filter
      ),
    [accounts, bundlesByAccountId, permissionsByAccountId, readNotificationIds]
  );

  const globalUnreadNotifications = useMemo(
    () => getScopedNotifications('all').filter((n) => n.unread).length,
    [getScopedNotifications]
  );

  const markNotificationRead = useCallback((notificationId: string) => {
    setReadNotificationIds((prev) => (prev[notificationId] ? prev : { ...prev, [notificationId]: true }));
  }, []);

  const markAllNotificationsRead = useCallback(
    (filter: AccountScopeFilter) => {
      const targetIds = getScopedNotifications(filter).map((n) => n.id);
      setReadNotificationIds((prev) => {
        const next = { ...prev };
        for (const id of targetIds) next[id] = true;
        return next;
      });
      onNotify('All visible notifications marked as read');
    },
    [getScopedNotifications, onNotify]
  );

  const updateAccountBundle = useCallback(
    (
      accountId: string,
      updater: (bundle: WorkspaceAccountDataBundle) => WorkspaceAccountDataBundle
    ) => {
      setBundlesByAccountId((prev) => {
        const current = prev[accountId];
        if (!current) return prev;
        return {
          ...prev,
          [accountId]: updater(current),
        };
      });
    },
    []
  );

  const submitQuotation = useCallback(
    (accountId: string, rfqId: string, quoteRef: string) => {
      const acc = accounts.find((a) => a.id === accountId);
      const perm = permissionsByAccountId[accountId];
      if (!perm?.esourcing) {
        onNotify('E-Sourcing permission required for this account.');
        return;
      }
      updateAccountBundle(accountId, (bundle) => ({
        ...bundle,
        transactions: bundle.transactions.map((t) =>
          t.id === rfqId
            ? {
                ...t,
                lastAction: 'Off. Quoted',
                quotationRefNo: quoteRef,
                transactionStatus: 'Ongoing',
                lastActionDate: new Date().toLocaleDateString('en-GB'),
              }
            : t
        ),
      }));
      if (acc) {
        onNotify(`Quotation ${quoteRef} submitted under ${acc.buyerOrgName} (${acc.accountId})`);
      }
    },
    [accounts, onNotify, permissionsByAccountId, updateAccountBundle]
  );

  const submitRegret = useCallback(
    (accountId: string, rfqId: string, justification: string) => {
      const acc = accounts.find((a) => a.id === accountId);
      const perm = permissionsByAccountId[accountId];
      if (!perm?.esourcing) {
        onNotify('E-Sourcing permission required for this account.');
        return;
      }
      updateAccountBundle(accountId, (bundle) => ({
        ...bundle,
        transactions: bundle.transactions.map((t) =>
          t.id === rfqId
            ? {
                ...t,
                lastAction: 'Regretted',
                quotationJustification: justification,
                lastActionDate: new Date().toLocaleDateString('en-GB'),
              }
            : t
        ),
      }));
      if (acc) {
        onNotify(`Regret recorded for ${acc.buyerOrgName} (${acc.accountId})`);
      }
    },
    [accounts, onNotify, permissionsByAccountId, updateAccountBundle]
  );

  const acknowledgePo = useCallback(
    async (
      accountId: string,
      poId: string,
      status: PoStatus,
      body: string,
      sale?: string
    ) => {
      const acc = accounts.find((a) => a.id === accountId);
      const perm = permissionsByAccountId[accountId];
      if (!perm?.po) {
        onNotify('PO acknowledgement permission is disabled for this account.');
        return;
      }
      const bundle = bundlesByAccountId[accountId];
      const targetPo = bundle?.purchaseOrders.find((p) => p.id === poId);
      if (!targetPo || targetPo.status !== 'Pending' || targetPo.status === status) return;

      const tenantHost = acc?.tenantHost ?? getDefaultOtgTenantHost();
      if (getOtgSessionId()) {
        try {
          if (status === 'Accepted') {
            await acceptPurchaseOrder(tenantHost, poId, body, sale);
          } else if (status === 'Rejected') {
            await rejectPurchaseOrder(tenantHost, poId, body);
          }
        } catch (err) {
          const msg = err instanceof Error ? err.message : '';
          if (/already|required|200/i.test(msg)) {
            onNotify(msg);
            return;
          }
        }
      }

      updateAccountBundle(accountId, (b) => ({
        ...b,
        purchaseOrders: b.purchaseOrders.map((p) =>
          p.id === poId
            ? {
                ...p,
                status,
                acceptanceRemarks: body,
                salesOrderNo: sale ?? p.salesOrderNo,
              }
            : p
        ),
        otgMetrics: {
          ...b.otgMetrics,
          poStages: {
            ...b.otgMetrics.poStages,
            pending: Math.max(0, b.otgMetrics.poStages.pending - 1),
            accepted:
              status === 'Accepted'
                ? b.otgMetrics.poStages.accepted + 1
                : b.otgMetrics.poStages.accepted,
            rejected:
              status === 'Rejected'
                ? b.otgMetrics.poStages.rejected + 1
                : b.otgMetrics.poStages.rejected,
          },
        },
      }));
      onNotify(
        `${targetPo.poNumber} marked as ${status}${acc ? ` · ${acc.buyerOrgName} (${acc.accountId})` : ''}`
      );
    },
    [accounts, bundlesByAccountId, onNotify, permissionsByAccountId, updateAccountBundle]
  );

  const createAsn = useCallback(
    async (accountId: string, input: OtgCreateAsnInput) => {
      const acc = accounts.find((a) => a.id === accountId);
      const tenantHost = acc?.tenantHost ?? getDefaultOtgTenantHost();
      let createdAsnNo = `ASN-2026-${Math.floor(5510 + Math.random() * 480)}`;

      if (getOtgSessionId()) {
        try {
          if (input.mode === 'invoice_and_asn') {
            await checkPoDetailForAsn(tenantHost, input.poId, input.lineItemId);
            const resp = await uploadAsnWithInvoice(tenantHost, input);
            if (resp.success === 0) {
              throw new Error(resp.message ?? resp.details ?? 'Invoice + ASN validation failed');
            }
            if (resp.asn_number) createdAsnNo = resp.asn_number;
          } else {
            const resp = await uploadAsnOnly(tenantHost, input);
            if (resp.success === 0) {
              throw new Error(resp.message ?? resp.details ?? 'ASN upload failed');
            }
            if (resp.asn_number) createdAsnNo = resp.asn_number;
          }
        } catch (err) {
          const msg = err instanceof Error ? err.message : '';
          if (/validation|exceed|invalid|invoice/i.test(msg)) {
            throw err;
          }
        }
      }

      const newAsn: AsnRecord = {
        id: `asn-${Date.now()}`,
        asnNumber: createdAsnNo,
        poNumber: input.poNumber,
        invoiceNo: input.invoiceNo ?? '-',
        dispatchDate: input.dispatchDate,
        vehicleNo: input.vehicleNo,
        transporter: input.transporter,
        qtyDispatched: input.dispatchQty,
        uom: input.uom,
        status: 'In transit',
        hasInvoicePdf: Boolean(input.pdfFileName),
        originAccountId: accountId,
        originAccountCode: acc?.accountId,
        originBuyerName: acc?.buyerOrgName,
        originPlant: acc?.plantLocation,
      };

      updateAccountBundle(accountId, (b) => ({
        ...b,
        asns: [newAsn, ...b.asns],
        pendingAsnItems: b.pendingAsnItems
          .map((item) =>
            item.poNumber === input.poNumber && item.lineItemId === input.lineItemId
              ? {
                  ...item,
                  asnQty: item.asnQty + input.dispatchQty,
                  pendingQty: Math.max(0, item.pendingQty - input.dispatchQty),
                }
              : item
          )
          .filter((item) => item.pendingQty > 0),
        deliverySchedules: b.deliverySchedules.map((ds) =>
          ds.poNumber === input.poNumber
            ? { ...ds, pendingQty: Math.max(0, ds.pendingQty - input.dispatchQty) }
            : ds
        ),
        otgMetrics: {
          ...b.otgMetrics,
          pendingAsn: Math.max(0, b.otgMetrics.pendingAsn - 1),
          asnStages: {
            ...b.otgMetrics.asnStages,
            total: b.otgMetrics.asnStages.total + 1,
            inTransit: b.otgMetrics.asnStages.inTransit + 1,
          },
        },
      }));

      onNotify(
        `${input.mode === 'invoice_and_asn' ? `Created Invoice ${input.invoiceNo} & ${createdAsnNo}` : `Created ${createdAsnNo}`}${acc ? ` · ${acc.buyerOrgName}` : ''}`
      );
    },
    [accounts, onNotify, updateAccountBundle]
  );

  const removeAsnInvoice = useCallback(
    async (accountId: string, asnId: string) => {
      const acc = accounts.find((a) => a.id === accountId);
      const tenantHost = acc?.tenantHost ?? getDefaultOtgTenantHost();
      if (getOtgSessionId()) {
        try {
          await deleteAsnInvoice(tenantHost, asnId);
        } catch {
          // fallback
        }
      }
      updateAccountBundle(accountId, (b) => ({
        ...b,
        asns: b.asns.map((a) =>
          a.id === asnId ? { ...a, invoiceNo: '-', hasInvoicePdf: false } : a
        ),
      }));
      onNotify('Invoice removed from ASN draft');
    },
    [accounts, onNotify, updateAccountBundle]
  );

  const raiseInspection = useCallback(
    async (accountId: string, input: OtgRaiseInspectionInput) => {
      const acc = accounts.find((a) => a.id === accountId);
      const tenantHost = acc?.tenantHost ?? getDefaultOtgTenantHost();
      if (getOtgSessionId()) {
        try {
          await submitRaiseOrReadyLotInspection(tenantHost, input);
        } catch {
          // preview fallback
        }
      }
      const newIns: InspectionRecord = {
        id: `ins-${Date.now()}`,
        inspectionNo: `INS-${input.mode === 'ready_lot' ? 'RL' : 'QA'}-${Math.floor(
          1000 + Math.random() * 8999
        )}`,
        poNumber: input.poNumber,
        asnNumber: input.asnNumber,
        type: input.inspectionType,
        scheduledDate: input.scheduledDate,
        inspector: input.mode === 'ready_lot' ? 'Vendor Ready-Lot' : 'QA Desk',
        plant: input.plant,
        status: 'Scheduled',
        remarks: `${input.lotQty} ${input.uom} · ${input.remarks}`,
        originAccountId: accountId,
        originAccountCode: acc?.accountId,
        originBuyerName: acc?.buyerOrgName,
        originPlant: acc?.plantLocation,
      };

      updateAccountBundle(accountId, (b) => ({
        ...b,
        inspections: [newIns, ...b.inspections],
        otgMetrics: {
          ...b.otgMetrics,
          pendingExternal:
            input.inspectionType === 'External'
              ? b.otgMetrics.pendingExternal + 1
              : b.otgMetrics.pendingExternal,
          pendingInternalInspection:
            input.inspectionType === 'Pending Internal'
              ? b.otgMetrics.pendingInternalInspection + 1
              : b.otgMetrics.pendingInternalInspection,
          externalInspectionCount:
            input.inspectionType === 'External'
              ? b.otgMetrics.externalInspectionCount + 1
              : b.otgMetrics.externalInspectionCount,
        },
      }));
      onNotify(`${newIns.inspectionNo} submitted${acc ? ` · ${acc.buyerOrgName}` : ''}`);
    },
    [accounts, onNotify, updateAccountBundle]
  );

  const sendMessage = useCallback(
    async (accountId: string, input: OtgSendMessageInput) => {
      const acc = accounts.find((a) => a.id === accountId);
      const tenantHost = acc?.tenantHost ?? getDefaultOtgTenantHost();
      if (getOtgSessionId()) {
        try {
          await sendPoMessage(tenantHost, input);
        } catch {
          // preview fallback
        }
      }
      const newMsg: VendorMessage = {
        id: `msg-${Date.now()}`,
        poId: input.poId,
        subject: input.subject,
        referenceNo: input.poNumber,
        sender: userProfile.fullName,
        timestamp: 'Just now',
        unread: false,
        preview: input.body,
        destination: input.destination,
        originAccountId: accountId,
        originAccountCode: acc?.accountId,
        originBuyerName: acc?.buyerOrgName,
        originPlant: acc?.plantLocation,
      };
      updateAccountBundle(accountId, (b) => ({
        ...b,
        messages: [newMsg, ...b.messages],
      }));
      onNotify(`Message sent on ${input.poNumber}`);
    },
    [accounts, onNotify, updateAccountBundle, userProfile.fullName]
  );

  const fetchPoInspectionDetailsForAccount = useCallback(
    async (accountId: string, po: PurchaseOrderRecord): Promise<OtgPoInspectionDetail[]> => {
      const acc = accounts.find((a) => a.id === accountId);
      const tenantHost = acc?.tenantHost ?? getDefaultOtgTenantHost();
      if (getOtgSessionId()) {
        try {
          return await fetchPoInspectionDetails(tenantHost, po.id);
        } catch {
          // fallback
        }
      }
      return (po.lineItems ?? [])
        .filter((li) => li.inspectionRequired || li.inspectionStatus)
        .map((li) => ({
          lineItemId: li.lineItemId,
          materialName: li.materialName,
          inspectionType: 'External / QA',
          agency: `${acc?.buyerOrgName ?? 'Buyer'} QA Desk`,
          status: li.inspectionStatus ?? 'Scheduled',
          scheduledDate: po.deliveryDueDate,
          remarks: `${li.materialCode} · ${li.qty} ${li.uom}`,
        }));
    },
    [accounts]
  );

  const acceptAuctionTerms = useCallback(
    async (accountId: string, auctionId: string) => {
      const target = bundlesByAccountId[accountId]?.auctions.find((a) => a.id === auctionId);
      if (!target) return;
      const entry = resolveAuctionEntryParams();
      if ((entry.id || entry.v) && target.rfqId) {
        try {
          await acceptVendorTcStatus(auctionHost, target.rfqId, 0);
        } catch {
          // fallback
        }
      }
      updateAccountBundle(accountId, (b) => ({
        ...b,
        auctions: b.auctions.map((a) => (a.id === auctionId ? { ...a, tcStatus: 20 } : a)),
      }));
      onNotify(`Accepted T&C for ${target.auctionNumber}`);
    },
    [auctionHost, bundlesByAccountId, onNotify, updateAccountBundle]
  );

  const toggleAuctionMute = useCallback(
    async (accountId: string, auctionId: string, mute: boolean) => {
      const target = bundlesByAccountId[accountId]?.auctions.find((a) => a.id === auctionId);
      if (!target) return;
      const entry = resolveAuctionEntryParams();
      if ((entry.id || entry.v) && target.rfqId) {
        try {
          await toggleMuteNotifications(auctionHost, target.rfqId, mute);
        } catch {
          // fallback
        }
      }
      updateAccountBundle(accountId, (b) => ({
        ...b,
        auctions: b.auctions.map((a) =>
          a.id === auctionId ? { ...a, muteNotifications: mute } : a
        ),
      }));
      onNotify(
        mute ? `Muted ${target.auctionNumber} alerts` : `Unmuted ${target.auctionNumber} alerts`
      );
    },
    [auctionHost, bundlesByAccountId, onNotify, updateAccountBundle]
  );

  const submitAuctionBid = useCallback(
    async (
      accountId: string,
      auctionId: string,
      payload: {
        mode: 'lot' | 'itemize' | 'dutch' | 'knockout';
        amount: number;
        itemRates?: Record<string, number>;
      }
    ) => {
      const target = bundlesByAccountId[accountId]?.auctions.find((a) => a.id === auctionId);
      if (!target) return;
      const entry = resolveAuctionEntryParams();
      if ((entry.id || entry.v) && target.rfqId) {
        try {
          if (payload.mode === 'dutch') {
            await saveDutchBidAccept(
              auctionHost,
              target.rfqId,
              0,
              payload.amount,
              target.stageCode
            );
          } else if (payload.mode === 'knockout') {
            await acceptKnockOutBid(auctionHost, target.rfqId, 0, payload.amount);
          } else {
            await saveAuctionBid(auctionHost, {
              rfq_id: target.rfqId,
              auction_stage: target.stageCode,
              landed_cost: payload.amount,
            });
          }
        } catch {
          // fallback
        }
      }

      const nowLabel = new Date().toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });

      updateAccountBundle(accountId, (b) => ({
        ...b,
        auctions: b.auctions.map((a) => {
          if (a.id !== auctionId) return a;
          const isForward = a.auctionTypeCode === 10;
          const isLiveStage = a.stageCode === 50;
          const isBetter =
            payload.mode === 'dutch' ||
            payload.mode === 'knockout' ||
            (isLiveStage &&
              (a.lowestOrHighestBid === null ||
                a.lowestOrHighestBid === undefined ||
                (isForward
                  ? payload.amount > a.lowestOrHighestBid
                  : payload.amount < a.lowestOrHighestBid)));

          const nextRank = isBetter ? 1 : a.currentRank ?? 2;
          const nextHistory = [
            {
              id: `bh-${Date.now()}`,
              bidType: (a.stageCode === 30 ? 'Qualifying Bid' : 'Bid') as 'Qualifying Bid' | 'Bid',
              bidCategory: 'Online' as const,
              amount: payload.amount,
              currency: a.currency,
              rankAfterBid: a.stageCode === 30 ? undefined : nextRank,
              submittedAt: nowLabel,
              status: 'Valid' as const,
            },
            ...(a.bidHistory ?? []),
          ];

          if (payload.mode === 'dutch') {
            return {
              ...a,
              stageCode: 60,
              stageLabel: 'Auction Ended',
              status: 'Awarded',
              timeRemainingSeconds: 0,
              currentRank: 1,
              myLastBid: payload.amount,
              lowestOrHighestBid: payload.amount,
              dutchOngoingPrice: payload.amount,
              bestBid: `${a.currency} ${payload.amount.toLocaleString('en-IN')}`,
              bidHistory: nextHistory,
            };
          }
          if (payload.mode === 'knockout') {
            return {
              ...a,
              currentRank: 1,
              myLastBid: payload.amount,
              lowestOrHighestBid: payload.amount,
              koOngoingPrice: payload.amount,
              bestBid: `${a.currency} ${payload.amount.toLocaleString('en-IN')}`,
              bidHistory: nextHistory,
            };
          }

          const nextItems =
            payload.itemRates && a.items
              ? a.items.map((it) => {
                  const rate = payload.itemRates?.[it.mappingId];
                  if (rate === undefined) return it;
                  const itemBetter =
                    it.currentBestRate === null ||
                    it.currentBestRate === undefined ||
                    (isForward ? rate > it.currentBestRate : rate < it.currentBestRate);
                  return {
                    ...it,
                    myRate: rate,
                    currentBestRate: itemBetter ? rate : it.currentBestRate,
                    myRank: itemBetter ? 1 : it.myRank ?? 2,
                  };
                })
              : a.items;

          return {
            ...a,
            myLastBid: payload.amount,
            hasQualifyingBid: a.stageCode === 30 ? true : a.hasQualifyingBid,
            lowestOrHighestBid: isBetter ? payload.amount : a.lowestOrHighestBid,
            bestBid: isBetter
              ? `${a.currency} ${payload.amount.toLocaleString('en-IN')}`
              : a.bestBid,
            currentRank: a.stageCode === 30 ? a.currentRank : nextRank,
            items: nextItems,
            bidHistory: nextHistory,
          };
        }),
      }));

      const acc = accounts.find((a) => a.id === accountId);
      onNotify(
        `Bid submitted on ${target.auctionNumber}${acc ? ` (${acc.buyerOrgName} · ${acc.accountId})` : ''}`
      );
    },
    [accounts, auctionHost, bundlesByAccountId, onNotify, updateAccountBundle]
  );

  const sendAuctionChat = useCallback(
    async (
      accountId: string,
      auctionId: string,
      chatType: 10 | 20,
      message: string
    ) => {
      const target = bundlesByAccountId[accountId]?.auctions.find((a) => a.id === auctionId);
      if (!target) return;
      const entry = resolveAuctionEntryParams();
      if ((entry.id || entry.v) && target.rfqId) {
        try {
          await insertAuctionChatLog(auctionHost, target.rfqId, 'vendor', 'buyer', message);
        } catch {
          // fallback
        }
      }
      const timestamp = new Date().toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
      });
      updateAccountBundle(accountId, (b) => ({
        ...b,
        auctions: b.auctions.map((a) =>
          a.id === auctionId
            ? {
                ...a,
                chatMessages: [
                  ...(a.chatMessages ?? []),
                  {
                    id: `chat-${Date.now()}`,
                    chatType,
                    sender: 'You (Vendor)',
                    isSelf: true,
                    message,
                    timestamp,
                  },
                ],
              }
            : a
        ),
      }));
      onNotify('Message sent to buyer');
    },
    [auctionHost, bundlesByAccountId, onNotify, updateAccountBundle]
  );

  const value = useMemo<AccountContextValue>(
    () => ({
      userProfile,
      accounts,
      permissionsByAccountId,
      bundlesByAccountId,
      isLoading,
      isRefreshing,
      error,
      moduleFilters,
      setModuleFilter,
      resetAllModuleFilters,
      refreshAllBundles,
      hasAnyModuleAccess,
      getAuthorizedAccounts,
      getModuleAvailability,
      getDashboardData,
      getScopedTransactions,
      getScopedOtgSubPermissions,
      getScopedOtgData,
      getScopedAuctions,
      getScopedNotifications,
      getV4WorkQueue,
      searchV4Global,
      getV4QuickActionCandidates,
      getV5ControlCenterData,
      getV5InboxItems,
      globalUnreadNotifications,
      markNotificationRead,
      markAllNotificationsRead,
      submitQuotation,
      submitRegret,
      acknowledgePo,
      createAsn,
      removeAsnInvoice,
      raiseInspection,
      sendMessage,
      fetchPoInspectionDetailsForAccount,
      acceptAuctionTerms,
      toggleAuctionMute,
      submitAuctionBid,
      sendAuctionChat,
    }),
    [
      acceptAuctionTerms,
      accounts,
      acknowledgePo,
      bundlesByAccountId,
      createAsn,
      error,
      fetchPoInspectionDetailsForAccount,
      getAuthorizedAccounts,
      getDashboardData,
      getModuleAvailability,
      getScopedAuctions,
      getScopedNotifications,
      getScopedOtgData,
      getScopedOtgSubPermissions,
      getScopedTransactions,
      getV4QuickActionCandidates,
      getV4WorkQueue,
      getV5ControlCenterData,
      getV5InboxItems,
      globalUnreadNotifications,
      hasAnyModuleAccess,
      isLoading,
      isRefreshing,
      markAllNotificationsRead,
      markNotificationRead,
      moduleFilters,
      permissionsByAccountId,
      raiseInspection,
      refreshAllBundles,
      removeAsnInvoice,
      resetAllModuleFilters,
      searchV4Global,
      sendAuctionChat,
      sendMessage,
      setModuleFilter,
      submitAuctionBid,
      submitQuotation,
      submitRegret,
      toggleAuctionMute,
      userProfile,
    ]
  );

  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
};

export function useAccountContext(): AccountContextValue {
  const ctx = useContext(AccountContext);
  if (!ctx) {
    throw new Error('useAccountContext must be used inside AccountProvider');
  }
  return ctx;
}
