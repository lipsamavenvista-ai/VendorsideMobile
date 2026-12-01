import {
  AuctionBidHistoryEntry,
  AuctionCategoryCode,
  AuctionChatMessage,
  AuctionLineItem,
  AuctionPracticeCode,
  AuctionProductTypeCode,
  AuctionRecord,
  AuctionSequenceItem,
  AuctionSpecificationFile,
  AuctionStageCode,
  AuctionTypeCode,
} from '../types/vendx';
import { getStoredVendorSessionId } from './vendxTransactionApi';

export type AuctionHost =
  | 'https://vendor-testing187.vend-x.com/auction'
  | 'https://demo.vendx.com/auction';

export const AUCTION_STAGE_LABELS: Record<AuctionStageCode, string> = {
  10: 'Partial',
  20: 'Waiting for QB Start',
  30: 'QB Ongoing',
  40: 'Waiting For Auction Start',
  50: 'Auction Started',
  60: 'Auction Ended',
  70: 'Auction Terminated',
};

export const AUCTION_TYPE_LABELS: Record<AuctionTypeCode, string> = {
  10: 'Forward',
  20: 'Reverse',
};

export const AUCTION_CATEGORY_LABELS: Record<AuctionCategoryCode, string> = {
  10: 'Pure English',
  20: 'English',
  30: 'Dutch',
  40: 'Knock Out',
};

export const AUCTION_PRODUCT_TYPE_LABELS: Record<AuctionProductTypeCode, string> = {
  10: 'Product',
  20: 'Category',
  30: 'Itemize',
};

export function getDefaultAuctionHost(): AuctionHost {
  const configured = import.meta.env.VITE_AUCTION_HOST;
  if (
    configured === 'https://demo.vendx.com/auction' ||
    configured === 'https://vendor-testing187.vend-x.com/auction'
  ) {
    return configured;
  }
  return 'https://vendor-testing187.vend-x.com/auction';
}

export interface AuctionEntryParams {
  id?: string;
  v?: string; // vendor_email_login
  vm?: string;
  rfqId?: number;
}

export function resolveAuctionEntryParams(): AuctionEntryParams {
  if (typeof window === 'undefined') return {};
  try {
    const sp = new URLSearchParams(window.location.search);
    const rfqRaw = sp.get('rfq_id');
    return {
      id: sp.get('id') ?? getStoredVendorSessionId() ?? undefined,
      v: sp.get('v') ?? undefined,
      vm: sp.get('vm') ?? undefined,
      rfqId: rfqRaw && Number.isFinite(Number(rfqRaw)) ? Number(rfqRaw) : undefined,
    };
  } catch {
    return {};
  }
}

async function postFormJson<T = Record<string, unknown>>(
  host: AuctionHost,
  path: string,
  params: Record<string, string | number | boolean | undefined | null> = {}
): Promise<T> {
  const form = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null) {
      form.set(k, String(v));
    }
  }
  const entry = resolveAuctionEntryParams();
  if (entry.v && !form.has('vendor_email_login')) {
    form.set('vendor_email_login', entry.v);
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/x-www-form-urlencoded',
    Accept: 'application/json',
  };
  if (entry.id) {
    headers.Authorization = `Bearer ${entry.id}`;
  }

  const res = await fetch(`${host}${path}`, {
    method: 'POST',
    credentials: 'include',
    headers,
    body: form.toString(),
  });

  const contentType = res.headers.get('content-type') ?? '';
  if (contentType.includes('text/html')) {
    throw new Error('AUCTION_SESSION_EXPIRED');
  }

  if (!res.ok) {
    throw new Error(`Auction ${path} failed (${res.status})`);
  }

  return (await res.json()) as T;
}

// =============================================================================
// 5.1 Utility
// =============================================================================

export interface ServerEpochResponse {
  epoch: number;
  offset: number;
  time_abb: string;
  server_time: string;
}

export const getServerEpoch = (host: AuctionHost, tz?: string) =>
  postFormJson<ServerEpochResponse>(host, '/utility/get_server_epoch', { tz });

