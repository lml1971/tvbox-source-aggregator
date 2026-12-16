// 批量 fetch TVBox JSON 配置

import { DEFAULT_FETCH_TIMEOUT_MS, TVBOX_UA, BROWSER_UA } from './config';
import { decodeConfigResponse } from './decoder';
import { normalizeUrl } from './dedup';
import type { TVBoxConfig, SourcedConfig, SourceEntry, SourceFetchResult } from './types';

const MAX_MULTI_REPO_DEPTH = 3; // 多仓最大展开深度

export interface FetchConfigsResult {
  configs: SourcedConfig[];
  fetchResults: SourceFetchResult[];
}

/**
 * 批量获取配置 JSON，并发执行，带超时
 * 自动检测多仓格式（storeHouse / urls），递归展开（最多 3 层）
 * 返回成功获取的配置列表 + 每个源的 fetch 结果（含失败原因）
 */
export interface FetchProxyConfig {
  urls: string[];   // 代理端点列表，如 ["https://tvbox.rio.edu.kg/fetch-proxy", "https://fetch.riowang.win/api/proxy"]
  token?: string;   // 认证 token（CF fetch-proxy 需要）
}

export async function fetchConfigs(
  sources: SourceEntry[],
  timeoutMs: number = DEFAULT_FETCH_TIMEOUT_MS,
  proxyConfig?: FetchProxyConfig,
): Promise<FetchConfigsResult> {
  const configs: SourcedConfig[] = [];
  const fetchResults: SourceFetchResult[] = [];
  const seen = new Set<string>(); // URL 去重，防循环引用

  await expandSources(sources, configs, fetchResults, seen, timeoutMs, 0, proxyConfig);

  console.log(`[fetcher] Fetched ${configs.length} configs from ${sources.length} top-level sources`);
  return { configs, fetchResults };
}

/**
 * 递归展开多仓源
 */
async function expandSources(
  sources: SourceEntry[],
  configs: SourcedConfig[],
  fetchResults: SourceFetchResult[],
  seen: Set<string>,
  timeoutMs: number,
  depth: number,
  proxyConfig?: FetchProxyConfig,
): Promise<void> {
  // 去重
  const uniqueSources = sources.filter(s => {
    const id = normalizeUrl(s.url);
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });

  if (uniqueSources.length === 0) return;

  const tag = depth === 0 ? '' : ` (depth ${depth})`;
  console.log(`[fetcher] Fetching ${uniqueSources.length} sources${tag}...`);

  const results = await Promise.allSettled(
    uniqueSources.map((source) => fetchSingleConfig(source, timeoutMs, proxyConfig)),
  );

  const multiRepoChildren: SourceEntry[] = [];

  for (let i = 0; i < results.length; i++) {
    const result = results[i];
    const source = uniqueSources[i];
    if (result.status === 'fulfilled' && result.value) {
      const { config: fetchedConfig, fetchResult } = result.value;
      fetchResults.push(fetchResult);

      if (fetchResult.status !== 'ok') {
        // 失败的，已记录到 fetchResults，跳过
        continue;
      }

      if (isMultiRepoConfig(fetchedConfig!)) {
        const children = extractMultiRepoEntries(fetchedConfig!, fetchResult.name);
        console.log(`[fetcher] Multi-repo: ${source.url} → ${children.length} sub-sources`);
        if (depth < MAX_MULTI_REPO_DEPTH) {
          multiRepoChildren.push(...children);
        } else {
          console.log(`[fetcher] Max depth reached, skipping expansion of ${source.url}`);
        }
      } else {
        configs.push({
          sourceUrl: source.url,
          sourceName: source.name,
          config: fetchedConfig!,
          speedMs: fetchResult.speedMs,
        });
      }
    } else if (result.status === 'rejected') {
      console.warn(`[fetcher] Failed: ${source.url}: ${result.reason}`);
      fetchResults.push({
        url: source.url,
        name: source.name,
        status: 'network_error',
        errorMessage: String(result.reason),
      });
    }
  }

  // 递归展开子多仓
  if (multiRepoChildren.length > 0) {
    await expandSources(multiRepoChildren, configs, fetchResults, seen, timeoutMs, depth + 1, proxyConfig);
  }
}

