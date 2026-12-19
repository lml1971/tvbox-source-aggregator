import { BASE_URL_PLACEHOLDER, TVBOX_UA } from './config';
import { parseSpiderString } from './jar-proxy';
import { logger } from './logger';
import type { TVBoxSite } from './types';

export type ProbeResult = 'ok' | 'empty' | 'error' | 'timeout';

export interface SiteProbeResult {
  key: string;
  speedMs: number | null;
  result: ProbeResult;
  reason?: string;
}

interface ProbeOutcome {
  speedMs: number | null;
  result: ProbeResult;
  reason?: string;
}

interface JarReference {
  url: string;
  allowImage: boolean;
}

const HTTP_URL = /^https?:\/\//i;
const HTML_RESPONSE = /^<(?:!doctype\s+html\b|html\b|head\b|body\b|meta\b|title\b|script\b|div\b|!--)/i;

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function hasValidJsonCategories(value: unknown): boolean {
  if (!isRecord(value) || !Array.isArray(value.class)) return false;
  return value.class.some((category) => {
    if (!isRecord(category)) return false;
    const id = category.type_id;
    const name = category.type_name;
    return (typeof id === 'number' || (typeof id === 'string' && !!id.trim()))
      && typeof name === 'string' && !!name.trim();
  });
}

function hasValidXmlCategories(body: string): boolean {
  if (HTML_RESPONSE.test(body)) return false;
  const classMatch = body.match(/<class\b[^>]*>([\s\S]*?)<\/class\s*>/i);
  if (!classMatch) return false;

  for (const match of classMatch[1].matchAll(/<ty\b([^>]*)>([\s\S]*?)<\/ty\s*>/gi)) {
    const id = match[1].match(/\bid\s*=\s*["']([^"']+)["']/i)?.[1]?.trim();
    const name = match[2]
      .replace(/^\s*<!\[CDATA\[/i, '')
      .replace(/\]\]>\s*$/i, '')
      .replace(/<[^>]+>/g, '')
      .trim();
    if (id && name) return true;
  }
  return false;
}

/** CMS 首页必须返回至少一个可实际打开的分类，而不只是 HTTP 200 或视频列表。 */
export function validateCMSResponse(siteType: number, body: string): boolean {
  const text = body.replace(/^\uFEFF/, '').trim();
  if (text.length < 2 || HTML_RESPONSE.test(text)) return false;

  if (siteType === 0 && hasValidXmlCategories(text)) return true;
  if (siteType !== 0 && siteType !== 1) return false;

  try {
    return hasValidJsonCategories(JSON.parse(text));
  } catch {
    return false;
  }
}

/** 远程 JS/规则文件允许文本或 JSON 配置，但拒绝 HTML 错误页和结构化错误响应。 */
export function validateRemoteTextDependency(body: string): boolean {
  const text = body.replace(/^\uFEFF/, '').trim();
  if (text.length < 2 || HTML_RESPONSE.test(text)) return false;

  if (!text.startsWith('{')) return true;
  try {
    const data = JSON.parse(text) as unknown;
    if (!isRecord(data)) return false;
    if (typeof data.error === 'string' || data.success === false) return false;
    if (typeof data.code === 'number' && data.code >= 400) return false;
    return true;
  } catch {
    // 以 { 开头的 JavaScript 不一定是 JSON，仍按脚本内容处理。
    return true;
  }
}

function isZip(bytes: Uint8Array): boolean {
  return bytes.length >= 4 && bytes[0] === 0x50 && bytes[1] === 0x4b
    && ((bytes[2] === 3 && bytes[3] === 4)
      || (bytes[2] === 5 && bytes[3] === 6)
      || (bytes[2] === 7 && bytes[3] === 8));
}

function isImage(bytes: Uint8Array): boolean {
  const png = bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50
    && bytes[2] === 0x4e && bytes[3] === 0x47;
  const jpeg = bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const gif = bytes.length >= 6 && new TextDecoder().decode(bytes.slice(0, 6)) === 'GIF8';
  return png || jpeg || gif;
}

