const fs = require('fs');
const src = fs.readFileSync('src/App.tsx', 'utf8');
const checks = ['店铺账号', 'item.accountId', 'alibaba:1203e104944c', 'alibaba:21fccaa66e37', 'alibaba:9794554852c7', 'ALL_LINKED_ACCOUNTS'];
for (const check of checks) if (!src.includes(check)) throw new Error(`缺少页面标识: ${check}`);
if (src.includes("{item.key === 'all' ? '全部店铺' : item.shortName}")) throw new Error('询盘店铺下拉仍使用中文简称');
console.log('ACCOUNT_LABEL_VERIFY_OK inquiryStoreUsesLinkedAccount=true chineseShortNameInInquirySelect=false');