export const getAuctionLoginDetail = (host: AuctionHost) =>
  postFormJson<{
    logid: string;
    userid: number;
    vendorname: string;
    chat_account_name: string;
    valid_action: number;
  }>(host, '/utility/get_login_detail');

// =============================================================================
// 5.2 & 5.3 Ongoing & Completed Auctions (jqGrid Cell Map)
// =============================================================================

interface JqGridResponse {
  page: number;
  total: number;
  records: number;
  rows: Array<{ id: string | number; cell: unknown[] }>;
}

function mapStageLabelToCode(label: string, fallback: AuctionStageCode = 50): AuctionStageCode {
  const lower = label.toLowerCase();
  if (lower.includes('partial')) return 10;
  if (lower.includes('waiting') && lower.includes('qb')) return 20;
  if (lower.includes('qb') && lower.includes('ongoing')) return 30;
  if (lower.includes('waiting')) return 40;
  if (lower.includes('started')) return 50;
  if (lower.includes('ended')) return 60;
  if (lower.includes('terminated')) return 70;
  return fallback;
}

function mapCategoryCode(label: string): AuctionCategoryCode {
  const lower = label.toLowerCase();
  if (lower.includes('pure')) return 10;
  if (lower.includes('dutch')) return 30;
  if (lower.includes('knock')) return 40;
  return 20;
}

function mapProductTypeCode(label: string): AuctionProductTypeCode {
  const lower = label.toLowerCase();
  if (lower.includes('itemize')) return 30;
  if (lower.includes('category')) return 20;
  return 10;
}

function mapOngoingRow(row: { id: string | number; cell: unknown[] }): AuctionRecord {
  const c = row.cell ?? [];
  const rfqId = Number(c[1] ?? row.id) || 0;
  const stageLabel = String(c[4] ?? 'Auction Started');
  const stageCode = mapStageLabelToCode(stageLabel, 50);
  const categoryLabel = String(c[10] ?? 'English');
  const basisLabel = String(c[11] ?? 'Lot Wise');
  const typeLabel = String(c[12] ?? 'Reverse');
  const practiceRaw = String(c[21] ?? 'Live');
  const practiceCode: AuctionPracticeCode = practiceRaw.toLowerCase().includes('practice') ? 10 : 20;
  const categoryCode = mapCategoryCode(categoryLabel);
  const auctionTypeCode: AuctionTypeCode = typeLabel.toLowerCase().includes('forward') ? 10 : 20;

  return {
    id: `auc-${rfqId}`,
    rfqId,
    auctionNumber: String(c[2] ?? `AUC-${rfqId}`),
    auctionName: String(c[3] ?? 'Auction'),
    status: stageCode === 30 || stageCode === 50 ? 'Live' : stageCode >= 60 ? 'Closed' : 'Scheduled',
    stageCode,
    stageLabel,
    timeRemainingSeconds: stageCode === 30 || stageCode === 50 ? 3600 : stageCode >= 60 ? 0 : 7200,
    categoryProduct: String(c[6] ?? '-'),
    inquiryRfqNumber: String(c[7] ?? '-'),
    rfqQuantity: String(c[8] ?? '-'),
    r2aAuction: String(c[9] ?? 'No').toLowerCase() === 'yes' ? 'Yes' : 'No',
    auctionTypeCode,
    categoryCode,
    productTypeCode: mapProductTypeCode(basisLabel),
    practiceCode,
    auctionCategory:
      categoryCode === 30
        ? 'Dutch Auction'
        : categoryCode === 40
        ? 'Knock Out'
        : auctionTypeCode === 10
        ? 'Forward Auction'
        : 'Reverse Auction',
    basisOfAuction:
      basisLabel.toLowerCase().includes('item')
        ? 'Item Wise'
        : basisLabel.toLowerCase().includes('total')
        ? 'Total Value'
        : 'Lot Wise',
    tcStatus: 10,
    vendorStatus: 10,
    hasQualifyingBid: Number(c[22] ?? 0) > 0,
    currency: 'INR',
    qbStartDate: String(c[13] ?? ''),
    qbEndDate: String(c[14] ?? ''),
    auctionStartDate: String(c[15] ?? ''),
    auctionEndDate: String(c[16] ?? ''),
    dateWindow: '30/11/2025 - 30/11/2026',
  };
}

