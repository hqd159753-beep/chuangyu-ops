// Public data files live under the Vite base path (e.g. /chuangyu-ops/ on GitHub Pages).
function dataUrl(fileName: string): string {
  return `${import.meta.env.BASE_URL}${fileName.replace(/^\/+/, '')}`;
}

export type Coverage = { start: string; endExclusive: string; complete: boolean; rowCount: number };

export type StoreSnapshot = {
  storeKey: string;
  storeName: string;
  connectId: string;
  demo: boolean;
  readAt: string;
  sources: Array<{ type: string; catalogId: string; namespace: string; datasets: string[]; evidenceId: string; chatEvidenceId?: string; resultHash?: string }>;
  coverage: Record<string, Coverage>;
  statistics: {
    storeOverview: { days: number; businessLeads: number; inquiries: number; orders: number; gmvUsd: number };
    chat: { activeConversations: number; activeDayRows: number; buyerActiveRows: number; sellerActiveRows: number };
    messages: { messageRows: number; messageConversations: number; buyerMessages: number; sellerMessages: number };
    tradeOrders?: { snapshotRows: number; createdWindowRows: number; usdAmount: number | null; cnyAmount: number | null };
  };
  fieldAvailability: { available: string[]; missingOrNotActive: string[]; reason: string };
  quality?: { warnings: string[] };
};

export type Snapshot = {
  schemaVersion: string;
  timezone: string;
  readAt: string;
  stores: StoreSnapshot[];
  aggregate: StoreSnapshot;
};

export type NovemberInquiryRow = {
  metric_date?: string;
  visitor_id?: string;
  buyer_country?: string | null;
  buyer_tag?: string | null;
  level_tag?: string | null;
  is_tm_inquiry?: number | null;
  is_inquiry?: number | null;
  tm_inquiry_count?: number | null;
  inquiry_count?: number | null;
  rfq_count?: number | null;
  is_gold_buyer?: number | null;
  is_online_retailer_buyer?: number | null;
  is_mailable?: number | null;
  search_keywords?: string | null;
  customer_name?: string | null;
  owner_name?: string | null;
};

export type NovemberInquiryScope = {
  storeKey: string;
  status: 'synced' | 'partial' | 'authorization_required' | 'not_synced';
  rows: NovemberInquiryRow[];
};

export type NovemberInquiries = {
  schemaVersion: string;
  timezone: string;
  period: { start: string; endExclusive: string };
  source: { catalogId: string; namespace: string; dataset: string; evidenceId: string; resultHash: string; snapshotIds: string[]; rowCount: number; truncated: boolean };
  scopes: NovemberInquiryScope[];
  aggregate: NovemberInquiryScope;
};

export type DecemberInquirySource = {
  system: string;
  storeKey: string;
  storeName: string;
  account: string;
  capturedAt: string;
  coverage: string;
  sessions: number;
  messages: number;
  completedOrders: number;
  truncated: boolean;
  evidenceFile: string;
};

export type DecemberInquiries = {
  schemaVersion: string;
  timezone: string;
  period: { start: string; endExclusive: string };
  source: DecemberInquirySource;
  scopes: NovemberInquiryScope[];
  aggregate: NovemberInquiryScope;
  limitations: string[];
};

export type BackendInquiryRecord = {
  sequence: number;
  recordType: string;
  contactName: string;
  countryCode: string;
  contactAliId: string;
  sellerName: string;
  sellerAliId: string;
  conversationModifyTime: string;
  conversationId: string;
  inquiryId: string | null;
  inquiryEvidence: string;
};

export type NovemberBackendInquiryRecord = {
  sequence: number;
  contactName: string;
  countryCode: string;
  sellerName: string;
  buyerLevel: string | null;
  createdAt: string;
  updatedAt: string;
  stage: string | null;
  tags: string[];
  sourceWindow: string;
  recordKeyStatus: 'stable_key_verified_not_displayed';
  inquiryId: null;
};

export type NovemberBackendInquiries = {
  schemaVersion: string;
  storeKey: string;
  storeName: string;
  account: string;
  period: { start: string; endExclusive: string };
  sourceWindows: Array<{ start: string; endExclusive: string; sessions: number; messages: number }>;
  counts: { rawSessions: number; deduplicatedRecords: number; buyerLevelRecords: number };
  records: NovemberBackendInquiryRecord[];
  limitations: string[];
};

export type BackendInquiries = {
  schemaVersion: string;
  storeKey: string;
  storeName: string;
  source: {
    system: string;
    evidenceFile: string;
    period: { start: string; endExclusive: string };
    capturedAt: string;
    excludedAssistantEva: number;
  };
  counts: {
    totalConversationsRead: number;
    totalMessagesRead: number;
    externalCustomerSessions: number;
    unlinkedRecords: number;
    excludedAssistantEva: number;
  };
  fields: string[];
  records: BackendInquiryRecord[];
  unlinkedRecords: Array<{ conversationId: string; sellerName: string; sellerAliId: string; contactName: string | null; contactAliId: string | null; countryCode: string | null; conversationModifyTime: string | null; recordType: string; status: string; reason: string }>;
  boundaries: string[];
};

export type FollowUpRecord = {
  id: string;
  customer: string;
  country: string;
  owner: string;
  company?: string | null;
  conversationCreateTime?: string;
  lastActiveTime: string;
  stage: string;
  tags: string[];
  unread: boolean;
  candidate?: boolean;
  nextStep?: string;
  latestMessageSenderRole?: string;
  latestMessagePreview?: string;
  unreadCount?: number;
  sourceStoreKey?: string;
  sourceStoreName?: string;
  buyerLevel?: string | null;
  inquiryId?: string | null;
};

