export type StudioTab = 'prototype' | 'design-system' | 'architecture' | 'react-native';

export type MobilePlatform = 'ios' | 'android';

export type DatasetMode = 'captured' | 'preview';

export type AppExperienceVersion = 'v1' | 'v3' | 'v4' | 'v5' | 'v6' | 'v7';

export type PrimaryModule = 'home' | 'esourcing' | 'otg' | 'auction';

export type MobileScreenId =
  | 'v3-home'
  | 'v4-home'
  | 'v4-otg'
  | 'v5-home'
  | 'v5-otg'
  | 'v6-home'
  | 'v6-otg'
  | 'v6-register'
  | 'v6-auction'
  | 'v7-home'
  | 'v7-register'
  | 'v7-otg'
  | 'v7-auction'
  | 'transaction-register'
  | 'transaction-detail'
  | 'otg-dashboard'
  | 'otg-purchase-orders'
  | 'otg-po-detail'
  | 'otg-pending-asn'
  | 'otg-delivery-schedules'
  | 'otg-external-inspection'
  | 'otg-asn'
  | 'otg-pending-internal-inspection'
  | 'otg-internal-joint-inspection'
  | 'otg-messages'
  | 'otg-upload'
  | 'auction-list'
  | 'auction-detail'
  | 'more-drawer'
  | 'notifications'
  | 'account-profile'
  | 'vendor-workspace';

export type TransactionStatus = 'Ongoing' | 'Closed' | 'Expired' | 'EXPIRED';

export interface VendxAccountMeResponse {
  UserID?: number | string;
  user_id?: number | string;
  id?: number | string;
  name?: string;
  data?: {
    UserID?: number | string;
    user_id?: number | string;
    id?: number | string;
  };
}

export interface VendxInquiryFilterData {
  prioritized?: boolean;
  multi_plant?: boolean;
  contract?: boolean;
  r2a?: boolean;
  technical_bid?: boolean;
  negotiation_signal?: boolean;
  [key: string]: boolean | undefined;
}

export interface VendxInquiryQuotation {
  id?: number;
  status?: string | null;
  action_at?: string | null;
  validity_date?: string | null;
  quotation_ref?: string | null;
  justification?: string | null;
  latest_TLGUID?: string | null;
}

export interface VendxInquiryCategory {
  name?: string | null;
  code?: string | null;
}

export interface VendxInquiryVendor {
  id?: number;
  guid?: string;
  trantype?: string;
  quotation?: VendxInquiryQuotation | null;
}

export interface VendxInquiryItem {
  id: number | string;
  number: string;
  group_id?: string | number | null;
  status: string;
  created_at: string;
  expiry_at: string;
  template_id?: number | null;
  itemize_flag?: string | null;
  inquiry_rules_destination?: string[] | null;
  inquiry_categories?: VendxInquiryCategory | null;
  filter_data?: VendxInquiryFilterData | null;
  vendor?: VendxInquiryVendor | null;
}

export interface VendxInquiriesResponse {
  inquires?: VendxInquiryItem[];
}

export interface RfqFormVendorDetails {
  name: string;
  code: string;
  initials: string;
  contactPerson: {
    name: string;
    mailId: string;
    phoneNo: string;
  };
  vendorInfo: {
    mailId: string;
    phoneNo: string;
    industryType: string;
    sender: string;
    address?: string;
  };
}

export interface RfqFormBuyerDetails {
  name: string;
  phonesSummary: string;
  initials: string;
  buyerInfo: {
    mailId: string;
    phoneNo: string;
    companyName: string;
    accountName: string;
    accountCode: string;
    designation: string;
    address: string;
    country: string;
  };
}

export interface RfqFormItem {
  id: string;
  itemName: string;
  attachmentsCount: number;
  itemCode: string;
  hsn: string;
  longText: string;
  storageCondition: string;
  proposedOrderQuantity: string;
  makeOrManufacturer: string;
  deliveryDate: string;
}

export interface RfqFormAdditionalInfo {
  deliveryState: string;
  destination: string;
  deliveryAddress: string;
  incoterms1: string;
  incoterms2: string;
  paymentTerms: string;
  paymentTermsText: string;
  packingInstruction: string;
  attachmentsCount: number;
  remark: string;
  contractRfq: string;
  specificationAttachmentsCount: number;
}