function mapCompletedRow(row: { id: string | number; cell: unknown[] }): AuctionRecord {
  const c = row.cell ?? [];
  const rfqId = Number(c[0] ?? row.id) || 0;
  const stageLabel = String(c[3] ?? 'Auction Ended');
  const stageCode = mapStageLabelToCode(stageLabel, 60);
  const categoryLabel = String(c[8] ?? 'English');
  const basisLabel = String(c[9] ?? 'Lot Wise');
  const typeLabel = String(c[10] ?? 'Reverse');
  const categoryCode = mapCategoryCode(categoryLabel);
  const auctionTypeCode: AuctionTypeCode = typeLabel.toLowerCase().includes('forward') ? 10 : 20;

  return {
    id: `auc-${rfqId}`,
    rfqId,
    auctionNumber: String(c[1] ?? `AUC-${rfqId}`),
    auctionName: String(c[2] ?? 'Completed Auction'),
    status: 'Closed',
    stageCode,
    stageLabel,
    timeRemainingSeconds: 0,
    categoryProduct: String(c[4] ?? '-'),
    inquiryRfqNumber: String(c[5] ?? '-'),
    rfqQuantity: String(c[6] ?? '-'),
    r2aAuction: String(c[7] ?? 'No').toLowerCase() === 'yes' ? 'Yes' : 'No',
    auctionTypeCode,
    categoryCode,
    productTypeCode: mapProductTypeCode(basisLabel),
    practiceCode: String(c[19] ?? '').toLowerCase().includes('practice') ? 10 : 20,
    auctionCategory:
      categoryCode === 30
        ? 'Dutch Auction'
        : categoryCode === 40
        ? 'Knock Out'
        : auctionTypeCode === 10
        ? 'Forward Auction'
        : 'Reverse Auction',
    basisOfAuction: basisLabel.toLowerCase().includes('item') ? 'Item Wise' : 'Lot Wise',
    tcStatus: 20,
    vendorStatus: 10,
    currency: 'INR',
    dateWindow: '30/11/2025 - 30/11/2026',
  };
}

export async function fetchOngoingAuctions(
  host: AuctionHost,
  params: {
    page?: number;
    rows?: number;
    from_period?: string;
    to_period?: string;
    filters?: Record<string, unknown>;
    r2a_filter_flag?: string;
  } = {}
): Promise<AuctionRecord[]> {
  const res = await postFormJson<JqGridResponse>(host, '/supplier/ongoingra/ongoing_rfq_list', {
    page: params.page ?? 1,
    rows: params.rows ?? 20,
    from_period: params.from_period,
    to_period: params.to_period,
    filters: params.filters ? JSON.stringify(params.filters) : undefined,
    r2a_filter_flag: params.r2a_filter_flag,
  });
  return (res.rows ?? []).map(mapOngoingRow);
}

export async function fetchCompletedAuctions(
  host: AuctionHost,
  params: { page?: number; rows?: number; from_period?: string; to_period?: string } = {}
): Promise<AuctionRecord[]> {
  const res = await postFormJson<JqGridResponse>(host, '/supplier/completedra/completed_rfq_list', {
    page: params.page ?? 1,
    rows: params.rows ?? 20,
    from_period: params.from_period,
    to_period: params.to_period,
  });
  return (res.rows ?? []).map(mapCompletedRow);
}

export const pollAuctionStageDigest = (host: AuctionHost, md5_hexdigest: string) =>
  postFormJson<{ error: number; md5_hexdigest: string }>(
    host,
    '/supplier/ongoingra/update_rfq_stage',
    { md5_hexdigest }
  );

// =============================================================================
// 5.4 Dashboard, Rank, Mute & Vendor Status
// =============================================================================

export const fetchAuctionDates = (host: AuctionHost, rfq_id: number) =>
  postFormJson<{
    auction_qb_start_date: string;
    auction_qb_end_date: string;
    auction_start_date: string;
    auction_end_date: string;
    auction_validity_date: string;
    auction_dutch_bid_accepted: string | null;
    sequence_details: Record<string, unknown>;
    ongoing_sequence_end_time: string;
  }>(host, '/supplier/radeshboard/get_rfq_auction_dates', { rfq_id });