export type FollowUpOwnerSummary = { owner: string; conversations: number; candidateRecords: number };

export type FollowUpData = {
  schemaVersion: string;
  scope: { storeKey: string; store: string; accountScope: string; ownerCoverage: string[]; ownerConversationCounts?: Record<string, number>; timeRange: { timezone: string; start: string; end: string } };
  retrievedDatasets: { conversations: number; messages: number; communicationContacts: boolean; followUpQueue: boolean; opportunityFollowUp: boolean };
  fieldAvailability: Record<string, boolean>;
  records: FollowUpRecord[];
  ownerSummary?: FollowUpOwnerSummary[];
  limitations: string[];
};

export type AllStoresFollowUpData = {
  scope: { storeKey: 'all'; store: string; accountScope: string; ownerCoverage: string[]; ownerConversationCounts?: Record<string, number>; timeRange: { timezone: string; start: string; end: string } };
  retrievedDatasets: { conversations: number; messages: number; communicationContacts: boolean; followUpQueue: boolean; opportunityFollowUp: boolean };
  fieldAvailability: Record<string, boolean>;
  records: FollowUpRecord[];
  ownerSummary: FollowUpOwnerSummary[];
  storeSummary: Array<{ storeKey: string; store: string; conversations: number; messages: number; candidateRecords: number; pendingCandidates: number }>;
  limitations: string[];
};

export type CustomerTierKey = 'L0' | 'L1' | 'L2' | 'L3' | 'L4' | 'UNASSIGNED';
export type CustomerTierRecord = {
  id: string;
  customerKey: string;
  customer: string;
  country: string;
  owner: string;
  sourceStoreKey: string;
  sourceStoreName: string;
  sourceRecordIds: string[];
  lastActiveTime: string;
  stage: string;
  tags: string[];
  unread: boolean;
  candidate: boolean;
  aiTier: CustomerTierKey;
  aiTierReason: string;
  manualTier: CustomerTierKey | null;
  manualStatus: 'unconfirmed' | 'confirmed';
  evidence: string[];
};
export type CustomerTierDefinition = { key: CustomerTierKey; label: string; description: string };
export type CustomerSegmentationData = {
  schemaVersion: string;
  tierDefinitions: CustomerTierDefinition[];
  scope: { storeKey: string; store: string; accountScope: string; timeRange: { timezone: string; start: string; end: string } };
  records: CustomerTierRecord[];
  excludedInternalContacts: number;
  storeSummary: Array<{ storeKey: string; store: string; records: number; excludedInternalContacts: number; conversationSnapshots: number }>;
  fieldAvailability: Record<string, boolean>;
  limitations: string[];
};

export async function loadOperationsSnapshot(): Promise<Snapshot | null> {
  try {
    const response = await fetch(dataUrl('operations-snapshot.json'), { cache: 'no-store' });
    if (!response.ok) return null;
    return (await response.json()) as Snapshot;
  } catch {
    return null;
  }
}

export async function loadNovemberInquiries(): Promise<NovemberInquiries | null> {
  try {
    const response = await fetch(dataUrl('november-inquiries.json'), { cache: 'no-store' });
    if (!response.ok) return null;
    return (await response.json()) as NovemberInquiries;
  } catch {
    return null;
  }
}

export async function loadDecemberInquiries(): Promise<DecemberInquiries | null> {
  try {
    const response = await fetch(dataUrl('december-inquiries.json'), { cache: 'no-store' });
    if (!response.ok) return null;
    return (await response.json()) as DecemberInquiries;
  } catch {
    return null;
  }
}

export async function loadBackendInquiries(): Promise<BackendInquiries | null> {
  try {
    const response = await fetch(dataUrl('backend-inquiries.json'), { cache: 'no-store' });
    if (!response.ok) return null;
    return (await response.json()) as BackendInquiries;
  } catch {
    return null;
  }
}

export async function loadNovemberBackendInquiries(): Promise<NovemberBackendInquiries | null> {
  try {
    const response = await fetch(dataUrl('november-backend-inquiries.json'), { cache: 'no-store' });
    if (!response.ok) return null;
    return (await response.json()) as NovemberBackendInquiries;
  } catch {
    return null;
  }
}

export async function loadFollowUpData(storeKey: string = 'luojiang'): Promise<FollowUpData | null> {
  try {
    const fileName = storeKey === 'yiliusheng'
      ? dataUrl('follow-up-data-yiliusheng.json')
      : storeKey === 'chuangyu'
        ? dataUrl('follow-up-data-chuangyu.json')
        : dataUrl('follow-up-data.json');
    const response = await fetch(fileName, { cache: 'no-store' });
    if (!response.ok) return null;
    return (await response.json()) as FollowUpData;
  } catch {
    return null;
  }
}

export async function loadAllStoresFollowUpData(): Promise<AllStoresFollowUpData | null> {
  try {
    const response = await fetch(dataUrl('follow-up-data-all.json'), { cache: 'no-store' });
    if (!response.ok) return null;
    return (await response.json()) as AllStoresFollowUpData;
  } catch {
    return null;
  }
}

export async function loadCustomerSegmentationData(storeKey: string = 'all'): Promise<CustomerSegmentationData | null> {
  try {
    const fileName = storeKey === 'all' ? dataUrl('customer-segmentation-all.json') : dataUrl(`customer-segmentation-${storeKey}.json`);
    const response = await fetch(fileName, { cache: 'no-store' });
    if (!response.ok) return null;
    return (await response.json()) as CustomerSegmentationData;
  } catch {
    return null;
  }
}