export interface TransactionThreadEntry {
  initials: string;
  actor: string;
  role: string;
  eventTag: string;
  referenceText: string;
  timestamp: string;
}

export interface RfqFormDetail {
  categoryName: string;
  categoryCode: string;
  rfqStartDate: string;
  rfqEndDate: string;
  vendorDetails: RfqFormVendorDetails;
  buyerDetails: RfqFormBuyerDetails;
  items: RfqFormItem[];
  additionalInfo: RfqFormAdditionalInfo;
  transactionThread: TransactionThreadEntry[];
}

export interface TransactionRecord {
  id: string;
  rfqVariation: 'primary' | 'secondary';
  rfqNo: string;
  groupRfqNo: string;
  transactionStatus: TransactionStatus;
  rfqDate: string; // DD/MM/YYYY
  validityDate: string; // DD/MM/YYYY
  lastAction: string;
  lastActionDate: string;
  destinationName: string;
  destinationCode: string;
  quotationValidityDate: string;
  quotationRefNo: string;
  destinations?: string[];
  categoryName?: string;
  categoryCode?: string;
  itemizeFlag?: string;
  rfqVariantFlags?: string[];
  templateId?: number;
  vendorGuid?: string;
  quotationId?: number;
  quotationJustification?: string | null;
  latestTlGuid?: string;
  rfqForm?: RfqFormDetail;
  originAccountId?: string;
  originAccountCode?: string;
  originVendorName?: string;
  originBuyerName?: string;
  originPlant?: string;
}

export interface TransactionFilters {
  search: string;
  itemNameCode: string;
  dateRange: string;
  rfqVariation: string;
  rfqNo: string;
  groupRfqNo: string;
  transactionStatus: string;
  rfqDate: string;
  validityDate: string;
  lastAction: string;
  lastActionDate: string;
  destinationName: string;
  destinationCode: string;
  quotationValidityDate: string;
  quotationRefNo: string;
  category: string;
  itemizeOnly: boolean;
}

export type TransactionSortField =
  | 'rfqDate'
  | 'validityDate'
  | 'lastActionDate'
  | 'rfqNo'
  | 'transactionStatus';

export type SortDirection = 'asc' | 'desc';

export type OtgTenantHost = 'demo.vendx.com' | 'vendor-testing187.vend-x.com';

export interface OtgModuleFlags {
  otgInspection: 'Y' | 'N';
  rr: boolean;
  grn: boolean;
  invoiceRegister: 'Y' | 'N';
}

export interface OtgDataTablesRequest {
  draw?: number;
  start?: number;
  length?: number;
  searchValue?: string;
  orderColumn?: number;
  orderDir?: 'asc' | 'desc';
  filter?: Record<string, unknown>;
}

export interface OtgDataTablesResponse<T = Record<string, unknown>> {
  draw: number;
  recordsTotal: number;
  recordsFiltered: number;
  data: T[];
  [key: string]: unknown;
}

export interface OtgChartDataResponse {
  data?: number[] | Array<{ label?: string; name?: string; value?: number; count?: number }>;
  labels?: string[];
  total?: number;
  pending?: number;
  accepted?: number;
  rejected?: number;
  cancelled?: number;
  overdue?: number;
  today?: number;
  future?: number;
  in_transit?: number;
  pending_for_rr?: number;
  pending_for_grn?: number;
  grn_created?: number;
  [key: string]: unknown;
}

export interface OtgPoLineItem {
  lineItemId: string;
  itemNo: string;
  materialCode: string;
  materialName: string;
  qty: number;
  asnQty: number;
  pendingQty: number;
  uom: string;
  unitPrice: string;
  inspectionRequired?: boolean;
  inspectionStatus?: string;
}

export interface OtgPoInspectionDetail {
  lineItemId: string;
  materialName: string;
  inspectionType: string;
  agency: string;
  status: string;
  scheduledDate: string;
  remarks: string;
}

export interface OtgPendingAsnItem {
  id: string;
  poId: string;
  poNumber: string;
  poDate: string;
  lineItemId: string;
  materialCode: string;
  materialName: string;
  poQty: number;
  asnQty: number;
  pendingQty: number;
  uom: string;
  plant: string;
  companyId?: string;
  companyCode?: string;
  vendorCode?: string;
  hash?: string;
  invoiceData?: unknown;
  originAccountId?: string;
  originAccountCode?: string;
  originBuyerName?: string;
  originPlant?: string;
}

