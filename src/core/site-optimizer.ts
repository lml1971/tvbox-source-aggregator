// 聚合后站点优化：相似站点提纯、网盘归类与手动选择

import type { Storage } from '../storage/interface';
import type { TVBoxConfig, TVBoxSite } from './types';
import {
  BASE_URL_PLACEHOLDER,
  KV_CLOUD_DRIVE_MODE,
  KV_CLOUD_DRIVE_REPORT,
  KV_DEDUP_CONFIG,
  KV_MERGED_CONFIG,
  KV_SITE_OPTIMIZE_SNAPSHOT,
  KV_SITE_SELECTION,
  KV_SITE_ORDER,
} from './config';
import { applyBlacklist, loadBlacklist } from './blacklist';
import {
  applyCloudDriveOrganization,
  groupCloudDriveSites,
  summarizeCloudDriveSites,
  type CloudDriveKind,
  type CloudDriveMode,
} from './cloud-drive';
import { planSimilarNameMerges, type SimilarSiteGroup } from './dedup';
import { applyGroupOrder, loadGroupOrder } from './group-order';
import { rewriteJarUrls } from './jar-proxy';

export interface SimilarDedupConfig {
  similarDedup: boolean;
  similarDedupThreshold: number;
  preferredKeys: string[];
}

export interface SiteOptimizationSnapshot {
  updatedAt: string;
  sites: TVBoxSite[];
  speeds: Record<string, number | null>;
}

export interface SiteOptimizationResult {
  sites: TVBoxSite[];
  candidates: TVBoxSite[];
  similarGroups: SimilarSiteGroup[];
  cloudGroups: Array<{ kind: CloudDriveKind; sites: TVBoxSite[] }>;
  cloudSummary: { total: number; byKind: Record<string, number> };
  removedSimilar: number;
  removedCloud: number;
}

export async function loadSimilarDedupConfig(storage: Storage): Promise<SimilarDedupConfig> {
  const fallback: SimilarDedupConfig = {
    similarDedup: true,
    similarDedupThreshold: 0.85,
    preferredKeys: [],
  };
  const raw = await storage.get(KV_DEDUP_CONFIG);
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return {
      similarDedup: parsed.similarDedup !== false,
      similarDedupThreshold: typeof parsed.similarDedupThreshold === 'number'
        ? Math.max(0.5, Math.min(1, parsed.similarDedupThreshold))
        : 0.85,
      preferredKeys: Array.isArray(parsed.preferredKeys)
        ? [...new Set<string>(parsed.preferredKeys.filter((key: unknown): key is string => typeof key === 'string' && !!key))]
        : [],
    };
  } catch {
    return fallback;
  }
}

export async function saveSimilarDedupConfig(storage: Storage, config: SimilarDedupConfig): Promise<void> {
  await storage.put(KV_DEDUP_CONFIG, JSON.stringify(config));
}

export async function loadCloudDriveMode(storage: Storage): Promise<CloudDriveMode> {
  const mode = await storage.get(KV_CLOUD_DRIVE_MODE);
  return mode === 'keep' || mode === 'group' ? mode : 'exclude';
}

export async function loadSiteSelection(storage: Storage): Promise<string[]> {
  const raw = await storage.get(KV_SITE_SELECTION);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? [...new Set(parsed.filter((key: unknown): key is string => typeof key === 'string' && !!key))]
      : [];
  } catch {
    return [];
  }
}

export async function saveSiteSelection(storage: Storage, excludedKeys: string[]): Promise<void> {
  await storage.put(KV_SITE_SELECTION, JSON.stringify([...new Set(excludedKeys)]));
}

export async function loadSiteOrder(storage: Storage): Promise<string[]> {
  const raw = await storage.get(KV_SITE_ORDER);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? [...new Set(parsed.filter((key: unknown): key is string => typeof key === 'string' && !!key))]
      : [];
  } catch {
    return [];
  }
}

export async function saveSiteOrder(storage: Storage, orderedKeys: string[]): Promise<void> {
  await storage.put(KV_SITE_ORDER, JSON.stringify([...new Set(orderedKeys)]));
}

/** 按持久化的 Key 顺序稳定排序，新出现的站点保留在末尾。 */
export function orderSites(sites: TVBoxSite[], orderedKeys: string[]): TVBoxSite[] {
  if (!orderedKeys.length) return sites;
  const positions = new Map(orderedKeys.map((key, index) => [key, index]));
  return sites
    .map((site, index) => ({ site, index }))
    .sort((a, b) => {
      const aPos = positions.get(a.site.key);
      const bPos = positions.get(b.site.key);
      if (aPos !== undefined && bPos !== undefined) return aPos - bPos || a.index - b.index;
      if (aPos !== undefined) return -1;
      if (bPos !== undefined) return 1;
      return a.index - b.index;
    })
    .map(item => item.site);
}

export async function saveSiteOptimizationSnapshot(
  storage: Storage,
  sites: TVBoxSite[],
  speedMap: Map<string, number | null>,
): Promise<SiteOptimizationSnapshot> {
  const snapshot: SiteOptimizationSnapshot = {
    updatedAt: new Date().toISOString(),
    sites,
    speeds: Object.fromEntries(speedMap),
  };
  await storage.put(KV_SITE_OPTIMIZE_SNAPSHOT, JSON.stringify(snapshot));
  return snapshot;
}

