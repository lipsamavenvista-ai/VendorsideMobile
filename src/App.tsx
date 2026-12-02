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
import { Compass, LayoutGrid, Sparkles, Zap } from 'lucide-react';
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
  V3NotificationItem,
  V4OtgWorkflowTab,
  V4QuickActionCandidate,
  V4QuickActionType,
  V4SearchResultItem,
  V4WorkItem,
  V5ActivityTimelineItem,
  V5AttentionTask,
  V5InboxItem,
  V5JourneyStage,
  V5OtgStatusTab,
  V5OtgWorkflowSectionKey,
  VendorAccount,
  VendorMessage,
  VendorUserProfile,
} from './types/vendx';
import { MobileShell } from './components/mobile/MobileShell';
import { TransactionRegisterMobile } from './components/mobile/TransactionRegisterMobile';
import { OrderToGrnMobile } from './components/mobile/OrderToGrnMobile';
import { AuctionMobile } from './components/mobile/AuctionMobile';
import { VendorWorkspaceScreen } from './components/mobile/VendorWorkspaceScreen';
import { AccountDashboard } from './components/mobile/AccountDashboard';
import { AccountProvider, useAccountContext } from './context/AccountContext';
import { AccountFilter } from './components/mobile/v3/AccountFilter';
import { GlobalDashboardV3 } from './components/mobile/v3/GlobalDashboardV3';
import { CrossAccountNotificationsV3 } from './components/mobile/v3/CrossAccountNotificationsV3';
import { MyWorkDashboard } from './components/mobile/v4/MyWorkDashboard';
import { OTGWorkspace } from './components/mobile/v4/OTGWorkspace';
import { SmartNotification } from './components/mobile/v4/SmartNotification';
import { ControlCenterHome } from './components/mobile/v5/ControlCenterHome';
import { OtgStatusControlCenter } from './components/mobile/v5/OtgStatusControlCenter';
import { UnifiedProcurementInbox } from './components/mobile/v5/UnifiedProcurementInbox';
import { MinimalWorkspaceHome } from './components/mobile/v6/MinimalWorkspaceHome';
import { MinimalOtgWorkspace } from './components/mobile/v6/MinimalOtgWorkspace';
import { MinimalRegisterWorkspace } from './components/mobile/v6/MinimalRegisterWorkspace';
import { MinimalAuctionWorkspace } from './components/mobile/v6/MinimalAuctionWorkspace';
import { V7WorkspaceHome } from './components/mobile/v7/V7WorkspaceHome';
import { V7RegisterWorkspace } from './components/mobile/v7/V7RegisterWorkspace';
import { V7OtgWorkspace } from './components/mobile/v7/V7OtgWorkspace';
import { V7AuctionWorkspace } from './components/mobile/v7/V7AuctionWorkspace';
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

interface AppInnerProps {
  mobileDark: boolean;
  setMobileDark: React.Dispatch<React.SetStateAction<boolean>>;
  accounts: VendorAccount[];
  userProfile: VendorUserProfile;
  isLoadingWorkspaces: boolean;
  workspaceError: string | null;
  loadWorkspaces: () => Promise<void>;
  toastMessage: string | null;
  showToast: (msg: string) => void;
  apiHost: VendxApiHost;
  auctionHost: AuctionHost;
}