export interface OtgDeliveryScheduleLine {
  id: string;
  scheduleDate: string;
  qty: number;
  dispatchedQty: number;
  status: DsStatus;
}

export interface OtgCreateAsnInput {
  mode: 'asn_only' | 'invoice_and_asn';
  poId: string;
  poNumber: string;
  lineItemId: string;
  materialCode: string;
  materialName: string;
  dispatchQty: number;
  uom: string;
  dispatchDate: string;
  transporter: string;
  vehicleNo: string;
  invoiceNo?: string;
  invoiceDate?: string;
  pdfFileName?: string;
  supportingFileName?: string;
  companyId?: string;
  companyCode?: string;
  purchaseOrgData?: string;
  purchaseGroupData?: string;
}

export interface OtgRaiseInspectionInput {
  mode: 'raise_inspection' | 'ready_lot';
  poNumber: string;
  asnNumber: string;
  inspectionType: 'External' | 'Pending Internal' | 'Internal & Joint';
  scheduledDate: string;
  lotQty: number;
  uom: string;
  plant: string;
  remarks: string;
}

export interface OtgSendMessageInput {
  poId?: string;
  poNumber: string;
  subject: string;
  body: string;
  destination?: string;
}

export interface OtgDashboardMetrics {
  poStages: {
    total: number;
    pending: number;
    accepted: number;
    rejected: number;
    cancelled: number;
  };
  dsStages: {
    total: number;
    overdue: number;
    today: number;
    future: number;
  };
  pendingExternal: number;
  pendingAsn: number;
  pendingInternalInspection: number;
  asnStages: {
    total: number;
    inTransit: number;
    pendingForRr: number;
    pendingForGrn: number;
    grnCreated: number;
  };
  grnStages?: {
    total: number;
    pendingGrn: number;
    grnCreated: number;
  };
  externalInspectionCount: number;
}

export type PoStatus = 'Pending' | 'Accepted' | 'Rejected' | 'Cancelled';

export interface PurchaseOrderRecord {
  id: string;
  poNumber: string;
  poDate: string;
  plantName: string;
  plantCode: string;
  itemSummary: string;
  lineCount: number;
  totalValue: string;
  status: PoStatus;
  deliveryDueDate: string;
  incoterms: string;
  buyerContact: string;
  vendorCode?: string;
  hash?: string;
  invoiceData?: unknown;
  companyId?: string;
  companyCode?: string;
  purchaseOrg?: string;
  purchaseGroup?: string;
  acceptanceRemarks?: string;
  salesOrderNo?: string;
  lineItems?: OtgPoLineItem[];
  originAccountId?: string;
  originAccountCode?: string;
  originBuyerName?: string;
  originPlant?: string;
}

export type DsStatus = 'Overdue' | 'Today' | 'Future';

export interface DeliveryScheduleRecord {
  id: string;
  scheduleNo: string;
  poNumber: string;
  lineItemId?: string;
  materialCode: string;
  materialName: string;
  scheduledQty: number;
  pendingQty: number;
  uom: string;
  dueDate: string;
  status: DsStatus;
  plant: string;
  schedules?: OtgDeliveryScheduleLine[];
  originAccountId?: string;
  originAccountCode?: string;
  originBuyerName?: string;
  originPlant?: string;
}

export type AsnStatus =
  | 'In transit'
  | 'Pending for RR'
  | 'Pending for GRN'
  | 'GRN created';

export interface AsnRecord {
  id: string;
  asnNumber: string;
  poNumber: string;
  invoiceNo: string;
  dispatchDate: string;
  vehicleNo: string;
  transporter: string;
  qtyDispatched: number;
  uom: string;
  status: AsnStatus;
  hasInvoicePdf?: boolean;
  originAccountId?: string;
  originAccountCode?: string;
  originBuyerName?: string;
  originPlant?: string;
}

export interface InspectionRecord {
  id: string;
  inspectionNo: string;
  poNumber: string;
  asnNumber: string;
  type: 'External' | 'Pending Internal' | 'Internal & Joint';
  scheduledDate: string;
  inspector: string;
  plant: string;
  status: 'Scheduled' | 'In Progress' | 'Cleared' | 'Hold';
  remarks?: string;
  originAccountId?: string;
  originAccountCode?: string;
  originBuyerName?: string;
  originPlant?: string;
}

