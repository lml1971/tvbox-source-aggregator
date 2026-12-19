// 网盘资源站点识别
// 用于归类统计，并可选择在聚合输出中过滤

import type { TVBoxSite } from './types';

export type CloudDriveKind =
  | '夸克' | '阿里' | '百度' | 'UC' | '天翼' | '迅雷'
  | '115' | '123' | '移动' | '盘搜索' | '其他网盘' | '公众号';

export type CloudDriveMode = 'keep' | 'exclude' | 'group';

const KIND_ORDER: CloudDriveKind[] = [
  '夸克', '阿里', '百度', 'UC', '天翼', '迅雷',
  '115', '123', '移动', '盘搜索', '其他网盘', '公众号',
];

const NAME_RULES: Array<{ kind: CloudDriveKind; pattern: RegExp }> = [
  { kind: '夸克', pattern: /夸克|quark/i },
  { kind: '阿里', pattern: /阿里云盘|阿里盘|aliyundrive|alipan/i },
  { kind: '百度', pattern: /百度网盘|百度盘|baidupan/i },
  { kind: 'UC', pattern: /uc网盘|uc盘|ucdrive/i },
  { kind: '天翼', pattern: /天翼云盘|天翼盘|189cloud/i },
  { kind: '迅雷', pattern: /迅雷云盘|迅雷盘|xunlei/i },
  { kind: '115', pattern: /115网盘|115盘/i },
  { kind: '123', pattern: /123云盘|123pan/i },
  { kind: '移动', pattern: /移动云盘|移动盘/i },
  { kind: '盘搜索', pattern: /盘搜|网盘搜索|盘资源|云盘搜索|盘聚合|pansou|pansoso/i },
  { kind: '公众号', pattern: /公众号/ },
  { kind: '其他网盘', pattern: /网盘|云盘/i },
];

const API_RULES: Array<{ kind: CloudDriveKind; pattern: RegExp }> = [
  { kind: '公众号', pattern: /csp_push/i },
  { kind: '其他网盘', pattern: /csp_(?:cloud|pan|drive|quark|ali|uc|baidu|tianyi|xunlei|115|123)/i },
];
const KEY_RULES = /(?:^|[_-])(?:pan|cloud|drive|quark|ali|uc|baidu|tianyi|xunlei|115|123)(?:$|[_-])/i;

function extHasCloudDrive(ext: unknown): boolean {
  if (!ext || typeof ext !== 'object' || Array.isArray(ext)) return false;
  return Object.keys(ext as Record<string, unknown>).some(key => /cloud|drive|pan|网盘/i.test(key));
}

/**
 * 识别站点是否为网盘资源类，返回网盘类型；非网盘站点返回 null。
 */
export function detectCloudDriveSite(site: TVBoxSite): CloudDriveKind | null {
  const name = `${site.name || ''} ${site.key || ''}`;
  for (const rule of NAME_RULES) {
    if (rule.pattern.test(name)) return rule.kind;
  }
  const api = site.api || '';
  for (const rule of API_RULES) {
    if (rule.pattern.test(api)) return rule.kind;
  }
  if (KEY_RULES.test(site.key || '') || extHasCloudDrive(site.ext)) return '其他网盘';
  return null;
}

/**
 * 按模式处理站点：keep 原样返回，exclude 过滤网盘/公众号类站点。
 */
export function applyCloudDriveFilter(
  sites: TVBoxSite[],
  mode: 'keep' | 'exclude',
): { sites: TVBoxSite[]; removed: number } {
  if (mode === 'keep') return { sites, removed: 0 };
  const kept = sites.filter(site => !detectCloudDriveSite(site));
  return { sites: kept, removed: sites.length - kept.length };
}

/**
 * 统计站点中的网盘资源分布。
 */
export function summarizeCloudDriveSites(sites: TVBoxSite[]): {
  total: number;
  byKind: Record<string, number>;
} {
  const byKind: Record<string, number> = {};
  let total = 0;
  for (const site of sites) {
    const kind = detectCloudDriveSite(site);
    if (!kind) continue;
    total++;
    byKind[kind] = (byKind[kind] || 0) + 1;
  }
  return { total, byKind };
}

/** 按网盘类型分组，供管理台图形化展示。 */
export function groupCloudDriveSites(
  sites: TVBoxSite[],
): Array<{ kind: CloudDriveKind; sites: TVBoxSite[] }> {
  const groups = new Map<CloudDriveKind, TVBoxSite[]>();
  for (const site of sites) {
    const kind = detectCloudDriveSite(site);
    if (!kind) continue;
    if (!groups.has(kind)) groups.set(kind, []);
    groups.get(kind)!.push(site);
  }
  return KIND_ORDER.filter(kind => groups.has(kind)).map(kind => ({ kind, sites: groups.get(kind)! }));
}

/**
 * 网盘归类：keep 原样保留，exclude 过滤，group 添加分类前缀并集中排序。
 * 不同站点 API 不可安全合并，因此 group 只整理展示顺序，不改写接口地址。
 */
export function applyCloudDriveOrganization(
  sites: TVBoxSite[],
  mode: CloudDriveMode,
): { sites: TVBoxSite[]; removed: number } {
  if (mode !== 'group') return applyCloudDriveFilter(sites, mode);

  const regular: TVBoxSite[] = [];
  const grouped = new Map<CloudDriveKind, TVBoxSite[]>();
  for (const site of sites) {
    const kind = detectCloudDriveSite(site);
    if (!kind) {
      regular.push(site);
      continue;
    }
    const name = site.name || site.key;
    const organized = name.startsWith(`【${kind}】`)
      ? { ...site }
      : { ...site, name: `【${kind}】${name}` };
    if (!grouped.has(kind)) grouped.set(kind, []);
    grouped.get(kind)!.push(organized);
  }

  return {
    sites: [...regular, ...KIND_ORDER.flatMap(kind => grouped.get(kind) || [])],
    removed: 0,
  };
}
