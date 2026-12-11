const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const files = [
  ['luojiang', 'public/follow-up-data.json'],
  ['yiliusheng', 'public/follow-up-data-yiliusheng.json'],
  ['chuangyu', 'public/follow-up-data-chuangyu.json'],
];
const tierDefinitions = [
  { key: 'L0', label: '观察', description: '暂未形成明确采购信号' },
  { key: 'L1', label: '初步需求', description: '已有接触或待确认需求' },
  { key: 'L2', label: '明确需求', description: '需求阶段，需补齐规格或报价' },
  { key: 'L3', label: '高意向', description: '报价、订单推进、待支付或明确意向' },
  { key: 'L4', label: '成交/复购', description: '已成交、已下单、已收货或复购信号' },
  { key: 'UNASSIGNED', label: '未分档', description: '证据不足，等待人工确认' },
];
const read = (rel) => JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8'));
const normalize = (value) => String(value || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
function aiTier(record) {
  const text = (record.tags || []).join(';');
  const stage = String(record.stage || '');
  if (/已成交|已下单|已收货|老客户复购|成交客户|复购/.test(text)) return ['L4', '快照标签包含成交、下单、收货或复购信号'];
  if (/待支付|待付款|有意向|优质商机|高意向|已发货/.test(text) || /QUOTATION|ORDER_PROGRESS|ORDER_FULFILLMENT/.test(stage)) return ['L3', '快照标签或阶段包含报价、订单推进、待支付或高意向信号'];
  if (/大货客户|样品单/.test(text) || stage === 'REQUIREMENT') return ['L2', '快照阶段为需求或标签包含大货/样品信号'];
  if (record.candidate || record.unread) return ['L1', '存在候选或未读快照信号'];
  return ['L0', '当前快照未返回明确采购信号'];
}
function buildStore(storeKey, rel) {
  const source = read(rel);
  const map = new Map();
  let excluded = 0;
  for (const item of source.records || []) {
    const customer = String(item.customer || '');
    if (customer.trim().toLowerCase() === 'assistant eva') { excluded++; continue; }
    const customerKey = `${storeKey}:${normalize(customer)}`;
    if (!map.has(customerKey)) {
      map.set(customerKey, {
        id: customerKey, customerKey, customer,
        country: item.country || '', owner: item.owner || '',
        sourceStoreKey: storeKey, sourceStoreName: source.scope.store,
        sourceRecordIds: [], lastActiveTime: item.lastActiveTime || '',
        stage: item.stage || '', tags: [], unread: false, candidate: false,
        aiTier: 'UNASSIGNED', aiTierReason: '', manualTier: null,
        manualStatus: 'unconfirmed', evidence: ['OneTalk 会话快照'],
      });
    }
    const row = map.get(customerKey);
    row.sourceRecordIds.push(String(item.id));
    if (String(item.lastActiveTime || '') > String(row.lastActiveTime || '')) {
      row.lastActiveTime = item.lastActiveTime || '';
      row.stage = item.stage || '';
      row.owner = item.owner || '';
      row.country = item.country || '';
    }
    row.unread = row.unread || Boolean(item.unread);
    row.candidate = row.candidate || Boolean(item.candidate);
    for (const tag of item.tags || []) if (tag && !row.tags.includes(tag)) row.tags.push(tag);
    [row.aiTier, row.aiTierReason] = aiTier(row);
  }
  return {
    storeKey, store: source.scope.store, accountScope: source.scope.accountScope,
    timeRange: source.scope.timeRange, records: [...map.values()],
    excludedInternalContacts: excluded,
    retrievedConversationSnapshots: source.retrievedDatasets.conversations,
  };
}
const stores = files.map(([key, rel]) => buildStore(key, rel));
const fieldAvailability = { customer: true, country: true, owner: true, lastActiveTime: true, stage: true, tags: true, officialCustomerId: false, company: false, officialTier: false, manualTier: true };
const limitations = [
  '客户键为“店铺 + 客户名称”组合键，不是官方客户 ID；不跨店合并同名客户。',
  'AI 建议档位依据当前 OneTalk 会话快照的 stage、tags、unread、candidate 字段派生，不是官方客户等级。',
  '人工分档初始为空；页面确认后保存在当前浏览器，不写入 Alibaba.com 后台。',
  'Assistant Eva 等提醒卡联系人未计入外部客户分档记录，保留为排除计数供人工核验。',
];
function output(rel, scope, records, excluded, storeSummary) {
  const result = { schemaVersion: 'customer-segmentation/v1', tierDefinitions, scope, records, excludedInternalContacts: excluded, storeSummary, fieldAvailability, limitations };
  fs.writeFileSync(path.join(root, rel), JSON.stringify(result, null, 2), 'utf8');
}
for (const store of stores) {
  output(`public/customer-segmentation-${store.storeKey}.json`, { storeKey: store.storeKey, store: store.store, accountScope: store.accountScope, timeRange: store.timeRange }, store.records, store.excludedInternalContacts, []);
}
const allRecords = stores.flatMap((store) => store.records);
const summary = stores.map((store) => ({ storeKey: store.storeKey, store: store.store, records: store.records.length, excludedInternalContacts: store.excludedInternalContacts, conversationSnapshots: store.retrievedConversationSnapshots }));
output('public/customer-segmentation-all.json', { storeKey: 'all', store: '全部店铺', accountScope: '三家店铺当前已接入会话快照', timeRange: { timezone: 'Asia/Shanghai', start: '2026-12-04 00:00:00', end: '2026-12-10 23:59:59' } }, allRecords, stores.reduce((sum, store) => sum + store.excludedInternalContacts, 0), summary);
console.log(`CUSTOMER_DATA_OK allRecords=${allRecords.length} stores=${stores.length}`);