export const fetchUpdatedRfqDetails = (host: AuctionHost, rfq_id: number, vendor_id?: number) =>
  postFormJson<Record<string, unknown>>(host, '/supplier/radeshboard/get_updated_rfq_details', {
    rfq_id,
    vendor_id,
  });

export const fetchSupplierRank = (host: AuctionHost, rfq_id: number, vendor_id: number) =>
  postFormJson<{
    bid_type: string;
    bid_category: string;
    buyer_local_currency: string;
    landed_cost: number;
    landed_value: number;
    vendor_rank: string;
  }>(host, '/supplier/radeshboard/get_supplier_rank', { rfq_id, vendor_id });

export const fetchAuctionLowestBid = (host: AuctionHost, rfq_id: number) =>
  postFormJson<{
    lowest_bid_detail: number | null;
    auction_stage: string;
    auction_type_text: string;
  }>(host, '/supplier/radeshboard/get_auction_lowest_bid_details', { rfq_id });

export const toggleMuteNotifications = (
  host: AuctionHost,
  rfq_id: number,
  mute: boolean
) =>
  postFormJson<Record<string, unknown>>(host, '/supplier/radeshboard/mute_unmute_save_details', {
    rfq_id,
    mute_notification_flag: mute ? 'Y' : 'N',
  });

export const fetchVendorStatus = (host: AuctionHost, rfq_id: number, vendor_id: number) =>
  postFormJson<{ vendor_status: number; message?: string }>(
    host,
    '/supplier/radeshboard/get_vendor_status',
    { rfq_id, vendor_id }
  );

// =============================================================================
// 5.7 Terms & Conditions
// =============================================================================

export const fetchAuctionTerms = (host: AuctionHost, rfq_id: number) =>
  postFormJson<{ tc_text: string; specification_file_details: unknown[] }>(
    host,
    '/supplier/radeshboard/get_account_terms_and_condition',
    { rfq_id }
  );

export const fetchVendorTcStatus = (host: AuctionHost, rfq_id: number, vendor_id: number) =>
  postFormJson<{ tc_status: 10 | 20 }>(
    host,
    '/supplier/radeshboard/get_vendor_terms_and_condition_status',
    { rfq_id, vendor_id }
  );

export const acceptVendorTcStatus = (host: AuctionHost, rfq_id: number, vendor_id: number) =>
  postFormJson<Record<string, unknown>>(host, '/supplier/radeshboard/update_vendor_tc_status', {
    rfq_id,
    vendor_id,
  });

// =============================================================================
// 5.5 Bidding (English, Itemize, Dutch, Knock Out)
// =============================================================================

export const fetchLatestValidBidDetail = (
  host: AuctionHost,
  rfq_id: number,
  rfq_stage: AuctionStageCode,
  vendor_id?: number
) =>
  postFormJson<Record<string, unknown>>(
    host,
    '/supplier/radeshboard/get_latest_valid_bid_amount_detail',
    { rfq_id, rfq_stage, vendor_id }
  );

export const saveAuctionBid = (
  host: AuctionHost,
  payload: Record<string, string | number | undefined>
) =>
  postFormJson<{
    error: number;
    message?: string;
    rfq_id?: number;
    validate_bid_count?: number;
    auction_stage?: AuctionStageCode;
  }>(host, '/supplier/radeshboard/save_bid_details', payload);

export const saveDutchBidAccept = (
  host: AuctionHost,
  rfq_id: number,
  vendor_id: number,
  landed_cost: number,
  auction_stage: AuctionStageCode
) =>
  postFormJson<{ error: number; message?: string; rfq_id?: number; auction_stage?: number }>(
    host,
    '/supplier/radeshboard/save_bid_details_dutch',
    {
      rfq_id,
      vendor_id,
      is_dutch_auction: 30,
      landed_cost,
      auction_stage,
    }
  );

