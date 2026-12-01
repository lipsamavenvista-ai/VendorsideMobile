import React, { useEffect, useMemo, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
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
import {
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
  StudioTab,
  TransactionRecord,
  VendorMessage,
} from './types/vendx';
import { MobileShell } from './components/mobile/MobileShell';
import { TransactionRegisterMobile } from './components/mobile/TransactionRegisterMobile';
import { OrderToGrnMobile } from './components/mobile/OrderToGrnMobile';
import { AuctionMobile } from './components/mobile/AuctionMobile';
import { DesignSystemView } from './components/workbench/DesignSystemView';
import { ArchitectureView } from './components/workbench/ArchitectureView';
import { ReactNativeView } from './components/workbench/ReactNativeView';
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

export default function App() {
  const [studioTab, setStudioTab] = useState<StudioTab>('prototype');
  const [studioDark, setStudioDark] = useState(false);
  const [mobileDark, setMobileDark] = useState(false);
  const [platform, setPlatform] = useState<MobilePlatform>('ios');
  const [datasetMode, setDatasetMode] = useState<DatasetMode>('preview');

  const [activeScreen, setActiveScreen] = useState<MobileScreenId>('transaction-register');
  const [previousScreen, setPreviousScreen] = useState<MobileScreenId>('transaction-register');
  const [fallbackModule, setFallbackModule] = useState<PrimaryModule>('esourcing');

  const activeModule = useMemo<PrimaryModule>(() => {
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

  const [auctions, setAuctions] = useState<AuctionRecord[]>(PREVIEW_AUCTIONS);
  const [auctionHost, setAuctionHost] = useState<AuctionHost>(getDefaultAuctionHost);
  const [isSyncingAuctions, setIsSyncingAuctions] = useState(false);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [apiHost, setApiHost] = useState<VendxApiHost>(getDefaultVendxApiHost);
  const [liveTransactions, setLiveTransactions] = useState<TransactionRecord[] | null>(null);
  const [isSyncingTr, setIsSyncingTr] = useState(false);

  const syncLiveTransactions = async (silent = false) => {
    const session = getStoredVendorSessionId();
    if (!session) {
      if (!silent) {
        showToast('No vendorListSession in localStorage — showing captured TR rows');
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
    const session = getOtgSessionId();
    if (!session) {
      if (!silent) {
        showToast('No vendx_session_id active — showing captured Godrej OTG data');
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
    const entry = resolveAuctionEntryParams();
    if (!entry.id && !entry.v) {
      if (!silent) {
        showToast('No auction session or invite token (?v=) active — showing captured Auctions');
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

  useEffect(() => {
    if (getStoredVendorSessionId()) {
      void syncLiveTransactions(true);
    }
  }, [apiHost]);

  useEffect(() => {
    if (getOtgSessionId()) {
      void syncLiveOtg(true);
    }
  }, [otgTenantHost]);

  useEffect(() => {
    const entry = resolveAuctionEntryParams();
    if (entry.id || entry.v) {
      void syncLiveAuctions(true);
    }
  }, [auctionHost]);

  useEffect(() => {
    const root = document.documentElement;
    if (studioDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [studioDark]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
  };

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 2400);
    return () => clearTimeout(t);
  }, [toastMessage]);

  const handleNavigate = (screen: MobileScreenId, mod?: PrimaryModule) => {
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
      sender: 'Vendor Representative (R)',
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
        agency: 'Godrej QA Desk',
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

  const rootScreens: MobileScreenId[] = ['transaction-register', 'otg-dashboard', 'auction-list'];
  const canGoBack = !rootScreens.includes(activeScreen);

  const handleBack = () => {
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

  const currentScreenMeta =
    MOBILE_SCREEN_INVENTORY.find((s) => s.id === activeScreen) ?? MOBILE_SCREEN_INVENTORY[0];

  const getScreenTitle = () => {
    switch (activeScreen) {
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
        return 'Godrej · Account';
    }
  };

  const renderMobileBody = () => {
    if (activeScreen === 'transaction-register' || activeScreen === 'transaction-detail') {
      return (
        <TransactionRegisterMobile
          platform={platform}
          datasetMode={datasetMode}
          records={liveTransactions ?? PREVIEW_TRANSACTIONS}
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
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      {/* Clean 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setStudioTab('prototype')}
            className="text-lg font-display font-extrabold tracking-tight whitespace-nowrap shrink-0"
          >
            Vend-X Mobile
          </button>

          {/* Zone 2: 4 Single-line Navigation Links */}
          <nav
            aria-label="Workspace sections"
            className="flex items-center gap-6 overflow-x-auto no-scrollbar"
          >
            {(
              [
                { id: 'prototype', label: 'Prototype' },
                { id: 'design-system', label: 'Design System' },
                { id: 'architecture', label: 'UX Architecture' },
                { id: 'react-native', label: 'React Native' },
              ] as const
            ).map((tab) => {
              const active = studioTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStudioTab(tab.id)}
                  className={`py-2 text-sm font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                    active
                      ? 'border-blue-700 dark:border-blue-400 text-slate-900 dark:text-slate-100 font-semibold'
                      : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <button
            type="button"
            onClick={() => {
              const next = !studioDark;
              setStudioDark(next);
              setMobileDark(next);
            }}
            className="min-h-[40px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold flex items-center gap-2 whitespace-nowrap shrink-0 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
          >
            {studioDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            {studioDark ? 'Light Mode' : 'Dark Mode'}
          </button>
        </div>
      </header>

      {/* Main Content */}
      {studioTab === 'prototype' && (
        <div className="flex-1 w-full mx-auto px-4 py-6 flex justify-center items-center">
          <MobileShell
            platform={platform}
            mobileDark={mobileDark}
            onToggleMobileDark={() => setMobileDark((d) => !d)}
            activeScreen={activeScreen}
            activeModule={activeModule}
            onNavigate={handleNavigate}
            onBack={handleBack}
            canGoBack={canGoBack}
            screenTitle={getScreenTitle()}
            unreadNotifications={3}
            messages={messages}
            otgModuleFlags={otgModuleFlags}
            onLogoutOtg={handleLogoutOtg}
            toastMessage={toastMessage}
          >
            {renderMobileBody()}
          </MobileShell>
        </div>
      )}

      {studioTab === 'design-system' && <DesignSystemView />}
      {studioTab === 'architecture' && <ArchitectureView />}
      {studioTab === 'react-native' && <ReactNativeView />}
    </div>
  );
}
