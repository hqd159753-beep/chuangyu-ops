const fs = require('fs');
const md = 'C:/Users/HQDGG/AccioWork/2026-12-09-10-33-09-246-0609a34f/deliveries/20261209/ca-20261209-154730/.direct_answer.2dc3faa1-35d9-48a5-ab26-77ea31628d56.md';
const text = fs.readFileSync(md, 'utf8');
const rows = [];
for (const line of text.split(/\r?\n/)) {
  const t = line.trim();
  if (!/^\d+｜/.test(t)) continue;
  const p = t.split('｜');
  if (p.length < 10) continue;
  const tail = p.slice(9).join('｜');
  let inquiryId = null;
  let inquiryEvidence = '未发现明确询盘卡片证据';
  const idMatch = tail.match(/^(.+?)（消息正文）$/);
  if (idMatch) {
    inquiryId = idMatch[1];
    inquiryEvidence = '消息正文明确写出 inquiry_id';
  } else if (/^未返回/.test(tail)) {
    inquiryEvidence = '消息显示 Inquiry Card，未返回 inquiry_id';
  }
  rows.push({
    sequence: Number(p[0]),
    recordType: p[1],
    contactName: p[2],
    countryCode: p[3],
    contactAliId: p[4],
    sellerName: p[5],
    sellerAliId: p[6],
    conversationModifyTime: p[7],
    conversationId: p[8],
    inquiryId,
    inquiryEvidence,
  });
}
if (rows.length !== 115) throw new Error(`解析外部客户会话数量异常: ${rows.length}`);
const doc = {
  schemaVersion: 'chuangyu-ops-backend-inquiries-v1',
  storeKey: 'luojiang',
  storeName: 'Quanzhou City Luojiang District Shuangyang Ajie Department Store',
  source: {
    system: 'Alibaba.com OneTalk 会话/消息后台',
    evidenceFile: md,
    period: { start: '2026-12-03T00:00:00+08:00', endExclusive: '2026-12-10T00:00:00+08:00' },
    capturedAt: '2026-12-09T07:00:00+08:00',
    excludedAssistantEva: 6,
  },
  counts: { totalConversationsRead: 122, totalMessagesRead: 2275, externalCustomerSessions: 115, unlinkedRecords: 1, excludedAssistantEva: 6 },
  fields: ['contactName', 'countryCode', 'contactAliId', 'sellerName', 'sellerAliId', 'conversationModifyTime', 'conversationId', 'inquiryId'],
  records: rows,
  unlinkedRecords: [{
    conversationId: '133198986398-2216102729888#11011', sellerName: 'Lilla Wei', sellerAliId: '2216102729888',
    contactName: null, contactAliId: null, countryCode: null, conversationModifyTime: null,
    recordType: '未关联记录', status: '字段缺失，未计入外部客户会话', reason: '后台仅返回会话 ID 和负责人，缺少客户名称及客户标识',
  }],
  boundaries: [
    '该数据集是独立后台会话明细，不写入或覆盖 2026 年 11 月 visitor_detail 询盘行。',
    'conversationId 不转换为 visitor_id 或 inquiry_id。',
    '不使用日期、国家、关键词、客户名称相似度或统计名进行跨系统替代匹配。',
  ],
};
fs.writeFileSync('public/backend-inquiries.json', JSON.stringify(doc, null, 2), 'utf8');
console.log(`BACKEND_DATASET_OK records=${rows.length} unlinked=1 path=public/backend-inquiries.json`);