interface SingleFetchResult {
  config: TVBoxConfig | null;
  fetchResult: SourceFetchResult;
}

/**
 * 获取单个配置 JSON，返回结构化结果（成功或失败原因）
 */
async function fetchSingleConfig(
  source: SourceEntry,
  timeoutMs: number,
  proxyConfig?: FetchProxyConfig,
): Promise<SingleFetchResult> {
  // 双 UA 回退：先用 okhttp（TVBox 原生），解析失败换浏览器 UA 重试
  const result = await fetchWithUA(source, timeoutMs, TVBOX_UA);
  if (result.config) return result;

  // okhttp 失败 → 浏览器 UA 重试（非标准 JSON、访问控制及临时限流均可能按 UA 区分）
  if (shouldRetryWithBrowser(result)) {
    console.log(`[fetcher] Retrying ${source.url} with browser UA`);
    const browserResult = await fetchWithUA(source, timeoutMs, BROWSER_UA);
    if (browserResult.config) return browserResult;
  }

  // 直连失败（timeout/network_error/http_error）→ 通过边缘代理重试
  if (proxyConfig?.urls.length && isProxyRetriable(result.fetchResult.status)) {
    for (const proxyUrl of proxyConfig.urls) {
      console.log(`[fetcher] Retrying ${source.url} via proxy ${proxyUrl.substring(0, 40)}...`);
      const proxyResult = await fetchViaProxy(source, timeoutMs, proxyUrl, proxyConfig.token);
      if (proxyResult.config) return proxyResult;
    }
  }

  return result;
}

function shouldRetryWithBrowser(result: SingleFetchResult): boolean {
  const status = result.fetchResult.status;
  if (status === 'parse_error' || status === 'decode_error') return true;
  if (status !== 'http_error') return false;
  const httpStatus = Number(result.fetchResult.errorMessage?.match(/^HTTP (\d{3})$/)?.[1]);
  return [403, 408, 425, 429, 500, 502, 503, 504].includes(httpStatus);
}

function isProxyRetriable(status: string): boolean {
  return status === 'timeout' || status === 'network_error' || status === 'http_error';
}