export interface VendorMessage {
  id: string;
  poId?: string;
  subject: string;
  referenceNo: string;
  sender: string;
  timestamp: string;
  unread: boolean;
  preview: string;
  destination?: string;
  originAccountId?: string;
  originAccountCode?: string;
  originBuyerName?: string;
  originPlant?: string;
}

export type AuctionTab = 'ongoing' | 'completed';

export type AuctionStageCode = 10 | 20 | 30 | 40 | 50 | 60 | 70;
export type AuctionTypeCode = 10 | 20; // 10 = Forward (H1), 20 = Reverse (L1)
export type AuctionCategoryCode = 10 | 20 | 30 | 40; // 10 = Pure English, 20 = English, 30 = Dutch, 40 = Knock Out
export type AuctionProductTypeCode = 10 | 20 | 30; // 10 = Product (lot), 20 = Category, 30 = Itemize
export type AuctionPracticeCode = 10 | 20; // 10 = Practice, 20 = Live
export type AuctionTcStatusCode = 10 | 20; // 10 = Not accepted, 20 = Accepted
export type AuctionVendorStatusCode = 10 | 20; // 10 = OK, 20 = Disqualified

export interface AuctionLineItem {
  mappingId: string;
  itemName: string;
  materialCode: string;
  qty: number;
  uom: string;
  currentBestRate?: number | null;
  myRate?: number | null;
  myRank?: number;
}

export interface AuctionBidHistoryEntry {
  id: string;
  bidType: 'Qualifying Bid' | 'Bid';
  bidCategory: 'Online' | 'Offline';
  amount: number;
  currency: string;
  rankAfterBid?: number;
  submittedAt: string;
  status: 'Valid' | 'Cancelled';
}

export interface AuctionSpecificationFile {
  fileId: number;
  fileName: string;
  masterFile?: number;
}

export interface AuctionChatMessage {
  id: string;
  chatType: 10 | 20; // 10 = 1:1, 20 = Group/Broadcast
  sender: string;
  isSelf: boolean;
  message: string;
  timestamp: string;
}

export interface AuctionSequenceItem {
  sequenceNo: number;
  itemName: string;
  qtyDisplay: string;
  stage: 10 | 20 | 30; // 10=pending, 20=ongoing, 30=completed
  windowText: string;
}

export interface AuctionRecord {
  id: string;
  rfqId?: number;
  auctionNumber: string;
  auctionName: string;
  status: 'Live' | 'Scheduled' | 'Paused' | 'Closed' | 'Awarded';
  stageCode: AuctionStageCode;
  stageLabel: string;
  timeRemainingSeconds: number;
  categoryProduct: string;
  inquiryRfqNumber: string;
  rfqQuantity: string;
  r2aAuction: 'Yes' | 'No';
  auctionTypeCode: AuctionTypeCode;
  categoryCode: AuctionCategoryCode;
  productTypeCode: AuctionProductTypeCode;
  practiceCode: AuctionPracticeCode;
  auctionCategory: 'Reverse Auction' | 'Forward Auction' | 'Dutch Auction' | 'Knock Out';
  basisOfAuction: 'Item Wise' | 'Lot Wise' | 'Total Value';
  tcStatus: AuctionTcStatusCode;
  vendorStatus: AuctionVendorStatusCode;
  disqualifiedMessage?: string;
  qbRequired?: boolean;
  hasQualifyingBid?: boolean;
  muteNotifications?: boolean;
  currency: string;
  currentRank?: number;
  bestBid?: string;
  lowestOrHighestBid?: number | null;
  myLastBid?: number | null;
  minStep?: number;
  dutchOngoingPrice?: number;
  koOngoingPrice?: number;
  termsHtml?: string;
  qbStartDate?: string;
  qbEndDate?: string;
  auctionStartDate?: string;
  auctionEndDate?: string;
  items?: AuctionLineItem[];
  bidHistory?: AuctionBidHistoryEntry[];
  specs?: AuctionSpecificationFile[];
  chatMessages?: AuctionChatMessage[];
  pendingSequences?: AuctionSequenceItem[];
  dateWindow: string;
  originAccountId?: string;
  originAccountCode?: string;
  originBuyerName?: string;
  originPlant?: string;
}

