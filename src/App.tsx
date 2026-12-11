import { useEffect, useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import { loadAllStoresFollowUpData, loadBackendInquiries, loadCustomerSegmentationData, loadDecemberInquiries, loadFollowUpData, loadNovemberBackendInquiries, loadNovemberInquiries, loadOperationsSnapshot, type AllStoresFollowUpData, type BackendInquiries, type BackendInquiryRecord, type CustomerSegmentationData, type CustomerTierKey, type DecemberInquiries, type FollowUpData, type FollowUpRecord, type NovemberBackendInquiryRecord, type NovemberBackendInquiries, type NovemberInquiryRow, type NovemberInquiries, type Snapshot } from './dataAdapter';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  BrainCircuit,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Database,
  Download,
  FileSpreadsheet,
  Filter,
  Upload,
  LayoutDashboard,
  ListFilter,
  LogOut,
  Mail,
  Menu,
  MoreHorizontal,
  Plus,
  RefreshCw,
  Search,
  Settings2,
  ShieldCheck,
  Sparkles,
  Target,
  Trash2,
  UserPlus,
  Users,
  WalletCards,
} from 'lucide-react';

type StoreKey = 'all' | 'chuangyu' | 'yiliusheng' | 'luojiang';
type PageName = '总览工作台' | '商机跟进' | '业务询盘诊断' | '客户分档' | '订单履约' | '业绩目标' | '周度复盘' | '沉睡客户' | '邮件营销' | '数据接入' | '系统配置';
type AccountRole = 'admin' | 'owner';
type AccountAction = 'view' | 'import' | 'edit' | 'delete';
type Account = { id: string; username: string; displayName: string; password: string; role: AccountRole; owner: string; active: boolean; stores: StoreKey[]; pages: PageName[]; actions: AccountAction[]; months: string[] };
const authorizedOwners = ['Lilla Wei', 'Peak You', 'Lilla wei', 'Viya Bi', 'Bonnie He', 'Peng Sarah'];
const allPageNames: PageName[] = ['总览工作台', '商机跟进', '业务询盘诊断', '客户分档', '订单履约', '业绩目标', '周度复盘', '沉睡客户', '邮件营销', '数据接入', '系统配置'];
const defaultAccounts: Account[] = [
  { id: 'admin-default', username: 'admin', displayName: '管理员', password: 'admin123', role: 'admin', owner: '', active: true, stores: ['all', 'chuangyu', 'yiliusheng', 'luojiang'], pages: allPageNames, actions: ['view', 'import', 'edit', 'delete'], months: ['all'] },
  ...authorizedOwners.map((owner, index) => ({ id: `owner-${index}`, username: owner.toLowerCase().replace(/[^a-z0-9]+/g, '-'), displayName: owner, password: '123456', role: 'owner' as const, owner, active: true, stores: ['chuangyu', 'yiliusheng', 'luojiang'] as StoreKey[], pages: ['总览工作台', '商机跟进', '业务询盘诊断', '客户分档'] as PageName[], actions: ['view'] as AccountAction[], months: ['all'] })),
];
const readAccounts = (): Account[] => { try { const parsed = JSON.parse(window.localStorage.getItem('chuangyu-ops:accounts') || 'null'); return Array.isArray(parsed) && parsed.length ? parsed : defaultAccounts; } catch { return defaultAccounts; } };

type StoreMeta = { key: StoreKey; name: string; shortName: string; accountId: string; verified: boolean; sellerIds?: string[] };
const stores: StoreMeta[] = [
  { key: 'all', name: '全部店铺', shortName: '三店总览', accountId: 'ALL_LINKED_ACCOUNTS', verified: true },
  { key: 'chuangyu', name: 'Quanzhou Chuangyu Textile Co., Ltd.', shortName: 'Quanzhou', accountId: 'alibaba:1203e104944c', verified: true, sellerIds: ['alibaba:1203e104944c'] },
  { key: 'yiliusheng', name: 'Quanzhou Yiliusheng Technology Co., Ltd.', shortName: '亿利盛', accountId: 'alibaba:21fccaa66e37', verified: true, sellerIds: ['alibaba:21fccaa66e37'] },
  { key: 'luojiang', name: 'Quanzhou City Luojiang District Shuangyang Ajie Department Store', shortName: '罗江', accountId: 'alibaba:9794554852c7', verified: true, sellerIds: ['alibaba:9794554852c7'] },
];
const pageToHash: Record<PageName, string> = {
  总览工作台: 'overview',
  商机跟进: 'opportunities',
  业务询盘诊断: 'inquiry-diagnosis',
  客户分档: 'customers',
  订单履约: 'orders',
  业绩目标: 'targets',
  周度复盘: 'weekly',
  沉睡客户: 'sleeping',
  邮件营销: 'email',
  数据接入: 'data',
  系统配置: 'settings',
};
const hashToPage = Object.fromEntries(Object.entries(pageToHash).map(([page, hash]) => [hash, page])) as Record<string, PageName>;
const workspacePages: Array<{ label: PageName; icon: typeof LayoutDashboard; badge?: string }> = [
  { label: '总览工作台', icon: LayoutDashboard },
  { label: '商机跟进', icon: ListFilter, badge: '12' },
  { label: '业务询盘诊断', icon: BrainCircuit },
  { label: '客户分档', icon: Users },
  { label: '订单履约', icon: WalletCards, badge: '3' },
  { label: '业绩目标', icon: Target },
  { label: '周度复盘', icon: RefreshCw },
  { label: '沉睡客户', icon: Clock3 },
  { label: '邮件营销', icon: Mail },
];
const systemPages: Array<{ label: PageName; icon: typeof Database }> = [
  { label: '数据接入', icon: Database },
  { label: '系统配置', icon: Settings2 },
];
const pageDescriptions: Record<PageName, string> = {
  总览工作台: '统一查看店铺经营、聊天和运营动作状态',
  商机跟进: '按当前数据范围查看跟进队列和节点提醒',
  业务询盘诊断: '筛选询盘、查看会话证据并生成业务诊断',
  客户分档: '管理客户分档口径，区分 AI 建议与人工确认',
  订单履约: '查看订单履约风险和当前可用订单统计',
  业绩目标: '查看目标进度与团队执行情况',
  周度复盘: '按店铺汇总本周经营事实和待改进事项',
  沉睡客户: '识别长期未跟进客户并安排唤醒动作',
  邮件营销: '准备营销人群和邮件任务，等待邮件数据接入',
  数据接入: '查看数据集覆盖、证据和未接入字段',
  系统配置: '管理工作台权限、审计和基础配置',
};

