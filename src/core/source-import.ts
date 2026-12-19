// 聚合源批量导入：预览、去重与选中项写入

import type { Storage } from '../storage/interface';
import type { SourceEntry } from './types';
import { KV_INLINE_PREFIX, KV_MANUAL_SOURCES } from './config';
import { decodeConfigResponse } from './decoder';
import { extractMultiRepoEntries, isMultiRepoConfig, parseConfigJson } from './fetcher';
import { normalizeUrl } from './dedup';
import { parseSourceInput, parseSourceListText } from './source-url';

export type SourceImportType = 'single' | 'multi' | 'batch';
export type SourceImportStatus = 'ready' | 'duplicate' | 'invalid';

export interface SourceImportEntry {
  id: string;
  name: string;
  url: string;
  kind: 'remote' | 'inline';
  type: SourceImportType;
  status: SourceImportStatus;
  configKey?: string;
  content?: string;
  reason?: string;
}

export interface SourceImportPreview {
  type: SourceImportType;
  entries: SourceImportEntry[];
  ready: number;
  duplicates: number;
  invalid: number;
}

export interface SourceImportDetail {
  id?: string;
  name: string;
  url: string;
  status: 'added' | 'duplicate' | 'invalid';
  reason?: string;
}

function sourceName(name: string | undefined, url: string): string {
  const trimmed = name?.trim();
  if (trimmed) return trimmed;
  try { return new URL(url).hostname || 'Imported'; } catch { return 'Imported'; }
}

async function fetchImportConfig(url: string, configKey: string | undefined, timeoutMs: number): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: { 'Accept': 'application/json, text/plain, */*', 'User-Agent': 'okhttp/3.12.0' },
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const decoded = await decodeConfigResponse(await response.arrayBuffer(), configKey);
    if (!decoded) throw new Error('配置解码失败');
    return decoded;
  } finally {
    clearTimeout(timer);
  }
}

function finalizePreview(
  type: SourceImportType,
  candidates: Array<Omit<SourceImportEntry, 'id' | 'type' | 'status'> & { status?: SourceImportStatus }>,
  existingSources: SourceEntry[],
): SourceImportPreview {
  const seen = new Set(existingSources.map(source => normalizeUrl(source.url)));
  const entries: SourceImportEntry[] = [];
  for (const candidate of candidates) {
    let status: SourceImportStatus = candidate.status || 'ready';
    let reason = candidate.reason;
    let url = candidate.url;
    let configKey = candidate.configKey;

    if (status !== 'invalid' && candidate.kind === 'remote') {
      const parsedUrl = parseSourceInput(url);
      if (!parsedUrl) {
        status = 'invalid';
        reason = '无效的源地址';
      } else {
        url = parsedUrl;
        const pk = url.match(/;pk;(.+)$/);
        if (pk) {
          configKey = configKey || pk[1];
          url = url.replace(/;pk;.+$/, '');
        }
        if (seen.has(normalizeUrl(url))) {
          status = 'duplicate';
          reason = '源地址已存在或在本批次中重复';
        } else {
          seen.add(normalizeUrl(url));
        }
      }
    }

    const entry: SourceImportEntry = {
      id: `source-${entries.length}`,
      name: sourceName(candidate.name, url),
      url,
      kind: candidate.kind,
      type,
      status,
    };
    if (configKey) entry.configKey = configKey;
    if (candidate.content !== undefined) entry.content = candidate.content;
    if (reason) entry.reason = reason;
    entries.push(entry);
  }

  return {
    type,
    entries,
    ready: entries.filter(entry => entry.status === 'ready').length,
    duplicates: entries.filter(entry => entry.status === 'duplicate').length,
    invalid: entries.filter(entry => entry.status === 'invalid').length,
  };
}

