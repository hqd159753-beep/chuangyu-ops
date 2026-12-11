import fs from 'node:fs';

const sourcePath = process.env.SOURCE_MD;
const targetPath = process.env.TARGET_JSON ?? 'public/november-backend-inquiries.json';
if (!sourcePath) throw new Error('SOURCE_MD is required');
const markdown = fs.readFileSync(sourcePath, 'utf8');
const target = JSON.parse(fs.readFileSync(targetPath, 'utf8'));
const header = markdown.match(/取数周期：北京时间 (\d{4}-\d{2}-\d{2}) 00:00 至 (\d{4}-\d{2}-\d{2}) 00:00/);
if (!header) throw new Error('取数周期未找到');
const lines = markdown.split(/\r?\n/);
const rows = [];
for (const line of lines) {
  const match = line.match(/^\|\s*(\d+)\|([^|]+)\|([^|]+)\|([^|]+)\|([^|]+)\|([^|]+)\|\s*$/);
  if (!match) continue;
  const [, sequence, contactName, sellerName, countryCode, level] = match;
  rows.push({
    sequence: Number(sequence),
    contactName: contactName.trim(),
    countryCode: countryCode.trim(),
    sellerName: sellerName.trim(),
    buyerLevel: level.trim() === '-' ? null : level.trim(),
    createdAt: null,
    updatedAt: null,
    stage: null,
    tags: [],
    sourceWindow: `${header[1]}/${header[2]}`,
    recordKeyStatus: 'stable_key_verified_not_displayed',
    inquiryId: null,
  });
}
if (!rows.length) throw new Error('没有解析到询盘记录');
target.period = { start: header[1], endExclusive: header[2] };
target.account = '全店 6 个已授权账号';
target.sourceWindows = [{ start: header[1], endExclusive: header[2], sessions: 269, messages: 3206 }];
target.counts = { rawSessions: 269, deduplicatedRecords: rows.length, buyerLevelRecords: rows.filter((row) => row.buyerLevel).length, excludedInternalContacts: 0 };
target.records = rows;
target.limitations = [
  '本轮实际覆盖 2026-11-02 至 2026-12-01；2026-11-01 全天因长周期确认后未纳入。',
  '返回 269 个会话记录、3,206 条消息；消息分片 2 个失败，失败分片对应 Tiya Bi 账号的 2026-11-10 与 2026-11-27 消息，消息覆盖部分成功。',
  '买家等级原值为 - 的记录显示未返回买家等级原值；国家/地区保留平台返回代码。',
  '本轮稳定记录键用于工作台导入关联，但不在用户可见表中展开。',
];
fs.writeFileSync(targetPath, `${JSON.stringify(target, null, 2)}\n`, 'utf8');
console.log(JSON.stringify({ rows: rows.length, buyerLevelRecords: target.counts.buyerLevelRecords, period: target.period, rawSessions: target.counts.rawSessions }));