export interface AuctionFilters {
  auctionNumber: string;
  auctionName: string;
  status: string;
  stageCode: string;
  categoryProduct: string;
  inquiryRfqNumber: string;
  r2aAuction: string;
  auctionCategory: string;
  basisOfAuction: string;
  dateRange: string;
}

export interface FeatureInventoryItem {
  id: string;
  module: 'Global Shell' | 'E-Sourcing' | 'Order to GRN' | 'Auction';
  desktopScreen: string;
  functionality: string;
  userActions: string[];
  navigationPath: string;
  apiDependencies: string;
  permissions: string;
  mobileChallenge: string;
  recommendedMobileInteraction: string;
  verificationStatus: 'Observed in Screenshots' | 'Submenu Identified (Auth Required)';
}

export interface MobileScreenInventoryItem {
  id: MobileScreenId;
  module: 'E-Sourcing' | 'Order to GRN' | 'Auction' | 'Global Shell';
  title: string;
  purpose: string;
  navigationTier: 'Bottom Tab' | 'Detail Stack' | 'Drawer Module' | 'Utility Sheet';
  parityStatus: string;
}

export type WorkspaceModuleKey =
  | 'eSourcing'
  | 'orderToGrn'
  | 'auctions'
  | 'notifications';

export type ModuleAccessStatus = 'enabled' | 'not_enabled' | 'no_access';

export interface VendorUserProfile {
  userId: string;
  fullName: string;
  initials: string;
  email: string;
  phone: string;
  designation: string;
  loginCredentialLabel: string;
  sessionSource: 'live' | 'preview';
}

export interface VendorAccount {
  id: string;
  vendorCompanyName: string;
  accountId: string;
  buyerOrgName: string;
  buyerOrgCode?: string;
  plantLocation: string;
  status: 'Active' | 'Inactive' | 'Suspended';
  tenantHost?: OtgTenantHost;
  permissions: Record<WorkspaceModuleKey, boolean>;
  /**
   * Backend-driven explicit access state per module.
   * Unavailable statuses ("not_enabled" / "no_access") are only displayed when
   * explicitly provided by backend permission configuration.
   */
  moduleAccessStatus?: Partial<Record<WorkspaceModuleKey, ModuleAccessStatus>>;
  activity: {
    pendingRfqs: number;
    activeAuctions: number;
    pendingPurchaseOrders: number;
    pendingAsn: number;
    pendingActions: number;
  };
  reasonsNoAccess?: Partial<Record<WorkspaceModuleKey, string>>;
  otgFlags?: OtgModuleFlags;
  otgPermissions?: Partial<Record<OtgSubPermissionKey, boolean>>;
  unreadNotifications?: number;
}

export interface VendorWorkspaceDirectoryResponse {
  profile: VendorUserProfile;
  accounts: VendorAccount[];
  source: 'live_api' | 'preview_fallback';
}

export interface AccountDashboardMetrics {
  eSourcing: {
    totalRfqs: number;
    ongoingRfqs: number;
    closedRfqs: number;
    pendingQuotations: number;
  };
  auctions: {
    ongoingAuctions: number;
    upcomingAuctions: number;
    completedAuctions: number;
    liveBiddingAccess: boolean;
  };
  orderToGrn: {
    pendingPos: number;
    acceptedPos: number;
    rejectedPos: number;
    deliverySchedules: number;
    pendingAsn: number;
    grnCreated: number;
    grnPending: number;
  };
  quality: {
    externalInspections: number;
    pendingInternalQa: number;
    jointQa: number;
    enabled: boolean;
  };
}

export interface WorkspaceAccountDataBundle {
  accountId: string;
  transactions: TransactionRecord[];
  otgMetrics: OtgDashboardMetrics;
  otgFlags: OtgModuleFlags;
  purchaseOrders: PurchaseOrderRecord[];
  pendingAsnItems: OtgPendingAsnItem[];
  deliverySchedules: DeliveryScheduleRecord[];
  asns: AsnRecord[];
  inspections: InspectionRecord[];
  messages: VendorMessage[];
  auctions: AuctionRecord[];
  unreadNotifications: number;
  dashboardMetrics: AccountDashboardMetrics;
}