/** JAR 可为 ZIP 或二进制混淆内容；img+ 还允许图片载体。纯文本错误页不能通过。 */
export function validateJarContent(bytes: Uint8Array, allowImage = false): boolean {
  if (bytes.byteLength < 64) return false;
  if (isZip(bytes)) return true;
  if (isImage(bytes)) return allowImage;

  const prefix = new TextDecoder().decode(bytes.slice(0, 512)).trim();
  if (!prefix || HTML_RESPONSE.test(prefix) || prefix.startsWith('<')) return false;
  if (prefix.startsWith('{') || prefix.startsWith('[')) {
    try {
      const data = JSON.parse(prefix) as unknown;
      if (isRecord(data) && (data.error || data.success === false)) return false;
    } catch {
      return false;
    }
  }

  // 未识别的高度可打印内容通常是文本错误响应，而不是可加载的 JAR。
  const printable = bytes.slice(0, 512).reduce((count, byte) => {
    return count + (byte === 9 || byte === 10 || byte === 13 || (byte >= 32 && byte <= 126) ? 1 : 0);
  }, 0);
  return printable / Math.min(bytes.byteLength, 512) < 0.9;
}

function failure(result: ProbeResult, reason: string): ProbeOutcome {
  return { speedMs: null, result, reason };
}

async function probeText(
  url: string,
  timeoutMs: number,
  validate?: (body: string) => boolean,
  invalidReason = 'invalid-content',
): Promise<ProbeOutcome> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const start = Date.now();

  try {
    const resp = await fetch(url, {
      signal: controller.signal,
      headers: { 'Accept': 'application/json, text/plain, */*', 'User-Agent': TVBOX_UA },
    });
    if (!resp.ok) return failure('error', `http-${resp.status}`);

    const body = await resp.text();
    const speedMs = Date.now() - start;
    if (!body.trim()) return { speedMs, result: 'empty', reason: 'empty-response' };
    if (validate && !validate(body)) return { speedMs, result: 'empty', reason: invalidReason };
    return { speedMs, result: 'ok' };
  } catch (error: unknown) {
    if (error instanceof Error && error.name === 'AbortError') return failure('timeout', 'timeout');
    return failure('error', 'network');
  } finally {
    clearTimeout(timer);
  }
}

async function probeJar(reference: JarReference, timeoutMs: number, deep: boolean): Promise<ProbeOutcome> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const start = Date.now();

  try {
    const resp = await fetch(reference.url, {
      signal: controller.signal,
      headers: { 'Accept': 'application/octet-stream, application/zip, */*', 'User-Agent': TVBOX_UA },
    });
    if (!resp.ok) return failure('error', `http-${resp.status}`);

    const bytes = new Uint8Array(await resp.arrayBuffer());
    const speedMs = Date.now() - start;
    if (bytes.byteLength === 0) return { speedMs, result: 'empty', reason: 'empty-jar' };
    if (deep && !validateJarContent(bytes, reference.allowImage)) {
      return { speedMs, result: 'empty', reason: 'invalid-jar' };
    }
    return { speedMs, result: 'ok' };
  } catch (error: unknown) {
    if (error instanceof Error && error.name === 'AbortError') return failure('timeout', 'timeout');
    return failure('error', 'network');
  } finally {
    clearTimeout(timer);
  }
}

const CONCURRENCY = 30;
const BATCH_BUDGET_MS = 180_000; // JAR 与站点共用整体测速预算 3 分钟
const DEPENDENCY_TIMEOUT_FLOOR_MS = 10_000; // 二进制和远程脚本需要下载完整内容，不能套用 3 秒 CMS 超时

async function runPool<T>(
  items: T[],
  deadline: number,
  worker: (item: T) => Promise<void>,
): Promise<void> {
  let cursor = 0;

  async function run(): Promise<void> {
    while (Date.now() < deadline) {
      const index = cursor++;
      if (index >= items.length) return;
      await worker(items[index]);
    }
  }

  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, items.length) }, () => run()));
}

