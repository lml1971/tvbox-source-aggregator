// 去重逻辑

import type { TVBoxSite, TVBoxParse, TVBoxLive, TVBoxDoh, TVBoxRule, ParseProbeResult } from './types';
import { cleanUrlText } from './source-url';

/**
 * URL 规范化：统一协议/host 小写、去默认端口、去尾部斜杠、去 fragment
 * 中文域名经 URL 解析后统一为 punycode，保证同一地址的不同写法可以合并。
 */
export function normalizeUrl(url: string): string {
  try {
    const u = new URL(cleanUrlText(url));
    const auth = u.username || u.password
      ? `${u.username}${u.password ? `:${u.password}` : ''}@`
      : '';
    let normalized = `${u.protocol.toLowerCase()}//${auth}${u.hostname.toLowerCase()}`;
    if (u.port && !((u.protocol === 'https:' && u.port === '443') || (u.protocol === 'http:' && u.port === '80'))) {
      normalized += `:${u.port}`;
    }
    normalized += u.pathname.replace(/\/+$/, '') || '/';
    if (u.search) normalized += u.search;
    return normalized;
  } catch {
    return cleanUrlText(url).replace(/\/+$/, '');
  }
}

/**
 * 站点去重
 * 去重键: key + api（所有类型统一，JAR 差异不作为区分维度）
 * 冲突: key 相同但 api 不同 → key 加来源后缀
 */
export function deduplicateSites(sites: TVBoxSite[]): TVBoxSite[] {
  const result: TVBoxSite[] = [];
  const seen = new Set<string>();
  const seenApiUrl = new Set<string>();
  const usedKeys = new Set<string>();

  for (const site of sites) {
    const dedupKey = `${site.key}|${site.api}`;
    if (seen.has(dedupKey)) continue;
    seen.add(dedupKey);

    const normApi = normalizeUrl(site.api);
    if (seenApiUrl.has(normApi)) continue;
    seenApiUrl.add(normApi);

    const uniqueSite = { ...site };
    if (usedKeys.has(uniqueSite.key)) {
      const originalKey = uniqueSite.key;
      let count = 2;
      let candidate = `${originalKey}_${count}`;
      while (usedKeys.has(candidate)) candidate = `${originalKey}_${++count}`;
      uniqueSite.key = candidate;
      if (uniqueSite.name) uniqueSite.name = `${uniqueSite.name}(${count})`;
    }
    usedKeys.add(uniqueSite.key);
    result.push(uniqueSite);
  }

  return result;
}

/**
 * 解析器探测键保留协议，聚合键忽略 HTTP/HTTPS，便于在同端点中择优。
 */
export function parseProbeKey(parse: TVBoxParse): string {
  return `${parse.type ?? 0}|${normalizeUrl(parse.url.trim())}`;
}