export const acceptKnockOutBid = (
  host: AuctionHost,
  rfq_id: number,
  vendor_id: number,
  landed_cost: number
) =>
  postFormJson<{ error: number; reload?: number; message?: string }>(
    host,
    '/supplier/radeshboard/accept_knock_out_bid',
    {
      rfq_id,
      vendor_id,
      is_ko_auction: 40,
      landed_cost,
    }
  );

export const fetchDutchAuctionDetails = (host: AuctionHost, rfq_id: number) =>
  postFormJson<Record<string, unknown>>(host, '/user/radashboard/get_dutch_auction_details', {
    rfq_id,
  });

export const fetchKnockoutAuctionDetails = (host: AuctionHost, rfq_id: number) =>
  postFormJson<Record<string, unknown>>(host, '/user/radashboard/get_knockout_auction_details', {
    rfq_id,
  });

// =============================================================================
// 5.6, 5.9, 5.10, 5.11 History, Items, Specs, Chat, Sequences
// =============================================================================

export async function fetchRfqBiddingHistory(
  host: AuctionHost,
  rfq_id: number,
  page = 1,
  rows = 20
): Promise<AuctionBidHistoryEntry[]> {
  const res = await postFormJson<JqGridResponse>(
    host,
    '/supplier/radeshboard/rfq_bidding_history',
    { rfq_id, page, rows }
  );
  return (res.rows ?? []).map((row, idx) => {
    const c = row.cell ?? [];
    return {
      id: String(row.id ?? `bh-${idx}`),
      bidType: String(c[0] ?? '').toLowerCase().includes('qualifying') ? 'Qualifying Bid' : 'Bid',
      bidCategory: String(c[1] ?? '').toLowerCase().includes('offline') ? 'Offline' : 'Online',
      amount: Number(c[2] ?? 0),
      currency: String(c[3] ?? 'INR'),
      rankAfterBid: c[4] !== undefined ? Number(c[4]) : undefined,
      submittedAt: String(c[5] ?? '-'),
      status: String(c[6] ?? '').toLowerCase().includes('cancel') ? 'Cancelled' : 'Valid',
    };
  });
}

export const fetchVendorItemRankBid = (host: AuctionHost, rfq_id: number) =>
  postFormJson<JqGridResponse>(host, '/supplier/radeshboard/get_vendor_item_rank_bid', { rfq_id });

export const fetchRfqCategoryItems = (host: AuctionHost, rfq_id: number) =>
  postFormJson<{ items?: AuctionLineItem[] }>(host, '/supplier/radeshboard/rfq_category_items', {
    rfq_id,
  });

export const fetchPendingSequenceDetails = (host: AuctionHost, rfq_id: number) =>
  postFormJson<{ sequences?: AuctionSequenceItem[] }>(
    host,
    '/supplier/radeshboard/get_pending_sequence_details',
    { rfq_id }
  );

export async function fetchAuctionChatLog(
  host: AuctionHost,
  rfq_id: number,
  chat_type: 10 | 20
): Promise<AuctionChatMessage[]> {
  const res = await postFormJson<{ logs?: Array<Record<string, unknown>> }>(
    host,
    '/supplier/radeshboard/chat_log',
    { rfq_id, chat_type }
  );
  return (res.logs ?? []).map((log, idx) => ({
    id: String(log.id ?? `chat-${idx}`),
    chatType: chat_type,
    sender: String(log.sender ?? log.from ?? 'Buyer'),
    isSelf: Boolean(log.is_self),
    message: String(log.message ?? ''),
    timestamp: String(log.created_at ?? log.timestamp ?? '-'),
  }));
}

export const insertAuctionChatLog = (
  host: AuctionHost,
  rfq_id: number,
  from: string,
  to: string,
  message: string
) =>
  postFormJson<{ error: number; msg?: string }>(host, '/user/radashboard/insert_chat_log', {
    rfq_details_id: rfq_id,
    from,
    to,
    message,
  });

export function getSpecificationDownloadUrl(
  host: AuctionHost,
  file: AuctionSpecificationFile
): string {
  return `${host}/supplier/radeshboard/download_specification?file_id=${encodeURIComponent(
    String(file.fileId)
  )}&master_file=${encodeURIComponent(String(file.masterFile ?? 0))}`;
}