const AppInner: React.FC<AppInnerProps> = ({
  mobileDark,
  setMobileDark,
  accounts,
  userProfile,
  isLoadingWorkspaces,
  workspaceError,
  loadWorkspaces,
  toastMessage,
  showToast,
  apiHost,
  auctionHost,
}) => {
  const platform: MobilePlatform = 'ios';
  const [datasetMode, setDatasetMode] = useState<DatasetMode>('preview');

  const [activeAccount, setActiveAccount] = useState<VendorAccount | null>(null);
  const [switchingAccountId, setSwitchingAccountId] = useState<string | null>(null);
  const [accountSwitcherOpen, setAccountSwitcherOpen] = useState(false);

  const [experienceVersion, setExperienceVersion] = useState<AppExperienceVersion>('v1');
  const [isRefreshingAccountDashboard, setIsRefreshingAccountDashboard] = useState(false);

  const [v4OtgTab, setV4OtgTab] = useState<V4OtgWorkflowTab>('overview');
  const [v4OtgGroup, setV4OtgGroup] = useState<string | undefined>(undefined);
  const [v5OtgStatusTab, setV5OtgStatusTab] = useState<V5OtgStatusTab>('needs_action');
  const [v5OtgWorkflow, setV5OtgWorkflow] = useState<V5OtgWorkflowSectionKey | undefined>(undefined);

  const [activeScreen, setActiveScreen] = useState<MobileScreenId>('vendor-workspace');
  const [previousScreen, setPreviousScreen] = useState<MobileScreenId>('vendor-workspace');
  const [fallbackModule, setFallbackModule] = useState<PrimaryModule>('esourcing');

  const accountCtx = useAccountContext();

  const activeModule = useMemo<PrimaryModule>(() => {
    if (
      activeScreen === 'v7-home' ||
      activeScreen === 'v6-home' ||
      activeScreen === 'v5-home' ||
      activeScreen === 'v4-home' ||
      activeScreen === 'v3-home' ||
      activeScreen === 'v2-account-dashboard'
    ) {
      return 'home';
    }
    if (
      activeScreen === 'v7-register' ||
      activeScreen === 'v6-register' ||
      activeScreen === 'transaction-register' ||
      activeScreen === 'transaction-detail'
    ) {
      return 'esourcing';
    }
    if (
      activeScreen === 'v7-otg' ||
      activeScreen === 'v6-otg' ||
      activeScreen === 'v5-otg' ||
      activeScreen === 'v4-otg' ||
      activeScreen.startsWith('otg-')
    ) {
      return 'otg';
    }
    if (
      activeScreen === 'v7-auction' ||
      activeScreen === 'v6-auction' ||
      activeScreen === 'auction-list' ||
      activeScreen === 'auction-detail'
    ) {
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
  const [isSyncingAuctions, setIsSyncingAuctions] = useState(false);

  const [accountTransactions, setAccountTransactions] = useState<TransactionRecord[]>(PREVIEW_TRANSACTIONS);
  const [liveTransactions, setLiveTransactions] = useState<TransactionRecord[] | null>(null);
  const [isSyncingTr, setIsSyncingTr] = useState(false);

  useEffect(() => {
    if (accounts.length === 0) return;
    setActiveAccount((current) => {
      if (
        experienceVersion === 'v3' ||
        experienceVersion === 'v4' ||
        experienceVersion === 'v5' ||
        experienceVersion === 'v6' ||
        experienceVersion === 'v7'
      ) {
        return current ? accounts.find((a) => a.id === current.id) ?? null : null;
      }
      if (current) {
        return accounts.find((a) => a.id === current.id) ?? accounts[0] ?? null;
      }
      return accounts[0] ?? null;
    });
  }, [accounts, experienceVersion]);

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
          setPreviousScreen('vendor-workspace');
          setActiveScreen('v2-account-dashboard');
        }
      } else {
        setFallbackModule('home');
        setPreviousScreen('vendor-workspace');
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

    if (nextVersion === 'v7') {
      setActiveAccount(null);
      accountCtx.resetAllModuleFilters();
      setFallbackModule('home');
      setPreviousScreen('v7-home');
      setActiveScreen('v7-home');
      showToast('Switched to Version 7 · Contextual Workspace Navigation');
    } else if (nextVersion === 'v6') {
      setActiveAccount(null);
      accountCtx.resetAllModuleFilters();
      setFallbackModule('home');
      setPreviousScreen('v6-home');
      setActiveScreen('v6-home');
      showToast('Switched to Version 6 · Minimal Premium Workspace');
    } else if (nextVersion === 'v5') {
      setActiveAccount(null);
      accountCtx.resetAllModuleFilters();
      setV5OtgStatusTab('needs_action');
      setV5OtgWorkflow(undefined);
      setFallbackModule('home');
      setPreviousScreen('v5-home');
      setActiveScreen('v5-home');
      showToast('Switched to Version 5 · Procurement Control Center');
    } else if (nextVersion === 'v4') {
      setActiveAccount(null);
      accountCtx.resetAllModuleFilters();
      setV4OtgTab('overview');
      setV4OtgGroup(undefined);
      setFallbackModule('home');
      setPreviousScreen('v4-home');
      setActiveScreen('v4-home');
      showToast('Switched to Version 4 · Action-First Smart Workspace');
    } else if (nextVersion === 'v3') {
      setActiveAccount(null);
      accountCtx.resetAllModuleFilters();
      setFallbackModule('home');
      setPreviousScreen('v3-home');
      setActiveScreen('v3-home');
      showToast('Switched to Version 3 · Module-First Global Overview');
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
    if (
      experienceVersion === 'v3' ||
      experienceVersion === 'v4' ||
      experienceVersion === 'v5' ||
      experienceVersion === 'v6'
    ) {
      if (
        (screen === 'v6-register' || screen === 'transaction-register' || screen === 'transaction-detail') &&
        !accountCtx.hasAnyModuleAccess('eSourcing')
      ) {
        showToast('No linked vendor account has E-Sourcing access.');
        return;
      }
      if (
        (screen === 'v6-otg' || screen.startsWith('otg-') || screen === 'v4-otg' || screen === 'v5-otg') &&
        !accountCtx.hasAnyModuleAccess('orderToGrn')
      ) {
        showToast('No linked vendor account has Order to GRN access.');
        return;
      }
      if (
        (screen === 'v6-auction' || screen === 'auction-list' || screen === 'auction-detail') &&
        !accountCtx.hasAnyModuleAccess('auctions')
      ) {
        showToast('No linked vendor account has Auctions access.');
        return;
      }
      if (screen === 'notifications' && !accountCtx.hasAnyModuleAccess('notifications')) {
        showToast('Notifications are unavailable across your accounts.');
        return;
      }
    } else {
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
    }

    setActiveScreen((current) => {
      if (screen !== current) {
        setPreviousScreen(current);
      }
      return screen;
    });
    if (mod) {
      setFallbackModule(mod);
    } else if (
      screen === 'v6-register' ||
      screen === 'transaction-register' ||
      screen === 'transaction-detail'
    ) {
      setFallbackModule('esourcing');
    } else if (
      screen === 'v6-otg' ||
      screen === 'v5-otg' ||
      screen === 'v4-otg' ||
      screen.startsWith('otg-')
    ) {
      setFallbackModule('otg');
    } else if (
      screen === 'v6-auction' ||
      screen === 'auction-list' ||
      screen === 'auction-detail'
    ) {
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
    'v3-home',
    'v4-home',
    'v4-otg',
    'v5-home',
    'v5-otg',
    'v6-home',
    'v6-otg',
    'v6-register',
    'v6-auction',
    'transaction-register',
    'otg-dashboard',
    'auction-list',
  ];
  const canGoBack = !rootScreens.includes(activeScreen);

  const handleBack = () => {
    if (activeScreen === 'v2-account-dashboard') {
      setFallbackModule('esourcing');
      setActiveScreen('vendor-workspace');
      return;
    }
    if (activeScreen === 'transaction-detail') {
      setSelectedTransaction(null);
      setActiveScreen(experienceVersion === 'v6' ? 'v6-register' : 'transaction-register');
      return;
    }
    if (activeScreen === 'otg-po-detail') {
      setSelectedPo(null);
      setActiveScreen(
        experienceVersion === 'v6'
          ? 'v6-otg'
          : experienceVersion === 'v5'
          ? 'v5-otg'
          : experienceVersion === 'v4'
            ? 'v4-otg'
            : 'otg-purchase-orders'
      );
      return;
    }
    if (activeScreen === 'auction-detail') {
      setSelectedAuction(null);
      setActiveScreen(experienceVersion === 'v6' ? 'v6-auction' : 'auction-list');
      return;
    }
    if (experienceVersion === 'v6' && !previousScreen) {
      setActiveScreen('v6-home');
      return;
    }
    if (experienceVersion === 'v5' && !previousScreen) {
      setActiveScreen('v5-home');
      return;
    }
    if (experienceVersion === 'v4' && !previousScreen) {
      setActiveScreen('v4-home');
      return;
    }
    if (experienceVersion === 'v3' && !previousScreen) {
      setActiveScreen('v3-home');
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
      case 'v6-home':
        return 'Minimal Workspace';
      case 'v6-otg':
        return 'Order to GRN';
      case 'v6-register':
        return 'Register';
      case 'v6-auction':
        return 'Auctions';
      case 'v5-home':
        return 'Control Center';
      case 'v5-otg':
        return 'Order to GRN';
      case 'v4-home':
        return 'My Work';
      case 'v4-otg':
        return 'Order to GRN';
      case 'v3-home':
        return 'Vend-X Global Overview';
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
        return ((experienceVersion === 'v3' || experienceVersion === 'v4' || experienceVersion === 'v5' || experienceVersion === 'v6'
          ? v3OtgData.moduleFlags.invoiceRegister
          : otgModuleFlags.invoiceRegister) === 'Y')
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
        return experienceVersion === 'v5' ? 'Smart Inbox' : 'Notifications';
      case 'account-profile':
        return experienceVersion === 'v3' || experienceVersion === 'v4' || experienceVersion === 'v5' || experienceVersion === 'v6'
          ? userProfile.fullName
          : activeAccount
            ? `${activeAccount.buyerOrgName} · Account`
            : 'Account';
      case 'vendor-workspace':
        return 'Your Workspaces';
    }
  };

  // Version 3 scoped derived datasets & handlers
  const v3ModuleAccess = useMemo(
    () => ({
      register: accountCtx.hasAnyModuleAccess('eSourcing'),
      otg: accountCtx.hasAnyModuleAccess('orderToGrn'),
      auctions: accountCtx.hasAnyModuleAccess('auctions'),
      notifications: accountCtx.hasAnyModuleAccess('notifications'),
    }),
    [accountCtx]
  );

  const v3RegisterFilter = accountCtx.moduleFilters.register;
  const v3OtgFilter = accountCtx.moduleFilters.otg;
  const v3AuctionsFilter = accountCtx.moduleFilters.auctions;

  const v3Transactions = useMemo(
    () => accountCtx.getScopedTransactions(v3RegisterFilter),
    [accountCtx, v3RegisterFilter]
  );
  const v3OtgSubPermissions = useMemo(
    () => accountCtx.getScopedOtgSubPermissions(v3OtgFilter),
    [accountCtx, v3OtgFilter]
  );
  const v3OtgData = useMemo(
    () => accountCtx.getScopedOtgData(v3OtgFilter),
    [accountCtx, v3OtgFilter]
  );
  const v3Auctions = useMemo(
    () => accountCtx.getScopedAuctions(v3AuctionsFilter),
    [accountCtx, v3AuctionsFilter]
  );

  const handleV3DeepLink = (
    targetScreen: MobileScreenId,
    targetModule: PrimaryModule,
    accountId: string,
    targetRecordId?: string
  ) => {
    const acc = accounts.find((a) => a.id === accountId);
    const perms = accountCtx.permissionsByAccountId[accountId];
    if (acc && acc.status !== 'Active') {
      showToast(`${acc.buyerOrgName} (${acc.accountId}) is ${acc.status.toLowerCase()}.`);
      return;
    }

    if (targetScreen === 'transaction-register' || targetScreen === 'transaction-detail') {
      if (perms && !perms.esourcing) {
        showToast(acc?.reasonsNoAccess?.eSourcing ?? 'E-Sourcing access disabled for this account.');
        return;
      }
      if (v3RegisterFilter !== 'all' && v3RegisterFilter !== accountId) {
        accountCtx.setModuleFilter('register', accountId);
      }
      const allTx = accountCtx.getScopedTransactions(accountId);
      const match = targetRecordId ? allTx.find((t) => t.id === targetRecordId) ?? null : null;
      if (match) {
        setSelectedTransaction(match);
        handleNavigate('transaction-detail', 'esourcing');
      } else {
        handleNavigate('transaction-register', 'esourcing');
      }
      return;
    }

    if (targetScreen.startsWith('otg-')) {
      if (perms && !perms.otg) {
        showToast(acc?.reasonsNoAccess?.orderToGrn ?? 'Order to GRN disabled for this account.');
        return;
      }
      if (v3OtgFilter !== 'all' && v3OtgFilter !== accountId) {
        accountCtx.setModuleFilter('otg', accountId);
      }
      if (targetScreen === 'otg-po-detail' && targetRecordId) {
        const allPos = accountCtx.getScopedOtgData(accountId).purchaseOrders;
        const po = allPos.find((p) => p.id === targetRecordId || p.poNumber === targetRecordId) ?? null;
        if (po) {
          setSelectedPo(po);
          handleNavigate('otg-po-detail', 'otg');
          return;
        }
      }
      handleNavigate(targetScreen, 'otg');
      return;
    }

    if (targetScreen === 'auction-list' || targetScreen === 'auction-detail') {
      if (perms && !perms.auctions) {
        showToast(acc?.reasonsNoAccess?.auctions ?? 'Auctions disabled for this account.');
        return;
      }
      if (v3AuctionsFilter !== 'all' && v3AuctionsFilter !== accountId) {
        accountCtx.setModuleFilter('auctions', accountId);
      }
      const allAuc = accountCtx.getScopedAuctions(accountId);
      const auc = targetRecordId ? allAuc.find((a) => a.id === targetRecordId) ?? null : null;
      if (auc) {
        setSelectedAuction(auc);
        handleNavigate('auction-detail', 'auction');
      } else {
        handleNavigate('auction-list', 'auction');
      }
      return;
    }

    handleNavigate(targetScreen, targetModule);
  };

  const handleV3OpenNotification = (item: V3NotificationItem) => {
    accountCtx.markNotificationRead(item.id);
    handleV3DeepLink(item.targetScreen, item.targetModule, item.accountId, item.recordId);
  };

  // Version 4 Action-First Smart Workspace Deep-Linking Helpers
  const openAccountModuleV4 = (
    targetModule: PrimaryModule,
    accountId: string,
    options?: {
      recordId?: string;
      otgTab?: V4OtgWorkflowTab;
      otgGroupFilter?: string;
      openPoDetail?: boolean;
    }
  ) => {
    const acc = accounts.find((a) => a.id === accountId);
    const perms = accountCtx.permissionsByAccountId[accountId];
    if (acc && acc.status !== 'Active') {
      showToast(`${acc.buyerOrgName} (${acc.accountId}) is ${acc.status.toLowerCase()}.`);
      return;
    }

    if (targetModule === 'esourcing') {
      if (perms && !perms.esourcing) {
        showToast(acc?.reasonsNoAccess?.eSourcing ?? 'E-Sourcing access disabled for this account.');
        return;
      }
      if (v3RegisterFilter !== 'all' && v3RegisterFilter !== accountId) {
        accountCtx.setModuleFilter('register', accountId);
      }
      const allTx = accountCtx.getScopedTransactions(accountId);
      const match = options?.recordId
        ? allTx.find((t) => t.id === options.recordId || t.rfqNo === options.recordId) ?? null
        : null;
      if (match) {
        setSelectedTransaction(match);
        handleNavigate('transaction-detail', 'esourcing');
      } else {
        handleNavigate('transaction-register', 'esourcing');
      }
      return;
    }

    if (targetModule === 'auction') {
      if (perms && !perms.auctions) {
        showToast(acc?.reasonsNoAccess?.auctions ?? 'Auctions disabled for this account.');
        return;
      }
      if (v3AuctionsFilter !== 'all' && v3AuctionsFilter !== accountId) {
        accountCtx.setModuleFilter('auctions', accountId);
      }
      const allAuc = accountCtx.getScopedAuctions(accountId);
      const auc = options?.recordId
        ? allAuc.find((a) => a.id === options.recordId || a.auctionNumber === options.recordId) ?? null
        : null;
      if (auc) {
        setSelectedAuction(auc);
        handleNavigate('auction-detail', 'auction');
      } else {
        handleNavigate('auction-list', 'auction');
      }
      return;
    }

    if (targetModule === 'otg') {
      if (perms && !perms.otg) {
        showToast(acc?.reasonsNoAccess?.orderToGrn ?? 'Order to GRN disabled for this account.');
        return;
      }
      if (v3OtgFilter !== 'all' && v3OtgFilter !== accountId) {
        accountCtx.setModuleFilter('otg', accountId);
      }
      if (options?.openPoDetail && options.recordId) {
        const allPos = accountCtx.getScopedOtgData(accountId).purchaseOrders;
        const po =
          allPos.find((p) => p.id === options.recordId || p.poNumber === options.recordId) ?? null;
        if (po) {
          setV4OtgTab('po');
          setV4OtgGroup(undefined);
          setSelectedPo(po);
          handleNavigate('otg-po-detail', 'otg');
          return;
        }
      }
      setV4OtgTab(options?.otgTab ?? 'overview');
      setV4OtgGroup(options?.otgGroupFilter);
      handleNavigate('v4-otg', 'otg');
      return;
    }

    handleNavigate('v4-home', 'home');
  };

  const handleV4OpenWorkItem = (item: V4WorkItem) => {
    const inferredGroup =
      item.otgTab === 'ds'
        ? 'Overdue'
        : item.type === 'accept_po' || item.type === 'create_asn' || item.type === 'upload_invoice'
          ? 'Pending'
          : undefined;
    openAccountModuleV4(item.targetModule, item.accountId, {
      recordId: item.recordId,
      otgTab: item.otgTab,
      otgGroupFilter: inferredGroup,
      openPoDetail: item.targetScreen === 'otg-po-detail',
    });
  };

  const handleV4OpenSearchResult = (item: V4SearchResultItem) => {
    let inferredGroup: string | undefined;
    if (item.group === 'po' && (item.statusText === 'Pending' || item.statusText === 'Accepted' || item.statusText === 'Rejected')) {
      inferredGroup = item.statusText;
    } else if (item.group === 'ds' && (item.statusText === 'Overdue' || item.statusText === 'Today' || item.statusText === 'Future')) {
      inferredGroup = item.statusText;
    } else if (item.group === 'asn') {
      inferredGroup = item.targetScreen === 'otg-pending-asn' ? 'Pending' : 'All';
    }
    openAccountModuleV4(item.targetModule, item.accountId, {
      recordId: item.recordId,
      otgTab: item.otgTab,
      otgGroupFilter: inferredGroup,
      openPoDetail: item.targetScreen === 'otg-po-detail',
    });
  };

  const handleV4QuickActionCandidate = (
    candidate: V4QuickActionCandidate,
    actionType: V4QuickActionType
  ) => {
    const otgTab: V4OtgWorkflowTab | undefined =
      actionType === 'accept_po'
        ? 'po'
        : actionType === 'create_asn' || actionType === 'upload_invoice'
          ? 'asn'
          : undefined;
    const otgGroupFilter =
      actionType === 'accept_po' || actionType === 'create_asn' || actionType === 'upload_invoice'
        ? 'Pending'
        : undefined;

    openAccountModuleV4(candidate.targetModule, candidate.accountId, {
      recordId: candidate.recordId,
      otgTab,
      otgGroupFilter,
      openPoDetail: actionType === 'accept_po' && candidate.targetScreen === 'otg-po-detail',
    });
  };

  const handleV4NoQuickActionCandidate = (actionType: V4QuickActionType) => {
    if (actionType === 'submit_quotation') {
      if (accountCtx.hasAnyModuleAccess('eSourcing')) {
        handleNavigate('transaction-register', 'esourcing');
      } else {
        showToast('No pending quotations found or E-Sourcing access is disabled.');
      }
      return;
    }
    if (actionType === 'view_auctions') {
      if (accountCtx.hasAnyModuleAccess('auctions')) {
        handleNavigate('auction-list', 'auction');
      } else {
        showToast('Auctions access is unavailable across your accounts.');
      }
      return;
    }
    if (accountCtx.hasAnyModuleAccess('orderToGrn')) {
      setV4OtgTab(actionType === 'accept_po' ? 'po' : 'asn');
      setV4OtgGroup(undefined);
      handleNavigate('v4-otg', 'otg');
    } else {
      showToast('Order to GRN access is unavailable across your accounts.');
    }
  };

  const handleV4OpenNotification = (item: V3NotificationItem) => {
    accountCtx.markNotificationRead(item.id);
    const otgTab: V4OtgWorkflowTab =
      item.targetScreen === 'otg-delivery-schedules'
        ? 'ds'
        : item.targetScreen === 'otg-pending-asn' || item.targetScreen === 'otg-asn'
          ? 'asn'
          : item.targetScreen.includes('inspection')
            ? 'quality'
            : item.targetScreen === 'otg-purchase-orders' || item.targetScreen === 'otg-po-detail'
              ? 'po'
              : 'overview';
    openAccountModuleV4(item.targetModule, item.accountId, {
      recordId: item.recordId,
      otgTab,
      openPoDetail: item.targetScreen === 'otg-po-detail',
    });
  };

  // Version 5 Smart Procurement Control Center Deep-Linking Helpers
  const openAccountModuleV5 = (
    targetModule: PrimaryModule,
    accountId: string,
    options?: {
      recordId?: string;
      statusTab?: V5OtgStatusTab;
      workflow?: V5OtgWorkflowSectionKey;
      openPoDetail?: boolean;
      openOtgMessages?: boolean;
    }
  ) => {
    const acc = accounts.find((a) => a.id === accountId);
    const perms = accountCtx.permissionsByAccountId[accountId];
    if (acc && acc.status !== 'Active') {
      showToast(`${acc.buyerOrgName} (${acc.accountId}) is ${acc.status.toLowerCase()}.`);
      return;
    }

    if (targetModule === 'esourcing') {
      if (perms && !perms.esourcing) {
        showToast(acc?.reasonsNoAccess?.eSourcing ?? 'E-Sourcing access disabled for this account.');
        return;
      }
      if (v3RegisterFilter !== 'all' && v3RegisterFilter !== accountId) {
        accountCtx.setModuleFilter('register', accountId);
      }
      const allTx = accountCtx.getScopedTransactions(accountId);
      const match = options?.recordId
        ? allTx.find((t) => t.id === options.recordId || t.rfqNo === options.recordId) ?? null
        : null;
      if (match) {
        setSelectedTransaction(match);
        handleNavigate('transaction-detail', 'esourcing');
      } else {
        handleNavigate('transaction-register', 'esourcing');
      }
      return;
    }

    if (targetModule === 'auction') {
      if (perms && !perms.auctions) {
        showToast(acc?.reasonsNoAccess?.auctions ?? 'Auctions disabled for this account.');
        return;
      }
      if (v3AuctionsFilter !== 'all' && v3AuctionsFilter !== accountId) {
        accountCtx.setModuleFilter('auctions', accountId);
      }
      const allAuc = accountCtx.getScopedAuctions(accountId);
      const auc = options?.recordId
        ? allAuc.find((a) => a.id === options.recordId || a.auctionNumber === options.recordId) ?? null
        : null;
      if (auc) {
        setSelectedAuction(auc);
        handleNavigate('auction-detail', 'auction');
      } else {
        handleNavigate('auction-list', 'auction');
      }
      return;
    }

    if (targetModule === 'otg') {
      if (perms && !perms.otg) {
        showToast(acc?.reasonsNoAccess?.orderToGrn ?? 'Order to GRN disabled for this account.');
        return;
      }
      if (v3OtgFilter !== 'all' && v3OtgFilter !== accountId) {
        accountCtx.setModuleFilter('otg', accountId);
      }
      if (options?.openOtgMessages) {
        handleNavigate('otg-messages', 'otg');
        return;
      }
      if (options?.openPoDetail && options.recordId) {
        const allPos = accountCtx.getScopedOtgData(accountId).purchaseOrders;
        const po =
          allPos.find((p) => p.id === options.recordId || p.poNumber === options.recordId) ?? null;
        if (po) {
          setV5OtgStatusTab(options?.statusTab ?? 'needs_action');
          setV5OtgWorkflow('po');
          setSelectedPo(po);
          handleNavigate('otg-po-detail', 'otg');
          return;
        }
      }
      setV5OtgStatusTab(options?.statusTab ?? 'needs_action');
      setV5OtgWorkflow(options?.workflow);
      handleNavigate('v5-otg', 'otg');
      return;
    }

    handleNavigate('v5-home', 'home');
  };

  const handleV5OpenTask = (task: V5AttentionTask) => {
    const statusTab: V5OtgStatusTab = 'needs_action';
    const workflow: V5OtgWorkflowSectionKey | undefined =
      task.otgTab === 'po'
        ? 'po'
        : task.otgTab === 'ds'
          ? 'ds'
          : task.otgTab === 'asn'
            ? 'asn'
            : task.otgTab === 'quality'
              ? 'externalInspection'
              : undefined;
    openAccountModuleV5(task.targetModule, task.accountId, {
      recordId: task.recordId,
      statusTab,
      workflow,
      openPoDetail: task.targetScreen === 'otg-po-detail',
    });
  };

  const handleV5OpenSearchResult = (item: V4SearchResultItem) => {
    let statusTab: V5OtgStatusTab = 'needs_action';
    let workflow: V5OtgWorkflowSectionKey | undefined;
    if (item.group === 'po') {
      workflow = 'po';
      statusTab =
        item.statusText === 'Pending'
          ? 'needs_action'
          : item.statusText === 'Accepted'
            ? 'in_progress'
            : 'completed';
    } else if (item.group === 'ds') {
      workflow = 'ds';
      statusTab = item.statusText === 'Future' ? 'in_progress' : 'needs_action';
    } else if (item.group === 'asn') {
      workflow = 'asn';
      if (item.targetScreen === 'otg-pending-asn') {
        statusTab = 'needs_action';
      } else if (item.statusText === 'GRN created') {
        statusTab = 'completed';
      } else if (item.statusText === 'In transit') {
        statusTab = 'in_progress';
      } else {
        statusTab = 'waiting';
      }
    }

    openAccountModuleV5(item.targetModule, item.accountId, {
      recordId: item.recordId,
      statusTab,
      workflow,
      openPoDetail: item.targetScreen === 'otg-po-detail',
    });
  };

  const handleV5SelectJourneyStage = (stage: V5JourneyStage) => {
    if (!stage.enabled) {
      showToast(`${stage.title} is unavailable across your active vendor accounts.`);
      return;
    }
    if (stage.targetScreen === 'v5-otg') {
      setV5OtgStatusTab(stage.v5OtgStatusTab ?? (stage.pending > 0 ? 'needs_action' : 'in_progress'));
      setV5OtgWorkflow(stage.v5OtgWorkflow);
      handleNavigate('v5-otg', 'otg');
      return;
    }
    handleNavigate(stage.targetScreen, stage.targetModule);
  };

  const handleV5OpenActivity = (item: V5ActivityTimelineItem) => {
    openAccountModuleV5(item.targetModule, item.accountId, {
      recordId: item.recordId,
      statusTab: item.v5OtgStatusTab ?? 'in_progress',
      workflow: item.v5OtgWorkflow,
      openPoDetail: item.targetScreen === 'otg-po-detail',
    });
  };

  const handleV5OpenInboxItem = (item: V5InboxItem) => {
    accountCtx.markNotificationRead(item.id);
    openAccountModuleV5(item.targetModule, item.accountId, {
      recordId: item.recordId,
      statusTab: item.v5OtgStatusTab ?? (item.actionRequired ? 'needs_action' : 'in_progress'),
      workflow: item.v5OtgWorkflow,
      openPoDetail: item.targetScreen === 'otg-po-detail',
      openOtgMessages: item.targetScreen === 'otg-messages',
    });
  };

  const resolvedSelectedTxV3 = useMemo(() => {
    if (!selectedTransaction) return null;
    return v3Transactions.find((t) => t.id === selectedTransaction.id) ?? selectedTransaction;
  }, [selectedTransaction, v3Transactions]);

  const resolvedSelectedPoV3 = useMemo(() => {
    if (!selectedPo) return null;
    return v3OtgData.purchaseOrders.find((p) => p.id === selectedPo.id) ?? selectedPo;
  }, [selectedPo, v3OtgData.purchaseOrders]);

  const resolvedSelectedAuctionV3 = useMemo(() => {
    if (!selectedAuction) return null;
    return v3Auctions.find((a) => a.id === selectedAuction.id) ?? selectedAuction;
  }, [selectedAuction, v3Auctions]);

  const resolveOtgAccountIdV3 = (poId?: string, poNumber?: string): string => {
    if (poId) {
      const poMatch = v3OtgData.purchaseOrders.find((p) => p.id === poId || p.poNumber === poId);
      if (poMatch?.originAccountId) return poMatch.originAccountId;
    }
    if (poNumber) {
      const poMatch = v3OtgData.purchaseOrders.find((p) => p.poNumber === poNumber);
      if (poMatch?.originAccountId) return poMatch.originAccountId;
      const pendMatch = v3OtgData.pendingAsnItems.find((i) => i.poNumber === poNumber);
      if (pendMatch?.originAccountId) return pendMatch.originAccountId;
      const dsMatch = v3OtgData.deliverySchedules.find((d) => d.poNumber === poNumber);
      if (dsMatch?.originAccountId) return dsMatch.originAccountId;
    }
    if (v3OtgFilter !== 'all') return v3OtgFilter;
    return accountCtx.getAuthorizedAccounts('orderToGrn')[0]?.id ?? accounts[0]?.id ?? '';
  };

  const accountKey = activeAccount?.id ?? 'unselected';

  const renderMobileBody = () => {
    if (experienceVersion === 'v6') {
      if (activeScreen === 'v6-home') {
        return (
          <MinimalWorkspaceHome
            mobileDark={mobileDark}
            onToggleMobileDark={() => setMobileDark((d) => !d)}
            onNavigate={(scr, mod) => handleNavigate(scr, mod)}
            onOpenNotifications={() => handleNavigate('notifications', 'home')}
            onOpenProfile={() => handleNavigate('account-profile', 'home')}
            onDeepLinkActivity={(item) => {
              if (item.targetModule === 'esourcing') {
                const match = v3Transactions.find(
                  (t) => t.id === item.recordId || t.rfqNo === item.referenceNo
                );
                if (match) setSelectedTransaction(match);
                handleNavigate(match ? 'transaction-detail' : 'v6-register', 'esourcing');
              } else if (item.targetModule === 'otg') {
                const match = v3OtgData.purchaseOrders.find(
                  (p) => p.id === item.recordId || p.poNumber === item.referenceNo
                );
                if (match) {
                  setSelectedPo(match);
                  handleNavigate('otg-po-detail', 'otg');
                } else {
                  handleNavigate('v6-otg', 'otg');
                }
              } else if (item.targetModule === 'auction') {
                const match = v3Auctions.find(
                  (a) => a.id === item.recordId || a.auctionNumber === item.referenceNo
                );
                if (match) setSelectedAuction(match);
                handleNavigate(match ? 'auction-detail' : 'v6-auction', 'auction');
              }
            }}
          />
        );
      }

      if (activeScreen === 'v6-otg' || activeScreen.startsWith('otg-')) {
        if (activeScreen === 'otg-po-detail' && selectedPo) {
          return (
            <OrderToGrnMobile
              key={`v6-otg-detail-${selectedPo.id}`}
              activeScreen={activeScreen}
              datasetMode={datasetMode}
              moduleFlags={v3OtgData.moduleFlags}
              subPermissions={v3OtgSubPermissions}
              metrics={v3OtgData.metrics}
              purchaseOrders={v3OtgData.purchaseOrders}
              pendingAsnItems={v3OtgData.pendingAsnItems}
              selectedPo={selectedPo}
              deliverySchedules={v3OtgData.deliverySchedules}
              asns={v3OtgData.asns}
              inspections={v3OtgData.inspections}
              messages={v3OtgData.messages}
              isSyncingOtg={accountCtx.isRefreshing}
              onSyncOtg={() => void accountCtx.refreshAllBundles()}
              onNavigate={(scr) => handleNavigate(scr, 'otg')}
              onSelectPo={setSelectedPo}
              onAcknowledgePo={(poId, status, body, sale) =>
                accountCtx.acknowledgePo(resolveOtgAccountIdV3(poId), poId, status, body, sale)
              }
              onCreateAsn={(input) =>
                accountCtx.createAsn(resolveOtgAccountIdV3(input.poId, input.poNumber), input)
              }
              onDeleteAsnInvoice={(asnId) => {
                const match = v3OtgData.asns.find((a) => a.id === asnId);
                return accountCtx.removeAsnInvoice(
                  match?.originAccountId ?? resolveOtgAccountIdV3(undefined, match?.poNumber),
                  asnId
                );
              }}
              onRaiseInspection={(input) =>
                accountCtx.raiseInspection(resolveOtgAccountIdV3(undefined, input.poNumber), input)
              }
              onSendMessage={(input) =>
                accountCtx.sendMessage(resolveOtgAccountIdV3(input.poId, input.poNumber), input)
              }
              onFetchPoInspectionDetails={(po) =>
                accountCtx.fetchPoInspectionDetailsForAccount(
                  po.originAccountId ?? resolveOtgAccountIdV3(po.id, po.poNumber),
                  po
                )
              }
              onNotify={showToast}
              showOriginAccount
              unifiedSurface
            />
          );
        }
        return (
          <MinimalOtgWorkspace
            mobileDark={mobileDark}
            onToggleMobileDark={() => setMobileDark((d) => !d)}
            onOpenPoDetail={(po) => {
              setSelectedPo(po);
              handleNavigate('otg-po-detail', 'otg');
            }}
          />
        );
      }

      if (
        activeScreen === 'v6-register' ||
        activeScreen === 'transaction-register' ||
        activeScreen === 'transaction-detail'
      ) {
        if (activeScreen === 'transaction-detail') {
          return (
            <TransactionRegisterMobile
              key={`v6-tr-detail-${selectedTransaction?.id ?? 'none'}`}
              platform={platform}
              datasetMode={datasetMode}
              records={v3Transactions}
              selectedRecord={resolvedSelectedTxV3}
              onSelectRecord={(rec) => {
                setSelectedTransaction(rec);
                if (!rec) setActiveScreen('v6-register');
              }}
              onNotify={showToast}
              onSwitchToPreview={() => setDatasetMode('preview')}
              onSyncLive={() => accountCtx.refreshAllBundles()}
              isSyncingLive={accountCtx.isRefreshing}
              showOriginAccount
              unifiedSurface
              onSubmitQuotationAction={(rec, quoteRef) => {
                const targetAccId = rec.originAccountId ?? accounts[0]?.id ?? '';
                if (targetAccId) accountCtx.submitQuotation(targetAccId, rec.id, quoteRef);
              }}
              onSubmitRegretAction={(rec, justification) => {
                const targetAccId = rec.originAccountId ?? accounts[0]?.id ?? '';
                if (targetAccId) accountCtx.submitRegret(targetAccId, rec.id, justification);
              }}
            />
          );
        }
        return (
          <MinimalRegisterWorkspace
            mobileDark={mobileDark}
            onToggleMobileDark={() => setMobileDark((d) => !d)}
            onOpenDetail={(rec) => {
              setSelectedTransaction(rec);
              handleNavigate('transaction-detail', 'esourcing');
            }}
          />
        );
      }

      if (
        activeScreen === 'v6-auction' ||
        activeScreen === 'auction-list' ||
        activeScreen === 'auction-detail'
      ) {
        if (activeScreen === 'auction-detail') {
          const resolveAuctionAccountId = (auctionId: string) => {
            const auc = v3Auctions.find((a) => a.id === auctionId);
            return auc?.originAccountId ?? accounts[0]?.id ?? '';
          };
          return (
            <AuctionMobile
              key={`v6-auc-detail-${selectedAuction?.id ?? 'none'}`}
              platform={platform}
              datasetMode={datasetMode}
              auctions={v3Auctions}
              selectedAuction={resolvedSelectedAuctionV3}
              isSyncingAuctions={accountCtx.isRefreshing}
              onSyncAuctions={() => void accountCtx.refreshAllBundles()}
              onSelectAuction={(auc) => {
                setSelectedAuction(auc);
                if (!auc) setActiveScreen('v6-auction');
              }}
              onAcceptTerms={(auctionId) =>
                accountCtx.acceptAuctionTerms(resolveAuctionAccountId(auctionId), auctionId)
              }
              onToggleMute={(auctionId, mute) =>
                accountCtx.toggleAuctionMute(resolveAuctionAccountId(auctionId), auctionId, mute)
              }
              onSubmitBid={(auctionId, payload) =>
                accountCtx.submitAuctionBid(resolveAuctionAccountId(auctionId), auctionId, payload)
              }
              onSendChatMessage={(auctionId, chatType, message) =>
                accountCtx.sendAuctionChat(
                  resolveAuctionAccountId(auctionId),
                  auctionId,
                  chatType,
                  message
                )
              }
              onNotify={showToast}
              onSwitchToPreview={() => setDatasetMode('preview')}
              showOriginAccount
              unifiedSurface
            />
          );
        }
        return (
          <MinimalAuctionWorkspace
            mobileDark={mobileDark}
            onToggleMobileDark={() => setMobileDark((d) => !d)}
            onOpenAuction={(auc) => {
              setSelectedAuction(auc);
              handleNavigate('auction-detail', 'auction');
            }}
            onAcceptTerms={(auctionId) => {
              const auc = v3Auctions.find((a) => a.id === auctionId);
              const accId = auc?.originAccountId || accounts[0]?.id || '';
              accountCtx.acceptAuctionTerms(accId, auctionId);
            }}
          />
        );
      }

      if (activeScreen === 'notifications') {
        return <UnifiedProcurementInbox onSelectItem={handleV5OpenInboxItem} />;
      }
    }

    if (experienceVersion === 'v5') {
      if (activeScreen === 'v5-home') {
        return (
          <ControlCenterHome
            mobileDark={mobileDark}
            onToggleMobileDark={() => setMobileDark((d) => !d)}
            onNavigate={(scr, mod, opts) => {
              if (scr === 'v5-otg') {
                setV5OtgStatusTab(opts?.v5OtgStatusTab ?? 'needs_action');
                setV5OtgWorkflow(opts?.v5OtgWorkflow);
              }
              handleNavigate(scr, mod);
            }}
            onOpenInbox={() => handleNavigate('notifications', 'home')}
            onOpenProfile={() => handleNavigate('account-profile', 'home')}
            onOpenTask={handleV5OpenTask}
            onOpenSearchResult={handleV5OpenSearchResult}
            onSelectJourneyStage={handleV5SelectJourneyStage}
            onOpenActivity={handleV5OpenActivity}
          />
        );
      }

      if (activeScreen === 'v5-otg') {
        return (
          <OtgStatusControlCenter
            mobileDark={mobileDark}
            onToggleMobileDark={() => setMobileDark((d) => !d)}
            initialStatusTab={v5OtgStatusTab}
            initialWorkflow={v5OtgWorkflow}
            onOpenPoDetail={(po) => {
              setSelectedPo(po);
              handleNavigate('otg-po-detail', 'otg');
            }}
          />
        );
      }

      if (activeScreen === 'notifications') {
        return <UnifiedProcurementInbox onSelectItem={handleV5OpenInboxItem} />;
      }

      if (activeScreen === 'transaction-register' || activeScreen === 'transaction-detail') {
        const availability = accountCtx.getModuleAvailability(
          'eSourcing',
          v3RegisterFilter,
          v3Transactions.length
        );
        const unavailableState =
          availability.state === 'not_enabled' ||
          availability.state === 'no_permission' ||
          availability.state === 'account_inactive'
            ? { title: availability.title, message: availability.message }
            : null;
        return (
          <TransactionRegisterMobile
            key={`v5-tr-${v3RegisterFilter}`}
            platform={platform}
            datasetMode={datasetMode}
            records={v3Transactions}
            selectedRecord={resolvedSelectedTxV3}
            onSelectRecord={(rec) => {
              setSelectedTransaction(rec);
              setActiveScreen(rec ? 'transaction-detail' : 'transaction-register');
            }}
            onNotify={showToast}
            onSwitchToPreview={() => setDatasetMode('preview')}
            onSyncLive={() => accountCtx.refreshAllBundles()}
            isSyncingLive={accountCtx.isRefreshing}
            topToolbarSlot={
              <AccountFilter
                value={v3RegisterFilter}
                onChange={(f) => {
                  setSelectedTransaction(null);
                  accountCtx.setModuleFilter('register', f);
                }}
                moduleScope="eSourcing"
                compact
                fullWidth
              />
            }
            showOriginAccount
            unifiedSurface
            unavailableState={unavailableState}
            onSubmitQuotationAction={(rec, quoteRef) => {
              const targetAccId =
                rec.originAccountId ??
                (v3RegisterFilter !== 'all' ? v3RegisterFilter : accounts[0]?.id ?? '');
              if (targetAccId) accountCtx.submitQuotation(targetAccId, rec.id, quoteRef);
            }}
            onSubmitRegretAction={(rec, justification) => {
              const targetAccId =
                rec.originAccountId ??
                (v3RegisterFilter !== 'all' ? v3RegisterFilter : accounts[0]?.id ?? '');
              if (targetAccId) accountCtx.submitRegret(targetAccId, rec.id, justification);
            }}
          />
        );
      }

      if (activeScreen === 'auction-list' || activeScreen === 'auction-detail') {
        const availability = accountCtx.getModuleAvailability(
          'auctions',
          v3AuctionsFilter,
          v3Auctions.length
        );
        const unavailableState =
          availability.state === 'not_enabled' ||
          availability.state === 'no_permission' ||
          availability.state === 'account_inactive'
            ? { title: availability.title, message: availability.message }
            : null;
        const resolveAuctionAccountId = (auctionId: string) => {
          const auc = v3Auctions.find((a) => a.id === auctionId);
          return auc?.originAccountId ?? (v3AuctionsFilter !== 'all' ? v3AuctionsFilter : '');
        };
        return (
          <AuctionMobile
            key={`v5-auc-${v3AuctionsFilter}`}
            platform={platform}
            datasetMode={datasetMode}
            auctions={v3Auctions}
            selectedAuction={resolvedSelectedAuctionV3}
            isSyncingAuctions={accountCtx.isRefreshing}
            onSyncAuctions={() => void accountCtx.refreshAllBundles()}
            onSelectAuction={(auc) => {
              setSelectedAuction(auc);
              setActiveScreen(auc ? 'auction-detail' : 'auction-list');
            }}
            onAcceptTerms={(auctionId) =>
              accountCtx.acceptAuctionTerms(resolveAuctionAccountId(auctionId), auctionId)
            }
            onToggleMute={(auctionId, mute) =>
              accountCtx.toggleAuctionMute(resolveAuctionAccountId(auctionId), auctionId, mute)
            }
            onSubmitBid={(auctionId, payload) =>
              accountCtx.submitAuctionBid(resolveAuctionAccountId(auctionId), auctionId, payload)
            }
            onSendChatMessage={(auctionId, chatType, message) =>
              accountCtx.sendAuctionChat(
                resolveAuctionAccountId(auctionId),
                auctionId,
                chatType,
                message
              )
            }
            onNotify={showToast}
            onSwitchToPreview={() => setDatasetMode('preview')}
            topHeaderSlot={
              <AccountFilter
                value={v3AuctionsFilter}
                onChange={(f) => {
                  setSelectedAuction(null);
                  accountCtx.setModuleFilter('auctions', f);
                }}
                moduleScope="auctions"
                compact
                fullWidth
              />
            }
            showOriginAccount
            enableUpcomingTab
            unifiedSurface
            unavailableState={unavailableState}
          />
        );
      }

      return (
        <OrderToGrnMobile
          key={`v5-otg-${v3OtgFilter}`}
          activeScreen={activeScreen}
          datasetMode={datasetMode}
          moduleFlags={v3OtgData.moduleFlags}
          subPermissions={v3OtgSubPermissions}
          metrics={v3OtgData.metrics}
          purchaseOrders={v3OtgData.purchaseOrders}
          pendingAsnItems={v3OtgData.pendingAsnItems}
          selectedPo={resolvedSelectedPoV3}
          deliverySchedules={v3OtgData.deliverySchedules}
          asns={v3OtgData.asns}
          inspections={v3OtgData.inspections}
          messages={v3OtgData.messages}
          isSyncingOtg={accountCtx.isRefreshing}
          onSyncOtg={() => void accountCtx.refreshAllBundles()}
          onNavigate={(scr) => {
            if (scr === 'otg-purchase-orders' || scr === 'otg-dashboard') {
              setSelectedPo(null);
              setV5OtgStatusTab('needs_action');
              setV5OtgWorkflow(scr === 'otg-purchase-orders' ? 'po' : undefined);
              handleNavigate('v5-otg', 'otg');
              return;
            }
            handleNavigate(scr, 'otg');
          }}
          onSelectPo={(po) => setSelectedPo(po)}
          onAcknowledgePo={(poId, status, body, sale) =>
            accountCtx.acknowledgePo(resolveOtgAccountIdV3(poId), poId, status, body, sale)
          }
          onCreateAsn={(input) =>
            accountCtx.createAsn(resolveOtgAccountIdV3(input.poId, input.poNumber), input)
          }
          onDeleteAsnInvoice={(asnId) => {
            const match = v3OtgData.asns.find((a) => a.id === asnId);
            return accountCtx.removeAsnInvoice(
              match?.originAccountId ?? resolveOtgAccountIdV3(undefined, match?.poNumber),
              asnId
            );
          }}
          onRaiseInspection={(input) =>
            accountCtx.raiseInspection(resolveOtgAccountIdV3(undefined, input.poNumber), input)
          }
          onSendMessage={(input) =>
            accountCtx.sendMessage(resolveOtgAccountIdV3(input.poId, input.poNumber), input)
          }
          onFetchPoInspectionDetails={(po) =>
            accountCtx.fetchPoInspectionDetailsForAccount(
              po.originAccountId ?? resolveOtgAccountIdV3(po.id, po.poNumber),
              po
            )
          }
          onNotify={showToast}
          topHeaderSlot={
            <AccountFilter
              value={v3OtgFilter}
              onChange={(f) => {
                setSelectedPo(null);
                accountCtx.setModuleFilter('otg', f);
              }}
              moduleScope="orderToGrn"
              compact
              fullWidth
            />
          }
          showOriginAccount
          unavailableState={null}
        />
      );
    }

    if (experienceVersion === 'v4') {
      if (activeScreen === 'v4-home') {
        return (
          <MyWorkDashboard
            onNavigate={(scr, mod, opts) => {
              if (scr === 'v4-otg' && opts?.otgTab) {
                setV4OtgTab(opts.otgTab);
                setV4OtgGroup(opts.otgGroup);
              }
              handleNavigate(scr, mod);
            }}
            onOpenNotifications={() => handleNavigate('notifications', 'home')}
            onOpenProfile={() => handleNavigate('account-profile', 'home')}
            onOpenWorkItem={handleV4OpenWorkItem}
            onOpenSearchResult={handleV4OpenSearchResult}
            onQuickActionCandidate={handleV4QuickActionCandidate}
            onNoQuickActionCandidate={handleV4NoQuickActionCandidate}
          />
        );
      }

      if (activeScreen === 'v4-otg') {
        return (
          <OTGWorkspace
            activeTab={v4OtgTab}
            onChangeTab={(tab) => {
              setV4OtgGroup(undefined);
              setV4OtgTab(tab);
            }}
            initialGroupFilter={v4OtgGroup}
            onOpenPoDetail={(po) => {
              setSelectedPo(po);
              handleNavigate('otg-po-detail', 'otg');
            }}
          />
        );
      }

      if (activeScreen === 'notifications') {
        return <SmartNotification onSelectNotification={handleV4OpenNotification} />;
      }

      if (activeScreen === 'transaction-register' || activeScreen === 'transaction-detail') {
        const availability = accountCtx.getModuleAvailability(
          'eSourcing',
          v3RegisterFilter,
          v3Transactions.length
        );
        const unavailableState =
          availability.state === 'not_enabled' ||
          availability.state === 'no_permission' ||
          availability.state === 'account_inactive'
            ? { title: availability.title, message: availability.message }
            : null;
        return (
          <TransactionRegisterMobile
            key={`v4-tr-${v3RegisterFilter}`}
            platform={platform}
            datasetMode={datasetMode}
            records={v3Transactions}
            selectedRecord={resolvedSelectedTxV3}
            onSelectRecord={(rec) => {
              setSelectedTransaction(rec);
              setActiveScreen(rec ? 'transaction-detail' : 'transaction-register');
            }}
            onNotify={showToast}
            onSwitchToPreview={() => setDatasetMode('preview')}
            onSyncLive={() => accountCtx.refreshAllBundles()}
            isSyncingLive={accountCtx.isRefreshing}
            topToolbarSlot={
              <AccountFilter
                value={v3RegisterFilter}
                onChange={(f) => {
                  setSelectedTransaction(null);
                  accountCtx.setModuleFilter('register', f);
                }}
                moduleScope="eSourcing"
                compact
                fullWidth
              />
            }
            showOriginAccount
            unifiedSurface
            unavailableState={unavailableState}
            onSubmitQuotationAction={(rec, quoteRef) => {
              const targetAccId =
                rec.originAccountId ??
                (v3RegisterFilter !== 'all' ? v3RegisterFilter : accounts[0]?.id ?? '');
              if (targetAccId) accountCtx.submitQuotation(targetAccId, rec.id, quoteRef);
            }}
            onSubmitRegretAction={(rec, justification) => {
              const targetAccId =
                rec.originAccountId ??
                (v3RegisterFilter !== 'all' ? v3RegisterFilter : accounts[0]?.id ?? '');
              if (targetAccId) accountCtx.submitRegret(targetAccId, rec.id, justification);
            }}
          />
        );
      }

      if (activeScreen === 'auction-list' || activeScreen === 'auction-detail') {
        const availability = accountCtx.getModuleAvailability(
          'auctions',
          v3AuctionsFilter,
          v3Auctions.length
        );
        const unavailableState =
          availability.state === 'not_enabled' ||
          availability.state === 'no_permission' ||
          availability.state === 'account_inactive'
            ? { title: availability.title, message: availability.message }
            : null;
        const resolveAuctionAccountId = (auctionId: string) => {
          const auc = v3Auctions.find((a) => a.id === auctionId);
          return auc?.originAccountId ?? (v3AuctionsFilter !== 'all' ? v3AuctionsFilter : '');
        };
        return (
          <AuctionMobile
            key={`v4-auc-${v3AuctionsFilter}`}
            platform={platform}
            datasetMode={datasetMode}
            auctions={v3Auctions}
            selectedAuction={resolvedSelectedAuctionV3}
            isSyncingAuctions={accountCtx.isRefreshing}
            onSyncAuctions={() => void accountCtx.refreshAllBundles()}
            onSelectAuction={(auc) => {
              setSelectedAuction(auc);
              setActiveScreen(auc ? 'auction-detail' : 'auction-list');
            }}
            onAcceptTerms={(auctionId) =>
              accountCtx.acceptAuctionTerms(resolveAuctionAccountId(auctionId), auctionId)
            }
            onToggleMute={(auctionId, mute) =>
              accountCtx.toggleAuctionMute(resolveAuctionAccountId(auctionId), auctionId, mute)
            }
            onSubmitBid={(auctionId, payload) =>
              accountCtx.submitAuctionBid(resolveAuctionAccountId(auctionId), auctionId, payload)
            }
            onSendChatMessage={(auctionId, chatType, message) =>
              accountCtx.sendAuctionChat(
                resolveAuctionAccountId(auctionId),
                auctionId,
                chatType,
                message
              )
            }
            onNotify={showToast}
            onSwitchToPreview={() => setDatasetMode('preview')}
            topHeaderSlot={
              <AccountFilter
                value={v3AuctionsFilter}
                onChange={(f) => {
                  setSelectedAuction(null);
                  accountCtx.setModuleFilter('auctions', f);
                }}
                moduleScope="auctions"
                compact
                fullWidth
              />
            }
            showOriginAccount
            enableUpcomingTab
            unifiedSurface
            unavailableState={unavailableState}
          />
        );
      }

      // PO detail & fallback OTG screens reuse OrderToGrnMobile bound to originAccountId
      return (
        <OrderToGrnMobile
          key={`v4-otg-${v3OtgFilter}`}
          activeScreen={activeScreen}
          datasetMode={datasetMode}
          moduleFlags={v3OtgData.moduleFlags}
          subPermissions={v3OtgSubPermissions}
          metrics={v3OtgData.metrics}
          purchaseOrders={v3OtgData.purchaseOrders}
          pendingAsnItems={v3OtgData.pendingAsnItems}
          selectedPo={resolvedSelectedPoV3}
          deliverySchedules={v3OtgData.deliverySchedules}
          asns={v3OtgData.asns}
          inspections={v3OtgData.inspections}
          messages={v3OtgData.messages}
          isSyncingOtg={accountCtx.isRefreshing}
          onSyncOtg={() => void accountCtx.refreshAllBundles()}
          onNavigate={(scr) => {
            if (scr === 'otg-purchase-orders' || scr === 'otg-dashboard') {
              setSelectedPo(null);
              setV4OtgTab(scr === 'otg-purchase-orders' ? 'po' : 'overview');
              handleNavigate('v4-otg', 'otg');
              return;
            }
            handleNavigate(scr, 'otg');
          }}
          onSelectPo={(po) => setSelectedPo(po)}
          onAcknowledgePo={(poId, status, body, sale) =>
            accountCtx.acknowledgePo(resolveOtgAccountIdV3(poId), poId, status, body, sale)
          }
          onCreateAsn={(input) =>
            accountCtx.createAsn(resolveOtgAccountIdV3(input.poId, input.poNumber), input)
          }
          onDeleteAsnInvoice={(asnId) => {
            const match = v3OtgData.asns.find((a) => a.id === asnId);
            return accountCtx.removeAsnInvoice(
              match?.originAccountId ?? resolveOtgAccountIdV3(undefined, match?.poNumber),
              asnId
            );
          }}
          onRaiseInspection={(input) =>
            accountCtx.raiseInspection(resolveOtgAccountIdV3(undefined, input.poNumber), input)
          }
          onSendMessage={(input) =>
            accountCtx.sendMessage(resolveOtgAccountIdV3(input.poId, input.poNumber), input)
          }
          onFetchPoInspectionDetails={(po) =>
            accountCtx.fetchPoInspectionDetailsForAccount(
              po.originAccountId ?? resolveOtgAccountIdV3(po.id, po.poNumber),
              po
            )
          }
          onNotify={showToast}
          topHeaderSlot={
            <AccountFilter
              value={v3OtgFilter}
              onChange={(f) => {
                setSelectedPo(null);
                accountCtx.setModuleFilter('otg', f);
              }}
              moduleScope="orderToGrn"
              compact
              fullWidth
            />
          }
          showOriginAccount
          unavailableState={null}
        />
      );
    }

    if (experienceVersion === 'v3') {
      if (activeScreen === 'v3-home') {
        return (
          <GlobalDashboardV3
            onNavigate={(scr, mod) => handleNavigate(scr, mod)}
            onOpenNotifications={() => handleNavigate('notifications', 'home')}
            onOpenProfile={() => handleNavigate('account-profile', 'home')}
            onDeepLinkAction={(item) =>
              handleV3DeepLink(item.targetScreen, item.targetModule, item.accountId, item.recordId)
            }
          />
        );
      }

      if (activeScreen === 'notifications') {
        return (
          <CrossAccountNotificationsV3
            onSelectNotification={handleV3OpenNotification}
          />
        );
      }

      if (activeScreen === 'transaction-register' || activeScreen === 'transaction-detail') {
        const availability = accountCtx.getModuleAvailability(
          'eSourcing',
          v3RegisterFilter,
          v3Transactions.length
        );
        const unavailableState =
          availability.state === 'not_enabled' ||
          availability.state === 'no_permission' ||
          availability.state === 'account_inactive'
            ? { title: availability.title, message: availability.message }
            : null;
        return (
          <TransactionRegisterMobile
            key={`v3-tr-${v3RegisterFilter}`}
            platform={platform}
            datasetMode={datasetMode}
            records={v3Transactions}
            selectedRecord={resolvedSelectedTxV3}
            onSelectRecord={(rec) => {
              setSelectedTransaction(rec);
              setActiveScreen(rec ? 'transaction-detail' : 'transaction-register');
            }}
            onNotify={showToast}
            onSwitchToPreview={() => setDatasetMode('preview')}
            onSyncLive={() => accountCtx.refreshAllBundles()}
            isSyncingLive={accountCtx.isRefreshing}
            topToolbarSlot={
              <AccountFilter
                value={v3RegisterFilter}
                onChange={(f) => {
                  setSelectedTransaction(null);
                  accountCtx.setModuleFilter('register', f);
                }}
                moduleScope="eSourcing"
                compact
                fullWidth
              />
            }
            showOriginAccount
            unavailableState={unavailableState}
            onSubmitQuotationAction={(rec, quoteRef) => {
              const targetAccId = rec.originAccountId ?? (v3RegisterFilter !== 'all' ? v3RegisterFilter : accounts[0]?.id ?? '');
              if (targetAccId) accountCtx.submitQuotation(targetAccId, rec.id, quoteRef);
            }}
            onSubmitRegretAction={(rec, justification) => {
              const targetAccId = rec.originAccountId ?? (v3RegisterFilter !== 'all' ? v3RegisterFilter : accounts[0]?.id ?? '');
              if (targetAccId) accountCtx.submitRegret(targetAccId, rec.id, justification);
            }}
          />
        );
      }

      if (activeScreen === 'auction-list' || activeScreen === 'auction-detail') {
        const availability = accountCtx.getModuleAvailability(
          'auctions',
          v3AuctionsFilter,
          v3Auctions.length
        );
        const unavailableState =
          availability.state === 'not_enabled' ||
          availability.state === 'no_permission' ||
          availability.state === 'account_inactive'
            ? { title: availability.title, message: availability.message }
            : null;
        const resolveAuctionAccountId = (auctionId: string) => {
          const auc = v3Auctions.find((a) => a.id === auctionId);
          return auc?.originAccountId ?? (v3AuctionsFilter !== 'all' ? v3AuctionsFilter : '');
        };
        return (
          <AuctionMobile
            key={`v3-auc-${v3AuctionsFilter}`}
            platform={platform}
            datasetMode={datasetMode}
            auctions={v3Auctions}
            selectedAuction={resolvedSelectedAuctionV3}
            isSyncingAuctions={accountCtx.isRefreshing}
            onSyncAuctions={() => void accountCtx.refreshAllBundles()}
            onSelectAuction={(auc) => {
              setSelectedAuction(auc);
              setActiveScreen(auc ? 'auction-detail' : 'auction-list');
            }}
            onAcceptTerms={(auctionId) =>
              accountCtx.acceptAuctionTerms(resolveAuctionAccountId(auctionId), auctionId)
            }
            onToggleMute={(auctionId, mute) =>
              accountCtx.toggleAuctionMute(resolveAuctionAccountId(auctionId), auctionId, mute)
            }
            onSubmitBid={(auctionId, payload) =>
              accountCtx.submitAuctionBid(resolveAuctionAccountId(auctionId), auctionId, payload)
            }
            onSendChatMessage={(auctionId, chatType, message) =>
              accountCtx.sendAuctionChat(
                resolveAuctionAccountId(auctionId),
                auctionId,
                chatType,
                message
              )
            }
            onNotify={showToast}
            onSwitchToPreview={() => setDatasetMode('preview')}
            topHeaderSlot={
              <AccountFilter
                value={v3AuctionsFilter}
                onChange={(f) => {
                  setSelectedAuction(null);
                  accountCtx.setModuleFilter('auctions', f);
                }}
                moduleScope="auctions"
                compact
                fullWidth
              />
            }
            showOriginAccount
            enableUpcomingTab
            unavailableState={unavailableState}
          />
        );
      }

      const otgAvailability = accountCtx.getModuleAvailability(
        'orderToGrn',
        v3OtgFilter,
        v3OtgData.purchaseOrders.length +
          v3OtgData.deliverySchedules.length +
          v3OtgData.asns.length
      );
      const otgUnavailableState =
        otgAvailability.state === 'not_enabled' ||
        otgAvailability.state === 'no_permission' ||
        otgAvailability.state === 'account_inactive'
          ? { title: otgAvailability.title, message: otgAvailability.message }
          : null;

      return (
        <OrderToGrnMobile
          key={`v3-otg-${v3OtgFilter}`}
          activeScreen={activeScreen}
          datasetMode={datasetMode}
          moduleFlags={v3OtgData.moduleFlags}
          subPermissions={v3OtgSubPermissions}
          metrics={v3OtgData.metrics}
          purchaseOrders={v3OtgData.purchaseOrders}
          pendingAsnItems={v3OtgData.pendingAsnItems}
          selectedPo={resolvedSelectedPoV3}
          deliverySchedules={v3OtgData.deliverySchedules}
          asns={v3OtgData.asns}
          inspections={v3OtgData.inspections}
          messages={v3OtgData.messages}
          isSyncingOtg={accountCtx.isRefreshing}
          onSyncOtg={() => void accountCtx.refreshAllBundles()}
          onNavigate={(scr) => handleNavigate(scr, 'otg')}
          onSelectPo={(po) => setSelectedPo(po)}
          onAcknowledgePo={(poId, status, body, sale) =>
            accountCtx.acknowledgePo(resolveOtgAccountIdV3(poId), poId, status, body, sale)
          }
          onCreateAsn={(input) =>
            accountCtx.createAsn(resolveOtgAccountIdV3(input.poId, input.poNumber), input)
          }
          onDeleteAsnInvoice={(asnId) => {
            const match = v3OtgData.asns.find((a) => a.id === asnId);
            return accountCtx.removeAsnInvoice(
              match?.originAccountId ?? resolveOtgAccountIdV3(undefined, match?.poNumber),
              asnId
            );
          }}
          onRaiseInspection={(input) =>
            accountCtx.raiseInspection(resolveOtgAccountIdV3(undefined, input.poNumber), input)
          }
          onSendMessage={(input) =>
            accountCtx.sendMessage(resolveOtgAccountIdV3(input.poId, input.poNumber), input)
          }
          onFetchPoInspectionDetails={(po) =>
            accountCtx.fetchPoInspectionDetailsForAccount(
              po.originAccountId ?? resolveOtgAccountIdV3(po.id, po.poNumber),
              po
            )
          }
          onNotify={showToast}
          topHeaderSlot={
            <AccountFilter
              value={v3OtgFilter}
              onChange={(f) => {
                setSelectedPo(null);
                accountCtx.setModuleFilter('otg', f);
              }}
              moduleScope="orderToGrn"
              compact
              fullWidth
            />
          }
          showOriginAccount
          unavailableState={otgUnavailableState}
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
              ? 'bg-[#1F3965] dark:bg-blue-600 text-white'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          Version 1
        </button>
        <button
          type="button"
          onClick={() => handleToggleExperienceVersion('v3')}
          className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
            experienceVersion === 'v3'
              ? 'bg-[#1F3965] dark:bg-blue-600 text-white'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Version 3</span>
        </button>
        <button
          type="button"
          onClick={() => handleToggleExperienceVersion('v4')}
          className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
            experienceVersion === 'v4'
              ? 'bg-[#1F3965] dark:bg-blue-600 text-white'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Zap className="w-3.5 h-3.5" />
          <span>Version 4</span>
        </button>
        <button
          type="button"
          onClick={() => handleToggleExperienceVersion('v5')}
          className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
            experienceVersion === 'v5'
              ? 'bg-[#1F3965] dark:bg-blue-600 text-white'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Compass className="w-3.5 h-3.5" />
          <span>Version 5</span>
        </button>
        <button
          type="button"
          onClick={() => handleToggleExperienceVersion('v6')}
          className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
            experienceVersion === 'v6'
              ? 'bg-[#1F3965] dark:bg-blue-600 text-white'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <LayoutGrid className="w-3.5 h-3.5" />
          <span>Version 6</span>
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
        unreadNotifications={
          experienceVersion === 'v3' || experienceVersion === 'v4' || experienceVersion === 'v5' || experienceVersion === 'v6'
            ? accountCtx.globalUnreadNotifications
            : unreadNotifications
        }
        messages={
          experienceVersion === 'v3' || experienceVersion === 'v4' || experienceVersion === 'v5' || experienceVersion === 'v6'
            ? v3OtgData.messages
            : messages
        }
        otgMetrics={
          experienceVersion === 'v3' || experienceVersion === 'v4' || experienceVersion === 'v5' || experienceVersion === 'v6'
            ? v3OtgData.metrics
            : otgMetrics
        }
        otgModuleFlags={
          experienceVersion === 'v3' || experienceVersion === 'v4' || experienceVersion === 'v5' || experienceVersion === 'v6'
            ? v3OtgData.moduleFlags
            : otgModuleFlags
        }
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
        v3ModuleAccess={v3ModuleAccess}
      >
        {renderMobileBody()}
      </MobileShell>
    </div>
  );
};

export default function App() {
  const [mobileDark, setMobileDark] = useState(false);
  const [accounts, setAccounts] = useState<VendorAccount[]>([]);
  const [userProfile, setUserProfile] = useState<VendorUserProfile>(INITIAL_USER_PROFILE);
  const [isLoadingWorkspaces, setIsLoadingWorkspaces] = useState<boolean>(true);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [apiHost] = useState<VendxApiHost>(getDefaultVendxApiHost);
  const [auctionHost] = useState<AuctionHost>(getDefaultAuctionHost);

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
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to fetch associated vendor workspaces.';
      setWorkspaceError(message);
    } finally {
      setIsLoadingWorkspaces(false);
    }
  }, [apiHost]);

  useEffect(() => {
    void loadWorkspaces();
  }, [loadWorkspaces]);

  return (
    <AccountProvider
      accounts={accounts}
      userProfile={userProfile}
      apiHost={apiHost}
      auctionHost={auctionHost}
      onNotify={showToast}
    >
      <AppInner
        mobileDark={mobileDark}
        setMobileDark={setMobileDark}
        accounts={accounts}
        userProfile={userProfile}
        isLoadingWorkspaces={isLoadingWorkspaces}
        workspaceError={workspaceError}
        loadWorkspaces={loadWorkspaces}
        toastMessage={toastMessage}
        showToast={showToast}
        apiHost={apiHost}
        auctionHost={auctionHost}
      />
    </AccountProvider>
  );
}