export function isRemoteParse(parse: TVBoxParse): boolean {
  if (!/^https?:\/\//i.test(parse.url.trim())) return false;
  try {
    const url = new URL(parse.url);
    return (url.protocol === 'http:' || url.protocol === 'https:') && !!url.hostname;
  } catch {
    return false;
  }
}

function parseDedupKey(parse: TVBoxParse): string {
  let endpoint = normalizeUrl(parse.url.trim())
    .replace(/%7b/gi, '{')
    .replace(/%7d/gi, '}');
  if (isRemoteParse(parse)) endpoint = endpoint.replace(/^https?:\/\//i, '//');
  return `${parse.type ?? 0}|${endpoint}`;
}

function parseExtScore(parse: TVBoxParse): number {
  if (!parse.ext) return 0;
  try {
    return JSON.stringify(parse.ext).length;
  } catch {
    return 0;
  }
}

function compareParses(
  a: TVBoxParse,
  b: TVBoxParse,
  probeMap?: ReadonlyMap<string, ParseProbeResult>,
): number {
  if (probeMap) {
    const pa = probeMap.get(parseProbeKey(a));
    const pb = probeMap.get(parseProbeKey(b));
    const rank = (probe?: ParseProbeResult) => !probe ? 1 : probe.status === 'ok' ? 0 : 2;
    const rankDiff = rank(pa) - rank(pb);
    if (rankDiff !== 0) return rankDiff;

    if (pa?.status === 'ok' && pb?.status === 'ok') {
      const qualityRank = (probe: ParseProbeResult) => probe.quality === 'playable' ? 0 : 1;
      const qualityDiff = qualityRank(pa) - qualityRank(pb);
      if (qualityDiff !== 0) return qualityDiff;

      const speedDiff = (pa.speedMs ?? Infinity) - (pb.speedMs ?? Infinity);
      if (speedDiff !== 0) return speedDiff;
    }
  }

  const aSecure = a.url.toLowerCase().startsWith('https://');
  const bSecure = b.url.toLowerCase().startsWith('https://');
  if (aSecure !== bSecure) return aSecure ? -1 : 1;
  return parseExtScore(b) - parseExtScore(a);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function mergeExtValues(primary: unknown, secondary: unknown): unknown {
  if (primary === undefined) return secondary;
  if (secondary === undefined) return primary;

  if (Array.isArray(primary) && Array.isArray(secondary)) {
    const seen = new Set<string>();
    return [...primary, ...secondary].filter((item) => {
      const key = JSON.stringify(item) ?? String(item);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  if (isRecord(primary) && isRecord(secondary)) {
    const merged: Record<string, unknown> = { ...secondary };
    for (const [key, value] of Object.entries(primary)) {
      merged[key] = key in secondary ? mergeExtValues(value, secondary[key]) : value;
    }
    return merged;
  }

  return primary;
}

function mergeParseData(primary: TVBoxParse, secondary: TVBoxParse): TVBoxParse {
  const merged = { ...secondary, ...primary };
  const ext = mergeExtValues(primary.ext, secondary.ext) as TVBoxParse['ext'];
  if (ext === undefined) delete merged.ext;
  else merged.ext = ext;
  return merged;
}

function unifiedParseName(parse: TVBoxParse, counters: Map<string, number>, used: Set<string>): string {
  const command = parse.url.trim().toLowerCase();
  const builtinNames: Record<string, string> = {
    parallel: 'JSON 并发',
    sequence: 'JSON 轮询',
    web: '网页嗅探',
    sniffer: '网页嗅探',
    super: '超级解析',
    demo: '聚合解析',
  };

  let base = builtinNames[command];
  if (!base && isRemoteParse(parse)) {
    const labels: Record<number, string> = {
      0: '嗅探线路',
      1: 'JSON 线路',
      2: '扩展线路',
      3: '聚合线路',
      4: '超级线路',
    };
    const label = labels[parse.type ?? 0] || '解析线路';
    const count = (counters.get(label) || 0) + 1;
    counters.set(label, count);
    const host = new URL(parse.url).host.toLowerCase();
    base = `${label} ${String(count).padStart(2, '0')} · ${host}`;
  }
  if (!base) base = parse.name.trim() || `内置线路 · ${parse.url.trim()}`;

  let name = base;
  let suffix = 2;
  while (used.has(name)) name = `${base} ${suffix++}`;
  used.add(name);
  return name;
}

/**
 * 解析器聚合：同类型、同端点合并元数据；有探测结果时过滤失败项并择优排序。
 * 同名不同地址的线路保留为备用，内置指令不参与远程探测。
 */
export function deduplicateParses(
  parses: TVBoxParse[],
  probeMap?: ReadonlyMap<string, ParseProbeResult>,
): TVBoxParse[] {
  const successful = probeMap
    ? [...probeMap.values()].filter(probe => probe.status === 'ok').length
    : 0;
  const keepFailed = !!probeMap && probeMap.size > 0 && successful === 0;
  if (keepFailed) {
    console.warn(`[dedup-parse] Safety valve: all ${probeMap!.size} probes failed, keeping remote parses`);
  }

  const groups = new Map<string, Array<{ parse: TVBoxParse; index: number }>>();
  for (let index = 0; index < parses.length; index++) {
    const parse = parses[index];
    if (!parse?.url?.trim()) continue;
    if (/^https?:\/\//i.test(parse.url.trim()) && !isRemoteParse(parse)) continue;

    const probe = probeMap?.get(parseProbeKey(parse));
    if (probe && probe.status !== 'ok' && !keepFailed) continue;

    const key = parseDedupKey(parse);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push({ parse, index });
  }

  const merged: Array<{ parse: TVBoxParse; index: number }> = [];
  for (const candidates of groups.values()) {
    let best = candidates[0];
    for (let i = 1; i < candidates.length; i++) {
      if (compareParses(candidates[i].parse, best.parse, probeMap) < 0) best = candidates[i];
    }

    let parse = { ...best.parse };
    for (const candidate of candidates) {
      if (candidate !== best) parse = mergeParseData(parse, candidate.parse);
    }
    merged.push({ parse, index: best.index });
  }

  merged.sort((a, b) => {
    const quality = compareParses(a.parse, b.parse, probeMap);
    return quality !== 0 ? quality : a.index - b.index;
  });

  if (probeMap) {
    const counters = new Map<string, number>();
    const used = new Set<string>();
    for (const item of merged) {
      item.parse.name = unifiedParseName(item.parse, counters, used);
    }
  }

  if (parses.length !== merged.length) {
    console.log(`[dedup-parse] Aggregated ${parses.length} candidates into ${merged.length} parses`);
  }
  return merged.map(item => item.parse);
}

/**
 * 直播源去重 (url，规范化后比较)
 */
export function deduplicateLives(lives: TVBoxLive[]): TVBoxLive[] {
  const seen = new Set<string>();
  return lives.filter((live) => {
    const url = live.url || live.api || '';
    if (!url) return true;
    const normUrl = normalizeUrl(url);
    if (seen.has(normUrl)) return false;
    seen.add(normUrl);
    return true;
  });
}

/**
 * DOH 去重 (url)
 */
export function deduplicateDoh(dohs: TVBoxDoh[]): TVBoxDoh[] {
  const seen = new Set<string>();
  return dohs.filter((doh) => {
    if (seen.has(doh.url)) return false;
    seen.add(doh.url);
    return true;
  });
}

/**
 * Rules 合并：相同 host/hosts 的规则合并 regex/rule/filter/script
 */
export function mergeRules(rules: TVBoxRule[]): TVBoxRule[] {
  const hostMap = new Map<string, TVBoxRule>();

  for (const rule of rules) {
    const hostKey = rule.host || (rule.hosts || []).sort().join(',');
    if (!hostKey) {
      // 无法归类的规则直接保留
      hostMap.set(`__anon_${hostMap.size}`, rule);
      continue;
    }

    if (hostMap.has(hostKey)) {
      const existing = hostMap.get(hostKey)!;
      if (rule.rule) existing.rule = [...new Set([...(existing.rule || []), ...rule.rule])];
      if (rule.filter) existing.filter = [...new Set([...(existing.filter || []), ...rule.filter])];
      if (rule.regex) existing.regex = [...new Set([...(existing.regex || []), ...rule.regex])];
      if (rule.script) existing.script = [...new Set([...(existing.script || []), ...rule.script])];
    } else {
      hostMap.set(hostKey, { ...rule });
    }
  }

  return [...hostMap.values()];
}

/**
 * Hosts 去重：同 domain 后者覆盖
 */
export function deduplicateHosts(hosts: string[]): string[] {
  const map = new Map<string, string>();
  for (const entry of hosts) {
    const eqIndex = entry.indexOf('=');
    if (eqIndex > 0) {
      const domain = entry.substring(0, eqIndex);
      map.set(domain, entry);
    }
  }
  return [...map.values()];
}

/**
 * 字符串数组去重 (ads, flags)
 */
export function deduplicateStrings(arr: string[]): string[] {
  return [...new Set(arr)];
}

export interface SimilarSiteGroup {
  id: string;
  sites: TVBoxSite[];
  speedMs: Record<string, number | null>;
  recommendedKey: string;
  selectedKey: string;
}

/**
 * 相似名称分组：默认推荐最快站点，也允许管理台指定每组保留项。
 */
export function planSimilarNameMerges(
  sites: TVBoxSite[],
  speedMap: Map<string, number | null>,
  threshold = 0.85,
  preferredKeys: ReadonlySet<string> = new Set(),
): { sites: TVBoxSite[]; groups: SimilarSiteGroup[] } {
  if (sites.length === 0) return { sites, groups: [] };

  const parent: number[] = sites.map((_, i) => i);
  function find(x: number): number {
    if (parent[x] !== x) parent[x] = find(parent[x]);
    return parent[x];
  }
  function union(x: number, y: number) {
    parent[find(x)] = find(y);
  }

  for (let i = 0; i < sites.length; i++) {
    for (let j = i + 1; j < sites.length; j++) {
      const na = sites[i].name || sites[i].key;
      const nb = sites[j].name || sites[j].key;
      if (nameSimilarity(na, nb) >= threshold) union(i, j);
    }
  }

  const groups = new Map<number, number[]>();
  for (let i = 0; i < sites.length; i++) {
    const root = find(i);
    if (!groups.has(root)) groups.set(root, []);
    groups.get(root)!.push(i);
  }

  const kept: TVBoxSite[] = [];
  const details: SimilarSiteGroup[] = [];
  const speedOf = (site: TVBoxSite): number => {
    const speed = speedMap.get(site.key) ?? speedMap.get(site.api);
    return speed == null ? Infinity : speed;
  };

  for (const indices of groups.values()) {
    let recommendedIdx = indices[0];
    let bestSpeed = speedOf(sites[recommendedIdx]);
    for (let k = 1; k < indices.length; k++) {
      const idx = indices[k];
      const speed = speedOf(sites[idx]);
      if (speed < bestSpeed) {
        bestSpeed = speed;
        recommendedIdx = idx;
      }
    }

    const preferredIdx = indices.find(idx => preferredKeys.has(sites[idx].key));
    const selectedIdx = preferredIdx ?? recommendedIdx;
    kept.push(sites[selectedIdx]);

    if (indices.length > 1) {
      const groupSites = indices.map(idx => sites[idx]);
      const speedMs: Record<string, number | null> = {};
      for (const site of groupSites) {
        const speed = speedMap.get(site.key) ?? speedMap.get(site.api);
        speedMs[site.key] = speed ?? null;
      }
      details.push({
        id: groupSites.map(site => site.key).sort().join('|'),
        sites: groupSites,
        speedMs,
        recommendedKey: sites[recommendedIdx].key,
        selectedKey: sites[selectedIdx].key,
      });
      const names = groupSites.map(site => `${site.name || site.key}(${speedMs[site.key] ?? '?'}ms)`);
      console.log(`[dedup-similar] Group: ${names.join(' | ')} → kept: ${sites[selectedIdx].name || sites[selectedIdx].key}`);
    }
  }

  const removed = sites.length - kept.length;
  if (removed > 0) {
    console.log(`[dedup-similar] Removed ${removed} similar-name duplicates (threshold: ${threshold})`);
  }

  const keptSites = new Set(kept);
  return { sites: sites.filter(site => keptSites.has(site)), groups: details };
}

export function deduplicateSimilarNames(
  sites: TVBoxSite[],
  speedMap: Map<string, number | null>,
  threshold = 0.85,
  preferredKeys: ReadonlySet<string> = new Set(),
): TVBoxSite[] {
  return planSimilarNameMerges(sites, speedMap, threshold, preferredKeys).sites;
}

function nameSimilarity(a: string, b: string): number {
  if (a === b) return 1;
  if (!a || !b) return 0;
  const normalize = (s: string) =>
    s.toLowerCase()
      .replace(/[\[【(（]\s*\d+(?:\.\d+)?\s*s\s*[\]】)）]/gi, '')
      .replace(/[\[【]?\s*⚠\s*[\]】]?/g, '')
      .replace(/[【】\[\]()（）《》「」『』<>\s\-_·•,.，。]/g, '')
      .replace(/\d+/g, '');

  const na = normalize(a);
  const nb = normalize(b);
  if (na === nb) return 1;
  if (!na || !nb) return 0;

  const [short, long] = na.length <= nb.length ? [na, nb] : [nb, na];
  let matches = 0;
  let longIdx = 0;
  for (const ch of short) {
    const found = long.indexOf(ch, longIdx);
    if (found >= 0) {
      matches++;
      longIdx = found + 1;
    }
  }
  return matches / long.length;
}