export async function loadSiteOptimizationSnapshot(storage: Storage): Promise<SiteOptimizationSnapshot | null> {
  const raw = await storage.get(KV_SITE_OPTIMIZE_SNAPSHOT);
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.sites)) {
        return {
          updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : '',
          sites: parsed.sites,
          speeds: parsed.speeds && typeof parsed.speeds === 'object' ? parsed.speeds : {},
        };
      }
    } catch { /* 回退到当前输出 */ }
  }

  // 兼容升级前已生成的缓存，无需等待下一次聚合即可使用站点选择和网盘归类。
  const mergedRaw = await storage.get(KV_MERGED_CONFIG);
  if (!mergedRaw) return null;
  try {
    const merged: TVBoxConfig = JSON.parse(mergedRaw);
    return { updatedAt: '', sites: merged.sites || [], speeds: {} };
  } catch {
    return null;
  }
}

export function optimizeSites(
  snapshot: SiteOptimizationSnapshot,
  dedup: SimilarDedupConfig,
  cloudMode: CloudDriveMode,
  excludedKeys: string[],
  siteOrder: string[] = [],
): SiteOptimizationResult {
  const speedMap = new Map<string, number | null>(Object.entries(snapshot.speeds || {}));
  const plan = planSimilarNameMerges(
    snapshot.sites,
    speedMap,
    dedup.similarDedupThreshold,
    new Set(dedup.preferredKeys),
  );
  const deduplicated = dedup.similarDedup ? plan.sites : snapshot.sites;
  const cloudSummary = summarizeCloudDriveSites(deduplicated);
  const cloudGroups = groupCloudDriveSites(deduplicated);
  const cloud = applyCloudDriveOrganization(deduplicated, cloudMode);
  const excluded = new Set(excludedKeys);
  const candidates = orderSites(cloud.sites, siteOrder);

  return {
    sites: candidates.filter(site => !excluded.has(site.key)),
    candidates,
    similarGroups: plan.groups,
    cloudGroups,
    cloudSummary,
    removedSimilar: snapshot.sites.length - deduplicated.length,
    removedCloud: cloud.removed,
  };
}

export async function resolveSiteOptimization(storage: Storage): Promise<{
  snapshot: SiteOptimizationSnapshot;
  result: SiteOptimizationResult;
  dedup: SimilarDedupConfig;
  cloudMode: CloudDriveMode;
  excludedKeys: string[];
  siteOrder: string[];
} | null> {
  const snapshot = await loadSiteOptimizationSnapshot(storage);
  if (!snapshot) return null;
  const [dedup, cloudMode, excludedKeys, siteOrder, blacklist] = await Promise.all([
    loadSimilarDedupConfig(storage),
    loadCloudDriveMode(storage),
    loadSiteSelection(storage),
    loadSiteOrder(storage),
    loadBlacklist(storage),
  ]);
  const { config } = await applyBlacklist({ sites: snapshot.sites }, blacklist);
  const result = optimizeSites({ ...snapshot, sites: config.sites || [] }, dedup, cloudMode, excludedKeys, siteOrder);
  return { snapshot, result, dedup, cloudMode, excludedKeys, siteOrder };
}

/** 按持久策略重算当前输出，供管理台操作后立即生效。 */
export async function applySiteOptimization(storage: Storage): Promise<{
  applied: boolean;
  before: number;
  after: number;
  candidates: number;
  removedSimilar: number;
  removedCloud: number;
}> {
  const [resolved, mergedRaw] = await Promise.all([
    resolveSiteOptimization(storage),
    storage.get(KV_MERGED_CONFIG),
  ]);
  if (!resolved || !mergedRaw) {
    return { applied: false, before: 0, after: 0, candidates: 0, removedSimilar: 0, removedCloud: 0 };
  }

  let merged: TVBoxConfig = JSON.parse(mergedRaw);
  // 首次在旧缓存上操作时，先固化未修改的站点，确保网盘归类等操作可以切换回去。
  if (!resolved.snapshot.updatedAt) {
    await storage.put(KV_SITE_OPTIMIZE_SNAPSHOT, JSON.stringify({
      ...resolved.snapshot,
      updatedAt: new Date().toISOString(),
    }));
  }
  const before = merged.sites?.length || 0;
  merged.sites = resolved.result.sites;

  const groupOrder = await loadGroupOrder(storage);
  if (groupOrder.enabled && resolved.siteOrder.length === 0) merged.sites = applyGroupOrder(merged.sites, groupOrder);
  merged = await rewriteJarUrls(merged, BASE_URL_PLACEHOLDER, storage);

  await Promise.all([
    storage.put(KV_MERGED_CONFIG, JSON.stringify(merged)),
    storage.put(KV_CLOUD_DRIVE_REPORT, JSON.stringify({
      updatedAt: new Date().toISOString(),
      ...resolved.result.cloudSummary,
    })),
  ]);
  return {
    applied: true,
    before,
    after: merged.sites?.length || 0,
    candidates: resolved.result.candidates.length,
    removedSimilar: resolved.result.removedSimilar,
    removedCloud: resolved.result.removedCloud,
  };
}