export type OtgSubPermissionKey =
  | 'po'
  | 'ds'
  | 'asn'
  | 'externalInspection'
  | 'internalQA'
  | 'jointQA';

export interface AccountPermission {
  accountId: string;
  status: VendorAccount['status'];
  esourcing: boolean;
  otg: boolean;
  po: boolean;
  ds: boolean;
  asn: boolean;
  externalInspection: boolean;
  internalQA: boolean;
  jointQA: boolean;
  auctions: boolean;
  notifications: boolean;
}

export type V3ModuleKey = 'home' | 'register' | 'otg' | 'auctions' | 'notifications';

export type AccountScopeFilter = 'all' | string;

export type ModuleAvailabilityState =
  | 'available'
  | 'no_records'
  | 'not_enabled'
  | 'no_permission'
  | 'account_inactive';

export interface ModuleAvailabilityResult {
  state: ModuleAvailabilityState;
  title: string;
  message: string;
  authorizedAccountsCount: number;
}

export type V3PendingActionType =
  | 'submit_quotation'
  | 'respond_rfq'
  | 'participate_auction'
  | 'accept_po'
  | 'upload_invoice'
  | 'create_asn'
  | 'complete_inspection';

export interface V3PendingActionItem {
  id: string;
  type: V3PendingActionType;
  title: string;
  subtitle: string;
  accountId: string;
  accountCode: string;
  buyerOrgName: string;
  plantLocation: string;
  referenceNo: string;
  dueLabel: string;
  priority: 'high' | 'medium' | 'normal';
  targetScreen: MobileScreenId;
  targetModule: PrimaryModule;
  recordId?: string;
}

export type V3RecentActivityType =
  | 'new_rfq'
  | 'quotation_submitted'
  | 'po_updated'
  | 'asn_created'
  | 'delivery_status_changed'
  | 'inspection_scheduled';

export interface V3RecentActivityItem {
  id: string;
  type: V3RecentActivityType;
  title: string;
  detail: string;
  accountId: string;
  accountCode: string;
  buyerOrgName: string;
  referenceNo: string;
  timestamp: string;
  targetScreen: MobileScreenId;
  targetModule: PrimaryModule;
  recordId?: string;
}

export type V3NotificationType =
  | 'RFQ'
  | 'PO'
  | 'Delivery'
  | 'ASN'
  | 'Inspection'
  | 'Auction'
  | 'Message';

export interface V3NotificationItem {
  id: string;
  type: V3NotificationType;
  title: string;
  description: string;
  accountId: string;
  accountCode: string;
  buyerOrgName: string;
  plantLocation: string;
  transactionRef: string;
  timestamp: string;
  unread: boolean;
  targetScreen: MobileScreenId;
  targetModule: PrimaryModule;
  recordId?: string;
  requiredModule: WorkspaceModuleKey;
  requiredOtgSub?: OtgSubPermissionKey;
}

export interface V3AggregatedDashboardData {
  kpis: {
    totalRfqs: number;
    pendingQuotations: number;
    activeAuctions: number;
    pendingPurchaseOrders: number;
    pendingAsn: number;
    overdueDeliverySchedules: number;
  };
  charts: {
    poStatus: { total: number; pending: number; accepted: number; rejected: number };
    rfqStatus: { total: number; ongoing: number; closed: number; expired: number };
    deliverySchedules: { total: number; upcoming: number; due: number; overdue: number };
    asnStatus: { total: number; pending: number; dispatched: number; inTransit: number; completed: number };
  };
  pendingActions: V3PendingActionItem[];
  recentActivity: V3RecentActivityItem[];
  unreadNotifications: number;
  activeAccountsCount: number;
  totalAccountsCount: number;
}

export type V4OtgWorkflowTab = 'overview' | 'po' | 'ds' | 'asn' | 'quality';

export type V4QuickActionType =
  | 'submit_quotation'
  | 'view_auctions'
  | 'accept_po'
  | 'create_asn'
  | 'upload_invoice';

export interface V4WorkItem extends V3PendingActionItem {
  vendorCompanyName: string;
  urgencyRank: number;
  deadlineMs: number | null;
  deadlineText: string;
  priorityLabel: 'Urgent' | 'High' | 'Normal';
  actionLabel: string;
  otgTab?: V4OtgWorkflowTab;
  otgSubPermission?: OtgSubPermissionKey;
}

