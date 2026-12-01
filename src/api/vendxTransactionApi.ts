import {
  TransactionRecord,
  TransactionStatus,
  VendxAccountMeResponse,
  VendxInquiriesResponse,
  VendxInquiryFilterData,
  VendxInquiryItem,
} from '../types/vendx';

export type VendxApiHost = 'https://api.vend-x.com' | 'https://testing-api.vend-x.com';

const FLAG_LABELS: Record<string, string> = {
  prioritized: 'Prioritized',
  multi_plant: 'Multi Plant',
  contract: 'Contract',
  r2a: 'R2A',
  technical_bid: 'Technical Bid',
  negotiation_signal: 'Negotiation Signal',
};

export function getDefaultVendxApiHost(): VendxApiHost {
  const configured = import.meta.env.VITE_VENDX_API_HOST;
  if (configured === 'https://api.vend-x.com' || configured === 'https://testing-api.vend-x.com') {
    return configured;
  }
  return 'https://testing-api.vend-x.com';
}

export function getStoredVendorSessionId(): string | null {
  if (typeof window === 'undefined') return null;
  const raw = window.localStorage.getItem('vendorListSession');
  if (!raw) return null;

  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith('{') || trimmed.startsWith('"')) {
    try {
      const parsed = JSON.parse(trimmed);
      if (typeof parsed === 'string') return parsed.trim() || null;
      if (parsed && typeof parsed === 'object') {
        const candidate =
          parsed.session_id ??
          parsed.sessionId ??
          parsed.token ??
          parsed.access_token ??
          parsed.data?.session_id;
        return typeof candidate === 'string' && candidate.trim() ? candidate.trim() : null;
      }
    } catch {
      return trimmed;
    }
  }

  return trimmed;
}

function formatVendxDate(raw?: string | null): string {
  if (!raw) return '-';
  const cleaned = raw.trim().replace(/\s+IST$/i, '');
  const isoMatch = cleaned.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    return `${isoMatch[3]}/${isoMatch[2]}/${isoMatch[1]}`;
  }
  const dmyMatch = cleaned.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  if (dmyMatch) {
    return `${dmyMatch[1]}/${dmyMatch[2]}/${dmyMatch[3]}`;
  }
  return raw;
}

function normalizeTransactionStatus(rawStatus: string): TransactionStatus {
  const lower = rawStatus.trim().toLowerCase();
  if (lower === 'ongoing') return 'Ongoing';
  if (lower === 'closed') return 'Closed';
  if (lower === 'expired') return rawStatus === 'EXPIRED' ? 'EXPIRED' : 'Expired';
  return 'Ongoing';
}

export function extractActiveVariantFlags(filterData?: VendxInquiryFilterData | null): string[] {
  if (!filterData) return [];
  return Object.entries(filterData)
    .filter(([, enabled]) => Boolean(enabled))
    .map(([key]) => FLAG_LABELS[key] ?? key.replace(/_/g, ' '));
}

export function mapInquiryToTransactionRecord(item: VendxInquiryItem): TransactionRecord {
  const destinations = Array.isArray(item.inquiry_rules_destination)
    ? item.inquiry_rules_destination.filter(Boolean)
    : [];
  const primaryDestination = destinations[0] ?? '-';
  const dashIndex = primaryDestination.lastIndexOf('-');
  const destinationCode =
    dashIndex !== -1 && dashIndex < primaryDestination.length - 1
      ? primaryDestination.slice(dashIndex + 1).trim()
      : '-';

  const quotation = item.vendor?.quotation;
  const quotationRef =
    quotation?.quotation_ref && quotation.quotation_ref.trim().length > 0
      ? quotation.quotation_ref.trim()
      : 'Submit Quote';

  return {
    id: String(item.id),
    rfqVariation: item.filter_data?.prioritized ? 'secondary' : 'primary',
    rfqNo: item.number,
    groupRfqNo: item.group_id !== null && item.group_id !== undefined && String(item.group_id) !== ''
      ? String(item.group_id)
      : '-',
    transactionStatus: normalizeTransactionStatus(item.status),
    rfqDate: formatVendxDate(item.created_at),
    validityDate: formatVendxDate(item.expiry_at),
    lastAction: quotation?.status ?? 'Pending',
    lastActionDate: formatVendxDate(quotation?.action_at),
    destinationName: destinations.join(', ') || '-',
    destinationCode,
    quotationValidityDate: formatVendxDate(quotation?.validity_date),
    quotationRefNo: quotationRef,
    destinations,
    categoryName: item.inquiry_categories?.name ?? undefined,
    categoryCode: item.inquiry_categories?.code ?? undefined,
    itemizeFlag: item.itemize_flag ?? undefined,
    rfqVariantFlags: extractActiveVariantFlags(item.filter_data),
    templateId: item.template_id ?? undefined,
    vendorGuid: item.vendor?.guid ?? undefined,
    quotationId: quotation?.id ?? undefined,
    quotationJustification: quotation?.justification ?? null,
    latestTlGuid: quotation?.latest_TLGUID ?? undefined,
  };
}

export async function fetchLoggedInVendor(
  apiHost: VendxApiHost,
  sessionId: string
): Promise<string> {
  const res = await fetch(`${apiHost}/v1/vendor/account/me`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${sessionId}`,
      Accept: 'application/json',
    },
  });

  if (!res.ok) {
    throw new Error(`Vendor account lookup failed (${res.status})`);
  }

  const data = (await res.json()) as VendxAccountMeResponse;
  const userId = data.UserID ?? data.user_id ?? data.id ?? data.data?.UserID ?? data.data?.user_id ?? data.data?.id;
  if (userId === undefined || userId === null || String(userId).trim() === '') {
    throw new Error('UserID missing in /v1/vendor/account/me response');
  }
  return String(userId);
}

export async function fetchTransactionInquiries(
  apiHost: VendxApiHost,
  sessionId: string,
  userId: string
): Promise<TransactionRecord[]> {
  const url = `${apiHost}/v1/inquiries?vendor_ids[]=${encodeURIComponent(userId)}&embed[]=vendor`;
  const res = await fetch(url, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${sessionId}`,
      Accept: 'application/json',
    },
  });

  if (!res.ok) {
    throw new Error(`Inquiries fetch failed (${res.status})`);
  }

  const payload = (await res.json()) as VendxInquiriesResponse;
  const rows = Array.isArray(payload.inquires) ? payload.inquires : [];
  return rows.map(mapInquiryToTransactionRecord);
}

export async function loadLiveTransactionRegister(
  apiHost: VendxApiHost
): Promise<{ userId: string; records: TransactionRecord[] }> {
  const sessionId = getStoredVendorSessionId();
  if (!sessionId) {
    throw new Error('NO_VENDOR_SESSION');
  }
  const userId = await fetchLoggedInVendor(apiHost, sessionId);
  const records = await fetchTransactionInquiries(apiHost, sessionId, userId);
  return { userId, records };
}