function resolveProbeUrl(value: string, baseUrl?: string): string {
  const trimmed = value.trim();
  if (!baseUrl || !trimmed.includes(BASE_URL_PLACEHOLDER)) return trimmed;
  return trimmed.replace(BASE_URL_PLACEHOLDER, baseUrl.replace(/\/$/, ''));
}

function jarSpiderFor(site: TVBoxSite, globalSpider?: string): string {
  const remoteApi = HTTP_URL.test(site.api.trim());
  if (site.type === 3) return site.jar || globalSpider || '';
  if (site.type === 4 && (site.jar || !remoteApi)) return site.jar || globalSpider || '';
  return '';
}

function parseJarReference(raw: string): JarReference | null {
  if (!raw) return null;
  const parsed = parseSpiderString(raw);
  if (!HTTP_URL.test(parsed.url)) return null;
  return { url: parsed.url, allowImage: parsed.prefix === 'img+' };
}

async function probeSite(
  site: TVBoxSite,
  globalSpider: string | undefined,
  jarResults: ReadonlyMap<string, ProbeOutcome>,
  timeoutMs: number,
  deep: boolean,
): Promise<ProbeOutcome | null> {
  const api = site.api.trim();

  if (site.type === 0 || site.type === 1) {
    if (!HTTP_URL.test(api)) return failure('error', 'unsupported-api');
    const url = api.includes('?') ? `${api}&ac=list` : `${api}?ac=list`;
    return probeText(
      url,
      timeoutMs,
      deep ? (body) => validateCMSResponse(site.type, body) : undefined,
      'invalid-cms-categories',
    );
  }

  if (site.type !== 3 && site.type !== 4) return failure('error', 'unsupported-type');

  const dependencyTimeoutMs = Math.max(timeoutMs, DEPENDENCY_TIMEOUT_FLOOR_MS);
  const jarSpider = jarSpiderFor(site, globalSpider);
  let jarResult: ProbeOutcome | undefined;
  if (jarSpider) {
    const reference = parseJarReference(jarSpider);
    if (!reference) return failure('error', 'invalid-jar-url');
    jarResult = jarResults.get(reference.url);
    if (!jarResult) return null; // 共享 JAR 因整体预算未测，保留站点但不记为失败。
    if (jarResult.result !== 'ok') {
      return { ...jarResult, reason: `jar-${jarResult.reason || jarResult.result}` };
    }
  } else if (site.type === 3 || !HTTP_URL.test(api)) {
    return failure('error', 'missing-jar');
  }

  if (!HTTP_URL.test(api)) {
    return { speedMs: jarResult?.speedMs ?? null, result: 'ok' };
  }

  const start = Date.now();
  const apiResult = await probeText(
    api,
    dependencyTimeoutMs,
    deep ? validateRemoteTextDependency : undefined,
    'invalid-remote-api',
  );
  if (apiResult.result !== 'ok') return apiResult;

  if (typeof site.ext === 'string' && HTTP_URL.test(site.ext.trim())) {
    const extResult = await probeText(
      site.ext.trim(),
      dependencyTimeoutMs,
      deep ? validateRemoteTextDependency : undefined,
      'invalid-remote-ext',
    );
    if (extResult.result !== 'ok') {
      return { ...extResult, reason: `ext-${extResult.reason || extResult.result}` };
    }
  }

  return { speedMs: Date.now() - start, result: 'ok' };
}

