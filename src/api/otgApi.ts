import {
  AsnRecord,
  AsnStatus,
  DeliveryScheduleRecord,
  DsStatus,
  InspectionRecord,
  OtgChartDataResponse,
  OtgCreateAsnInput,
  OtgDashboardMetrics,
  OtgDataTablesRequest,
  OtgDataTablesResponse,
  OtgDeliveryScheduleLine,
  OtgModuleFlags,
  OtgPendingAsnItem,
  OtgPoInspectionDetail,
  OtgRaiseInspectionInput,
  OtgSendMessageInput,
  OtgTenantHost,
  PoStatus,
  PurchaseOrderRecord,
  VendorMessage,
} from '../types/vendx';
import { getStoredVendorSessionId } from './vendxTransactionApi';

export function getDefaultOtgTenantHost(): OtgTenantHost {
  const configured = import.meta.env.VITE_OTG_TENANT_HOST;
  if (configured === 'vendor-testing187.vend-x.com' || configured === 'demo.vendx.com') {
    return configured;
  }
  return 'demo.vendx.com';
}

export function buildOtgBaseUrl(host: OtgTenantHost): string {
  return `https://${host}/otg`;
}

export function getOtgSessionId(): string | null {
  if (typeof window === 'undefined') return null;

  try {
    const searchParams = new URLSearchParams(window.location.search);
    const fromQuery = searchParams.get('vendx_session_id');
    if (fromQuery && fromQuery.trim()) {
      return fromQuery.trim();
    }
  } catch {
    // ignore malformed query string
  }

  const cookieMatch = document.cookie.match(/(?:^|;\s*)vendx_session_id=([^;]+)/);
  if (cookieMatch?.[1]) {
    try {
      return decodeURIComponent(cookieMatch[1]).trim() || null;
    } catch {
      return cookieMatch[1].trim() || null;
    }
  }

  const direct = window.localStorage.getItem('vendx_session_id');
  if (direct && direct.trim()) return direct.trim();

  return getStoredVendorSessionId();
}

function buildAuthHeaders(extra?: Record<string, string>): Record<string, string> {
  const headers: Record<string, string> = { ...(extra ?? {}) };
  const sessionId = getOtgSessionId();
  if (sessionId) {
    headers.Authorization = `Bearer ${sessionId}`;
  }
  return headers;
}

export async function enterOtgSession(host: OtgTenantHost, sessionId: string): Promise<void> {
  const url = `${buildOtgBaseUrl(host)}/?vendx_session_id=${encodeURIComponent(sessionId)}`;
  await fetch(url, {
    method: 'GET',
    credentials: 'include',
    headers: buildAuthHeaders(),
  });
}

export async function logoutOtgSession(host: OtgTenantHost): Promise<{ loggedOut: boolean; offlineFallback: boolean }> {
  try {
    const res = await fetch(`${buildOtgBaseUrl(host)}/logout`, {
      method: 'GET',
      credentials: 'include',
      headers: buildAuthHeaders(),
    });
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem('vendx_session_id');
    }
    return { loggedOut: res.ok, offlineFallback: false };
  } catch {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem('vendx_session_id');
    }
    return { loggedOut: true, offlineFallback: true };
  }
}

export function buildDataTablesBody(params: OtgDataTablesRequest = {}): URLSearchParams {
  const form = new URLSearchParams();
  form.set('draw', String(params.draw ?? 1));
  form.set('start', String(params.start ?? 0));
  form.set('length', String(params.length ?? 25));
  form.set('search[value]', params.searchValue ?? '');
  form.set('order[0][column]', String(params.orderColumn ?? 0));
  form.set('order[0][dir]', params.orderDir ?? 'desc');
  if (params.filter && Object.keys(params.filter).length > 0) {
    form.set('filter', JSON.stringify(params.filter));
  }
  return form;
}