async function fetchViaProxy(
  source: SourceEntry,
  timeoutMs: number,
  proxyUrl: string,
  token?: string,
): Promise<SingleFetchResult> {
  const url = `${proxyUrl}?url=${encodeURIComponent(source.url)}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const startTime = Date.now();
    const headers: Record<string, string> = {
      'Accept': 'application/json, text/plain, */*',
      'X-Proxy-UA': TVBOX_UA,
    };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const response = await fetch(url, { signal: controller.signal, headers });

    if (!response.ok) {
      return {
        config: null,
        fetchResult: { url: source.url, name: source.name, status: 'http_error', errorMessage: `Proxy: HTTP ${response.status}` },
      };
    }

    const buffer = await response.arrayBuffer();
    const decoded = await decodeConfigResponse(buffer, source.configKey);
    if (!decoded) {
      return {
        config: null,
        fetchResult: { url: source.url, name: source.name, status: 'decode_error', errorMessage: 'Proxy: Undecodable' },
      };
    }

    const config = parseConfigJson(decoded);
    if (!config) {
      return {
        config: null,
        fetchResult: { url: source.url, name: source.name, status: 'parse_error', errorMessage: 'Proxy: Invalid JSON' },
      };
    }

    const speedMs = Date.now() - startTime;
    console.log(`[fetcher] Proxy success for ${source.url} (${speedMs}ms)`);
    return {
      config,
      fetchResult: { url: source.url, name: source.name, status: 'ok', speedMs },
    };
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    return {
      config: null,
      fetchResult: { url: source.url, name: source.name, status: 'network_error', errorMessage: `Proxy: ${msg}` },
    };
  } finally {
    clearTimeout(timer);
  }
}

async function fetchWithUA(
  source: SourceEntry,
  timeoutMs: number,
  userAgent: string,
): Promise<SingleFetchResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const startTime = Date.now();
    const response = await fetch(source.url, {
      signal: controller.signal,
      headers: {
        'Accept': 'application/json, text/plain, */*',
        'User-Agent': userAgent,
      },
    });

    if (!response.ok) {
      console.warn(`[fetcher] ${source.url} returned ${response.status}`);
      return {
        config: null,
        fetchResult: { url: source.url, name: source.name, status: 'http_error', errorMessage: `HTTP ${response.status}` },
      };
    }

    const buffer = await response.arrayBuffer();
    const decoded = await decodeConfigResponse(buffer, source.configKey);
    if (!decoded) {
      console.warn(`[fetcher] ${source.url} returned undecodable content`);
      return {
        config: null,
        fetchResult: { url: source.url, name: source.name, status: 'decode_error', errorMessage: 'Undecodable content' },
      };
    }

    const config = parseConfigJson(decoded);
    if (!config) {
      console.warn(`[fetcher] ${source.url} returned invalid JSON after decoding`);
      return {
        config: null,
        fetchResult: { url: source.url, name: source.name, status: 'parse_error', errorMessage: 'Invalid JSON' },
      };
    }

    const speedMs = Date.now() - startTime;
    return {
      config,
      fetchResult: { url: source.url, name: source.name, status: 'ok', speedMs },
    };
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes('abort')) {
      console.warn(`[fetcher] ${source.url} timed out (${timeoutMs}ms)`);
      return {
        config: null,
        fetchResult: { url: source.url, name: source.name, status: 'timeout', errorMessage: `Timeout (${timeoutMs}ms)` },
      };
    }
    return {
      config: null,
      fetchResult: { url: source.url, name: source.name, status: 'network_error', errorMessage: msg },
    };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * 解析配置 JSON，容错处理注释、尾逗号、JSONP、前置说明文本和未转义控制字符。
 * 全程仅做文本状态机清洗，不执行配置中的 JavaScript。
 */
export function parseConfigJson(text: string): TVBoxConfig | null {
  const cleaned = text.replace(/^\uFEFF/, '').trim();
  const candidates = new Set<string>([cleaned]);

  const jsonpMatch = cleaned.match(/^[\w$]+(?:\.[\w$]+)*\s*\(([\s\S]*)\)\s*;?$/);
  if (jsonpMatch) candidates.add(jsonpMatch[1].trim());

  const objectStart = cleaned.indexOf('{');
  const objectEnd = cleaned.lastIndexOf('}');
  if (objectStart >= 0 && objectEnd > objectStart) {
    candidates.add(cleaned.slice(objectStart, objectEnd + 1));
  }

  for (const candidate of candidates) {
    const direct = tryParseJson(candidate);
    if (isConfigObject(direct)) return direct;

    const sanitized = sanitizeNonStandardJson(candidate);
    const parsed = tryParseJson(sanitized);
    if (isConfigObject(parsed)) return parsed;
  }

  return null;
}

function tryParseJson(text: string): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

function isConfigObject(value: unknown): value is TVBoxConfig {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * 检测是否为多仓格式（索引 JSON 而非单仓 TVBoxConfig）
 * 支持两种格式：
 * - storeHouse: {"storeHouse": [{"sourceName": "...", "sourceUrl": "..."}]}
 * - urls: {"urls": [{"name": "...", "url": "..."}]}（需排除有 sites 的单仓）
 */
export function isMultiRepoConfig(config: TVBoxConfig): boolean {
  const raw = config as Record<string, unknown>;
  if (Array.isArray(raw.storeHouse)) return true;
  if (Array.isArray(raw.urls) && (!Array.isArray(config.sites) || config.sites.length === 0)) return true;
  return false;
}

/**
 * 从多仓 JSON 中提取子源 URL 列表
 */
export function extractMultiRepoEntries(config: TVBoxConfig, parentName: string): SourceEntry[] {
  const raw = config as Record<string, unknown>;
  const entries: SourceEntry[] = [];

  if (Array.isArray(raw.storeHouse)) {
    for (const item of raw.storeHouse as unknown[]) {
      if (typeof item === 'string') {
        addSourceEntry(entries, item, parentName);
        continue;
      }
      if (!item || typeof item !== 'object') continue;
      const record = item as Record<string, unknown>;
      const url = typeof record.sourceUrl === 'string' ? record.sourceUrl : record.url;
      const name = typeof record.sourceName === 'string' ? record.sourceName : record.name;
      if (typeof url === 'string') {
        addSourceEntry(entries, url, typeof name === 'string' ? name : parentName, record.configKey);
      }
    }
  } else if (Array.isArray(raw.urls)) {
    for (const item of raw.urls as unknown[]) {
      if (typeof item === 'string') {
        addSourceEntry(entries, item, parentName);
        continue;
      }
      if (!item || typeof item !== 'object') continue;
      const record = item as Record<string, unknown>;
      if (typeof record.url === 'string') {
        addSourceEntry(entries, record.url, typeof record.name === 'string' ? record.name : parentName, record.configKey);
      }
    }
  }

  return entries;
}

function addSourceEntry(entries: SourceEntry[], rawUrl: string, name: string, rawKey?: unknown): void {
  let url = rawUrl.trim();
  if (!url) return;
  let configKey = typeof rawKey === 'string' ? rawKey.trim() : '';
  const pkMatch = url.match(/;pk;(.+)$/);
  if (pkMatch) {
    configKey = configKey || pkMatch[1];
    url = url.slice(0, pkMatch.index);
  }
  const entry: SourceEntry = { name, url };
  if (configKey) entry.configKey = configKey;
  entries.push(entry);
}

/**
 * 清洗 JSON 外的注释及字符串内的裸控制字符，保留 URL 中的 //。
 */
function sanitizeNonStandardJson(text: string): string {
  let result = '';
  let inString = false;
  let escape = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];

    if (inString) {
      if (escape) {
        const validEscape = '"\\/bfnrtu'.includes(ch);
        const invalidUnicode = ch === 'u' && !/^[\da-f]{4}$/i.test(text.slice(i + 1, i + 5));
        if (!validEscape || invalidUnicode) {
          result = result.slice(0, -1);
          if (ch === '\n') result += '\\n';
          else if (ch === '\r') result += '\\r';
          else if (ch === '\t') result += '\\t';
          else result += ch;
        } else {
          result += ch;
        }
        escape = false;
        continue;
      }
      if (ch === '\\') {
        result += ch;
        escape = true;
        continue;
      }
      if (ch === '"') {
        inString = false;
        result += ch;
        continue;
      }

      const code = ch.charCodeAt(0);
      if (code < 0x20) {
        if (ch === '\n') result += '\\n';
        else if (ch === '\r') result += '\\r';
        else if (ch === '\t') result += '\\t';
        else if (ch === '\b') result += '\\b';
        else if (ch === '\f') result += '\\f';
        else result += `\\u${code.toString(16).padStart(4, '0')}`;
      } else {
        result += ch;
      }
      continue;
    }

    if (ch === '"') {
      inString = true;
      result += ch;
      continue;
    }
    if (ch === '/' && text[i + 1] === '/') {
      while (i + 1 < text.length && text[i + 1] !== '\n' && text[i + 1] !== '\r') i++;
      continue;
    }
    if (ch === '/' && text[i + 1] === '*') {
      i += 2;
      while (i < text.length && !(text[i] === '*' && text[i + 1] === '/')) {
        if (text[i] === '\n' || text[i] === '\r') result += text[i];
        i++;
      }
      i++;
      continue;
    }
    result += ch;
  }

  return removeTrailingCommas(result);
}

function removeTrailingCommas(text: string): string {
  let result = '';
  let inString = false;
  let escape = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inString) {
      result += ch;
      if (escape) escape = false;
      else if (ch === '\\') escape = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') {
      inString = true;
      result += ch;
      continue;
    }
    if (ch === ',') {
      let next = i + 1;
      while (next < text.length && /\s/.test(text[next])) next++;
      if (text[next] === '}' || text[next] === ']') continue;
    }
    result += ch;
  }
  return result;
}