const emptyReason = '当前数据源未提供可核实的明细记录';
const DEFAULT_DATE_FROM = '2026-11-01';
const DEFAULT_DATE_TO = '2026-12-01';
const COUNTRY_NAMES: Record<string, string> = {
  AR: '阿根廷', AU: '澳大利亚', AT: '奥地利', BE: '比利时', BR: '巴西', CA: '加拿大', CN: '中国', DK: '丹麦', EC: '厄瓜多尔', ES: '西班牙', FR: '法国', GB: '英国', UK: '英国', ID: '印度尼西亚', IN: '印度', IT: '意大利', JP: '日本', KR: '韩国', MA: '摩洛哥', MY: '马来西亚', MX: '墨西哥', MQ: '马提尼克', MV: '马尔代夫', SO: '索马里', NL: '荷兰', PA: '巴拿马', PE: '秘鲁', PH: '菲律宾', PR: '波多黎各', RU: '俄罗斯', SA: '沙特阿拉伯', SE: '瑞典', SG: '新加坡', TH: '泰国', TR: '土耳其', TW: '中国台湾', UA: '乌克兰', US: '美国', VN: '越南', ZA: '南非', AE: '阿联酋', NZ: '新西兰', PT: '葡萄牙', CH: '瑞士', DE: '德国', IL: '以色列', NG: '尼日利亚', BD: '孟加拉国', PK: '巴基斯坦', EG: '埃及', CO: '哥伦比亚', CL: '智利', CR: '哥斯达黎加', DO: '多米尼加', GT: '危地马拉', HN: '洪都拉斯', JM: '牙买加', KZ: '哈萨克斯坦', QA: '卡塔尔', KW: '科威特', OM: '阿曼', BH: '巴林', IQ: '伊拉克', JO: '约旦', LB: '黎巴嫩', LK: '斯里兰卡', NP: '尼泊尔', KH: '柬埔寨', MM: '缅甸', LA: '老挝', MN: '蒙古', FJ: '斐济', IE: '爱尔兰', NO: '挪威', FI: '芬兰', PL: '波兰', CZ: '捷克', HU: '匈牙利', RO: '罗马尼亚', BG: '保加利亚', RS: '塞尔维亚', HR: '克罗地亚', SI: '斯洛文尼亚', SK: '斯洛伐克', EE: '爱沙尼亚', LV: '拉脱维亚', LT: '立陶宛', BY: '白俄罗斯', AZ: '阿塞拜疆', GE: '格鲁吉亚', UZ: '乌兹别克斯坦', KE: '肯尼亚', GH: '加纳', TZ: '坦桑尼亚', UG: '乌干达', ET: '埃塞俄比亚', CM: '喀麦隆', SN: '塞内加尔', TN: '突尼斯', DZ: '阿尔及利亚', LY: '利比亚', MU: '毛里求斯', SC: '塞舌尔', MG: '马达加斯加', ZW: '津巴布韦', BM: '百慕大', KY: '开曼群岛', VG: '英属维尔京群岛', VI: '美属维尔京群岛', UNKNOWN: '未返回', '': '未返回', null: '未返回', undefined: '未返回',
};
const countryName = (code?: string | null) => code ? COUNTRY_NAMES[code.toUpperCase()] ?? code : '未返回';
const metricValue = (value: number | null, prefix = '') => value === null ? '待同步' : `${prefix}${value.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;

type ImportTarget = '经营快照' | '商机跟进' | '业务询盘诊断' | '客户分档' | '订单履约' | '业绩目标' | '周度复盘' | '沉睡客户' | '邮件营销';
type ImportScope = 'current-store' | 'all-stores';
type ImportMode = 'append' | 'replace';
type ImportRecord = Record<string, unknown>;
type ImportMonth = { key: string; label: string };
const importMonths: ImportMonth[] = Array.from({ length: 24 }, (_, index) => { const date = new Date(2025, 11 - index, 1); const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`; return { key, label: `${date.getFullYear()}年${date.getMonth() + 1}月` }; });
const importDefaultMonth = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`;
type ImportPreview = { fileName: string; fileType: 'JSON' | 'CSV' | 'Excel'; headers: string[]; rows: ImportRecord[]; invalidRows: number; error?: string };
const importTargets: ImportTarget[] = ['经营快照', '商机跟进', '业务询盘诊断', '客户分档', '订单履约', '业绩目标', '周度复盘', '沉睡客户', '邮件营销'];
const importTargetForPage = (page: PageName): ImportTarget => page === '总览工作台' ? '经营快照' : importTargets.includes(page as ImportTarget) ? page as ImportTarget : '业务询盘诊断';
const importStorageKey = (target: ImportTarget, scope: ImportScope, storeKey: StoreKey, month: string) => `chuangyu-ops:import:${target}:${month}:${scope}:${scope === 'current-store' ? storeKey : 'all'}`;

function parseCsv(text: string): ImportRecord[] {
  const lines = text.replace(/^\\uFEFF/, '').split(/\\r?\\n/).filter((line) => line.trim());
  if (!lines.length) return [];
  const parseLine = (line: string) => { const cells: string[] = []; let cell = ''; let quoted = false; for (let index = 0; index < line.length; index += 1) { const char = line[index]; if (char === '"') { if (quoted && line[index + 1] === '"') { cell += '"'; index += 1; } else quoted = !quoted; } else if (char === ',' && !quoted) { cells.push(cell.trim()); cell = ''; } else cell += char; } cells.push(cell.trim()); return cells; };
  const headers = parseLine(lines[0]);
  return lines.slice(1).map((line) => { const cells = parseLine(line); return headers.reduce<ImportRecord>((record, header, index) => ({ ...record, [header || `字段${index + 1}`]: cells[index] ?? '' }), {}); });
}

async function parseImportFile(file: File): Promise<ImportPreview> {
  const extension = file.name.split('.').pop()?.toLowerCase();
  try {
    if (extension === 'json') { const parsed = JSON.parse(await file.text()); const rows = Array.isArray(parsed) ? parsed : Array.isArray(parsed.records) ? parsed.records : [parsed]; const normalized: ImportRecord[] = rows.filter((row: unknown): row is ImportRecord => Boolean(row) && typeof row === 'object'); const headers = Array.from(new Set(normalized.flatMap((row: ImportRecord) => Object.keys(row)))).slice(0, 30) as string[]; return { fileName: file.name, fileType: 'JSON', headers, rows: normalized, invalidRows: rows.length - normalized.length }; }
    if (extension === 'csv') { const rows = parseCsv(await file.text()); return { fileName: file.name, fileType: 'CSV', headers: rows.length ? Object.keys(rows[0]) : [], rows, invalidRows: 0 }; }
    if (extension === 'xlsx' || extension === 'xls') { const workbook = XLSX.read(await file.arrayBuffer(), { type: 'array' }); const sheet = workbook.Sheets[workbook.SheetNames[0]]; const rows = (XLSX.utils.sheet_to_json<ImportRecord>(sheet, { defval: '' })); return { fileName: file.name, fileType: 'Excel', headers: rows.length ? Object.keys(rows[0]) : [], rows, invalidRows: 0 }; }
    return { fileName: file.name, fileType: 'CSV', headers: [], rows: [], invalidRows: 0, error: '仅支持 JSON、CSV、Excel（.xlsx / .xls）文件' };
  } catch { return { fileName: file.name, fileType: extension === 'json' ? 'JSON' : extension === 'csv' ? 'CSV' : 'Excel', headers: [], rows: [], invalidRows: 0, error: '文件解析失败，请检查文件格式和内容' }; }
}

function LoginPage({ onLogin, accounts }: { onLogin: (account: Account) => void; accounts: Account[] }) {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('admin123');
  const [error, setError] = useState('');
  const submit = (event: React.FormEvent) => { event.preventDefault(); const account = accounts.find((item) => item.username === username.trim() && item.password === password && item.active); if (!account) { setError('账号、密码错误或账号已停用'); return; } onLogin(account); };
  return <div className="login-shell"><form className="login-card" onSubmit={submit}><div className="brand-lockup login-brand"><div className="brand-mark"><Sparkles size={17} /></div><div><strong>创煜运营中枢</strong><span>AI OPERATIONS DESK</span></div></div><span className="panel-kicker">SECURE WORKSPACE</span><h1>登录工作台</h1><p>管理员查看全部数据，负责人仅查看本人负责的询盘。</p><label>账号<input autoFocus value={username} onChange={(event) => setUsername(event.target.value)} placeholder="请输入账号" /></label><label>密码<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="请输入密码" /></label>{error && <div className="login-error">{error}</div>}<button className="primary-button login-submit" type="submit">登录</button><small>演示管理员：admin / admin123 · 负责人初始密码：123456</small></form></div>;
}

function App() {
  const [accounts, setAccounts] = useState<Account[]>(readAccounts);
  const [currentUser, setCurrentUser] = useState<Account | null>(() => { try { const id = window.sessionStorage.getItem('chuangyu-ops:session'); return id ? readAccounts().find((item) => item.id === id) ?? null : null; } catch { return null; } });
  const [active, setActive] = useState<PageName>('总览工作台');
  const [storeKey, setStoreKey] = useState<StoreKey>('all');
  const [query, setQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [notice, setNotice] = useState('');
  const [period, setPeriod] = useState('本月');
  const [ownerFilter, setOwnerFilter] = useState('all');
  const [countryFilter, setCountryFilter] = useState('all');
  const [buyerLevelFilter, setBuyerLevelFilter] = useState('all');
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [novemberInquiries, setNovemberInquiries] = useState<NovemberInquiries | null>(null);
  const [decemberInquiries, setDecemberInquiries] = useState<DecemberInquiries | null>(null);
  const [novemberBackendInquiries, setNovemberBackendInquiries] = useState<NovemberBackendInquiries | null>(null);
  const [backendInquiries, setBackendInquiries] = useState<BackendInquiries | null>(null);
  const [followUpData, setFollowUpData] = useState<FollowUpData | null>(null);
  const [yiliushengFollowUpData, setYiliushengFollowUpData] = useState<FollowUpData | null>(null);
  const [chuangyuFollowUpData, setChuangyuFollowUpData] = useState<FollowUpData | null>(null);
  const [allStoresFollowUpData, setAllStoresFollowUpData] = useState<AllStoresFollowUpData | null>(null);
  const [customerSegmentationData, setCustomerSegmentationData] = useState<CustomerSegmentationData | null>(null);
  const [loading, setLoading] = useState(false);
  const [snapshotLoading, setSnapshotLoading] = useState(true);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [showImportDialog, setShowImportDialog] = useState(false);
  const [importTarget, setImportTarget] = useState<ImportTarget>(() => importTargetForPage(active));
  const [importMonth, setImportMonth] = useState(importDefaultMonth);
  const [importScope, setImportScope] = useState<ImportScope>('current-store');
  const [importMode, setImportMode] = useState<ImportMode>('append');
  const [importPreview, setImportPreview] = useState<ImportPreview | null>(null);
  const [importBusy, setImportBusy] = useState(false);
  const importInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const syncPage = () => {
      const hash = window.location.hash.replace(/^#\/?/, '');
      const page = hashToPage[hash];
      if (page) setActive(page);
    };
    syncPage();
    window.addEventListener('hashchange', syncPage);
    void Promise.all([loadOperationsSnapshot(), loadNovemberInquiries(), loadDecemberInquiries(), loadNovemberBackendInquiries(), loadBackendInquiries(), loadFollowUpData('luojiang'), loadFollowUpData('yiliusheng'), loadFollowUpData('chuangyu'), loadAllStoresFollowUpData(), loadCustomerSegmentationData('all')]).then(([nextSnapshot, nextInquiries, nextDecemberInquiries, nextNovemberBackendInquiries, nextBackendInquiries, nextFollowUpData, nextYiliushengFollowUpData, nextChuangyuFollowUpData, nextAllStoresFollowUpData, nextCustomerSegmentationData]) => { setSnapshot(nextSnapshot); setNovemberInquiries(nextInquiries); setDecemberInquiries(nextDecemberInquiries); setNovemberBackendInquiries(nextNovemberBackendInquiries); setBackendInquiries(nextBackendInquiries); setFollowUpData(nextFollowUpData); setYiliushengFollowUpData(nextYiliushengFollowUpData); setChuangyuFollowUpData(nextChuangyuFollowUpData); setAllStoresFollowUpData(nextAllStoresFollowUpData); setCustomerSegmentationData(nextCustomerSegmentationData); }).finally(() => setSnapshotLoading(false));
    return () => window.removeEventListener('hashchange', syncPage);
  }, []);

  if (!currentUser) return <LoginPage accounts={accounts} onLogin={(account) => { window.sessionStorage.setItem('chuangyu-ops:session', account.id); setCurrentUser(account); setStoreKey(account.stores.includes('all') ? 'all' : account.stores[0] ?? 'all'); }} />;
  const permittedPages = currentUser.role === 'admin' ? allPageNames : currentUser.pages;
  const visibleStoreKeys = currentUser.role === 'admin' ? stores.map((item) => item.key) : currentUser.stores;
  const visibleStores = stores.filter((item) => visibleStoreKeys.includes(item.key));
  const effectiveStoreKey = visibleStoreKeys.includes(storeKey) ? storeKey : visibleStoreKeys[0] ?? 'all';
  const selectedStore = stores.find((item) => item.key === effectiveStoreKey) ?? stores[0];
  useEffect(() => { if (!permittedPages.includes(active)) setActive(permittedPages[0] ?? '总览工作台'); }, [active, permittedPages]);
  const selectedSnapshot = effectiveStoreKey === 'all' ? snapshot?.aggregate : snapshot?.stores.find((item) => item.storeKey === effectiveStoreKey);
  const stats = selectedSnapshot?.statistics.storeOverview;
  const chat = selectedSnapshot?.statistics.chat;
  const messages = selectedSnapshot?.statistics.messages;
  const isAvailable = Boolean(selectedSnapshot) && (effectiveStoreKey === 'all' || selectedStore.verified);
  const verifiedCount = snapshot?.stores.filter((item) => item.storeKey !== 'all').length ?? 0;
  const inquirySyncedCount = novemberInquiries?.scopes.filter((item) => item.status === 'synced').length ?? 0;
  const selectedInquirySynced = storeKey !== 'all' && novemberInquiries?.scopes.some((item) => item.storeKey === storeKey && item.status === 'synced');
  const scopeText = storeKey === 'all'
    ? `全部店铺（经营数据已核实 ${verifiedCount} / 3 · 询盘明细已同步 ${inquirySyncedCount} / 3）`
    : `${selectedStore.shortName} · ${selectedStore.verified ? '经营数据已核实' : '待授权同步'} · ${storeKey === 'chuangyu' && decemberInquiries ? '12月询盘已核验（0条记录）' : selectedInquirySynced ? '询盘明细已同步' : '询盘明细待同步'}`;
  const scopeAvailable = isAvailable;
  const scopeLoading = snapshotLoading;

  const toast = (message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(''), 2800);
  };
  const go = (page: PageName) => {
    if (!permittedPages.includes(page)) { toast('当前账号没有该功能权限'); return; }
    setActive(page);
    setMobileNavOpen(false);
    window.location.hash = `/${pageToHash[page]}`;
  };
  const refresh = () => {
    setLoading(true);
    window.setTimeout(() => {
      setLoading(false);
      toast('数据范围已刷新，未接入字段仍保持待同步');
    }, 650);
  };

  const currentMetrics = useMemo(() => {
    if (!isAvailable || !stats || !chat || !messages) return null;
    return {
      gmv: stats.gmvUsd,
      leads: stats.businessLeads,
      inquiries: stats.inquiries,
      orders: stats.orders,
      conversations: chat.activeConversations,
      messages: messages.messageRows,
      buyerMessages: messages.buyerMessages,
      days: stats.days,
    };
  }, [chat, isAvailable, messages, stats]);

  const filteredScope = [
    scopeText,
    query.trim() ? `搜索“${query.trim()}”` : '',
    ownerFilter !== 'all' ? `负责人：${ownerFilter}` : '',
    countryFilter !== 'all' ? `国家/地区：${countryFilter}` : '',
    buyerLevelFilter !== 'all' ? `买家等级：${buyerLevelFilter}` : '',
  ].filter(Boolean).join(' · ');
  const applyFilters = () => {
    setShowFilters(true);
    toast('筛选条件已应用到当前页面');
  };
  const openImportDialog = (target = importTargetForPage(active)) => {
    setImportTarget(target);
    setImportMonth(importDefaultMonth);
    setImportScope(storeKey === 'all' ? 'all-stores' : 'current-store');
    setImportMode('append');
    setImportPreview(null);
    setShowImportDialog(true);
  };
  const handleImportFile = async (file?: File) => {
    if (!file) return;
    setImportBusy(true);
    setImportPreview(await parseImportFile(file));
    setImportBusy(false);
  };
  const handleStoreScopeChange = (nextStoreKey: StoreKey) => {
    setStoreKey(nextStoreKey);
    setImportScope(nextStoreKey === 'all' ? 'all-stores' : 'current-store');
  };
  const commitImport = () => {
    if (!importPreview || importPreview.error || !importPreview.rows.length) return;
    const key = importStorageKey(importTarget, importScope, storeKey, importMonth);
    const previous = JSON.parse(window.localStorage.getItem(key) || '[]') as ImportRecord[];
    const next = importMode === 'append' ? [...previous, ...importPreview.rows] : importPreview.rows;
    window.localStorage.setItem(key, JSON.stringify(next));
    setShowImportDialog(false);
    toast(`${importMonth}${importTarget}已${importMode === 'append' ? '追加' : '替换'} ${importPreview.rows.length} 条，范围：${importScope === 'current-store' ? selectedStore.shortName : '全部店铺'}`);
  };

  return (
    <div className="app-shell">
      <button className="mobile-menu-button" aria-label="打开导航" onClick={() => setMobileNavOpen(true)}><Menu size={19} /></button><button className={mobileNavOpen ? 'mobile-nav-scrim visible' : 'mobile-nav-scrim'} aria-label="关闭导航" onClick={() => setMobileNavOpen(false)} /><aside className={mobileNavOpen ? 'sidebar mobile-open' : 'sidebar'}>
        <div className="brand-lockup"><div className="brand-mark"><Sparkles size={17} /></div><div><strong>创煜运营中枢</strong><span>AI OPERATIONS DESK</span></div></div>
        <div className="store-switcher"><span>当前工作店铺</span><label className="store-select-control"><span className="status-dot" /><select aria-label="选择当前工作店铺" value={storeKey} onChange={(event) => handleStoreScopeChange(event.target.value as StoreKey)}>{visibleStores.map((item) => <option key={item.key} value={item.key}>{item.shortName}</option>)}</select></label><small>{storeKey === 'all' ? '汇总视图' : selectedStore.verified ? '数据已核实' : '等待授权同步'}</small></div>
        <nav className="side-nav" aria-label="主导航">
          <span className="nav-caption">WORKSPACE</span>
{workspacePages.filter(({ label }) => permittedPages.includes(label)).map(({ label, icon: Icon, badge }) => <button key={label} className={active === label ? 'nav-item active' : 'nav-item'} onClick={() => go(label)}><Icon size={17} /><span>{label}</span>{badge && label === '商机跟进' && scopeAvailable ? <em>{badge}</em> : badge && label === '订单履约' && scopeAvailable ? <em>{badge}</em> : null}</button>)}
           <span className="nav-caption secondary-caption">SYSTEM</span>
           {systemPages.filter(({ label }) => permittedPages.includes(label)).map(({ label, icon: Icon }) => <button key={label} className={active === label ? 'nav-item active' : 'nav-item'} onClick={() => go(label)}><Icon size={17} /><span>{label}</span></button>)}

        </nav>
        <div className="sidebar-foot"><div className="avatar">{currentUser.displayName.slice(0, 1)}</div><div><strong>{currentUser.displayName}</strong><span>{currentUser.role === 'admin' ? '全局管理权限' : '负责人数据权限'}</span></div><button className="icon-button logout-button" aria-label="退出登录" onClick={() => { window.sessionStorage.removeItem('chuangyu-ops:session'); setCurrentUser(null); }}><LogOut size={15} /></button></div>
      </aside>

      <main className="main-content">
        <header className="topbar"><div><span className="breadcrumb">运营中枢 / {active}</span><h1>{active}</h1><p className="page-description">{pageDescriptions[active]}</p></div><div className="top-actions"><span className="sync-time"><span className="status-dot" /> 数据同步于 07:00</span><button className="icon-button" onClick={() => toast('暂无新的异常通知')}><Bell size={18} /><i /></button><div className="top-user"><div className="avatar small">管</div><ChevronDown size={15} /></div></div></header>
        <section className="toolbar"><div className="store-filter"><span>数据范围</span><select value={storeKey} onChange={(event) => handleStoreScopeChange(event.target.value as StoreKey)}>{visibleStores.map((item) => <option key={item.key} value={item.key}>{item.name}{item.key !== 'all' && !item.verified ? '（待同步）' : ''}</option>)}</select></div><div className="toolbar-actions"><div className="search-box"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索客户、公司或产品" /></div><button className={showFilters ? 'outline-button selected' : 'outline-button'} onClick={() => setShowFilters((value) => !value)}><Filter size={15} />筛选{showFilters && ' · 已展开'}</button><button className="outline-button" onClick={() => openImportDialog()}><Upload size={15} />导入数据</button><button className="primary-button" onClick={refresh} disabled={loading}><RefreshCw size={15} className={loading ? 'spin' : ''} />{loading ? '刷新中' : '刷新数据'}</button></div></section>
        {showFilters && <div className="filter-panel"><strong>交叉筛选</strong><span>当前范围：{scopeText}</span><label>负责人<select value={ownerFilter} onChange={(event) => setOwnerFilter(event.target.value)}><option value="all">全部负责人</option>{authorizedOwners.filter((owner, index, list) => list.indexOf(owner) === index).map((owner) => <option key={owner} value={owner}>{owner}</option>)}</select></label><label>国家 / 地区<select value={countryFilter} onChange={(event) => setCountryFilter(event.target.value)}><option value="all">全部国家/地区</option>{Object.entries(COUNTRY_NAMES).filter(([code]) => code && code !== 'UNKNOWN').slice(0, 80).map(([code, name]) => <option key={code} value={name}>{name}</option>)}</select></label><label>买家等级<select value={buyerLevelFilter} onChange={(event) => setBuyerLevelFilter(event.target.value)}><option value="all">全部等级</option><option value="L0">L0</option><option value="L1">L1</option><option value="L2">L2</option><option value="L3">L3</option><option value="L4">L4</option></select></label><button onClick={applyFilters}>应用筛选</button></div>}

        {active === '总览工作台' && <Overview currentMetrics={currentMetrics} snapshot={snapshot} scopeText={scopeText} scopeAvailable={scopeAvailable} scopeLoading={scopeLoading} scopeStoreCount={storeKey === 'all' ? verifiedCount : selectedStore.verified ? 1 : 0} go={go} toast={toast} />}
        {active === '商机跟进' && <LeadsPage currentMetrics={currentMetrics} scopeText={scopeText} scopeAvailable={scopeAvailable} scopeLoading={scopeLoading} query={query} toast={toast} storeKey={effectiveStoreKey} ownerRestriction={currentUser.role === 'admin' ? 'all' : currentUser.owner} followUpData={effectiveStoreKey === 'yiliusheng' ? yiliushengFollowUpData : effectiveStoreKey === 'chuangyu' ? chuangyuFollowUpData : followUpData} allStoresFollowUpData={allStoresFollowUpData} />}
        {active === '业务询盘诊断' && <InquiryDiagnosisPage currentMetrics={currentMetrics} scopeText={scopeText} scopeAvailable={scopeAvailable} scopeLoading={scopeLoading} snapshot={snapshot} storeKey={effectiveStoreKey} setStoreKey={setStoreKey} ownerRestriction={currentUser.role === 'admin' ? 'all' : currentUser.owner} novemberInquiries={novemberInquiries} decemberInquiries={decemberInquiries} novemberBackendInquiries={novemberBackendInquiries} backendInquiries={backendInquiries} contactOwnerRecords={effectiveStoreKey === 'all' ? (allStoresFollowUpData?.records ?? []) : effectiveStoreKey === 'yiliusheng' ? (yiliushengFollowUpData?.records ?? []) : effectiveStoreKey === 'chuangyu' ? (chuangyuFollowUpData?.records ?? []) : (followUpData?.records ?? [])} toast={toast} />}
        {active === '客户分档' && <CustomerPage currentMetrics={currentMetrics} scopeText={scopeText} scopeAvailable={scopeAvailable} scopeLoading={scopeLoading} toast={toast} storeKey={storeKey} customerData={customerSegmentationData} />}
        {active === '订单履约' && <OrdersPage currentMetrics={currentMetrics} scopeText={scopeText} scopeAvailable={scopeAvailable} scopeLoading={scopeLoading} period={period} setPeriod={setPeriod} toast={toast} />}
        {active === '业绩目标' && <GoalsPage currentMetrics={currentMetrics} scopeText={scopeText} scopeAvailable={scopeAvailable} scopeLoading={scopeLoading} toast={toast} />}
        {active === '周度复盘' && <WeeklyPage currentMetrics={currentMetrics} scopeText={scopeText} scopeAvailable={scopeAvailable} scopeLoading={scopeLoading} toast={toast} />}
        {active === '沉睡客户' && <SleepingPage currentMetrics={currentMetrics} scopeText={scopeText} scopeAvailable={scopeAvailable} scopeLoading={scopeLoading} toast={toast} />}
        {active === '邮件营销' && <EmailPage scopeText={scopeText} scopeAvailable={scopeAvailable} scopeLoading={scopeLoading} toast={toast} />}
        {active === '数据接入' && <DataPage snapshot={snapshot} storeKey={storeKey} scopeText={scopeText} scopeAvailable={scopeAvailable} scopeLoading={scopeLoading} onImport={() => openImportDialog()} />}
        {active === '系统配置' && <SettingsPage toast={toast} accounts={accounts} onAccountsChange={(next) => { setAccounts(next); window.localStorage.setItem('chuangyu-ops:accounts', JSON.stringify(next)); }} />}

        {showImportDialog && <ImportDialog activePage={active} target={importTarget} setTarget={setImportTarget} month={importMonth} setMonth={setImportMonth} scope={importScope} setScope={setImportScope} mode={importMode} setMode={setImportMode} storeKey={storeKey} setStoreKey={handleStoreScopeChange} preview={importPreview} busy={importBusy} inputRef={importInputRef} onFile={handleImportFile} onClose={() => setShowImportDialog(false)} onCommit={commitImport} />}

        <footer className="status-footer"><span><span className="status-dot" /> 系统运行正常</span><span>{filteredScope}</span><span>所有操作已记录审计日志</span></footer>
      </main>
      {notice && <div className="toast"><Sparkles size={16} />{notice}</div>}
    </div>
  );
}

type PageProps = { currentMetrics: { gmv: number; leads: number; inquiries: number; orders: number; conversations: number; messages: number; buyerMessages: number; days: number } | null; scopeText: string; scopeAvailable: boolean; scopeLoading: boolean; toast: (message: string) => void };

function ScopeBanner({ scopeText, available, loading }: { scopeText: string; available: boolean; loading: boolean }) {
  const status = loading ? '同步中' : available ? '已核实' : '待同步';
  return <div className={loading ? 'scope-banner loading' : available ? 'scope-banner' : 'scope-banner unavailable'}><div><span className="eyebrow green">CURRENT DATA SCOPE</span><strong>{scopeText}</strong><p>{loading ? '正在读取 operations-snapshot.json，请稍候。' : available ? '以下指标来自本轮已核实的 LocalData 快照。' : '该店铺尚未完成独立授权和数据同步，页面不会填充其他店铺数据。'}</p></div><span className="scope-status">{loading ? <><RefreshCw size={15} className="spin" /> {status}</> : available ? <><CheckCircle2 size={15} /> {status}</> : <><Clock3 size={15} /> {status}</>}</span></div>;
}

function MetricCard({ label, value, note, icon: Icon, warning = false }: { label: string; value: string; note: string; icon: typeof WalletCards; warning?: boolean }) {
  return <article className={warning ? 'metric-card warning' : 'metric-card'}><div className="metric-card-head"><span>{label}</span><Icon size={17} /></div><strong>{value}</strong><small>{note}</small></article>;
}

function Overview({ currentMetrics, snapshot, scopeText, scopeAvailable, scopeLoading, scopeStoreCount, go, toast }: PageProps & { snapshot: Snapshot | null; scopeStoreCount: number; go: (page: PageName) => void }) {
  const available = scopeAvailable && currentMetrics !== null;
  const sellerMessages = currentMetrics ? Math.max(0, currentMetrics.messages - currentMetrics.buyerMessages) : 0;
  const buyerMessageShare = currentMetrics && currentMetrics.messages > 0 ? Math.round((currentMetrics.buyerMessages / currentMetrics.messages) * 100) : 0;
  return <>
    <ScopeBanner scopeText={scopeText} available={available} loading={scopeLoading} />
    <section className="hero-banner"><div><span className="eyebrow green">WED · 09 DEC 2026</span><h2>早上好，当前范围<br /><strong>{available ? `${currentMetrics.leads.toLocaleString()} 条已接入商机` : '等待店铺数据同步'}</strong></h2><p>{available ? '统计、聊天和消息事实已按当前数据范围展示。' : '请选择已核实店铺，或完成该店铺授权后查看数据。'}</p><button className="text-button" onClick={() => go('商机跟进')}>进入跟进清单 <ArrowUpRight size={16} /></button></div><div className="hero-orbit"><div className="orbit-ring ring-one" /><div className="orbit-ring ring-two" /><div className="orbit-core"><Sparkles size={26} /><span>AI</span></div><div className="orbit-label label-one">已核实店铺 <b>{available ? scopeStoreCount : 0}</b></div><div className="orbit-label label-two">数据缺口 <b>{available ? '0' : '1'}</b></div></div></section>
    <section className="kpi-grid"><MetricCard label="已接入 GMV（USD）" value={metricValue(currentMetrics?.gmv ?? null, '$')} note={available ? `${currentMetrics.days} 天经营覆盖` : emptyReason} icon={WalletCards} /><MetricCard label="已接入商机量" value={metricValue(currentMetrics?.leads ?? null)} note={available ? `${currentMetrics.inquiries} 条询盘 · ${currentMetrics.orders} 单订单` : emptyReason} icon={Users} /><MetricCard label="已接入聊天会话" value={metricValue(currentMetrics?.conversations ?? null)} note={available ? `${currentMetrics.messages.toLocaleString()} 条消息 · 买家 ${currentMetrics.buyerMessages} 条` : emptyReason} icon={AlertTriangle} warning /><MetricCard label="数据覆盖状态" value={snapshot ? (available ? '已就绪' : '待同步') : '加载中'} note={scopeLoading ? '正在读取 operations-snapshot.json' : scopeAvailable ? '4 个数据集 · 证据已留存' : '当前范围未生成可用证据'} icon={ShieldCheck} /></section>
    <section className="dashboard-grid"><div className="panel"><div className="panel-head"><div><span className="panel-kicker">FOLLOW-UP QUEUE</span><h3>今日待跟进</h3></div><button className="link-button" onClick={() => go('商机跟进')}>查看全部 <ArrowUpRight size={15} /></button></div>{available ? <div className="overview-data-grid"><div><span>已接入商机</span><strong>{currentMetrics.leads.toLocaleString()}</strong><small>经营汇总</small></div><div><span>询盘量</span><strong>{currentMetrics.inquiries.toLocaleString()}</strong><small>经营汇总</small></div><div><span>聊天会话</span><strong>{currentMetrics.conversations.toLocaleString()}</strong><small>当前范围</small></div><div><span>待跟进明细</span><strong className="pending-value">待接入</strong><small>需要客户/负责人明细</small></div></div> : <div className="empty-state">当前店铺暂无可核实的商机数据。</div>}<div className="panel-footnote"><Clock3 size={13} /> 当前展示已核实汇总，未把汇总指标伪造成跟进明细</div></div><div className="panel"><div className="panel-head"><div><span className="panel-kicker">CUSTOMER MIX</span><h3>客户分档分布</h3></div><button className="icon-button quiet" onClick={() => toast('客户分档明细尚未接入，已保留当前聊天事实')}><RefreshCw size={16} /></button></div>{available ? <><div className="overview-data-grid compact"><div><span>聊天会话</span><strong>{currentMetrics.conversations.toLocaleString()}</strong><small>可用于客户分析</small></div><div><span>买家消息</span><strong>{currentMetrics.buyerMessages.toLocaleString()}</strong><small>消息事实</small></div><div><span>卖家消息</span><strong>{sellerMessages.toLocaleString()}</strong><small>消息事实</small></div><div><span>客户分档</span><strong className="pending-value">待接入</strong><small>不使用聊天量替代</small></div></div><div className="message-share"><span>买家消息占消息总量</span><b>{buyerMessageShare}%</b><i><em style={{ width: `${buyerMessageShare}%` }} /></i></div></> : <div className="empty-state">客户分档暂无可核实数据。</div>}<button className="outline-button full" onClick={() => go('客户分档')}>进入客户分档</button></div></section>
    <section className="bottom-grid"><div className="panel"><div className="panel-head"><div><span className="panel-kicker">TEAM TARGET</span><h3>团队目标进度</h3></div><button className="link-button" onClick={() => go('业绩目标')}>详情 <ArrowUpRight size={15} /></button></div>{available ? <><div className="target-facts"><div><span>已实现 GMV（USD）</span><strong>${currentMetrics.gmv.toLocaleString('en-US', { maximumFractionDigits: 2 })}</strong></div><div><span>信保订单</span><strong>{currentMetrics.orders.toLocaleString()}</strong></div><div><span>经营商机</span><strong>{currentMetrics.leads.toLocaleString()}</strong></div></div><div className="target-status"><Target size={15} /><span>目标金额与负责人映射尚未接入，暂不计算完成率</span></div></> : <div className="empty-state">目标数据暂不可用。</div>}</div><div className="panel insight-panel"><div className="panel-head"><div><span className="panel-kicker">AI INSIGHT</span><h3>运营洞察</h3></div><Sparkles size={18} className="spark-icon" /></div>{available ? <><div className="insight-item"><span className="insight-icon violet"><Sparkles size={16} /></span><p><strong>当前范围事实摘要</strong><br />{currentMetrics.leads.toLocaleString()} 条商机、{currentMetrics.inquiries.toLocaleString()} 条询盘、{currentMetrics.conversations.toLocaleString()} 个聊天会话，消息中买家占比 {buyerMessageShare}%。</p></div><div className="insight-item"><span className="insight-icon amber"><AlertTriangle size={16} /></span><p><strong>需要补齐的数据</strong><br />客户分档、负责人映射和跟进明细未接入，当前不生成客户价值或跟进优先级结论。</p></div></> : <div className="empty-state">当前范围暂无可核实洞察。</div>}<button className="outline-button full" onClick={() => toast('已基于当前范围刷新事实摘要')}>刷新事实摘要</button></div></section>
  </>;
}

function LeadsPage({ currentMetrics, scopeText, scopeAvailable, scopeLoading, query, toast, storeKey, ownerRestriction, followUpData, allStoresFollowUpData }: PageProps & { query: string; storeKey: StoreKey; ownerRestriction: string; followUpData: FollowUpData | null; allStoresFollowUpData: AllStoresFollowUpData | null }) {
  const available = scopeAvailable && currentMetrics !== null;
  const scoped = storeKey === 'all' ? allStoresFollowUpData : followUpData?.scope.storeKey === storeKey ? followUpData : null;
  const records = (scoped?.records ?? []).filter((record) => ownerRestriction === 'all' || record.owner === ownerRestriction);
  const filtered = records.filter((record) => {
    const q = query.trim().toLowerCase();
    return !q || `${record.customer} ${record.country} ${record.owner} ${record.stage} ${record.tags.join(' ')} ${record.sourceStoreName ?? ''}`.toLowerCase().includes(q);
  });
  const pendingRecords = records.filter((record) => record.unread);
  const pendingCount = pendingRecords.length;
  const sourceWindow = scoped ? `${scoped.scope.timeRange.start.slice(0, 10)} 至 ${scoped.scope.timeRange.end.slice(0, 10)}` : '';
  const [view, setView] = useState<'pending' | 'all'>('pending');
  const visibleRecords = view === 'pending' ? filtered.filter((record) => record.unread) : filtered;
  const candidateCount = records.filter((record) => record.candidate).length;
  const ownerSummary = scoped?.ownerSummary ?? [];
  return <div className="page-view"><ScopeBanner scopeText={scopeText} available={scopeAvailable} loading={scopeLoading} /><div className="page-grid three"><MetricCard label="商机总量" value={metricValue(currentMetrics?.leads ?? null)} note="经营大盘口径" icon={ListFilter} /><MetricCard label="会话快照" value={scoped ? `${records.length} 条` : '待接入'} note={scoped ? `全店 6 名业务员 · ${sourceWindow}` : '需要聊天会话快照'} icon={Mail} /><MetricCard label="待跟进候选" value={scoped ? `${pendingCount} 条` : '待接入'} note={scoped ? '未读会话快照，不是官方队列' : '需要官方 communication_contacts'} icon={Clock3} /></div>{scoped && <section className="panel owner-summary-panel"><div className="panel-head"><div><span className="panel-kicker">OWNER COVERAGE</span><h3>全店业务员覆盖</h3><p className="panel-subtitle">本轮覆盖 {ownerSummary.length || scoped.scope.ownerCoverage.length} 名已授权业务员，共 {records.length} 条会话快照；其中 {candidateCount} 条被整理为候选跟进记录。全部店铺数据保留来源店铺，不跨店合并同名客户。</p></div></div><div className="overview-data-grid compact">{(ownerSummary.length ? ownerSummary : scoped.scope.ownerCoverage.map((owner) => ({ owner, conversations: scoped.scope.ownerConversationCounts?.[owner] ?? 0, candidateRecords: 0 }))).map((item) => <div key={item.owner}><span>{item.owner}</span><strong>{item.conversations}</strong><small>会话 · 候选 {item.candidateRecords}</small></div>)}</div></section>}<section className="panel follow-up-list-panel"><div className="panel-head"><div><span className="panel-kicker">FOLLOW-UP QUEUE</span><h3>{view === 'pending' ? '待跟进明细' : '商机跟进清单'}</h3><p className="panel-subtitle">{scoped ? `来源：OneTalk 会话快照 · ${records.length} 条 · ${sourceWindow}；会话阶段不等同于专用跟进节点` : '当前范围没有可核验的跟进清单数据'}</p></div><div className="follow-up-view-switch"><button className={view === 'pending' ? 'active' : ''} onClick={() => setView('pending')}>待跟进明细 <b>{pendingCount}</b></button><button className={view === 'all' ? 'active' : ''} onClick={() => setView('all')}>商机跟进清单 <b>{records.length}</b></button></div></div>{scoped ? <div className="follow-up-table-wrap"><table className="follow-up-table"><thead><tr><th>客户</th><th>国家</th><th>负责人</th><th>创建时间</th><th>最近活跃</th><th>会话阶段</th><th>标签</th><th>状态</th><th>操作</th></tr></thead><tbody>{visibleRecords.length === 0 ? <tr><td colSpan={9} className="inquiry-empty">{view === 'pending' ? '当前没有已核验的未读会话' : '没有匹配的会话记录'}</td></tr> : visibleRecords.map((record: FollowUpRecord) => <tr key={record.id}><td><strong>{record.customer}</strong></td><td>{countryName(record.country)}</td><td>{record.owner}</td><td>{record.conversationCreateTime ?? '未返回'}</td><td>{record.lastActiveTime}</td><td><span className="inquiry-tag muted">{record.stage || '未返回'}</span></td><td>{record.tags.length ? record.tags.join('、') : '无标签'}</td><td><span className={`follow-status ${record.unread ? 'pending' : ''}`}>{record.unread ? '待处理候选' : '会话快照'} </span></td><td><button className="table-action" onClick={() => toast(record.nextStep ? `${record.customer}：${record.nextStep}` : `已打开 ${record.customer} 的会话快照`)}>{record.nextStep ? '查看建议' : '查看会话'}</button></td></tr>)}</tbody></table></div> : <div className="empty-state large"><Clock3 size={25} /><strong>跟进明细尚未接入</strong><span>当前授权未返回 communication_contacts 或 follow-up queue，页面不会用会话数量代替跟进明细。</span></div>}<div className="panel-footnote"><Clock3 size={13} /> {scoped ? '当前记录为 OneTalk 会话快照候选，官方跟进状态、节点和下一步时间仍未返回' : '等待官方跟进数据源接入'}</div></section></div>;
}

type InquiryRow = { id: string; customer: string; customerLinkStatus: 'linked' | 'unlinked'; country: string; level: string; created: string; owner: string; category: string; status: string; messages: number; direction: 'B' | 'S' | 'X'; risk: string; summary: string; source: NovemberInquiryRow };
type InquiryFilterState = { metric: string; dateFrom: string; dateTo: string; country: string; category: string; owner: string; status: string; direction: string; keyword: string };
type ContactOwnerFilterState = { metric: string; dateFrom: string; dateTo: string; country: string; category: string; owner: string; direction: string };
const defaultInquiryFilters: InquiryFilterState = { metric: 'all', dateFrom: '', dateTo: '', country: 'all', category: 'all', owner: 'all', status: 'all', direction: 'all', keyword: '' };
const defaultContactOwnerFilters: ContactOwnerFilterState = { metric: 'all', dateFrom: '', dateTo: '', country: 'all', category: 'all', owner: 'all', direction: 'all' };

function resolveInquiryCustomer(source: NovemberInquiryRow, contactOwnerRecords: FollowUpRecord[]) {
  const directCustomer = source.customer_name?.trim();
  if (directCustomer) return { customer: directCustomer, owner: source.owner_name?.trim() || '待接入负责人', status: 'linked' as const };
  const visitorId = source.visitor_id?.trim();
  const exactMatches = visitorId
    ? contactOwnerRecords.filter((record) => record.id === visitorId || record.id.endsWith(`:${visitorId}`))
    : [];
  if (exactMatches.length === 1) {
    const record = exactMatches[0];
    return { customer: record.customer, owner: source.owner_name?.trim() || record.owner || '待接入负责人', status: 'linked' as const };
  }
  return { customer: '待接入客户名称', owner: source.owner_name?.trim() || '待接入负责人', status: 'unlinked' as const };
}

function mapBackendInquiryToContactOwner(record: NovemberBackendInquiryRecord): FollowUpRecord {
  return {
    id: `november-inquiry:${record.sequence}`,
    customer: record.contactName,
    company: null,
    country: record.countryCode,
    owner: record.sellerName,
    lastActiveTime: record.updatedAt || record.createdAt || '未返回',
    stage: record.stage || '询盘',
    tags: record.tags.length ? record.tags : ['11月询盘'],
    unread: false,
    unreadCount: 0,
    latestMessageSenderRole: undefined,
    latestMessagePreview: '11月询盘记录；消息明细按本轮取数覆盖范围保留。',
    candidate: true,
    sourceStoreKey: 'chuangyu',
    sourceStoreName: 'Quanzhou Chuangyu Textile Co., Ltd.',
    buyerLevel: record.buyerLevel,
    inquiryId: record.inquiryId,
  } as FollowUpRecord;
}

function normalizeBuyerLevel(value?: string | null) {
  const level = value?.trim().toUpperCase();
  return level && /^L[0-4]\+?$/.test(level) ? level : null;
}

function resolveContactBuyerLevel(record: FollowUpRecord, inquiryRows: InquiryRow[]) {
  const visitorMatches = inquiryRows.filter((row) => {
    const visitorId = row.source.visitor_id?.trim();
    return Boolean(visitorId && (record.id === visitorId || record.id.endsWith(`:${visitorId}`)));
  });
  const directCustomerMatches = inquiryRows.filter((row) => {
    const sourceCustomer = row.source.customer_name?.trim();
    const sourceOwner = row.source.owner_name?.trim();
    return Boolean(sourceCustomer && sourceCustomer === record.customer && (!sourceOwner || sourceOwner === record.owner));
  });
  const matches = visitorMatches.length === 1 ? visitorMatches : directCustomerMatches.length === 1 ? directCustomerMatches : [];
  const levels = Array.from(new Set(matches.map((row) => row.source.level_tag?.trim()).filter((level): level is string => Boolean(level))));
  return levels.length === 1 ? levels[0] : '未关联';
}

function mapInquiryRow(source: NovemberInquiryRow, index: number, contactOwnerRecords: FollowUpRecord[]): InquiryRow {
  const inquiryCount = source.inquiry_count ?? 0;
  const tmCount = source.tm_inquiry_count ?? 0;
  const rfqCount = source.rfq_count ?? 0;
  const customerLink = resolveInquiryCustomer(source, contactOwnerRecords);
  const summary = source.search_keywords || '本轮没有返回搜索关键词';
  return {
    id: `${source.metric_date ?? 'unknown'}-${source.visitor_id ?? 'visitor'}-${index}`,
    customer: customerLink.customer,
    customerLinkStatus: customerLink.status,
    country: countryName(source.buyer_country),
    level: normalizeBuyerLevel(source.level_tag) ?? '未返回',
    created: source.metric_date || '未返回',
    owner: customerLink.owner,
    category: tmCount > 0 ? 'TM咨询' : rfqCount > 0 ? 'RFQ' : '询盘',
    status: inquiryCount > 0 ? '已产生询盘行为' : '待确认',
    messages: inquiryCount + tmCount + rfqCount,
    direction: 'X',
    risk: source.search_keywords ? '待诊断' : '关键词缺失',
    summary,
    source,
  };
}

function InquiryDiagnosisPage({ currentMetrics, scopeText, scopeAvailable, scopeLoading, snapshot, storeKey, setStoreKey, ownerRestriction, novemberInquiries, decemberInquiries, novemberBackendInquiries, backendInquiries, contactOwnerRecords, toast }: PageProps & { snapshot: Snapshot | null; storeKey: StoreKey; setStoreKey: (value: StoreKey) => void; ownerRestriction: string; novemberInquiries: NovemberInquiries | null; decemberInquiries: DecemberInquiries | null; novemberBackendInquiries: NovemberBackendInquiries | null; backendInquiries: BackendInquiries | null; contactOwnerRecords: FollowUpRecord[] }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filters, setFilters] = useState<InquiryFilterState>({ ...defaultInquiryFilters, dateFrom: DEFAULT_DATE_FROM, dateTo: DEFAULT_DATE_TO });
  const selected = storeKey === 'all' ? snapshot?.aggregate : snapshot?.stores.find((item) => item.storeKey === storeKey);
  const novemberContactOwnerRecords = storeKey === 'chuangyu'
    ? (novemberBackendInquiries?.records ?? []).map(mapBackendInquiryToContactOwner)
    : [];
  const displayedContactOwnerRecords = (storeKey === 'chuangyu'
    ? novemberContactOwnerRecords
    : contactOwnerRecords).filter((record) => ownerRestriction === 'all' || record.owner === ownerRestriction);
  const decemberScope = decemberInquiries?.aggregate;
  const scopeMeta = storeKey === 'all' ? novemberInquiries?.aggregate : novemberInquiries?.scopes.find((item) => item.storeKey === storeKey);
  const scopeSynced = scopeMeta?.status === 'synced';
  const decemberEmptyForChuangyu = storeKey === 'chuangyu' && decemberScope?.status === 'synced' && (decemberScope.rows?.length ?? 0) === 0;
  const scopePartial = storeKey === 'all' && scopeMeta?.status === 'partial' && (scopeMeta.rows?.length ?? 0) > 0;
  const scopeHasData = scopeSynced || scopePartial;
  const hasDecemberSource = Boolean(decemberInquiries?.source && storeKey === 'chuangyu' && (decemberInquiries?.source.sessions ?? 0) > 0);
  const scopeSyncLabel = scopeSynced ? '已同步' : scopePartial ? '部分同步' : '待授权同步';
  const shortName = storeKey === 'all' ? '全部店铺' : stores.find((item) => item.key === storeKey)?.accountId ?? storeKey;
  const syncedNames = (novemberInquiries?.scopes ?? []).filter((item) => item.status === 'synced').map((item) => stores.find((store) => store.key === item.storeKey)?.accountId ?? item.storeKey);
  const syncNotice = hasDecemberSource
    ? `${shortName} 已核验 12 月询盘范围（${decemberInquiries?.period.start} 至 ${decemberInquiries?.period.endExclusive}），本轮返回 ${decemberInquiries?.source.sessions ?? 0} 个会话、${decemberInquiries?.source.messages ?? 0} 条消息；没有逐条记录可填入。`
    : storeKey === 'all'
      ? `全部店铺已有 ${scopeMeta?.rows.length ?? 0} 条独立明细聚合记录，但 Chat 会话关联仍有缺口；当前按部分同步展示，不将其标记为完整跨店汇总。需要逐店核对时，请切换到单店范围。`
      : scopeSynced
        ? `${shortName} 已完成独立询盘明细同步，当前仅展示本店证据，不混入其他店铺记录。`
        : `${shortName} 尚未取得独立的询盘明细授权，页面不会复制${syncedNames.join('、') || '其他店铺'}的询盘记录；完成该店铺授权同步后才会显示明细。`;
  const inquiryRows = (decemberEmptyForChuangyu ? [] : scopeHasData ? (scopeMeta?.rows ?? []).map((row, index) => mapInquiryRow(row, index, contactOwnerRecords)) : []).filter((row) => ownerRestriction === 'all' || row.owner === ownerRestriction);
  const contactBuyerLevelById = new Map(displayedContactOwnerRecords.map((record) => [record.id, record.buyerLevel || resolveContactBuyerLevel(record, inquiryRows)]));
  const filteredInquiryRows = inquiryRows.filter((row) => {
    if (filters.metric === 'inquiry' && row.source.inquiry_count === 0) return false;
    if (filters.metric === 'tm' && row.source.tm_inquiry_count === 0) return false;
    if (filters.metric === 'buyer') return false;
    if (filters.metric === 'seller') return false;
    if (filters.metric === 'window') return false;
    if (filters.metric === 'followup') return false;
    if (filters.metric === 'quality') return false;
    if (filters.metric === 'quoted') return false;
    if (filters.metric === 'ordered' || filters.metric === 'unpaid') return false;
    if (filters.dateFrom && row.created < filters.dateFrom) return false;
    if (filters.dateTo && row.created > filters.dateTo) return false;
    if (filters.country !== 'all' && row.country !== filters.country) return false;
    if (filters.category !== 'all' && row.category !== filters.category) return false;
    if (filters.owner !== 'all' && row.owner !== filters.owner) return false;
    if (filters.status !== 'all' && row.status !== filters.status) return false;
    if (filters.direction !== 'all' && row.direction !== filters.direction) return false;
    const keyword = filters.keyword.trim().toLowerCase();
    return !keyword || `${row.customer} ${row.summary} ${row.country} ${row.owner}`.toLowerCase().includes(keyword);
  });
  const levelCoverage = inquiryRows.filter((row) => row.source.level_tag?.trim()).length;
  const ownerCoverage = inquiryRows.filter((row) => row.source.owner_name?.trim()).length;
  const sessionCustomerCoverage = new Set(displayedContactOwnerRecords.map((record) => record.customer).filter(Boolean)).size;
  const sessionOwnerCoverage = new Set(displayedContactOwnerRecords.map((record) => record.owner).filter(Boolean)).size;
  const linkedCustomerCoverage = inquiryRows.filter((row) => row.customerLinkStatus === 'linked').length;
  const available = scopeAvailable && currentMetrics !== null;
  const backendRows = storeKey === 'luojiang' ? (backendInquiries?.records ?? []) : [];
  const yiliushengBackendRows: BackendInquiryRecord[] = storeKey === 'yiliusheng'
    ? contactOwnerRecords.map((record, index) => ({
      sequence: index + 1,
      recordType: 'OneTalk 会话快照（非官方询盘卡）',
      contactName: record.customer,
      countryCode: record.country,
      contactAliId: '未返回',
      sellerName: record.owner,
      sellerAliId: '未返回',
      conversationModifyTime: record.lastActiveTime,
      conversationId: record.id,
      inquiryId: null,
      inquiryEvidence: '已核验客户、国家/地区、负责人和会话时间；本轮未返回官方 inquiryId',
    }))
    : [];
  const chuangyuBackendRows: BackendInquiryRecord[] = storeKey === 'chuangyu'
    ? (hasDecemberSource ? [] : contactOwnerRecords).map((record, index) => ({
      sequence: index + 1,
      recordType: 'OneTalk 会话快照（非官方询盘卡）',
      contactName: record.customer,
      countryCode: record.country,
      contactAliId: '未返回',
      sellerName: record.owner,
      sellerAliId: '未返回',
      conversationModifyTime: record.lastActiveTime,
      conversationId: record.id,
      inquiryId: null,
      inquiryEvidence: '已核验客户、国家/地区、负责人和会话时间；本轮未返回官方 inquiryId',
    }))
    : [];
  const novemberRows = storeKey === 'chuangyu' ? (novemberBackendInquiries?.records ?? []) : [];
  const visibleBackendRows = storeKey === 'chuangyu' && novemberBackendInquiries
    ? []
    : storeKey === 'yiliusheng'
      ? yiliushengBackendRows
      : storeKey === 'chuangyu'
        ? chuangyuBackendRows
        : backendRows;
  const filteredBackendRows = visibleBackendRows;
  const runDiagnosis = () => toast('“超级外贸专家”当前未在已授权能力中找到，诊断未执行；请先完成能力授权或配置。');
  const syncedValue = (value: number) => (scopeHasData ? value : '待授权同步');
  const scopeStats: Array<[string, string | number]> = currentMetrics ? [
    [hasDecemberSource ? '12月询盘记录' : '11月询盘记录', syncedValue(inquiryRows.length)],
    [hasDecemberSource ? '12月询盘次数' : '11月询盘次数', syncedValue(inquiryRows.reduce((sum, row) => sum + (row.source.inquiry_count ?? 0), 0))],
    [hasDecemberSource ? '12月TM咨询' : '11月TM咨询', syncedValue(inquiryRows.reduce((sum, row) => sum + (row.source.tm_inquiry_count ?? 0), 0))],
    [hasDecemberSource ? '12月RFQ' : '11月RFQ', syncedValue(inquiryRows.reduce((sum, row) => sum + (row.source.rfq_count ?? 0), 0))],
    ['聊天会话', currentMetrics.conversations],
    ['GMV（USD）', `$${currentMetrics.gmv.toLocaleString('en-US', { maximumFractionDigits: 2 })}`],
  ] : [];
  const uniqueCountries = Array.from(new Set(inquiryRows.map((row) => row.country))).filter(Boolean).sort();
  const uniqueOwners = Array.from(new Set([...authorizedOwners, ...inquiryRows.map((row) => row.owner)])).filter(Boolean).sort();
  const sellerMessageCount = currentMetrics ? Math.max(0, currentMetrics.messages - currentMetrics.buyerMessages) : 0;
  const sessionUnreadCount = displayedContactOwnerRecords.filter((record) => record.unread).length;
  const sessionBuyerEndCount = displayedContactOwnerRecords.filter((record) => record.latestMessageSenderRole === 'buyer').length;
  const sessionSellerEndCount = displayedContactOwnerRecords.filter((record) => record.latestMessageSenderRole === 'seller').length;
  const [contactOwnerFilters, setContactOwnerFilters] = useState<ContactOwnerFilterState>({ ...defaultContactOwnerFilters });
  const uniqueContactCountries = Array.from(new Set(displayedContactOwnerRecords.map((record) => countryName(record.country)))).filter(Boolean).sort();
  const uniqueContactOwners = Array.from(new Set(displayedContactOwnerRecords.map((record) => record.owner).filter(Boolean))).sort();
  const contactCategories = Array.from(new Set(displayedContactOwnerRecords.map((record) => record.stage).filter(Boolean))).sort();
  const metricItems: Array<{ key: string; label: string; value: number; disabled?: boolean }> = [
    { key: 'all', label: '全部会话', value: inquiryRows.length },
    { key: 'inquiry', label: '询盘数', value: inquiryRows.reduce((sum, row) => sum + (row.source.inquiry_count ?? 0), 0) },
    { key: 'tm', label: 'TM咨询', value: inquiryRows.reduce((sum, row) => sum + (row.source.tm_inquiry_count ?? 0), 0) },
  ];
  const contactMetricItems = [
    { key: 'all', label: '全部会话', value: hasDecemberSource ? 0 : displayedContactOwnerRecords.length },
    { key: 'inquiry', label: '询盘数', value: hasDecemberSource ? 0 : displayedContactOwnerRecords.filter((record) => record.stage === 'REQUIREMENT' || record.tags.includes('询盘')).length },
    { key: 'messages', label: '消息数', value: currentMetrics?.messages ?? '待接入' },
    { key: 'buyer', label: '买家消息数', value: currentMetrics?.buyerMessages ?? '待接入' },
    { key: 'seller', label: '卖家消息数', value: currentMetrics ? sellerMessageCount : '待接入' },
    { key: 'window', label: '窗口末方向', value: hasDecemberSource ? '无记录' : displayedContactOwnerRecords.length ? `买 ${sessionBuyerEndCount} / 卖 ${sessionSellerEndCount}` : '待接入' },
    { key: 'followup', label: '待回复方向', value: hasDecemberSource ? 0 : sessionUnreadCount },
    { key: 'quality', label: '优质商机', value: hasDecemberSource ? 0 : displayedContactOwnerRecords.filter((record) => record.tags.includes('优质商机')).length },
    { key: 'quoted', label: '有报价', value: hasDecemberSource ? 0 : displayedContactOwnerRecords.filter((record) => record.stage === 'QUOTATION_CONSULTATION' || record.tags.some((tag) => tag.includes('报价'))).length },
    { key: 'ordered', label: '有订单', value: hasDecemberSource ? 0 : displayedContactOwnerRecords.filter((record) => record.tags.some((tag) => tag.includes('成交') || tag.includes('已下单')) || ['ORDER_PROGRESS', 'ORDER_FULFILLMENT', '生产中'].includes(record.stage)).length },
    { key: 'unpaid', label: '有未支付订单', value: hasDecemberSource ? 0 : displayedContactOwnerRecords.filter((record) => record.tags.some((tag) => tag.includes('待付款') || tag.includes('待支付') || tag.includes('待付款'))).length },
  ];
  const contactOwnerVisibleRecords = displayedContactOwnerRecords.filter((record) => {
    const date = record.lastActiveTime.slice(0, 10);
    if (contactOwnerFilters.dateFrom && date < contactOwnerFilters.dateFrom) return false;
    if (contactOwnerFilters.dateTo && date > contactOwnerFilters.dateTo) return false;
    if (contactOwnerFilters.country !== 'all' && countryName(record.country) !== contactOwnerFilters.country) return false;
    if (contactOwnerFilters.category !== 'all' && record.stage !== contactOwnerFilters.category) return false;
    if (contactOwnerFilters.owner !== 'all' && record.owner !== contactOwnerFilters.owner) return false;
    if (contactOwnerFilters.direction !== 'all' && (record.latestMessageSenderRole || 'unknown') !== contactOwnerFilters.direction) return false;
    if (contactOwnerFilters.metric === 'inquiry' && !(record.stage === 'REQUIREMENT' || record.tags.includes('询盘'))) return false;
    if (contactOwnerFilters.metric === 'messages' && !record.unreadCount) return false;
    if (contactOwnerFilters.metric === 'buyer' && record.latestMessageSenderRole !== 'buyer') return false;
    if (contactOwnerFilters.metric === 'seller' && record.latestMessageSenderRole !== 'seller') return false;
    if (contactOwnerFilters.metric === 'window' && !record.latestMessageSenderRole) return false;
    if (contactOwnerFilters.metric === 'followup' && !record.unread) return false;
    if (contactOwnerFilters.metric === 'quality' && !record.tags.includes('优质商机')) return false;
    if (contactOwnerFilters.metric === 'quoted' && !(record.stage === 'QUOTATION_CONSULTATION' || record.tags.some((tag) => tag.includes('报价')))) return false;
    if (contactOwnerFilters.metric === 'ordered' && !(record.tags.some((tag) => tag.includes('成交') || tag.includes('已下单')) || ['ORDER_PROGRESS', 'ORDER_FULFILLMENT', '生产中'].includes(record.stage))) return false;
    if (contactOwnerFilters.metric === 'unpaid' && !record.tags.some((tag) => tag.includes('待付款') || tag.includes('待支付'))) return false;
    return true;
  });
  const contactFilterSummary = [
    contactOwnerFilters.metric !== 'all' ? contactMetricItems.find((item) => item.key === contactOwnerFilters.metric)?.label : '',
    contactOwnerFilters.dateFrom || contactOwnerFilters.dateTo ? `日期 ${contactOwnerFilters.dateFrom || '不限'} 至 ${contactOwnerFilters.dateTo || '不限'}` : '',
    contactOwnerFilters.country !== 'all' ? contactOwnerFilters.country : '',
    contactOwnerFilters.category !== 'all' ? contactOwnerFilters.category : '',
    contactOwnerFilters.owner !== 'all' ? contactOwnerFilters.owner : '',
    contactOwnerFilters.direction !== 'all' ? `窗口末方向 ${contactOwnerFilters.direction === 'buyer' ? '买家' : contactOwnerFilters.direction === 'seller' ? '卖家' : '未返回'}` : '',
  ].filter(Boolean);
  const updateContactFilter = <K extends keyof ContactOwnerFilterState>(key: K, value: ContactOwnerFilterState[K]) => setContactOwnerFilters((current) => ({ ...current, [key]: value }));
  const resetContactFilters = () => setContactOwnerFilters({ ...defaultContactOwnerFilters });
  const filterSummary = [
    filters.metric !== 'all' ? metricItems.find((item) => item.key === filters.metric)?.label : '',
    filters.dateFrom || filters.dateTo ? `日期 ${filters.dateFrom || '不限'} 至 ${filters.dateTo || '不限'}` : '',
    filters.country !== 'all' ? filters.country : '',
    filters.category !== 'all' ? filters.category : '',
    filters.owner !== 'all' ? filters.owner : '',
    filters.status !== 'all' ? filters.status : '',
    filters.direction !== 'all' ? `方向 ${filters.direction}` : '',
    filters.keyword.trim() ? `关键词“${filters.keyword.trim()}”` : '',
  ].filter(Boolean);
  const updateFilter = <K extends keyof InquiryFilterState>(key: K, value: InquiryFilterState[K]) => setFilters((current) => ({ ...current, [key]: value }));
  return <div className="page-view inquiry-diagnosis-page"><ScopeBanner scopeText={scopeText} available={scopeAvailable} loading={scopeLoading} />
    {false && <section className="inquiry-filter"><div className="inquiry-filter-title"><strong>指标</strong><span>点击指标可快速筛选当前询盘记录</span></div><div className="inquiry-filter-body"><div className="inquiry-metrics">{metricItems.map((item) => <button key={item.key} type="button" disabled={item.disabled} title={item.disabled ? '当前询盘明细未接入该字段' : undefined} className={`${filters.metric === item.key ? 'inquiry-chip active' : 'inquiry-chip'}${item.disabled ? ' disabled' : ''}`} onClick={() => { if (!item.disabled) updateFilter('metric', filters.metric === item.key ? 'all' : item.key); }}>{item.label} <b>{item.value}</b></button>)}</div><div className="inquiry-filter-row"><div className="inquiry-field"><label>店铺</label><select aria-label="询盘诊断店铺范围" value={storeKey} onChange={(event) => setStoreKey(event.target.value as StoreKey)}>{stores.map((store) => <option key={store.key} value={store.key}>{store.name}</option>)}</select></div><div className="inquiry-field date-range"><label>日期</label><input type="date" value={filters.dateFrom} onChange={(event) => updateFilter('dateFrom', event.target.value)} /><span>至</span><input type="date" value={filters.dateTo} onChange={(event) => updateFilter('dateTo', event.target.value)} /></div><div className="inquiry-field"><label>国家/地区</label><select value={filters.country} onChange={(event) => updateFilter('country', event.target.value)}><option value="all">全部国家/地区（{inquiryRows.length}）</option>{uniqueCountries.map((country) => <option key={country} value={country}>{country}</option>)}</select></div><div className="inquiry-field"><label>商机分类</label><select value={filters.category} onChange={(event) => updateFilter('category', event.target.value)}><option value="all">全部商机分类</option><option value="询盘">询盘</option><option value="TM咨询">TM咨询</option><option value="RFQ">RFQ</option></select></div></div><div className="inquiry-filter-row"><div className="inquiry-field"><label>负责人</label><select value={filters.owner} onChange={(event) => updateFilter('owner', event.target.value)}><option value="all">全部负责人（{uniqueOwners.length}）</option>{uniqueOwners.map((owner) => <option key={owner} value={owner}>{owner}</option>)}</select></div><div className="inquiry-field"><label>状态</label><select value={filters.status} onChange={(event) => updateFilter('status', event.target.value)}><option value="all">全部状态</option><option value="已产生询盘行为">已产生询盘行为</option><option value="待确认">待确认</option></select></div><div className="inquiry-field"><label>窗口末方向</label><select value={filters.direction} onChange={(event) => updateFilter('direction', event.target.value)}><option value="all">全部方向</option><option value="B">买家</option><option value="S">卖家</option><option value="X">未返回</option></select></div><div className="inquiry-field grow"><label>搜索</label><input className="inquiry-keyword" value={filters.keyword} onChange={(event) => updateFilter('keyword', event.target.value)} placeholder="搜索客户名称 / 摘要关键词" /></div><button className="outline-button" onClick={() => setFilters(defaultInquiryFilters)}>重置筛选</button></div><div className="inquiry-resultbar"><span>当前结果：<b>{filteredInquiryRows.length}</b> 条询盘记录 · 店铺范围 <strong>{stores.find((store) => store.key === storeKey)?.name ?? scopeText}</strong>{filterSummary.length > 0 ? ` · 已应用：${filterSummary.join('、')}` : ''}</span><span>仅展示当前店铺证据，缺失字段不会使用其他店铺数据替代</span></div></div></section>}
    {false && <section className="panel inquiry-list-panel inquiry-results-panel"><div className="panel-head"><div><span className="panel-kicker">FILTERED INQUIRY RESULTS</span><h3>询盘筛选结果 <span className="panel-count">{filteredInquiryRows.length} 条</span></h3><p className="panel-subtitle">筛选结果仅来自当前店铺的 {hasDecemberSource ? '12 月' : '11 月'} 询盘明细；客户名称优先读取稳定关联键，未匹配记录明确标记，客户负责人和后台会话仍在下方独立展示。</p></div><div className="inquiry-list-meta"><span className="inquiry-count">{filteredInquiryRows.length} / {inquiryRows.length} 条</span><span className="report-tag">只读</span></div></div>{filteredInquiryRows.length === 0 ? <div className="data-state compact"><Search size={22} /><strong>没有符合当前筛选条件的询盘</strong><p>可点击“重置筛选”恢复全部当前店铺记录。</p></div> : <div className="inquiry-table-wrap"><table className="inquiry-table inquiry-results-table"><thead><tr><th>#</th><th>客户名称</th><th>国家/地区</th><th>创建日期</th><th>分类</th><th>负责人</th><th>等级</th><th>状态</th><th>询盘 / TM / RFQ</th><th>摘要</th><th>操作</th></tr></thead><tbody>{filteredInquiryRows.map((row, index) => <tr key={row.id}><td>{index + 1}</td><td><strong>{row.customer}</strong>{row.customerLinkStatus === 'unlinked' && <small className="unlinked-customer-note">未找到稳定对接键</small>}</td><td>{row.country}</td><td>{row.created}</td><td><span className="inquiry-tag">{row.category}</span></td><td>{row.owner}</td><td>{row.level}</td><td>{row.status}</td><td>{row.source.inquiry_count ?? 0} / {row.source.tm_inquiry_count ?? 0} / {row.source.rfq_count ?? 0}</td><td><small>{row.summary}</small></td><td><button className="link-button" onClick={() => setSelectedId(row.id)}>查看诊断</button></td></tr>)}</tbody></table></div>}</section>}
    <section className="panel inquiry-list-panel contact-owner-panel"><div className="panel-head"><div><span className="panel-kicker">CUSTOMER / OWNER LINK</span><h3>客户名称与负责人对接明细 <span className="panel-count">11月询盘 + 会话证据</span></h3><p className="panel-subtitle">当前店铺11月询盘已导入本板块；客户名称、国家/地区、负责人和等级按本店记录展示，未返回字段明确标注，不使用其他店铺数据补齐。</p></div><div className="inquiry-list-meta"><span className="inquiry-count">{contactOwnerVisibleRecords.length} / {displayedContactOwnerRecords.length} 条记录</span><span className="report-tag">按店铺隔离</span></div></div>{displayedContactOwnerRecords.length === 0 ? <div className="data-state compact"><Clock3 size={22} /><strong>当前店铺暂无可核验客户负责人明细</strong><p>不会使用其他店铺的客户或负责人数据替代。</p></div> : <><div className="backend-boundary-note contact-owner-boundary"><ShieldCheck size={16} /><span>已接入当前店铺 11 月询盘中的客户名称、国家/地区、负责人和等级原值；买家等级未返回的记录显示“未返回”。11 月 1 日全天及失败消息分片的取数缺口按报告保留，不用其他店铺数据补齐。</span></div><div className="contact-owner-filter"><div className="inquiry-filter-title"><strong>会话筛选</strong><span>{contactFilterSummary.length ? `已筛选：${contactFilterSummary.join(' · ')}` : '可按会话指标和业务字段交叉筛选'}</span></div><div className="inquiry-filter-body"><div className="inquiry-metrics contact-owner-metrics">{contactMetricItems.map((item) => <button key={item.key} type="button" className={contactOwnerFilters.metric === item.key ? 'inquiry-chip active' : 'inquiry-chip'} onClick={() => updateContactFilter('metric', contactOwnerFilters.metric === item.key ? 'all' : item.key)}>{item.label} <b>{item.value}</b></button>)}</div><div className="inquiry-filter-row"><div className="inquiry-field date-range"><label>日期</label><input type="date" value={contactOwnerFilters.dateFrom} onChange={(event) => updateContactFilter('dateFrom', event.target.value)} /><span>至</span><input type="date" value={contactOwnerFilters.dateTo} onChange={(event) => updateContactFilter('dateTo', event.target.value)} /></div><div className="inquiry-field"><label>国家/地区</label><select value={contactOwnerFilters.country} onChange={(event) => updateContactFilter('country', event.target.value)}><option value="all">全部国家/地区</option>{uniqueContactCountries.map((country) => <option key={country} value={country}>{country}</option>)}</select></div><div className="inquiry-field"><label>商机分类</label><select value={contactOwnerFilters.category} onChange={(event) => updateContactFilter('category', event.target.value)}><option value="all">全部商机分类</option>{contactCategories.map((category) => <option key={category} value={category}>{category}</option>)}</select></div></div><div className="inquiry-filter-row"><div className="inquiry-field"><label>负责人</label><select value={contactOwnerFilters.owner} onChange={(event) => updateContactFilter('owner', event.target.value)}><option value="all">全部负责人</option>{uniqueContactOwners.map((owner) => <option key={owner} value={owner}>{owner}</option>)}</select></div><div className="inquiry-field"><label>窗口末方向</label><select value={contactOwnerFilters.direction} onChange={(event) => updateContactFilter('direction', event.target.value)}><option value="all">全部方向</option><option value="buyer">买家消息</option><option value="seller">卖家消息</option><option value="unknown">未返回</option></select></div><button className="outline-button" type="button" onClick={resetContactFilters}>重置筛选</button></div></div></div><div className="inquiry-table-wrap"><table className="inquiry-table contact-owner-table"><thead><tr><th>#</th><th>客户名称</th><th>国家/地区</th><th>负责人</th><th>状态</th><th>等级</th><th>商机分类</th><th>最近会话</th><th>会话阶段</th><th>标签</th><th>窗口末方向</th><th>来源店铺</th></tr></thead><tbody>{contactOwnerVisibleRecords.length === 0 ? <tr><td className="inquiry-empty" colSpan={12}>没有符合当前筛选条件的会话</td></tr> : contactOwnerVisibleRecords.map((record, index) => { const level = contactBuyerLevelById.get(record.id) ?? '未关联'; const status = record.unread ? '待回复' : record.stage === 'CANNOT' ? '已结束' : '跟进中'; const category = record.tags.includes('优质商机') ? '优质商机' : record.stage === 'QUOTATION_CONSULTATION' ? '报价咨询' : record.stage === 'ORDER_PROGRESS' || record.stage === 'ORDER_FULFILLMENT' || record.tags.some((tag) => tag.includes('成交') || tag.includes('已下单')) ? '订单商机' : '普通商机'; return <tr key={record.id}><td>{index + 1}</td><td><strong>{record.customer}</strong></td><td>{countryName(record.country)}</td><td><span className="inquiry-tag">{record.owner}</span></td><td><span className={record.unread ? 'inquiry-tag danger' : 'inquiry-tag'}>{status}</span></td><td>{level}</td><td><span className="inquiry-tag">{category}</span></td><td>{record.lastActiveTime}</td><td>{record.stage}</td><td>{record.tags.length ? record.tags.join('、') : '未返回'}</td><td>{record.latestMessageSenderRole === 'buyer' ? '买家消息' : record.latestMessageSenderRole === 'seller' ? '卖家消息' : '未返回'}</td><td>{record.sourceStoreName ?? '当前店铺'}</td></tr>; })}</tbody></table></div></>}</section>
    <section className="panel inquiry-list-panel backend-inquiry-panel"><div className="panel-head"><div><span className="panel-kicker">BACKEND INQUIRY DETAIL</span><h3>后台询盘明细 <span className="panel-count">独立数据集</span></h3><p className="panel-subtitle">来源：{storeKey === 'chuangyu' && decemberInquiries ? `创煜店 Alibaba.com 12 月询盘核验 · ${decemberInquiries.period.start} 至 ${decemberInquiries.period.endExclusive} · 当前返回 0 个会话 / 0 条消息` : storeKey === 'yiliusheng' ? '亿利盛店 OneTalk 会话快照 · 2026-12-04 至 2026-12-10 · 不与 11 月询盘行混合' : 'Alibaba.com OneTalk 会话/消息后台 · 2026-12-03 至 2026-12-09 · 不与 11 月询盘行混合'}</p></div><div className="inquiry-list-meta"><span className={backendInquiries ? 'inquiry-count' : 'inquiry-count pending'}>{storeKey === 'yiliusheng' || storeKey === 'chuangyu' ? `${visibleBackendRows.length} 条会话快照` : backendInquiries ? `${visibleBackendRows.length} / ${backendRows.length} 条外部客户会话` : '数据加载中'}</span><span className="report-tag">{storeKey === 'chuangyu' && decemberInquiries ? '12月核验 · 0条记录' : storeKey === 'yiliusheng' ? '会话快照 · inquiryId 未返回' : '排除 Assistant Eva 6 条'}</span></div></div>{storeKey === 'chuangyu' && novemberBackendInquiries ? <><div className="backend-boundary-note"><ShieldCheck size={16} /><span>已接入创煜店 2026 年 11 月两个合规窗口的后台询盘会话数据：合计 14 条原始会话，按稳定会话关联去重后展示 9 条；买家等级原值来自国际站后台，截图红框所示 L1+ 已保留。</span></div><div className="inquiry-table-wrap"><table className="inquiry-table backend-table"><thead><tr><th>#</th><th>客户名称</th><th>国家/地区</th><th>买家等级</th><th>负责人</th><th>创建时间</th><th>更新时间</th><th>后台阶段</th><th>标签</th><th>询盘号</th></tr></thead><tbody>{novemberRows.length === 0 ? <tr><td className="inquiry-empty" colSpan={10}>当前 11 月暂无可核验的后台询盘明细。</td></tr> : novemberRows.map((row) => <tr key={`${row.contactName}-${row.countryCode}-${row.sequence}`}><td>{row.sequence}</td><td><strong>{row.contactName}</strong></td><td>{countryName(row.countryCode)}</td><td><span className="inquiry-tag">{row.buyerLevel ? row.buyerLevel.replace(/\+$/, '') : '未返回'}</span><small>原值：{row.buyerLevel ?? '未返回'}</small></td><td>{row.sellerName}</td><td>{row.createdAt}</td><td>{row.updatedAt}</td><td>{row.stage ?? '未返回'}</td><td>{row.tags.length ? row.tags.join('、') : '未返回'}</td><td>未返回</td></tr>)}</tbody></table></div></> : storeKey === 'yiliusheng' || storeKey === 'chuangyu' ? <><div className="backend-boundary-note"><ShieldCheck size={16} /><span>{storeKey === 'chuangyu' && decemberInquiries ? '已核验创煜店 12 月询盘范围：当前账号在 2026-12-01 至当前取数时点返回 0 个会话、0 条消息、0 笔完成交易订单；没有客户、负责人、官方 inquiryId 或官方买家等级记录可填。' : `已接入${storeKey === 'yiliusheng' ? '亿利盛店' : '创煜店'} OneTalk 会话快照，展示客户名称、国家/地区、负责人和最近会话时间。当前未返回客户 AliID、负责人 AliID 和官方 inquiryId，不将会话 ID 冒充官方询盘 ID。`}</span></div><div className="inquiry-table-wrap"><table className="inquiry-table backend-table"><thead><tr><th>#</th><th>客户名称</th><th>国家/地区</th><th>客户 AliID</th><th>负责人</th><th>负责人 AliID</th><th>会话时间</th><th>conversationId</th><th>inquiry_id</th><th>证据</th></tr></thead><tbody>{visibleBackendRows.length === 0 ? <tr><td className="inquiry-empty" colSpan={10}>当前店铺暂无可核验的后台会话快照。</td></tr> : visibleBackendRows.map((row: BackendInquiryRecord) => <tr key={row.conversationId}><td>{row.sequence}</td><td><strong>{row.contactName}</strong></td><td>{countryName(row.countryCode)}</td><td>{row.contactAliId}</td><td>{row.sellerName}</td><td>{row.sellerAliId}</td><td>{row.conversationModifyTime}</td><td><code>{row.conversationId}</code></td><td>{row.inquiryId ?? '未返回'}</td><td><span className="inquiry-tag muted">{row.inquiryEvidence}</span></td></tr>)}</tbody></table></div></> : storeKey !== 'luojiang' ? <div className="data-state compact"><Database size={22} /><strong>请切换到罗江店查看后台询盘明细</strong><p>该数据集仅属于当前授权的罗江店，不跨店复制客户、负责人或会话。</p></div> : backendInquiries ? <><div className="backend-boundary-note"><ShieldCheck size={16} /><span>已核验 {backendInquiries.counts.externalCustomerSessions} 条外部客户会话；另有 {backendInquiries.counts.unlinkedRecords} 条字段缺失记录单列。不会写入 2026 年 11 月 visitor_detail 行，也不会把 conversationId 当作 visitor_id / inquiry_id。</span></div><div className="inquiry-table-wrap"><table className="inquiry-table backend-table"><thead><tr><th>#</th><th>客户名称</th><th>国家/地区</th><th>客户 AliID</th><th>负责人</th><th>负责人 AliID</th><th>会话时间</th><th>conversationId</th><th>inquiry_id</th><th>证据</th></tr></thead><tbody>{filteredBackendRows.length === 0 ? <tr><td className="inquiry-empty" colSpan={10}>没有符合当前筛选条件的后台会话。</td></tr> : filteredBackendRows.map((row: BackendInquiryRecord) => <tr key={row.conversationId}><td>{row.sequence}</td><td><strong>{row.contactName}</strong></td><td>{countryName(row.countryCode)}</td><td>{row.contactAliId}</td><td>{row.sellerName}</td><td>{row.sellerAliId}</td><td>{row.conversationModifyTime}</td><td><code>{row.conversationId}</code></td><td>{row.inquiryId ?? '未返回'}</td><td><span className={row.inquiryId ? 'inquiry-tag' : 'inquiry-tag muted'}>{row.inquiryEvidence}</span></td></tr>)}</tbody></table></div><details className="inquiry-attention" open><summary>未关联记录</summary><ul>{backendInquiries.unlinkedRecords.map((row) => <li key={row.conversationId}><code>{row.conversationId}</code> · 负责人 {row.sellerName} · {row.reason}</li>)}</ul></details></> : <div className="data-state compact"><Clock3 size={22} /><strong>后台明细待加载</strong><p>当前未读取到独立后台询盘数据集。</p></div>}</section>
    {selectedId && <div className="inquiry-drawer-mask" onClick={() => setSelectedId(null)}><aside className="inquiry-drawer" onClick={(e) => e.stopPropagation()}><div className="inquiry-drawer-head"><div><span className="panel-kicker">INQUIRY DETAIL</span><h3>询盘诊断详情</h3><p>{scopeText}</p></div><button className="icon-button" onClick={() => setSelectedId(null)}>×</button></div><div className="inquiry-drawer-body"><div className="diagnosis-callout"><BrainCircuit size={22} /><div><strong>超级外贸专家</strong><p>当前未确认授权，暂不生成诊断结论。</p></div></div><h4>当前可核实证据</h4><div className="diagnosis-kv"><span>经营商机量<strong>{metricValue(currentMetrics?.leads ?? null)}</strong></span><span>询盘量<strong>{metricValue(currentMetrics?.inquiries ?? null)}</strong></span><span>聊天会话<strong>{metricValue(currentMetrics?.conversations ?? null)}</strong></span><span>消息量<strong>{metricValue(currentMetrics?.messages ?? null)}</strong></span></div><h4>缺失字段</h4><p className="missing-copy">{selected?.fieldAvailability.missingOrNotActive.slice(0, 6).join('、') || '当前范围暂无证据'}</p><button className="primary-button" onClick={runDiagnosis}><BrainCircuit size={15} />调用超级外贸专家</button></div></aside></div>}
  </div>;
}

function CustomerPage({ scopeText, scopeAvailable, scopeLoading, toast, storeKey, customerData }: PageProps & { storeKey: StoreKey; customerData: CustomerSegmentationData | null }) {
  const stored = customerData;
  const scopedRows = stored?.records.filter((row) => storeKey === 'all' || row.sourceStoreKey === storeKey) ?? [];
  const [rows, setRows] = useState<CustomerSegmentationData['records']>([]);
  const [selectedTier, setSelectedTier] = useState<CustomerTierKey | 'ALL'>('ALL');
  useEffect(() => { setRows(scopedRows); setSelectedTier('ALL'); }, [customerData, storeKey]);
  const visibleRows = rows.filter((row) => selectedTier === 'ALL' || row.aiTier === selectedTier || row.manualTier === selectedTier);
  const aiTierCount = rows.filter((row) => row.aiTier !== 'UNASSIGNED').length;
  const manualConfirmed = rows.filter((row) => row.manualStatus === 'confirmed');
  const manualCount = manualConfirmed.length;
  const adoptionCount = manualConfirmed.filter((row) => row.manualTier === row.aiTier).length;
  const adoptionRate = aiTierCount > 0 ? Math.round((adoptionCount / aiTierCount) * 100) : null;
  const updateManualTier = (id: string, tier: CustomerTierKey) => { setRows((current) => current.map((row) => row.id === id ? { ...row, manualTier: tier, manualStatus: 'confirmed' } : row)); toast('人工分档已在当前浏览器中记录，未写入 Alibaba.com 后台'); };
  const tierLabel = (key: CustomerTierKey) => stored?.tierDefinitions.find((tier) => tier.key === key)?.label ?? key;
  return <div className="page-view customer-segmentation-page"><ScopeBanner scopeText={scopeText} available={scopeAvailable} loading={scopeLoading} /><div className="page-grid three"><MetricCard label="客户记录" value={stored ? `${rows.length} 条` : '待接入'} note={stored ? '基于当前店铺会话快照去重' : '需要客户级数据源'} icon={Users} /><MetricCard label="人工已分档" value={stored ? `${manualCount} 条` : '待接入'} note="当前浏览器确认记录" icon={Target} /><MetricCard label="AI 分档采纳率" value={stored && adoptionRate !== null ? `${adoptionRate}%` : '待确认'} note={stored ? `AI 建议 ${aiTierCount} 条 · 已确认 ${manualCount} 条` : '不使用聊天量替代'} icon={BrainCircuit} warning /></div><section className="panel"><div className="panel-head"><div><span className="panel-kicker">CUSTOMER SEGMENTATION</span><h3>客户分档工作区 <span className="panel-count">{stored ? `${rows.length} 条` : '待接入'}</span></h3><p className="panel-subtitle">{stored ? 'AI 建议分档与人工确认分档分轨展示；全部店铺保留来源店铺，不跨店合并同名客户。' : '当前范围没有可核验的客户分档数据'}</p></div><button className="outline-button" onClick={() => toast('分档规则：L0 观察 / L1 初步需求 / L2 明确需求 / L3 高意向 / L4 成交复购 / 未分档')}>查看分档规则</button></div>{stored ? <><div className="overview-data-grid compact segmentation-summary">{stored.tierDefinitions.map((tier) => <button key={tier.key} className={selectedTier === tier.key ? 'tier-filter active' : 'tier-filter'} onClick={() => setSelectedTier(selectedTier === tier.key ? 'ALL' : tier.key)}><span>{tier.label}</span><strong>{rows.filter((row) => row.aiTier === tier.key || row.manualTier === tier.key).length}</strong><small>{tier.key}</small></button>)}</div><div className="segment-columns"><div><h4>AI 建议分档 <span className="panel-count">{aiTierCount} 条</span></h4><div className="segmentation-table-wrap"><table className="segmentation-table"><thead><tr><th>客户</th><th>店铺</th><th>建议档位</th><th>依据</th></tr></thead><tbody>{visibleRows.length === 0 ? <tr><td colSpan={4} className="inquiry-empty">没有符合当前档位的客户记录</td></tr> : visibleRows.map((row) => <tr key={row.id}><td><strong>{row.customer}</strong><small>{row.country} · {row.owner}</small></td><td>{row.sourceStoreName}</td><td><span className="inquiry-tag">{tierLabel(row.aiTier)}</span></td><td>{row.aiTierReason}</td></tr>)}</tbody></table></div></div><div><h4>人工确认分档 <span className="panel-count">{manualCount} 条</span></h4><div className="segmentation-table-wrap"><table className="segmentation-table"><thead><tr><th>客户</th><th>当前分档</th><th>确认操作</th></tr></thead><tbody>{visibleRows.length === 0 ? <tr><td colSpan={3} className="inquiry-empty">没有符合当前档位的客户记录</td></tr> : visibleRows.map((row) => <tr key={row.id}><td><strong>{row.customer}</strong><small>{row.sourceStoreName} · {row.owner}</small></td><td>{row.manualTier ? <span className="inquiry-tag">{tierLabel(row.manualTier)}</span> : <span className="inquiry-tag muted">未确认</span>}</td><td><select className="manual-tier-select" value={row.manualTier ?? ''} onChange={(event) => updateManualTier(row.id, event.target.value as CustomerTierKey)}><option value="">选择档位</option>{stored.tierDefinitions.map((tier) => <option key={tier.key} value={tier.key}>{tier.key} · {tier.label}</option>)}</select></td></tr>)}</tbody></table></div></div></div><details className="segmentation-boundary"><summary>数据口径与边界</summary><p>客户键使用“店铺 + 客户名称”组合键；AI 档位来自 OneTalk 会话快照的 stage、tags、unread、candidate 字段。当前未返回官方客户 ID、company、官方客户等级；人工分档仅保存在当前浏览器，未写入后台。Assistant Eva 等提醒卡联系人已排除并保留计数。</p></details></> : <div className="data-state compact">客户主体、官方客户等级和人工分档字段尚未从当前授权链路返回。</div>}</section></div>;
}

function OrdersPage({ currentMetrics, scopeText, scopeAvailable, scopeLoading, period, setPeriod, toast }: PageProps & { period: string; setPeriod: (value: string) => void }) {
  const available = scopeAvailable && currentMetrics !== null;
  return <div className="page-view"><ScopeBanner scopeText={scopeText} available={scopeAvailable} loading={scopeLoading} /><section className="panel"><div className="panel-head"><div><span className="panel-kicker">FULFILLMENT CONTROL</span><h3>订单履约风险 <span className="panel-count">{period}</span></h3></div><div className="segmented">{['本月', '上月', '近 90 天'].map((item) => <button key={item} className={period === item ? 'active' : ''} onClick={() => setPeriod(item)}>{item}</button>)}</div></div><div className="page-grid three"><MetricCard label="订单量" value={metricValue(currentMetrics?.orders ?? null)} note="信保订单个数" icon={WalletCards} /><MetricCard label="交期风险" value="待接入" note="需要 trade_orders" icon={AlertTriangle} warning /><MetricCard label="履约明细" value="待接入" note="没有订单客户关联" icon={Clock3} /></div><div className="data-state"><WalletCards size={24} /><strong>{available ? '订单统计已接入，履约明细待接入' : '该店铺暂无可核实订单数据'}</strong><p>当前不能使用其他店铺的订单、客户或交期数据替代。</p><button className="outline-button" onClick={() => toast('已记录订单明细接入需求')}>记录接入需求</button></div></section></div>;
}

function GoalsPage({ currentMetrics, scopeText, scopeAvailable, scopeLoading, toast }: PageProps) {
  return <div className="page-view"><ScopeBanner scopeText={scopeText} available={scopeAvailable} loading={scopeLoading} /><section className="panel"><div className="panel-head"><div><span className="panel-kicker">TEAM TARGET</span><h3>业绩目标</h3></div><button className="primary-button" onClick={() => toast('目标配置入口已记录，等待权限配置')}>配置目标</button></div><div className="target-placeholder"><Target size={28} /><strong>目标数据尚未接入</strong><p>当前可用快照没有目标金额、负责人映射或周期目标字段。保存目标后，页面会按店铺范围独立计算。</p></div></section><div className="page-grid three"><MetricCard label="当前 GMV" value={metricValue(currentMetrics?.gmv ?? null, '$')} note="只读经营事实" icon={WalletCards} /><MetricCard label="目标完成率" value="待配置" note="不使用 GMV 代替目标" icon={Target} /><MetricCard label="负责人进度" value="待接入" note="需要 owner mapping" icon={Users} /></div></div>;
}

function WeeklyPage({ currentMetrics, scopeText, scopeAvailable, scopeLoading }: PageProps) {
  return <div className="page-view"><ScopeBanner scopeText={scopeText} available={scopeAvailable} loading={scopeLoading} /><section className="panel"><div className="panel-head"><div><span className="panel-kicker">WEEKLY REVIEW</span><h3>周度经营复盘</h3></div><span className="report-tag">只读事实</span></div><div className="table-like"><div><span>经营覆盖天数</span><strong>{metricValue(currentMetrics?.days ?? null)}</strong></div><div><span>商机量</span><strong>{metricValue(currentMetrics?.leads ?? null)}</strong></div><div><span>询盘量</span><strong>{metricValue(currentMetrics?.inquiries ?? null)}</strong></div><div><span>订单量</span><strong>{metricValue(currentMetrics?.orders ?? null)}</strong></div><div><span>GMV（USD）</span><strong>{metricValue(currentMetrics?.gmv ?? null, '$')}</strong></div></div><div className="review-note"><ShieldCheck size={17} /><span>本页只汇总当前范围内已核实数据，未对缺失字段做趋势推断。</span></div></section></div>;
}

function SleepingPage({ scopeText, scopeAvailable, scopeLoading, toast }: PageProps) {
  return <div className="page-view"><ScopeBanner scopeText={scopeText} available={scopeAvailable} loading={scopeLoading} /><section className="panel"><div className="panel-head"><div><span className="panel-kicker">SLEEPING CUSTOMERS</span><h3>沉睡客户</h3></div><button className="outline-button" onClick={() => toast('沉睡客户识别规则已记录')}>设置规则</button></div><div className="data-state"><Clock3 size={24} /><strong>客户明细与最近跟进时间待接入</strong><p>需要 communication_contacts、communication_conversations 和稳定客户 ID，才能计算 1 / 3 / 7 / 14 / 30 天节点。</p></div></section></div>;
}

function EmailPage({ scopeText, scopeAvailable, scopeLoading, toast }: { scopeText: string; scopeAvailable: boolean; scopeLoading: boolean; toast: (message: string) => void }) {
  return <div className="page-view"><ScopeBanner scopeText={scopeText} available={scopeAvailable} loading={scopeLoading} /><section className="panel"><div className="panel-head"><div><span className="panel-kicker">EMAIL MARKETING</span><h3>邮件营销</h3></div><button className="primary-button" onClick={() => toast('邮件营销任务已记录，等待渠道授权')}>创建营销任务</button></div><div className="data-state"><Mail size={24} /><strong>邮件渠道尚未连接</strong><p>当前没有邮件送达、打开、点击数据，也不会在未授权时发送邮件。</p></div></section></div>;
}

function ImportDialog({ activePage, target, setTarget, month, setMonth, scope, setScope, mode, setMode, storeKey, setStoreKey, preview, busy, inputRef, onFile, onClose, onCommit }: { activePage: PageName; target: ImportTarget; setTarget: (value: ImportTarget) => void; month: string; setMonth: (value: string) => void; scope: ImportScope; setScope: (value: ImportScope) => void; mode: ImportMode; setMode: (value: ImportMode) => void; storeKey: StoreKey; setStoreKey: (value: StoreKey) => void; preview: ImportPreview | null; busy: boolean; inputRef: React.RefObject<HTMLInputElement | null>; onFile: (file?: File) => void; onClose: () => void; onCommit: () => void }) {
  const selectedStoreName = stores.find((store) => store.key === storeKey)?.shortName ?? '当前店铺';
  return <div className="import-dialog-mask" onClick={onClose}><section className="import-dialog" onClick={(event) => event.stopPropagation()}><div className="import-dialog-head"><div><span className="panel-kicker">DATA IMPORT</span><h3>导入数据</h3><p>当前页面：{activePage} · 支持 JSON、CSV、Excel</p></div><button className="icon-button" onClick={onClose} aria-label="关闭导入窗口">×</button></div><div className="import-dialog-body"><div className="import-form-grid"><label>目标功能板块<select value={target} onChange={(event) => setTarget(event.target.value as ImportTarget)}>{importTargets.map((item) => <option key={item} value={item}>{item}</option>)}</select></label><label>数据月份<input type="month" value={month} onChange={(event) => setMonth(event.target.value)} aria-label="选择数据年月" /></label><label>数据范围<select value={scope === 'all-stores' ? 'all' : storeKey} onChange={(event) => { const nextStore = event.target.value as StoreKey; setScope(nextStore === 'all' ? 'all-stores' : 'current-store'); if (nextStore !== storeKey) setStoreKey(nextStore); }}><option value="all">全部店铺</option>{stores.filter((store) => store.key !== 'all').map((store) => <option key={store.key} value={store.key}>{store.name}</option>)}</select><small className="import-scope-hint">当前筛选范围：{scope === 'all-stores' ? '全部店铺' : selectedStoreName}</small></label></div><div className="import-mode-options"><strong>导入方式（导入前选择）</strong><label className={mode === 'append' ? 'active' : ''}><input type="radio" name="import-mode" checked={mode === 'append'} onChange={() => setMode('append')} /><span><b>追加到现有数据</b><small>保留当前数据，并新增本次文件记录</small></span></label><label className={mode === 'replace' ? 'active' : ''}><input type="radio" name="import-mode" checked={mode === 'replace'} onChange={() => setMode('replace')} /><span><b>替换现有数据</b><small>仅替换所选范围：{scope === 'current-store' ? selectedStoreName : '全部店铺'}</small></span></label></div><button className="import-dropzone" onClick={() => inputRef.current?.click()}><FileSpreadsheet size={25} /><strong>{busy ? '正在解析文件…' : preview ? preview.fileName : '选择或点击上传文件'}</strong><span>支持 .json、.csv、.xlsx、.xls</span><input ref={inputRef} type="file" accept=".json,.csv,.xlsx,.xls,application/json,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel" hidden onChange={(event) => { void onFile(event.target.files?.[0]); event.currentTarget.value = ''; }} /></button>{preview && <div className="import-preview"><div className="import-preview-summary"><span>格式：{preview.fileType}</span><span>记录：{preview.rows.length} 条</span><span>字段：{preview.headers.length} 个</span>{preview.invalidRows > 0 && <span className="warning-text">无效行：{preview.invalidRows}</span>}</div>{preview.error ? <div className="import-error"><AlertTriangle size={16} />{preview.error}</div> : <><div className="import-columns">{preview.headers.slice(0, 10).map((header) => <span key={header}>{header}</span>)}</div><div className="import-sample">{preview.rows.slice(0, 3).map((row, index) => <div key={index}>{preview.headers.slice(0, 4).map((header) => <span key={header}>{String(row[header] ?? '未返回')}</span>)}</div>)}</div></>}</div>}</div><div className="import-dialog-foot"><span><ShieldCheck size={15} />替换前保留浏览器本地快照，可按范围重新导入</span><div><button className="outline-button" onClick={onClose}>取消</button><button className="primary-button" disabled={!preview || Boolean(preview.error) || !preview.rows.length || busy} onClick={onCommit}><Upload size={15} />确认导入</button></div></div></section></div>;
}

function DataPage({ snapshot, storeKey, scopeText, scopeAvailable, scopeLoading, onImport }: { snapshot: Snapshot | null; storeKey: StoreKey; scopeText: string; scopeAvailable: boolean; scopeLoading: boolean; onImport: () => void }) {
  const selected = storeKey === 'all' ? snapshot?.aggregate : snapshot?.stores.find((item) => item.storeKey === storeKey);
  const datasets = scopeAvailable ? selected?.fieldAvailability.available ?? [] : [];
  const missing = selected?.fieldAvailability.missingOrNotActive ?? [];
  const evidence = selected?.sources[0]?.evidenceId;
  return <div className="page-view"><ScopeBanner scopeText={scopeText} available={scopeAvailable} loading={scopeLoading} /><section className="panel"><div className="panel-head"><div><span className="panel-kicker">DATA CONNECTIONS</span><h3>数据接入状态</h3></div><div className="panel-head-actions"><span className="report-tag">{scopeAvailable ? '证据留存' : '待授权'}</span><button className="outline-button" onClick={onImport}><Upload size={15} />导入对应数据</button></div></div>{scopeAvailable ? <div className="connection-grid"><div><h4>已接入数据集</h4>{datasets.map((item) => <div className="connection-row" key={item}><CheckCircle2 size={16} />{item}<span>READY</span></div>)}</div><div><h4>待接入字段 / 数据集</h4>{missing.slice(0, 8).map((item) => <div className="connection-row missing" key={item}><Clock3 size={16} />{item}<span>PENDING</span></div>)}</div></div> : <div className="data-state"><Database size={24} /><strong>该数据范围没有独立数据集</strong><p>完成 {scopeText} 的授权与同步后，这里才会显示对应数据集及证据 ID。</p></div>}<div className="review-note"><Database size={17} /><span>{scopeAvailable && selected ? `证据：${evidence ?? '已留存'} · 快照读取于 ${selected.readAt.slice(0, 16).replace('T', ' ')}` : '当前范围未生成可用证据'}</span></div></section></div>;
}

function SettingsPage({ toast, accounts, onAccountsChange }: { toast: (message: string) => void; accounts: Account[]; onAccountsChange: (accounts: Account[]) => void }) {
  const [draft, setDraft] = useState<Account | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState('');
  const createAccount = () => { setDraft({ id: `account-${Date.now()}`, username: '', displayName: '', password: '', role: 'owner', owner: authorizedOwners[0], active: true, stores: ['chuangyu'], pages: ['总览工作台', '商机跟进', '业务询盘诊断'], actions: ['view'], months: ['all'] }); setConfirmPassword(''); setShowForm(true); };
  const editAccount = (account: Account) => { setDraft(account); setConfirmPassword(account.password); setShowForm(true); };
  const saveDraft = () => { if (!draft) return; if (!draft.username.trim() || !draft.displayName.trim()) { toast('请填写登录账号和显示名称'); return; } if (!draft.password.trim()) { toast('请输入新密码'); return; } if (draft.password !== confirmPassword) { toast('两次输入的密码不一致'); return; } const next: Account[] = accounts.some((item) => item.id === draft.id) ? accounts.map((item) => item.id === draft.id ? draft : item) : [...accounts, draft]; onAccountsChange(next); setShowForm(false); setDraft(null); setConfirmPassword(''); toast('账号信息和密码已保存'); };
  const toggle = (account: Account) => onAccountsChange(accounts.map((item) => item.id === account.id ? { ...item, active: !item.active } : item));
  const remove = (account: Account) => { if (account.role === 'admin' && accounts.filter((item) => item.role === 'admin').length === 1) { toast('至少保留一个管理员账号'); return; } onAccountsChange(accounts.filter((item) => item.id !== account.id)); toast('账号已删除'); };
  const updateDraft = <K extends keyof Account>(key: K, value: Account[K]) => setDraft((current) => current ? { ...current, [key]: value } : current);
  return <div className="page-view"><section className="panel"><div className="panel-head"><div><span className="panel-kicker">SYSTEM SETTINGS</span><h3>账号与权限管理</h3><p className="panel-subtitle">管理员可查看全部；负责人按绑定负责人过滤询盘、会话和跟进数据。可配置可见店铺、功能板块与操作权限。</p></div><button className="primary-button" onClick={createAccount}><UserPlus size={15} />添加账号</button></div><div className="settings-list"><div><ShieldCheck size={18} /><span><strong>管理员账号</strong><small>全店铺、全功能、全部询盘数据</small></span><b>全局</b></div><div><Users size={18} /><span><strong>负责人账号</strong><small>只显示绑定负责人自己的询盘和会话</small></span><b>按负责人</b></div><div><Database size={18} /><span><strong>数据隔离</strong><small>店铺、功能板块和月份权限独立保存</small></span><b>已启用</b></div></div><div className="account-table-wrap"><table className="account-table"><thead><tr><th>账号</th><th>角色 / 负责人</th><th>可见范围</th><th>功能权限</th><th>状态</th><th>操作</th></tr></thead><tbody>{accounts.map((account) => <tr key={account.id}><td><strong>{account.displayName}</strong><small>{account.username}</small></td><td>{account.role === 'admin' ? '管理员' : `负责人 · ${account.owner || '未绑定'}`}</td><td>{account.role === 'admin' ? '全部店铺 / 全部月份' : `${account.stores.map((key) => stores.find((store) => store.key === key)?.shortName ?? key).join('、')} / ${account.months.includes('all') ? '全部月份' : account.months.join('、')}`}</td><td>{account.pages.length} 个板块 · {account.actions.join('、')}</td><td><button className={account.active ? 'status-toggle enabled' : 'status-toggle'} onClick={() => toggle(account)}>{account.active ? '启用' : '停用'}</button></td><td><button className="link-button" onClick={() => editAccount(account)}>编辑</button><button className="danger-button" onClick={() => remove(account)}><Trash2 size={13} />删除</button></td></tr>)}</tbody></table></div></section>{showForm && draft && <AccountEditor draft={draft} confirmPassword={confirmPassword} onConfirmPasswordChange={setConfirmPassword} onChange={updateDraft} onCancel={() => { setShowForm(false); setDraft(null); setConfirmPassword(''); }} onSave={saveDraft} />}</div>;
}

function AccountEditor({ draft, confirmPassword, onConfirmPasswordChange, onChange, onCancel, onSave }: { draft: Account; confirmPassword: string; onConfirmPasswordChange: (value: string) => void; onChange: <K extends keyof Account>(key: K, value: Account[K]) => void; onCancel: () => void; onSave: () => void }) {
  const toggleInList = (key: 'stores' | 'pages' | 'actions', value: string) => { const current = draft[key] as string[]; const next = current.includes(value) ? current.filter((item) => item !== value) : [...current, value]; if (key === 'stores') onChange(key, next as StoreKey[]); else if (key === 'pages') onChange(key, next as PageName[]); else onChange(key, next as AccountAction[]); };
  return <div className="account-editor"><div className="account-editor-head"><div><span className="panel-kicker">ACCOUNT ACCESS</span><h3>{draft.username ? '编辑账号权限' : '新增账号'}</h3></div><button className="icon-button" onClick={onCancel}>×</button></div><div className="account-editor-grid"><label>登录账号<input value={draft.username} onChange={(event) => onChange('username', event.target.value)} /></label><label>显示名称<input value={draft.displayName} onChange={(event) => onChange('displayName', event.target.value)} /></label><label>登录密码<input type="password" value={draft.password} onChange={(event) => onChange('password', event.target.value)} placeholder="请输入密码" /></label><label>确认密码<input type="password" value={confirmPassword} onChange={(event) => onConfirmPasswordChange(event.target.value)} placeholder="再次输入密码" /></label><label>角色<select value={draft.role} onChange={(event) => { const role = event.target.value as AccountRole; onChange('role', role); if (role === 'admin') { onChange('owner', ''); onChange('stores', ['all']); onChange('pages', allPageNames); onChange('actions', ['view', 'import', 'edit', 'delete']); } }}><option value="admin">管理员</option><option value="owner">负责人</option></select></label>{draft.role === 'owner' && <label>绑定负责人<select value={draft.owner} onChange={(event) => onChange('owner', event.target.value)}>{authorizedOwners.map((owner) => <option key={owner} value={owner}>{owner}</option>)}</select></label>}<label>状态<select value={draft.active ? 'active' : 'disabled'} onChange={(event) => onChange('active', event.target.value === 'active')}><option value="active">启用</option><option value="disabled">停用</option></select></label></div><div className="permission-groups"><PermissionGroup title="可见店铺" items={stores.map((store) => ({ value: store.key, label: store.name }))} selected={draft.stores} onToggle={(value) => toggleInList('stores', value)} /><PermissionGroup title="可见功能板块" items={allPageNames.map((page) => ({ value: page, label: page }))} selected={draft.pages} onToggle={(value) => toggleInList('pages', value)} /><PermissionGroup title="操作权限" items={[{ value: 'view', label: '查看' }, { value: 'import', label: '导入' }, { value: 'edit', label: '编辑' }, { value: 'delete', label: '删除' }]} selected={draft.actions} onToggle={(value) => toggleInList('actions', value)} /></div><div className="account-editor-actions"><button className="outline-button" onClick={onCancel}>取消</button><button className="primary-button" onClick={onSave}><Plus size={15} />保存账号</button></div></div>;
}

function PermissionGroup({ title, items, selected, onToggle }: { title: string; items: Array<{ value: string; label: string }>; selected: string[]; onToggle: (value: string) => void }) { return <div className="permission-group"><strong>{title}</strong><div>{items.map((item) => <label key={item.value} className={selected.includes(item.value) ? 'permission-option active' : 'permission-option'}><input type="checkbox" checked={selected.includes(item.value)} onChange={() => onToggle(item.value)} /><span>{item.label}</span></label>)}</div></div>; }

export default App;
