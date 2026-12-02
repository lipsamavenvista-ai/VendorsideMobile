import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CAPTURED_OTG_METRICS,
  MOBILE_SCREEN_INVENTORY,
  PREVIEW_ASNS,
  PREVIEW_AUCTIONS,
  PREVIEW_DELIVERY_SCHEDULES,
  PREVIEW_INSPECTIONS,
  PREVIEW_MESSAGES,
  PREVIEW_PENDING_ASN,
  PREVIEW_PURCHASE_ORDERS,
  PREVIEW_TRANSACTIONS,
} from './data/vendxData';
import { Layers } from 'lucide-react';
import {
  AccountDashboardMetrics,
  AppExperienceVersion,
  AsnRecord,
  AuctionRecord,
  DatasetMode,
  DeliveryScheduleRecord,
  InspectionRecord,
  MobilePlatform,
  MobileScreenId,
  OtgCreateAsnInput,
  OtgDashboardMetrics,
  OtgModuleFlags,
  OtgPendingAsnItem,
  OtgPoInspectionDetail,
  OtgRaiseInspectionInput,
  OtgSendMessageInput,
  OtgTenantHost,
  PoStatus,
  PrimaryModule,
  PurchaseOrderRecord,
  TransactionRecord,
  VendorAccount,
  VendorMessage,
  VendorUserProfile,
} from './types/vendx';
import { MobileShell } from './components/mobile/MobileShell';
import { TransactionRegisterMobile } from './components/mobile/TransactionRegisterMobile';
import { OrderToGrnMobile } from './components/mobile/OrderToGrnMobile';
import { AuctionMobile } from './components/mobile/AuctionMobile';
import { VendorWorkspaceScreen } from './components/mobile/VendorWorkspaceScreen';
import { UnifiedHomeScreen } from './components/mobile/UnifiedHomeScreen';
import { AccountDashboard } from './components/mobile/AccountDashboard';
import {
  getDefaultVendxApiHost,
  getStoredVendorSessionId,
  loadLiveTransactionRegister,
  VendxApiHost,
} from './api/vendxTransactionApi';
import {
  acceptPurchaseOrder,
  checkPoDetailForAsn,
  deleteAsnInvoice,
  fetchPoInspectionDetails,
  getDefaultOtgTenantHost,
  getOtgSessionId,
  logoutOtgSession,
  rejectPurchaseOrder,
  sendPoMessage,
  submitRaiseOrReadyLotInspection,
  syncLiveOtgData,
  uploadAsnOnly,
  uploadAsnWithInvoice,
} from './api/otgApi';
import {
  acceptKnockOutBid,
  acceptVendorTcStatus,
  AuctionHost,
  fetchCompletedAuctions,
  fetchOngoingAuctions,
  getDefaultAuctionHost,
  getServerEpoch,
  insertAuctionChatLog,
  resolveAuctionEntryParams,
  saveAuctionBid,
  saveDutchBidAccept,
  toggleMuteNotifications,
} from './api/auctionApi';
import {
  deriveAccountDashboardMetrics,
  fetchVendorWorkspaces,
  loadWorkspaceAccountBundle,
} from './api/workspaceApi';

const INITIAL_USER_PROFILE: VendorUserProfile = {
  userId: 'RP00002-USR',
  fullName: 'Rakesh Patel',
  initials: 'RP',
  email: 'rakesh.mavenvista@yahoo.com',
  phone: '+91 98250 11204',
  designation: 'Vendor Representative · Key Accounts',
  loginCredentialLabel: 'rakesh.mavenvista@yahoo.com',
  sessionSource: 'preview',
};

function getInitialAuthorizedScreen(account: VendorAccount): {
  screen: MobileScreenId;
  module: PrimaryModule;
} {
  if (account.permissions.eSourcing) {
    return { screen: 'transaction-register', module: 'esourcing' };
  }
  if (account.permissions.orderToGrn) {
    return { screen: 'otg-dashboard', module: 'otg' };
  }
  if (account.permissions.auctions) {
    return { screen: 'auction-list', module: 'auction' };
  }
  return { screen: 'notifications', module: 'esourcing' };
}