/** 将文本、远程 URL、多仓 JSON 展开为可逐条选择的预览。 */
export async function previewSourceImport(
  input: string,
  existingSources: SourceEntry[],
  timeoutMs = 5000,
): Promise<SourceImportPreview> {
  let text = input.trim();
  const looksLikeJson = /^[{\[]/.test(text);
  const isMultiLine = /[\r\n]/.test(text);
  const parsedUrl = looksLikeJson || isMultiLine ? null : parseSourceInput(text);

  if (!looksLikeJson && (isMultiLine || !parsedUrl)) {
    const list = parseSourceListText(text);
    const candidates: Array<Omit<SourceImportEntry, 'id' | 'type' | 'status'> & { status?: SourceImportStatus }> = list.entries.map(entry => ({
      name: entry.name,
      url: entry.url,
      kind: 'remote',
      configKey: entry.configKey,
    }));
    for (const line of list.invalid) {
      candidates.push({ name: line, url: '', kind: 'remote', status: 'invalid', reason: '无法解析该行' });
    }
    return finalizePreview('batch', candidates, existingSources);
  }

  let configKey: string | undefined;
  let sourceUrl = parsedUrl;
  if (sourceUrl) {
    const pk = text.match(/;pk;(.+)$/);
    if (pk) {
      configKey = pk[1];
      text = text.replace(/;pk;.+$/, '');
      sourceUrl = parseSourceInput(text);
    }
  }
  let jsonText = text;
  if (sourceUrl) {
    try {
      jsonText = await fetchImportConfig(sourceUrl, configKey, timeoutMs);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      return finalizePreview('single', [{
        name: 'Imported', url: sourceUrl, kind: 'remote', configKey,
        status: 'invalid', reason: `获取或解码失败：${message}`,
      }], existingSources);
    }
  }

  const parsed = parseConfigJson(jsonText);
  if (!parsed) {
    return finalizePreview(sourceUrl ? 'single' : 'batch', [{
      name: sourceUrl || 'Inline Config', url: sourceUrl || '', kind: sourceUrl ? 'remote' : 'inline',
      status: 'invalid', reason: '配置 JSON 解析失败',
    }], existingSources);
  }

  if (isMultiRepoConfig(parsed)) {
    const candidates = extractMultiRepoEntries(parsed, 'Imported').map(entry => ({
      name: entry.name,
      url: entry.url,
      kind: 'remote' as const,
      configKey: entry.configKey,
    }));
    if (candidates.length === 0) {
      candidates.push({ name: 'Imported', url: '', kind: 'remote', configKey: undefined });
    }
    if (candidates.length === 1 && !candidates[0].url) candidates[0].name = '多仓索引中没有可用源地址';
    return finalizePreview('multi', candidates, existingSources);
  }

  return finalizePreview('single', [{
    name: sourceUrl ? 'Imported' : 'Inline Config',
    url: sourceUrl || '',
    kind: sourceUrl ? 'remote' : 'inline',
    configKey,
    content: sourceUrl ? undefined : jsonText,
  }], existingSources);
}

/** 只写入调用方选中的条目，并重新检查现有源，避免预览后重复添加。 */
export async function importSelectedSources(
  storage: Storage,
  entries: Array<Partial<SourceImportEntry>>,
): Promise<{
  added: number;
  duplicates: number;
  invalid: number;
  details: SourceImportDetail[];
}> {
  const raw = await storage.get(KV_MANUAL_SOURCES);
  const sources: SourceEntry[] = raw ? JSON.parse(raw) : [];
  const existing = new Set(sources.map(source => normalizeUrl(source.url)));
  const details: SourceImportDetail[] = [];
  let inlineIndex = 0;

  for (const entry of entries) {
    const id = typeof entry.id === 'string' ? entry.id : undefined;
    if (entry.kind === 'inline') {
      const content = typeof entry.content === 'string' ? entry.content.trim() : '';
      const parsed = content ? parseConfigJson(content) : null;
      if (!parsed || isMultiRepoConfig(parsed)) {
        details.push({ id, name: entry.name || 'Inline Config', url: '', status: 'invalid', reason: '内联配置无效' });
        continue;
      }
      const key = `${KV_INLINE_PREFIX}${Date.now()}_${inlineIndex++}_${crypto.randomUUID().slice(0, 8)}`;
      const inlineUrl = `inline://${key}`;
      await storage.put(key, content);
      const source: SourceEntry = { name: entry.name?.trim() || 'Inline Config', url: inlineUrl };
      sources.push(source);
      details.push({ id, name: source.name, url: inlineUrl, status: 'added' });
      continue;
    }

    const parsedUrl = typeof entry.url === 'string' ? parseSourceInput(entry.url) : null;
    if (!parsedUrl) {
      details.push({ id, name: entry.name || 'Imported', url: entry.url || '', status: 'invalid', reason: '无效的源地址' });
      continue;
    }
    let url = parsedUrl;
    let configKey = typeof entry.configKey === 'string' ? entry.configKey.trim() : '';
    const pk = url.match(/;pk;(.+)$/);
    if (pk) {
      configKey = configKey || pk[1];
      url = url.replace(/;pk;.+$/, '');
    }
    const name = sourceName(entry.name, url);
    if (existing.has(normalizeUrl(url))) {
      details.push({ id, name, url, status: 'duplicate', reason: '源地址已存在' });
      continue;
    }

    const source: SourceEntry = { name, url };
    if (configKey) source.configKey = configKey;
    sources.push(source);
    existing.add(normalizeUrl(url));
    details.push({ id, name, url, status: 'added' });
  }

  const added = details.filter(detail => detail.status === 'added').length;
  if (added > 0) await storage.put(KV_MANUAL_SOURCES, JSON.stringify(sources));
  return {
    added,
    duplicates: details.filter(detail => detail.status === 'duplicate').length,
    invalid: details.filter(detail => detail.status === 'invalid').length,
    details,
  };
}