export async function postOtgDataTable<T = Record<string, unknown>>(
  host: OtgTenantHost,
  resourcePath: string,
  params: OtgDataTablesRequest = {}
): Promise<OtgDataTablesResponse<T>> {
  const body = buildDataTablesBody(params);
  const res = await fetch(`${buildOtgBaseUrl(host)}${resourcePath}`, {
    method: 'POST',
    credentials: 'include',
    headers: buildAuthHeaders({
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json',
    }),
    body: body.toString(),
  });

  if (!res.ok) {
    throw new Error(`OTG ${resourcePath} failed (${res.status})`);
  }

  return (await res.json()) as OtgDataTablesResponse<T>;
}

export async function postOtgJson<T = unknown>(
  host: OtgTenantHost,
  path: string,
  payload: Record<string, unknown> = {}
): Promise<T> {
  const res = await fetch(`${buildOtgBaseUrl(host)}${path}`, {
    method: 'POST',
    credentials: 'include',
    headers: buildAuthHeaders({
      'Content-Type': 'application/json',
      Accept: 'application/json',
    }),
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    throw new Error(`OTG ${path} failed (${res.status})`);
  }

  return (await res.json()) as T;
}

// =============================================================================
// Dashboard APIs
// =============================================================================

export const fetchPoChartData = (host: OtgTenantHost) =>
  postOtgJson<OtgChartDataResponse>(host, '/dashboard/po_chart_data');

export const fetchDsChartData = (host: OtgTenantHost) =>
  postOtgJson<OtgChartDataResponse>(host, '/dashboard/ds_chart_data');

export const fetchAsnChartData = (host: OtgTenantHost) =>
  postOtgJson<OtgChartDataResponse>(host, '/dashboard/asn_chart_data');

export const fetchGrnChartData = (host: OtgTenantHost) =>
  postOtgJson<OtgChartDataResponse>(host, '/dashboard/grn_chart_data');

export const fetchInspChartData = (host: OtgTenantHost) =>
  postOtgJson<OtgChartDataResponse>(host, '/dashboard/insp_chart_data');

export const fetchPendingCount = (host: OtgTenantHost) =>
  postOtgJson<Record<string, unknown>>(host, '/dashboard/pend_count');

export const fetchPendingInternalInspCount = (host: OtgTenantHost) =>
  postOtgJson<Record<string, unknown>>(host, '/dashboard/pend_int_insp_count');

function toNum(v: unknown, fallback = 0): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

// =============================================================================
// Purchase Order APIs
// =============================================================================

function normalizePoStatus(raw: unknown): PoStatus {
  const s = String(raw ?? '').trim().toLowerCase();
  if (s === 'accepted') return 'Accepted';
  if (s === 'rejected') return 'Rejected';
  if (s === 'cancelled' || s === 'canceled') return 'Cancelled';
  return 'Pending';
}

export async function fetchPurchaseOrders(
  host: OtgTenantHost,
  params: OtgDataTablesRequest = {}
): Promise<PurchaseOrderRecord[]> {
  const res = await postOtgDataTable<Record<string, unknown>>(host, '/vendor/purchaseorder/data', params);
  const rows = Array.isArray(res.data) ? res.data : [];
  return rows.map((row, idx) => ({
    id: String(row.id ?? row.po_id ?? `po-${idx}`),
    poNumber: String(row.po_number ?? row.poNumber ?? `PO-${idx}`),
    poDate: String(row.po_date ?? row.created_at ?? '-'),
    plantName: String(row.plant_name ?? row.plant ?? 'Godrej Plant'),
    plantCode: String(row.plant_code ?? row.plantCode ?? '-'),
    itemSummary: String(row.item_summary ?? row.material_name ?? row.description ?? 'Purchase Order Line Items'),
    lineCount: toNum(row.line_count ?? row.line_item_count, 1),
    totalValue: String(row.total_value ?? row.po_value ?? '-'),
    status: normalizePoStatus(row.vendor_response ?? row.status),
    deliveryDueDate: String(row.delivery_due_date ?? row.due_date ?? '-'),
    incoterms: String(row.incoterms ?? '-'),
    buyerContact: String(row.buyer_contact ?? row.buyer ?? '-'),
    vendorCode: row.vendor_code ? String(row.vendor_code) : undefined,
    hash: row.hash ? String(row.hash) : undefined,
    invoiceData: row.invoice_data,
  }));
}

export async function fetchPendingAsnLines(
  host: OtgTenantHost,
  params: OtgDataTablesRequest = {}
): Promise<OtgPendingAsnItem[]> {
  const res = await postOtgDataTable<Record<string, unknown>>(host, '/vendor/purchaseorder/data/pending_asn', params);
  const rows = Array.isArray(res.data) ? res.data : [];
  return rows.map((row, idx) => ({
    id: String(row.id ?? row.line_item_id ?? `pasn-${idx}`),
    poId: String(row.po_id ?? row.poId ?? ''),
    poNumber: String(row.po_number ?? row.poNumber ?? ''),
    poDate: String(row.po_date ?? '-'),
    lineItemId: String(row.line_item_id ?? row.id ?? ''),
    materialCode: String(row.material_code ?? row.item_code ?? '-'),
    materialName: String(row.material_name ?? row.description ?? 'PO Material'),
    poQty: toNum(row.po_qty ?? row.qty, 0),
    asnQty: toNum(row.asn_qty, 0),
    pendingQty: toNum(row.pending_qty ?? row.balance_qty, 0),
    uom: String(row.uom ?? 'NOS'),
    plant: String(row.plant_name ?? row.plant ?? '-'),
    companyId: row.company_id ? String(row.company_id) : undefined,
    companyCode: row.company_code ? String(row.company_code) : undefined,
    vendorCode: row.vendor_code ? String(row.vendor_code) : undefined,
    hash: row.hash ? String(row.hash) : undefined,
    invoiceData: row.invoice_data,
  }));
}

export async function acceptPurchaseOrder(
  host: OtgTenantHost,
  poId: string,
  bodyText: string,
  sale?: string
): Promise<{ ok: boolean; responseText: string; offlineFallback?: boolean }> {
  const trimmed = bodyText.trim();
  if (!trimmed) {
    throw new Error('Acceptance justification (body) is required');
  }
  if (trimmed.length > 200) {
    throw new Error('Justification must be 200 characters or fewer');
  }

  const form = new URLSearchParams();
  form.set('body', trimmed);
  if (sale && sale.trim()) {
    form.set('sale', sale.trim());
  }

  const res = await fetch(`${buildOtgBaseUrl(host)}/vendor/purchaseorder/${encodeURIComponent(poId)}/accept`, {
    method: 'POST',
    credentials: 'include',
    headers: buildAuthHeaders({
      'Content-Type': 'application/x-www-form-urlencoded',
    }),
    body: form.toString(),
  });

  const text = (await res.text()).trim();
  if (!res.ok) {
    throw new Error(text || `PO accept failed (${res.status})`);
  }
  if (text && text !== '1' && !/accepted/i.test(text)) {
    throw new Error(text);
  }
  return { ok: true, responseText: text || '1' };
}

export async function rejectPurchaseOrder(
  host: OtgTenantHost,
  poId: string,
  bodyText: string
): Promise<{ ok: boolean; responseText: string; offlineFallback?: boolean }> {
  const trimmed = bodyText.trim();
  if (!trimmed) {
    throw new Error('Rejection reason (body) is required');
  }
  if (trimmed.length > 200) {
    throw new Error('Rejection reason must be 200 characters or fewer');
  }

  const form = new URLSearchParams();
  form.set('body', trimmed);

  const res = await fetch(`${buildOtgBaseUrl(host)}/vendor/purchaseorder/${encodeURIComponent(poId)}/reject`, {
    method: 'POST',
    credentials: 'include',
    headers: buildAuthHeaders({
      'Content-Type': 'application/x-www-form-urlencoded',
    }),
    body: form.toString(),
  });

  const text = (await res.text()).trim();
  if (!res.ok) {
    throw new Error(text || `PO reject failed (${res.status})`);
  }
  if (text && text !== '1' && !/rejected/i.test(text)) {
    throw new Error(text);
  }
  return { ok: true, responseText: text || '1' };
}

export async function fetchPoInspectionDetails(
  host: OtgTenantHost,
  poId: string
): Promise<OtgPoInspectionDetail[]> {
  const res = await postOtgJson<{ data?: Record<string, unknown>[] } | Record<string, unknown>[]>(
    host,
    '/vendor/purchaseorder/inspection_details',
    { po_id: poId }
  );
  const rows = Array.isArray(res) ? res : Array.isArray(res.data) ? res.data : [];
  return rows.map((row, idx) => ({
    lineItemId: String(row.line_item_id ?? idx),
    materialName: String(row.material_name ?? row.item_name ?? 'Material Line'),
    inspectionType: String(row.inspection_type ?? 'External'),
    agency: String(row.agency ?? row.inspector ?? 'QA Desk'),
    status: String(row.status ?? 'Scheduled'),
    scheduledDate: String(row.scheduled_date ?? '-'),
    remarks: String(row.remarks ?? '-'),
  }));
}

// =============================================================================
// Delivery Schedules APIs
// =============================================================================

function normalizeDsStatus(raw: unknown): DsStatus {
  const s = String(raw ?? '').trim().toLowerCase();
  if (s === 'today') return 'Today';
  if (s === 'future') return 'Future';
  return 'Overdue';
}

export async function fetchDeliverySchedules(
  host: OtgTenantHost,
  params: OtgDataTablesRequest = {}
): Promise<DeliveryScheduleRecord[]> {
  const res = await postOtgDataTable<Record<string, unknown>>(host, '/deliveryschedule/data', params);
  const rows = Array.isArray(res.data) ? res.data : [];
  return rows.map((row, idx) => ({
    id: String(row.id ?? `ds-${idx}`),
    scheduleNo: String(row.schedule_no ?? row.ds_number ?? `DS-${idx}`),
    poNumber: String(row.po_number ?? '-'),
    lineItemId: row.line_item_id ? String(row.line_item_id) : undefined,
    materialCode: String(row.material_code ?? '-'),
    materialName: String(row.material_name ?? 'Scheduled Material'),
    scheduledQty: toNum(row.scheduled_qty, 0),
    pendingQty: toNum(row.pending_qty, 0),
    uom: String(row.uom ?? 'NOS'),
    dueDate: String(row.due_date ?? '-'),
    status: normalizeDsStatus(row.status),
    plant: String(row.plant_name ?? row.plant ?? '-'),
  }));
}

export async function fetchLineItemSchedules(
  host: OtgTenantHost,
  lineItemId: string
): Promise<OtgDeliveryScheduleLine[]> {
  const res = await fetch(
    `${buildOtgBaseUrl(host)}/deliveryschedule/lineitem/${encodeURIComponent(lineItemId)}/schedules`,
    {
      method: 'GET',
      credentials: 'include',
      headers: buildAuthHeaders({ Accept: 'application/json' }),
    }
  );
  if (!res.ok) {
    throw new Error(`Schedule line fetch failed (${res.status})`);
  }
  const data = (await res.json()) as { data?: Record<string, unknown>[] } | Record<string, unknown>[];
  const rows = Array.isArray(data) ? data : Array.isArray(data.data) ? data.data : [];
  return rows.map((row, idx) => ({
    id: String(row.id ?? `dsl-${idx}`),
    scheduleDate: String(row.schedule_date ?? row.due_date ?? '-'),
    qty: toNum(row.qty ?? row.scheduled_qty, 0),
    dispatchedQty: toNum(row.dispatched_qty ?? row.asn_qty, 0),
    status: normalizeDsStatus(row.status),
  }));
}

// =============================================================================
// ASN & Create ASN / Invoice APIs
// =============================================================================

function normalizeAsnStatus(raw: unknown): AsnStatus {
  const s = String(raw ?? '').trim().toLowerCase();
  if (s.includes('rr')) return 'Pending for RR';
  if (s.includes('pending') && s.includes('grn')) return 'Pending for GRN';
  if (s.includes('grn') && s.includes('created')) return 'GRN created';
  return 'In transit';
}

export async function fetchAsns(
  host: OtgTenantHost,
  filterSlug?: 'pending_for_rr' | 'pending_for_grn' | 'pending_internal_inspection',
  params: OtgDataTablesRequest = {}
): Promise<AsnRecord[]> {
  const path = filterSlug ? `/asn/data/${filterSlug}` : '/asn/data';
  const res = await postOtgDataTable<Record<string, unknown>>(host, path, params);
  const rows = Array.isArray(res.data) ? res.data : [];
  return rows.map((row, idx) => ({
    id: String(row.id ?? `asn-${idx}`),
    asnNumber: String(row.asn_number ?? row.asn_no ?? `ASN-${idx}`),
    poNumber: String(row.po_number ?? '-'),
    invoiceNo: String(row.invoice_no ?? row.invoice_number ?? '-'),
    dispatchDate: String(row.dispatch_date ?? '-'),
    vehicleNo: String(row.vehicle_no ?? '-'),
    transporter: String(row.transporter ?? '-'),
    qtyDispatched: toNum(row.qty_dispatched ?? row.asn_qty, 0),
    uom: String(row.uom ?? 'NOS'),
    status: normalizeAsnStatus(row.status),
    hasInvoicePdf: Boolean(row.pdf ?? row.invoice_pdf),
  }));
}

export async function checkPoDetailForAsn(
  host: OtgTenantHost,
  poId: string,
  lineItemId: string
): Promise<{ success: number; message?: string }> {
  return postOtgJson<{ success: number; message?: string }>(host, '/asn/check_po_detail', {
    po_id: poId,
    line_item_id: lineItemId,
  });
}

export async function uploadAsnOnly(
  host: OtgTenantHost,
  input: OtgCreateAsnInput
): Promise<{ success: number; asn_number?: string; message?: string; details?: string }> {
  return postOtgJson(host, '/asn/upload_interface', {
    po_json_data: {
      po_id: input.poId,
      po_number: input.poNumber,
      line_item_id: input.lineItemId,
      material_code: input.materialCode,
      qty: input.dispatchQty,
      uom: input.uom,
      dispatch_date: input.dispatchDate,
      transporter: input.transporter,
      vehicle_no: input.vehicleNo,
    },
  });
}

export async function uploadAsnWithInvoice(
  host: OtgTenantHost,
  input: OtgCreateAsnInput
): Promise<{ success: number; error_type?: string; message?: string; details?: string; asn_number?: string }> {
  return postOtgJson(host, '/asn/upload_interface_with_invoice', {
    po_json_data: {
      po_id: input.poId,
      po_number: input.poNumber,
      line_item_id: input.lineItemId,
      qty: input.dispatchQty,
      dispatch_date: input.dispatchDate,
      transporter: input.transporter,
      vehicle_no: input.vehicleNo,
    },
    invoice_payload: {
      other_data: {
        invoice_no: input.invoiceNo ?? '',
        invoice_date: input.invoiceDate ?? input.dispatchDate,
      },
      pdf: input.pdfFileName ?? null,
      supporting: input.supportingFileName ?? null,
    },
    po_li_obj: {
      line_item_id: input.lineItemId,
      material_code: input.materialCode,
      qty: input.dispatchQty,
      uom: input.uom,
    },
    company_id: input.companyId ?? '1',
    company_code: input.companyCode ?? 'GODREJ',
    purchase_org_data: input.purchaseOrgData ?? '1000',
    purchase_group_data: input.purchaseGroupData ?? 'P01',
  });
}

export async function deleteAsnInvoice(
  host: OtgTenantHost,
  asnId: string
): Promise<{ success: number; message?: string }> {
  return postOtgJson(host, '/asn/delete_invoice', { asn_id: asnId });
}

export function getDownloadAsnPdfUrl(host: OtgTenantHost, asnId: string): string {
  return `${buildOtgBaseUrl(host)}/asn/download_pdf?asn_id=${encodeURIComponent(asnId)}`;
}

// =============================================================================
// Inspection APIs
// =============================================================================

export async function fetchExternalInspections(
  host: OtgTenantHost,
  params: OtgDataTablesRequest = {}
): Promise<InspectionRecord[]> {
  const res = await postOtgDataTable<Record<string, unknown>>(host, '/vendor/inspection/data', params);
  const rows = Array.isArray(res.data) ? res.data : [];
  return rows.map((row, idx) => ({
    id: String(row.id ?? `ext-ins-${idx}`),
    inspectionNo: String(row.inspection_no ?? `INS-${idx}`),
    poNumber: String(row.po_number ?? '-'),
    asnNumber: String(row.asn_number ?? '-'),
    type: 'External',
    scheduledDate: String(row.scheduled_date ?? '-'),
    inspector: String(row.inspector ?? 'External Agency'),
    plant: String(row.plant ?? '-'),
    status: (row.status as InspectionRecord['status']) ?? 'Scheduled',
    remarks: row.remarks ? String(row.remarks) : undefined,
  }));
}

export async function fetchInternalInspections(
  host: OtgTenantHost,
  params: OtgDataTablesRequest = {}
): Promise<InspectionRecord[]> {
  const res = await postOtgDataTable<Record<string, unknown>>(host, '/vendor/internalinspection/data', params);
  const rows = Array.isArray(res.data) ? res.data : [];
  return rows.map((row, idx) => ({
    id: String(row.id ?? `int-ins-${idx}`),
    inspectionNo: String(row.inspection_no ?? `INS-${idx}`),
    poNumber: String(row.po_number ?? '-'),
    asnNumber: String(row.asn_number ?? '-'),
    type: String(row.type ?? '').toLowerCase().includes('joint') ? 'Internal & Joint' : 'Pending Internal',
    scheduledDate: String(row.scheduled_date ?? '-'),
    inspector: String(row.inspector ?? 'QA Team'),
    plant: String(row.plant ?? '-'),
    status: (row.status as InspectionRecord['status']) ?? 'In Progress',
    remarks: row.remarks ? String(row.remarks) : undefined,
  }));
}

export async function submitRaiseOrReadyLotInspection(
  host: OtgTenantHost,
  input: OtgRaiseInspectionInput
): Promise<{ success: number; message?: string }> {
  const endpoint =
    input.mode === 'ready_lot'
      ? '/raiseinspection/ready_lot_submit'
      : '/raiseinspection/submit_raise_inspection';

  return postOtgJson(host, endpoint, {
    po_number: input.poNumber,
    asn_number: input.asnNumber,
    inspection_type: input.inspectionType,
    scheduled_date: input.scheduledDate,
    lot_qty: input.lotQty,
    uom: input.uom,
    plant: input.plant,
    remarks: input.remarks,
  });
}

// =============================================================================
// Messages APIs
// =============================================================================

export async function fetchPoMessages(
  host: OtgTenantHost,
  params: OtgDataTablesRequest = {}
): Promise<VendorMessage[]> {
  const res = await postOtgDataTable<Record<string, unknown>>(host, '/pomsg/data', params);
  const rows = Array.isArray(res.data) ? res.data : [];
  return rows.map((row, idx) => ({
    id: String(row.id ?? `msg-${idx}`),
    poId: row.po_id ? String(row.po_id) : undefined,
    sender: String(row.from ?? 'Procurement Desk'),
    timestamp: String(row.created ?? '-'),
    subject: String(row.subject ?? 'PO Message'),
    preview: String(row.body ?? ''),
    referenceNo: String(row.po_number ?? '-'),
    destination: row.destination ? String(row.destination) : undefined,
    unread: Boolean(row.unread),
  }));
}

export async function sendPoMessage(
  host: OtgTenantHost,
  input: OtgSendMessageInput
): Promise<{ success: boolean; msgs?: unknown }> {
  const trimmedBody = input.body.trim();
  if (!trimmedBody) {
    throw new Error('Message body is required');
  }
  return postOtgJson<{ success: boolean; msgs?: unknown }>(host, '/pomsg/send_msg', {
    po_id: input.poId,
    po_number: input.poNumber,
    subject: input.subject.trim() || `RE: ${input.poNumber}`,
    body: trimmedBody,
  });
}

// =============================================================================
// Live Sync Aggregator
// =============================================================================

export async function syncLiveOtgData(
  host: OtgTenantHost,
  flags: OtgModuleFlags,
  fallbackMetrics: OtgDashboardMetrics
): Promise<{
  metrics: OtgDashboardMetrics;
  purchaseOrders?: PurchaseOrderRecord[];
  pendingAsn?: OtgPendingAsnItem[];
  deliverySchedules?: DeliveryScheduleRecord[];
  asns?: AsnRecord[];
  inspections?: InspectionRecord[];
  messages?: VendorMessage[];
}> {
  const sessionId = getOtgSessionId();
  if (!sessionId) {
    throw new Error('NO_VENDX_SESSION');
  }

  const [poChart, dsChart, asnChart, grnChart, inspChart, pendCount, pendIntInsp] =
    await Promise.allSettled([
      fetchPoChartData(host),
      fetchDsChartData(host),
      fetchAsnChartData(host),
      flags.grn ? fetchGrnChartData(host) : Promise.resolve(null),
      flags.otgInspection === 'Y' ? fetchInspChartData(host) : Promise.resolve(null),
      fetchPendingCount(host),
      flags.otgInspection === 'Y' ? fetchPendingInternalInspCount(host) : Promise.resolve(null),
    ]);

  const nextMetrics: OtgDashboardMetrics = {
    ...fallbackMetrics,
    poStages: { ...fallbackMetrics.poStages },
    dsStages: { ...fallbackMetrics.dsStages },
    asnStages: { ...fallbackMetrics.asnStages },
    grnStages: fallbackMetrics.grnStages ? { ...fallbackMetrics.grnStages } : undefined,
  };

  if (poChart.status === 'fulfilled' && poChart.value) {
    const v = poChart.value;
    if (v.pending !== undefined) nextMetrics.poStages.pending = toNum(v.pending, nextMetrics.poStages.pending);
    if (v.accepted !== undefined) nextMetrics.poStages.accepted = toNum(v.accepted, nextMetrics.poStages.accepted);
    if (v.rejected !== undefined) nextMetrics.poStages.rejected = toNum(v.rejected, nextMetrics.poStages.rejected);
    if (v.cancelled !== undefined) nextMetrics.poStages.cancelled = toNum(v.cancelled, nextMetrics.poStages.cancelled);
    nextMetrics.poStages.total =
      v.total !== undefined
        ? toNum(v.total)
        : nextMetrics.poStages.pending +
          nextMetrics.poStages.accepted +
          nextMetrics.poStages.rejected +
          nextMetrics.poStages.cancelled;
  }

  if (dsChart.status === 'fulfilled' && dsChart.value) {
    const v = dsChart.value;
    if (v.overdue !== undefined) nextMetrics.dsStages.overdue = toNum(v.overdue, nextMetrics.dsStages.overdue);
    if (v.today !== undefined) nextMetrics.dsStages.today = toNum(v.today, nextMetrics.dsStages.today);
    if (v.future !== undefined) nextMetrics.dsStages.future = toNum(v.future, nextMetrics.dsStages.future);
    nextMetrics.dsStages.total =
      v.total !== undefined
        ? toNum(v.total)
        : nextMetrics.dsStages.overdue + nextMetrics.dsStages.today + nextMetrics.dsStages.future;
  }

  if (asnChart.status === 'fulfilled' && asnChart.value) {
    const v = asnChart.value;
    if (v.in_transit !== undefined) nextMetrics.asnStages.inTransit = toNum(v.in_transit);
    if (v.pending_for_rr !== undefined) nextMetrics.asnStages.pendingForRr = toNum(v.pending_for_rr);
    if (v.pending_for_grn !== undefined) nextMetrics.asnStages.pendingForGrn = toNum(v.pending_for_grn);
    if (v.grn_created !== undefined) nextMetrics.asnStages.grnCreated = toNum(v.grn_created);
    nextMetrics.asnStages.total =
      v.total !== undefined
        ? toNum(v.total)
        : nextMetrics.asnStages.inTransit +
          nextMetrics.asnStages.pendingForRr +
          nextMetrics.asnStages.pendingForGrn +
          nextMetrics.asnStages.grnCreated;
  }

  if (grnChart.status === 'fulfilled' && grnChart.value) {
    const v = grnChart.value;
    nextMetrics.grnStages = {
      total: toNum(v.total, nextMetrics.asnStages.total),
      pendingGrn: toNum(v.pending_for_grn, nextMetrics.asnStages.pendingForGrn),
      grnCreated: toNum(v.grn_created, nextMetrics.asnStages.grnCreated),
    };
  }

  if (inspChart.status === 'fulfilled' && inspChart.value) {
    nextMetrics.externalInspectionCount = toNum(inspChart.value.total, nextMetrics.externalInspectionCount);
  }

  if (pendCount.status === 'fulfilled' && pendCount.value) {
    const v = pendCount.value;
    if (v.pending_asn !== undefined) nextMetrics.pendingAsn = toNum(v.pending_asn, nextMetrics.pendingAsn);
    if (v.pending_external !== undefined) nextMetrics.pendingExternal = toNum(v.pending_external, nextMetrics.pendingExternal);
  }

  if (pendIntInsp.status === 'fulfilled' && pendIntInsp.value) {
    const v = pendIntInsp.value;
    if (v.count !== undefined || v.pending_internal !== undefined) {
      nextMetrics.pendingInternalInspection = toNum(
        v.count ?? v.pending_internal,
        nextMetrics.pendingInternalInspection
      );
    }
  }

  const [pos, pendingAsn, schedules, asns, extInsp, intInsp, msgs] = await Promise.allSettled([
    fetchPurchaseOrders(host),
    fetchPendingAsnLines(host),
    fetchDeliverySchedules(host),
    fetchAsns(host),
    flags.otgInspection === 'Y' ? fetchExternalInspections(host) : Promise.resolve([]),
    flags.otgInspection === 'Y' ? fetchInternalInspections(host) : Promise.resolve([]),
    fetchPoMessages(host),
  ]);

  const anySucceeded =
    poChart.status === 'fulfilled' ||
    pos.status === 'fulfilled' ||
    asns.status === 'fulfilled';

  if (!anySucceeded) {
    throw new Error('Unable to reach OTG endpoint with active session');
  }

  return {
    metrics: nextMetrics,
    purchaseOrders: pos.status === 'fulfilled' ? pos.value : undefined,
    pendingAsn: pendingAsn.status === 'fulfilled' ? pendingAsn.value : undefined,
    deliverySchedules: schedules.status === 'fulfilled' ? schedules.value : undefined,
    asns: asns.status === 'fulfilled' ? asns.value : undefined,
    inspections:
      extInsp.status === 'fulfilled' || intInsp.status === 'fulfilled'
        ? [
            ...(extInsp.status === 'fulfilled' ? extInsp.value : []),
            ...(intInsp.status === 'fulfilled' ? intInsp.value : []),
          ]
        : undefined,
    messages: msgs.status === 'fulfilled' ? msgs.value : undefined,
  };
}