export default function App() {
  const [mobileDark, setMobileDark] = useState(false);
  const platform: MobilePlatform = 'ios';
  const [datasetMode, setDatasetMode] = useState<DatasetMode>('preview');

  const [accounts, setAccounts] = useState<VendorAccount[]>([]);
  const [userProfile, setUserProfile] = useState<VendorUserProfile>(INITIAL_USER_PROFILE);
  const [isLoadingWorkspaces, setIsLoadingWorkspaces] = useState<boolean>(true);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);
  const [activeAccount, setActiveAccount] = useState<VendorAccount | null>(null);
  const [switchingAccountId, setSwitchingAccountId] = useState<string | null>(null);
  const [accountSwitcherOpen, setAccountSwitcherOpen] = useState(false);

  const [experienceVersion, setExperienceVersion] = useState<AppExperienceVersion>('v1');
  const [isRefreshingAccountDashboard, setIsRefreshingAccountDashboard] = useState(false);

  const [activeScreen, setActiveScreen] = useState<MobileScreenId>('vendor-workspace');
  const [previousScreen, setPreviousScreen] = useState<MobileScreenId>('vendor-workspace');
  const [fallbackModule, setFallbackModule] = useState<PrimaryModule>('esourcing');

  const activeModule = useMemo<PrimaryModule>(() => {
    if (activeScreen === 'v2-home' || activeScreen === 'v2-account-dashboard') {
      return 'home';
    }
    if (activeScreen === 'transaction-register' || activeScreen === 'transaction-detail') {
      return 'esourcing';
    }
    if (activeScreen.startsWith('otg-')) {
      return 'otg';
    }
    if (activeScreen === 'auction-list' || activeScreen === 'auction-detail') {
      return 'auction';
    }
    return fallbackModule;
  }, [activeScreen, fallbackModule]);

  const [selectedTransaction, setSelectedTransaction] = useState<TransactionRecord | null>(null);
  const [selectedPo, setSelectedPo] = useState<PurchaseOrderRecord | null>(null);
  const [selectedAuction, setSelectedAuction] = useState<AuctionRecord | null>(null);

  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrderRecord[]>(PREVIEW_PURCHASE_ORDERS);
  const [pendingAsnItems, setPendingAsnItems] = useState<OtgPendingAsnItem[]>(PREVIEW_PENDING_ASN);
  const [deliverySchedules, setDeliverySchedules] =
    useState<DeliveryScheduleRecord[]>(PREVIEW_DELIVERY_SCHEDULES);
  const [asns, setAsns] = useState<AsnRecord[]>(PREVIEW_ASNS);
  const [inspections, setInspections] = useState<InspectionRecord[]>(PREVIEW_INSPECTIONS);
  const [messages, setMessages] = useState<VendorMessage[]>(PREVIEW_MESSAGES);
  const [otgMetrics, setOtgMetrics] = useState<OtgDashboardMetrics>(CAPTURED_OTG_METRICS);
  const [otgTenantHost, setOtgTenantHost] = useState<OtgTenantHost>(getDefaultOtgTenantHost);
  const [otgModuleFlags, setOtgModuleFlags] = useState<OtgModuleFlags>({
    otgInspection: 'Y',
    rr: true,
    grn: true,
    invoiceRegister: 'Y',
  });
  const [isSyncingOtg, setIsSyncingOtg] = useState(false);
  const [unreadNotifications, setUnreadNotifications] = useState<number>(3);

  const [auctions, setAuctions] = useState<AuctionRecord[]>(PREVIEW_AUCTIONS);
  const [auctionHost] = useState<AuctionHost>(getDefaultAuctionHost);
  const [isSyncingAuctions, setIsSyncingAuctions] = useState(false);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [apiHost] = useState<VendxApiHost>(getDefaultVendxApiHost);
  const [accountTransactions, setAccountTransactions] = useState<TransactionRecord[]>(PREVIEW_TRANSACTIONS);
  const [liveTransactions, setLiveTransactions] = useState<TransactionRecord[] | null>(null);
  const [isSyncingTr, setIsSyncingTr] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 2600);
    return () => clearTimeout(t);
  }, [toastMessage]);

  const loadWorkspaces = useCallback(async () => {
    setIsLoadingWorkspaces(true);
    setWorkspaceError(null);
    try {
      const response = await fetchVendorWorkspaces(apiHost);
      setAccounts(response.accounts);
      setUserProfile(response.profile);
      setActiveAccount((current) => {
        if (current) {
          return response.accounts.find((a) => a.id === current.id) ?? response.accounts[0] ?? null;
        }
        return experienceVersion === 'v2' ? null : response.accounts[0] ?? null;
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to fetch associated vendor workspaces.';
      setWorkspaceError(message);
    } finally {
      setIsLoadingWorkspaces(false);
    }
  }, [apiHost, experienceVersion]);

  useEffect(() => {
    void loadWorkspaces();
  }, [loadWorkspaces]);

  const handleSelectAccount = async (
    acc: VendorAccount,
    source: 'workspace' | 'home' | 'switcher' = 'workspace'
  ) => {
    const hasModules = Object.values(acc.permissions).some(Boolean);
    if (experienceVersion === 'v1' && (acc.status === 'Suspended' || !hasModules)) {
      showToast(
        acc.reasonsNoAccess?.auctions ??
          `${acc.buyerOrgName} (${acc.accountId}) is ${acc.status.toLowerCase()} with no enabled modules.`
      );
      return;
    }

    setSwitchingAccountId(acc.id);
    try {
      const bundle = await loadWorkspaceAccountBundle(acc, apiHost);

      // Clear all account-specific selected items & live overrides so old account data never leaks
      setSelectedTransaction(null);
      setSelectedPo(null);
      setSelectedAuction(null);
      setLiveTransactions(null);

      setActiveAccount(acc);
      setAccountTransactions(bundle.transactions);
      setOtgMetrics(bundle.otgMetrics);
      setOtgModuleFlags(bundle.otgFlags);
      setPurchaseOrders(bundle.purchaseOrders);
      setPendingAsnItems(bundle.pendingAsnItems);
      setDeliverySchedules(bundle.deliverySchedules);
      setAsns(bundle.asns);
      setInspections(bundle.inspections);
      setMessages(bundle.messages);
      setAuctions(bundle.auctions);
      setUnreadNotifications(bundle.unreadNotifications);
      if (acc.tenantHost) {
        setOtgTenantHost(acc.tenantHost);
      }

      if (source === 'switcher') {
        if (
          (activeScreen === 'transaction-register' || activeScreen === 'transaction-detail') &&
          acc.permissions.eSourcing
        ) {
          setFallbackModule('esourcing');
          setActiveScreen('transaction-register');
        } else if (activeScreen.startsWith('otg-') && acc.permissions.orderToGrn) {
          setFallbackModule('otg');
          setActiveScreen(activeScreen === 'otg-po-detail' ? 'otg-purchase-orders' : activeScreen);
        } else if (
          (activeScreen === 'auction-list' || activeScreen === 'auction-detail') &&
          acc.permissions.auctions
        ) {
          setFallbackModule('auction');
          setActiveScreen('auction-list');
        } else if (activeScreen === 'notifications' && acc.permissions.notifications) {
          setActiveScreen('notifications');
        } else {
          setFallbackModule('home');
          setPreviousScreen(experienceVersion === 'v2' ? 'v2-home' : 'vendor-workspace');
          setActiveScreen('v2-account-dashboard');
        }
      } else {
        setFallbackModule('home');
        setPreviousScreen(experienceVersion === 'v2' ? 'v2-home' : 'vendor-workspace');
        setActiveScreen('v2-account-dashboard');
      }

      setAccountSwitcherOpen(false);
      showToast(`Switched to ${acc.buyerOrgName} · ${acc.accountId}`);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Workspace load failed';
      showToast(`Failed to switch workspace (${message})`);
    } finally {
      setSwitchingAccountId(null);
    }
  };

  const handleRefreshActiveAccount = async () => {
    if (!activeAccount) return;
    setIsRefreshingAccountDashboard(true);
    try {
      const bundle = await loadWorkspaceAccountBundle(activeAccount, apiHost);
      setAccountTransactions(bundle.transactions);
      setOtgMetrics(bundle.otgMetrics);
      setOtgModuleFlags(bundle.otgFlags);
      setPurchaseOrders(bundle.purchaseOrders);
      setPendingAsnItems(bundle.pendingAsnItems);
      setDeliverySchedules(bundle.deliverySchedules);
      setAsns(bundle.asns);
      setInspections(bundle.inspections);
      setMessages(bundle.messages);
      setAuctions(bundle.auctions);
      setUnreadNotifications(bundle.unreadNotifications);
      showToast(`Refreshed ${activeAccount.buyerOrgName} · ${activeAccount.accountId}`);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Refresh failed';
      showToast(`Unable to refresh account (${message})`);
    } finally {
      setIsRefreshingAccountDashboard(false);
    }
  };

  const handleToggleExperienceVersion = (nextVersion: AppExperienceVersion) => {
    setAccountSwitcherOpen(false);
    setSelectedTransaction(null);
    setSelectedPo(null);
    setSelectedAuction(null);
    setExperienceVersion(nextVersion);

    if (nextVersion === 'v2') {
      setActiveAccount(null);
      setFallbackModule('home');
      setPreviousScreen('v2-home');
      setActiveScreen('v2-home');
      showToast('Switched to Version 2 · Unified Multi-Account Dashboard');
    } else {
      setActiveAccount((current) => current ?? accounts[0] ?? null);
      setFallbackModule('esourcing');
      setPreviousScreen('vendor-workspace');
      setActiveScreen('vendor-workspace');
      showToast('Switched to Version 1 · Workspaces');
    }
  };

  const syncLiveTransactions = async (silent = false) => {
    if (activeAccount && !activeAccount.permissions.eSourcing) {
      if (!silent) showToast('E-Sourcing is not enabled for this workspace');
      return;
    }
    const session = getStoredVendorSessionId();
    if (!session) {
      if (!silent) {
        showToast('Showing scoped Transaction Register data for active workspace');
      }
      return;
    }
    setIsSyncingTr(true);
    try {
      const { userId, records } = await loadLiveTransactionRegister(apiHost);
      setLiveTransactions(records);
      if (!silent) {
        showToast(`Synced ${records.length} RFQs for UserID ${userId}`);
      }
    } catch (err) {
      if (!silent) {
        const message = err instanceof Error ? err.message : 'Sync failed';
        showToast(`TR API sync unavailable (${message})`);
      }
    } finally {
      setIsSyncingTr(false);
    }
  };

  const syncLiveOtg = async (silent = false) => {
    if (activeAccount && !activeAccount.permissions.orderToGrn) {
      if (!silent) showToast('Order to GRN is not enabled for this workspace');
      return;
    }
    const session = getOtgSessionId();
    if (!session) {
      if (!silent) {
        showToast(`Showing OTG data for ${activeAccount?.buyerOrgName ?? 'active workspace'}`);
      }
      return;
    }
    setIsSyncingOtg(true);
    try {
      const synced = await syncLiveOtgData(otgTenantHost, otgModuleFlags, otgMetrics);
      setOtgMetrics(synced.metrics);
      if (synced.purchaseOrders) setPurchaseOrders(synced.purchaseOrders);
      if (synced.pendingAsn) setPendingAsnItems(synced.pendingAsn);
      if (synced.deliverySchedules) setDeliverySchedules(synced.deliverySchedules);
      if (synced.asns) setAsns(synced.asns);
      if (synced.inspections) setInspections(synced.inspections);
      if (synced.messages) setMessages(synced.messages);
      if (!silent) {
        showToast(`Synced OTG data from ${otgTenantHost}`);
      }
    } catch (err) {
      if (!silent) {
        const msg = err instanceof Error ? err.message : 'OTG sync failed';
        showToast(`OTG sync unavailable (${msg})`);
      }
    } finally {
      setIsSyncingOtg(false);
    }
  };

  const syncLiveAuctions = async (silent = false, dateRange?: string) => {
    if (activeAccount && !activeAccount.permissions.auctions) {
      if (!silent) showToast('Auctions are not enabled for this workspace');
      return;
    }
    const entry = resolveAuctionEntryParams();
    if (!entry.id && !entry.v) {
      if (!silent) {
        showToast(`Showing Auctions for ${activeAccount?.buyerOrgName ?? 'active workspace'}`);
      }
      return;
    }
    setIsSyncingAuctions(true);
    try {
      const rangeParts =
        dateRange && dateRange !== 'DD/MM/YYYY - DD/MM/YYYY' ? dateRange.split(' - ') : [];
      const periodParams =
        rangeParts.length === 2
          ? { from_period: rangeParts[0].trim(), to_period: rangeParts[1].trim() }
          : {};
      const [ongoing, completed] = await Promise.all([
        fetchOngoingAuctions(auctionHost, periodParams),
        fetchCompletedAuctions(auctionHost, periodParams),
        getServerEpoch(auctionHost).catch(() => null),
      ]);
      const combined = [...ongoing, ...completed];
      if (combined.length > 0) {
        setAuctions(combined);
        setSelectedAuction((prev) =>
          prev ? combined.find((a) => a.id === prev.id) ?? prev : null
        );
      }
      if (!silent) {
        showToast(`Synced ${combined.length} auctions from ${auctionHost.replace('https://', '')}`);
      }
    } catch (err) {
      if (!silent) {
        const msg = err instanceof Error ? err.message : 'Auction sync failed';
        showToast(`Auction sync unavailable (${msg})`);
      }
    } finally {
      setIsSyncingAuctions(false);
    }
  };

  const handleNavigate = (screen: MobileScreenId, mod?: PrimaryModule) => {
    const perms = activeAccount?.permissions;

    // Enforce account permissions before navigating into any module route
    if (perms) {
      if (
        (screen === 'transaction-register' || screen === 'transaction-detail') &&
        !perms.eSourcing
      ) {
        showToast(
          activeAccount.reasonsNoAccess?.eSourcing ??
            'E-Sourcing is not enabled for this account.'
        );
        return;
      }
      if (screen.startsWith('otg-') && !perms.orderToGrn) {
        showToast(
          activeAccount.reasonsNoAccess?.orderToGrn ??
            'Order to GRN is not enabled for this account.'
        );
        return;
      }
      if ((screen === 'auction-list' || screen === 'auction-detail') && !perms.auctions) {
        showToast(
          activeAccount.reasonsNoAccess?.auctions ??
            'Auctions are not enabled for this account.'
        );
        return;
      }
      if (screen === 'notifications' && !perms.notifications) {
        showToast('Notifications are disabled for this account.');
        return;
      }
    }

    setActiveScreen((current) => {
      if (screen !== current) {
        setPreviousScreen(current);
      }
      return screen;
    });
    if (mod) {
      setFallbackModule(mod);
    } else if (screen === 'transaction-register' || screen === 'transaction-detail') {
      setFallbackModule('esourcing');
    } else if (screen.startsWith('otg-')) {
      setFallbackModule('otg');
    } else if (screen === 'auction-list' || screen === 'auction-detail') {
      setFallbackModule('auction');
    }
    if (screen !== 'transaction-detail') setSelectedTransaction(null);
    if (screen !== 'otg-po-detail') setSelectedPo(null);
    if (screen !== 'auction-detail') setSelectedAuction(null);
  };

  const handleAcknowledgePo = async (
    poId: string,
    status: PoStatus,
    body: string,
    sale?: string
  ) => {
    const targetPo = purchaseOrders.find((p) => p.id === poId);
    if (!targetPo || targetPo.status !== 'Pending' || targetPo.status === status) return;

    if (getOtgSessionId()) {
      try {
        if (status === 'Accepted') {
          await acceptPurchaseOrder(otgTenantHost, poId, body, sale);
        } else if (status === 'Rejected') {
          await rejectPurchaseOrder(otgTenantHost, poId, body);
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : 'OTG API fallback';
        if (/already|required|200/i.test(message)) {
          showToast(message);
          return;
        }
      }
    }

    setPurchaseOrders((prev) =>
      prev.map((p) =>
        p.id === poId
          ? {
              ...p,
              status,
              acceptanceRemarks: body,
              salesOrderNo: sale ?? p.salesOrderNo,
            }
          : p
      )
    );
    setSelectedPo((prev) =>
      prev && prev.id === poId
        ? {
            ...prev,
            status,
            acceptanceRemarks: body,
            salesOrderNo: sale ?? prev.salesOrderNo,
          }
        : prev
    );

    setOtgMetrics((prev) => {
      const next = { ...prev, poStages: { ...prev.poStages } };
      if (targetPo.status === 'Pending') next.poStages.pending = Math.max(0, next.poStages.pending - 1);
      if (status === 'Accepted') next.poStages.accepted += 1;
      if (status === 'Rejected') next.poStages.rejected += 1;
      return next;
    });

    showToast(`${targetPo.poNumber} marked as ${status}`);
  };

  const handleCreateAsn = async (input: OtgCreateAsnInput) => {
    let createdAsnNo = `ASN-2026-${Math.floor(5510 + Math.random() * 480)}`;

    if (getOtgSessionId()) {
      try {
        if (input.mode === 'invoice_and_asn') {
          await checkPoDetailForAsn(otgTenantHost, input.poId, input.lineItemId);
          const resp = await uploadAsnWithInvoice(otgTenantHost, input);
          if (resp.success === 0) {
            throw new Error(resp.message ?? resp.details ?? 'Invoice + ASN validation failed');
          }
          if (resp.asn_number) createdAsnNo = resp.asn_number;
        } else {
          const resp = await uploadAsnOnly(otgTenantHost, input);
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
    };

    setAsns((prev) => [newAsn, ...prev]);
    setPendingAsnItems((prev) =>
      prev
        .map((item) =>
          item.poNumber === input.poNumber && item.lineItemId === input.lineItemId
            ? {
                ...item,
                asnQty: item.asnQty + input.dispatchQty,
                pendingQty: Math.max(0, item.pendingQty - input.dispatchQty),
              }
            : item
        )
        .filter((item) => item.pendingQty > 0)
    );
    setDeliverySchedules((prev) =>
      prev.map((ds) =>
        ds.poNumber === input.poNumber
          ? { ...ds, pendingQty: Math.max(0, ds.pendingQty - input.dispatchQty) }
          : ds
      )
    );
    setOtgMetrics((prev) => ({
      ...prev,
      pendingAsn: Math.max(0, prev.pendingAsn - 1),
      asnStages: {
        ...prev.asnStages,
        total: prev.asnStages.total + 1,
        inTransit: prev.asnStages.inTransit + 1,
      },
    }));

    showToast(
      input.mode === 'invoice_and_asn'
        ? `Created Invoice ${input.invoiceNo} & ${createdAsnNo}`
        : `Created ${createdAsnNo}`
    );
  };

  const handleDeleteAsnInvoice = async (asnId: string) => {
    if (getOtgSessionId()) {
      try {
        await deleteAsnInvoice(otgTenantHost, asnId);
      } catch {
        // fallback to local preview state
      }
    }
    setAsns((prev) =>
      prev.map((a) => (a.id === asnId ? { ...a, invoiceNo: '-', hasInvoicePdf: false } : a))
    );
    showToast('Invoice removed from ASN draft');
  };

  const handleRaiseInspection = async (input: OtgRaiseInspectionInput) => {
    if (getOtgSessionId()) {
      try {
        await submitRaiseOrReadyLotInspection(otgTenantHost, input);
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
    };
    setInspections((prev) => [newIns, ...prev]);
    setOtgMetrics((prev) => ({
      ...prev,
      pendingExternal:
        input.inspectionType === 'External' ? prev.pendingExternal + 1 : prev.pendingExternal,
      pendingInternalInspection:
        input.inspectionType === 'Pending Internal'
          ? prev.pendingInternalInspection + 1
          : prev.pendingInternalInspection,
      externalInspectionCount:
        input.inspectionType === 'External'
          ? prev.externalInspectionCount + 1
          : prev.externalInspectionCount,
    }));
    showToast(`${newIns.inspectionNo} submitted`);
  };

  const handleSendMessage = async (input: OtgSendMessageInput) => {
    if (getOtgSessionId()) {
      try {
        await sendPoMessage(otgTenantHost, input);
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
    };
    setMessages((prev) => [newMsg, ...prev]);
    showToast(`Message sent on ${input.poNumber}`);
  };

  const handleFetchPoInspectionDetails = async (
    po: PurchaseOrderRecord
  ): Promise<OtgPoInspectionDetail[]> => {
    if (getOtgSessionId()) {
      try {
        return await fetchPoInspectionDetails(otgTenantHost, po.id);
      } catch {
        // fallback to line item metadata
      }
    }
    return (po.lineItems ?? [])
      .filter((li) => li.inspectionRequired || li.inspectionStatus)
      .map((li) => ({
        lineItemId: li.lineItemId,
        materialName: li.materialName,
        inspectionType: 'External / QA',
        agency: `${activeAccount?.buyerOrgName ?? 'Buyer'} QA Desk`,
        status: li.inspectionStatus ?? 'Scheduled',
        scheduledDate: po.deliveryDueDate,
        remarks: `${li.materialCode} · ${li.qty} ${li.uom}`,
      }));
  };

  const handleLogoutOtg = async () => {
    await logoutOtgSession(otgTenantHost);
    showToast('Signed out of OTG session (/otg/logout)');
  };

  const updateAuctionState = (auctionId: string, updater: (a: AuctionRecord) => AuctionRecord) => {
    setAuctions((prev) => prev.map((a) => (a.id === auctionId ? updater(a) : a)));
    setSelectedAuction((prev) => (prev && prev.id === auctionId ? updater(prev) : prev));
  };

  const handleAcceptAuctionTerms = async (auctionId: string) => {
    const target = auctions.find((a) => a.id === auctionId);
    if (!target) return;
    const entry = resolveAuctionEntryParams();
    if ((entry.id || entry.v) && target.rfqId) {
      try {
        await acceptVendorTcStatus(auctionHost, target.rfqId, 0);
      } catch {
        // preview fallback
      }
    }
    updateAuctionState(auctionId, (a) => ({ ...a, tcStatus: 20 }));
    showToast(`Accepted T&C for ${target.auctionNumber}`);
  };

  const handleToggleAuctionMute = async (auctionId: string, mute: boolean) => {
    const target = auctions.find((a) => a.id === auctionId);
    if (!target) return;
    const entry = resolveAuctionEntryParams();
    if ((entry.id || entry.v) && target.rfqId) {
      try {
        await toggleMuteNotifications(auctionHost, target.rfqId, mute);
      } catch {
        // preview fallback
      }
    }
    updateAuctionState(auctionId, (a) => ({ ...a, muteNotifications: mute }));
    showToast(
      mute ? `Muted ${target.auctionNumber} alerts` : `Unmuted ${target.auctionNumber} alerts`
    );
  };

  const handleSubmitAuctionBid = async (
    auctionId: string,
    payload: {
      mode: 'lot' | 'itemize' | 'dutch' | 'knockout';
      amount: number;
      itemRates?: Record<string, number>;
    }
  ) => {
    const target = auctions.find((a) => a.id === auctionId);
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
        // preview fallback
      }
    }

    const nowLabel = new Date().toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });

    updateAuctionState(auctionId, (a) => {
      const isForward = a.auctionTypeCode === 10;
      const isLiveStage = a.stageCode === 50;
      const isBetter =
        payload.mode === 'dutch' ||
        payload.mode === 'knockout' ||
        (isLiveStage &&
          (a.lowestOrHighestBid === null ||
            a.lowestOrHighestBid === undefined ||
            (isForward ? payload.amount > a.lowestOrHighestBid : payload.amount < a.lowestOrHighestBid)));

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
    });

    if (payload.mode === 'dutch') {
      showToast(`Dutch offer accepted for ${target.auctionNumber}`);
    } else if (payload.mode === 'knockout') {
      showToast(`Knock Out bid accepted on ${target.auctionNumber}`);
    } else {
      showToast(
        `${target.stageCode === 30 ? 'Qualifying Bid' : 'Bid'} submitted (${target.currency} ${payload.amount.toLocaleString('en-IN')})`
      );
    }
  };

  const handleSendAuctionChat = async (
    auctionId: string,
    chatType: 10 | 20,
    message: string
  ) => {
    const target = auctions.find((a) => a.id === auctionId);
    if (!target) return;
    const entry = resolveAuctionEntryParams();
    if ((entry.id || entry.v) && target.rfqId) {
      try {
        await insertAuctionChatLog(auctionHost, target.rfqId, 'vendor', 'buyer', message);
      } catch {
        // preview fallback
      }
    }
    const timestamp = new Date().toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    });
    updateAuctionState(auctionId, (a) => ({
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
    }));
    showToast('Message sent to buyer');
  };

  const rootScreens: MobileScreenId[] = [
    'vendor-workspace',
    'v2-home',
    'transaction-register',
    'otg-dashboard',
    'auction-list',
  ];
  const canGoBack = !rootScreens.includes(activeScreen);

  const handleBack = () => {
    if (activeScreen === 'v2-account-dashboard') {
      if (experienceVersion === 'v2') {
        setFallbackModule('home');
        setActiveScreen('v2-home');
      } else {
        setFallbackModule('esourcing');
        setActiveScreen('vendor-workspace');
      }
      return;
    }
    if (activeScreen === 'transaction-detail') {
      setSelectedTransaction(null);
      setActiveScreen('transaction-register');
      return;
    }
    if (activeScreen === 'otg-po-detail') {
      setSelectedPo(null);
      setActiveScreen('otg-purchase-orders');
      return;
    }
    if (activeScreen === 'auction-detail') {
      setSelectedAuction(null);
      setActiveScreen('auction-list');
      return;
    }
    setActiveScreen(previousScreen);
  };

  const _inventoryLookup = MOBILE_SCREEN_INVENTORY.find((s) => s.id === activeScreen);
  void _inventoryLookup;

  const accountDashboardMetrics = useMemo<AccountDashboardMetrics>(() => {
    if (!activeAccount) {
      return {
        eSourcing: { totalRfqs: 0, ongoingRfqs: 0, closedRfqs: 0, pendingQuotations: 0 },
        auctions: { ongoingAuctions: 0, upcomingAuctions: 0, completedAuctions: 0, liveBiddingAccess: false },
        orderToGrn: {
          pendingPos: 0,
          acceptedPos: 0,
          rejectedPos: 0,
          deliverySchedules: 0,
          pendingAsn: 0,
          grnCreated: 0,
          grnPending: 0,
        },
        quality: { externalInspections: 0, pendingInternalQa: 0, jointQa: 0, enabled: false },
      };
    }
    return deriveAccountDashboardMetrics(
      activeAccount,
      liveTransactions ?? accountTransactions,
      otgMetrics,
      otgModuleFlags,
      inspections,
      auctions
    );
  }, [
    activeAccount,
    liveTransactions,
    accountTransactions,
    otgMetrics,
    otgModuleFlags,
    inspections,
    auctions,
  ]);

  const getScreenTitle = () => {
    switch (activeScreen) {
      case 'v2-home':
        return 'Unified Home';
      case 'v2-account-dashboard':
        return activeAccount ? activeAccount.buyerOrgName : 'Account Dashboard';
      case 'transaction-register':
        return 'Transaction Register';
      case 'transaction-detail':
        return 'View RFQ Form';
      case 'otg-dashboard':
        return 'OTG Dashboard';
      case 'otg-purchase-orders':
        return 'Purchase Orders';
      case 'otg-po-detail':
        return selectedPo?.poNumber ?? 'PO Detail';
      case 'otg-pending-asn':
        return otgModuleFlags.invoiceRegister === 'Y'
          ? 'Pending ASN & Invoices'
          : 'Pending ASN';
      case 'otg-delivery-schedules':
        return 'Delivery Schedules';
      case 'otg-external-inspection':
        return 'External Inspection';
      case 'otg-asn':
        return 'ASN Management';
      case 'otg-pending-internal-inspection':
        return 'Pending Internal QA';
      case 'otg-internal-joint-inspection':
        return 'Internal & Joint QA';
      case 'otg-messages':
        return 'Messages';
      case 'otg-upload':
        return 'Upload Documents';
      case 'auction-list':
        return 'Auctions';
      case 'auction-detail':
        return selectedAuction?.auctionNumber ?? 'Auction Room';
      case 'more-drawer':
        return 'All Modules';
      case 'notifications':
        return 'Notifications';
      case 'account-profile':
        return activeAccount ? `${activeAccount.buyerOrgName} · Account` : 'Account';
      case 'vendor-workspace':
        return 'Your Workspaces';
    }
  };

  const accountKey = activeAccount?.id ?? 'unselected';

  const renderMobileBody = () => {
    if (activeScreen === 'v2-home') {
      return (
        <UnifiedHomeScreen
          accounts={accounts}
          activeAccount={activeAccount}
          userProfile={userProfile}
          unreadNotifications={unreadNotifications}
          isLoading={isLoadingWorkspaces}
          error={workspaceError}
          mobileDark={mobileDark}
          onToggleMobileDark={() => setMobileDark((d) => !d)}
          onRetry={() => void loadWorkspaces()}
          onSelectAccount={(acc) => void handleSelectAccount(acc, 'home')}
          onOpenNotifications={() => handleNavigate('notifications', 'home')}
          onOpenProfile={() => handleNavigate('account-profile', 'home')}
          onOpenAccountSwitcher={() => setAccountSwitcherOpen(true)}
        />
      );
    }

    if (activeScreen === 'v2-account-dashboard' && activeAccount) {
      return (
        <AccountDashboard
          key={`dash-${accountKey}`}
          account={activeAccount}
          metrics={accountDashboardMetrics}
          isLoading={isRefreshingAccountDashboard || switchingAccountId === activeAccount.id}
          onRefresh={handleRefreshActiveAccount}
          onNavigateModule={(scr, mod) => handleNavigate(scr, mod)}
          onOpenAccountSwitcher={() => setAccountSwitcherOpen(true)}
        />
      );
    }

    if (activeScreen === 'vendor-workspace') {
      return (
        <VendorWorkspaceScreen
          accounts={accounts}
          activeAccountId={activeAccount?.id ?? null}
          userProfile={userProfile}
          isLoading={isLoadingWorkspaces}
          error={workspaceError}
          switchingAccountId={switchingAccountId}
          mobileDark={mobileDark}
          onToggleMobileDark={() => setMobileDark((d) => !d)}
          onRetry={() => void loadWorkspaces()}
          onSelectAccount={(acc) => void handleSelectAccount(acc, 'workspace')}
        />
      );
    }

    if (activeScreen === 'transaction-register' || activeScreen === 'transaction-detail') {
      return (
        <TransactionRegisterMobile
          key={`tr-${accountKey}`}
          platform={platform}
          datasetMode={datasetMode}
          records={liveTransactions ?? accountTransactions}
          selectedRecord={selectedTransaction}
          onSelectRecord={(rec) => {
            setSelectedTransaction(rec);
            setActiveScreen(rec ? 'transaction-detail' : 'transaction-register');
          }}
          onNotify={showToast}
          onSwitchToPreview={() => setDatasetMode('preview')}
          onSyncLive={() => syncLiveTransactions(false)}
          isSyncingLive={isSyncingTr}
        />
      );
    }

    if (activeScreen === 'auction-list' || activeScreen === 'auction-detail') {
      return (
        <AuctionMobile
          key={`auc-${accountKey}`}
          platform={platform}
          datasetMode={datasetMode}
          auctions={auctions}
          selectedAuction={selectedAuction}
          isSyncingAuctions={isSyncingAuctions}
          onSyncAuctions={(range) => void syncLiveAuctions(false, range)}
          onSelectAuction={(auc) => {
            setSelectedAuction(auc);
            setActiveScreen(auc ? 'auction-detail' : 'auction-list');
          }}
          onAcceptTerms={handleAcceptAuctionTerms}
          onToggleMute={handleToggleAuctionMute}
          onSubmitBid={handleSubmitAuctionBid}
          onSendChatMessage={handleSendAuctionChat}
          onNotify={showToast}
          onSwitchToPreview={() => setDatasetMode('preview')}
        />
      );
    }

    return (
      <OrderToGrnMobile
        key={`otg-${accountKey}`}
        activeScreen={activeScreen}
        datasetMode={datasetMode}
        moduleFlags={otgModuleFlags}
        metrics={otgMetrics}
        purchaseOrders={purchaseOrders}
        pendingAsnItems={pendingAsnItems}
        selectedPo={selectedPo}
        deliverySchedules={deliverySchedules}
        asns={asns}
        inspections={inspections}
        messages={messages}
        isSyncingOtg={isSyncingOtg}
        onSyncOtg={() => void syncLiveOtg(false)}
        onNavigate={(scr) => handleNavigate(scr, 'otg')}
        onSelectPo={(po) => setSelectedPo(po)}
        onAcknowledgePo={handleAcknowledgePo}
        onCreateAsn={handleCreateAsn}
        onDeleteAsnInvoice={handleDeleteAsnInvoice}
        onRaiseInspection={handleRaiseInspection}
        onSendMessage={handleSendMessage}
        onFetchPoInspectionDetails={handleFetchPoInspectionDetails}
        onNotify={showToast}
      />
    );
  };

  return (
    <div
      className={mobileDark ? 'dark' : undefined}
      style={{
        position: 'relative',
        height: '100dvh',
        width: '100%',
        overflow: 'hidden',
        background: mobileDark ? '#020617' : '#f8fafc',
        color: mobileDark ? '#f1f5f9' : '#0f172a',
      }}
    >
      {/* Outer Background Version Toggle Button */}
      <div className="hidden min-[500px]:flex fixed top-4 right-4 z-50 items-center gap-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-1 shadow-sm">
        <button
          type="button"
          onClick={() => handleToggleExperienceVersion('v1')}
          className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold transition-colors ${
            experienceVersion === 'v1'
              ? 'bg-[#1F3965] text-white'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          Version 1
        </button>
        <button
          type="button"
          onClick={() => handleToggleExperienceVersion('v2')}
          className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
            experienceVersion === 'v2'
              ? 'bg-[#1F3965] text-white'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Version 2</span>
        </button>
      </div>

      <MobileShell
        experienceVersion={experienceVersion}
        onToggleExperienceVersion={handleToggleExperienceVersion}
        mobileDark={mobileDark}
        onToggleMobileDark={() => setMobileDark((d) => !d)}
        activeScreen={activeScreen}
        activeModule={activeModule}
        onNavigate={handleNavigate}
        onBack={handleBack}
        canGoBack={canGoBack}
        screenTitle={getScreenTitle()}
        unreadNotifications={unreadNotifications}
        messages={messages}
        otgMetrics={otgMetrics}
        otgModuleFlags={otgModuleFlags}
        onLogoutOtg={handleLogoutOtg}
        toastMessage={toastMessage}
        activeAccount={activeAccount}
        accounts={accounts}
        userProfile={userProfile}
        switchingAccountId={switchingAccountId}
        onSelectAccount={(acc) => void handleSelectAccount(acc, 'switcher')}
        accountSwitcherOpen={accountSwitcherOpen}
        onOpenSwitcher={() => setAccountSwitcherOpen(true)}
        onCloseSwitcher={() => setAccountSwitcherOpen(false)}
      >
        {renderMobileBody()}
      </MobileShell>
    </div>
  );
}