export type V4SearchGroupKey = 'esourcing' | 'auctions' | 'po' | 'asn' | 'ds';

export interface V4SearchResultItem {
  id: string;
  group: V4SearchGroupKey;
  title: string;
  subtitle: string;
  transactionRef: string;
  statusText: string;
  accountId: string;
  accountCode: string;
  vendorCompanyName: string;
  buyerOrgName: string;
  plantLocation: string;
  targetScreen: MobileScreenId;
  targetModule: PrimaryModule;
  otgTab?: V4OtgWorkflowTab;
  recordId?: string;
}

export interface V4QuickActionCandidate {
  id: string;
  title: string;
  subtitle: string;
  referenceNo: string;
  deadlineText: string;
  accountId: string;
  accountCode: string;
  vendorCompanyName: string;
  buyerOrgName: string;
  plantLocation: string;
  targetScreen: MobileScreenId;
  targetModule: PrimaryModule;
  otgTab?: V4OtgWorkflowTab;
  recordId?: string;
}

export type V5AttentionBucket = 'urgent' | 'due_today' | 'upcoming';

export interface V5AttentionTask extends V4WorkItem {
  bucket: V5AttentionBucket;
}

export type V5JourneyStageKey =
  | 'sourcing'
  | 'auctions'
  | 'orders'
  | 'delivery'
  | 'quality';

export interface V5JourneyStage {
  key: V5JourneyStageKey;
  step: number;
  title: string;
  subtitle: string;
  total: number;
  pending: number;
  inProgress: number;
  completed: number;
  enabled: boolean;
  targetScreen: MobileScreenId;
  targetModule: PrimaryModule;
  v5OtgStatusTab?: V5OtgStatusTab;
  v5OtgWorkflow?: V5OtgWorkflowSectionKey;
}

export type V5ActivityEventType =
  | 'rfq_received'
  | 'quotation_submitted'
  | 'auction_started'
  | 'po_received'
  | 'asn_dispatched'
  | 'inspection_completed'
  | 'delivery_updated';

export interface V5ActivityTimelineItem {
  id: string;
  type: V5ActivityEventType;
  title: string;
  detail: string;
  referenceNo: string;
  accountId: string;
  accountCode: string;
  vendorCompanyName: string;
  buyerOrgName: string;
  plantLocation: string;
  timestamp: string;
  sortMs: number;
  targetScreen: MobileScreenId;
  targetModule: PrimaryModule;
  v5OtgStatusTab?: V5OtgStatusTab;
  v5OtgWorkflow?: V5OtgWorkflowSectionKey;
  recordId?: string;
}

export interface V5ControlCenterData {
  overview: {
    totalRfqs: number;
    pendingQuotations: number;
    activeAuctions: number;
    pendingPos: number;
    pendingAsn: number;
    overdueDeliveries: number;
    charts: V3AggregatedDashboardData['charts'];
    qualitySummary: {
      total: number;
      scheduledOrHold: number;
      inProgress: number;
      cleared: number;
    };
  };
  needsAttention: {
    urgent: V5AttentionTask[];
    dueToday: V5AttentionTask[];
    upcoming: V5AttentionTask[];
    totalCount: number;
  };
  journey: V5JourneyStage[];
  recentActivity: V5ActivityTimelineItem[];
  unreadInboxCount: number;
  activeAccountsCount: number;
  totalAccountsCount: number;
}

export type V5OtgStatusTab = 'needs_action' | 'in_progress' | 'waiting' | 'completed';

export type V5OtgWorkflowSectionKey =
  | 'po'
  | 'ds'
  | 'asn'
  | 'externalInspection'
  | 'internalQA'
  | 'jointQA';

export type V5InboxTab =
  | 'all'
  | 'action_required'
  | 'auctions'
  | 'orders'
  | 'deliveries'
  | 'messages';

export interface V5InboxItem extends V3NotificationItem {
  vendorCompanyName: string;
  inboxCategory: Exclude<V5InboxTab, 'all' | 'action_required'>;
  actionRequired: boolean;
  actionLabel: string;
  v5OtgStatusTab?: V5OtgStatusTab;
  v5OtgWorkflow?: V5OtgWorkflowSectionKey;
}