export async function batchSiteSpeedTest(
  sites: TVBoxSite[],
  timeoutMs: number,
  deep = true,
  globalSpider?: string,
  baseUrl?: string,
): Promise<Map<string, SiteProbeResult>> {
  const probeMap = new Map<string, SiteProbeResult>();
  if (sites.length === 0) return probeMap;

  const probeSites = sites.map((site) => ({
    ...site,
    api: resolveProbeUrl(site.api, baseUrl),
    jar: site.jar ? resolveProbeUrl(site.jar, baseUrl) : site.jar,
    ext: typeof site.ext === 'string' ? resolveProbeUrl(site.ext, baseUrl) : site.ext,
  }));
  const probeSpider = globalSpider ? resolveProbeUrl(globalSpider, baseUrl) : globalSpider;
  const deadline = Date.now() + BATCH_BUDGET_MS;
  const jarReferences = new Map<string, JarReference>();
  for (const site of probeSites) {
    const reference = parseJarReference(jarSpiderFor(site, probeSpider));
    if (!reference) continue;
    const existing = jarReferences.get(reference.url);
    jarReferences.set(reference.url, {
      ...reference,
      allowImage: reference.allowImage || existing?.allowImage === true,
    });
  }

  logger.infoFields('speedtest', 'batch-start', {
    sites: sites.length, jars: jarReferences.size, deep, concurrency: CONCURRENCY,
  });

  const jarResults = new Map<string, ProbeOutcome>();
  const jars = [...jarReferences.values()];
  const jarTimeoutMs = Math.max(timeoutMs, DEPENDENCY_TIMEOUT_FLOOR_MS);
  await runPool(jars, deadline, async (reference) => {
    jarResults.set(reference.url, await probeJar(reference, jarTimeoutMs, deep));
  });

  const jarOk = [...jarResults.values()].filter(result => result.result === 'ok').length;
  logger.infoFields('speedtest', 'jar-done', {
    ok: jarOk, failed: jarResults.size - jarOk, skipped: jars.length - jarResults.size,
  });

  await runPool(probeSites, deadline, async (site) => {
    const outcome = await probeSite(site, probeSpider, jarResults, timeoutMs, deep);
    if (outcome) probeMap.set(site.key, { key: site.key, ...outcome });
  });

  const values = [...probeMap.values()];
  const ok = values.filter(v => v.result === 'ok').length;
  const empty = values.filter(v => v.result === 'empty').length;
  const timedOut = values.filter(v => v.result === 'timeout').length;
  const skipped = probeSites.length - probeMap.size;
  logger.infoFields('speedtest', 'batch-done', {
    ok, empty, timeout: timedOut, error: values.length - ok - empty - timedOut,
    total: probeMap.size, skipped,
  });
  if (skipped > 0) logger.warnFields('speedtest', 'budget-exhausted', { completed: probeMap.size, skipped });

  return probeMap;
}

export function appendSpeedToName(sites: TVBoxSite[], speedMap: Map<string, SiteProbeResult>): TVBoxSite[] {
  return sites.map((site) => {
    const probe = speedMap.get(site.key);
    if (!probe || probe.speedMs == null) return site;
    const seconds = (probe.speedMs / 1000).toFixed(1);
    return { ...site, name: `${site.name || site.key} [${seconds}s]` };
  });
}

export function filterUnreachableSites(
  sites: TVBoxSite[],
  speedMap: Map<string, SiteProbeResult>,
): { sites: TVBoxSite[]; filtered: number } {
  const totalTestable = speedMap.size;
  if (totalTestable === 0) return { sites, filtered: 0 };

  const reachable: TVBoxSite[] = [];
  const unreachable: TVBoxSite[] = [];

  for (const site of sites) {
    const probe = speedMap.get(site.key);
    if (!probe) {
      reachable.push(site);
    } else if (probe.result === 'ok') {
      reachable.push(site);
    } else {
      unreachable.push(site);
    }
  }

  const probes = [...speedMap.values()];
  const reachableTestable = reachable.filter(s => speedMap.has(s.key)).length;
  const networkOutage = reachableTestable === 0 && probes.every((probe) =>
    probe.result === 'timeout' || (probe.result === 'error' && probe.reason === 'network'),
  );
  if (networkOutage) {
    logger.warnFields('speedtest', 'safety-valve', { total: totalTestable, reason: 'network-or-timeout', kept: sites.length });
    return { sites, filtered: 0 };
  }

  const reasons: Record<string, number> = {};
  for (const site of unreachable) {
    const probe = speedMap.get(site.key)!;
    const reason = probe.reason || probe.result;
    reasons[reason] = (reasons[reason] || 0) + 1;
  }
  logger.infoFields('speedtest', 'filter-done', {
    filtered: unreachable.length, kept: reachable.length, reasons,
  });
  return { sites: reachable, filtered: unreachable.length };
}

