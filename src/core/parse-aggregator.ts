import { BROWSER_UA, TVBOX_UA } from './config';
import { deduplicateParses, isRemoteParse, parseProbeKey } from './dedup';
import { logger } from './logger';
import type { ParseProbeResult, TVBoxParse } from './types';

const CONCURRENCY = 12;
const BATCH_BUDGET_MS = 60_000;

interface ProbeResponse {
  status: ParseProbeResult['status'];
  speedMs: number | null;
  quality?: ParseProbeResult['quality'];
}

export async function optimizeParses(
  parses: TVBoxParse[],
  timeoutMs: number,
  probeEnabled = true,
): Promise<TVBoxParse[]> {
  if (!probeEnabled) {
    logger.info('parse-probe', 'Speed test disabled, aggregating without remote probes');
    return deduplicateParses(parses, new Map());
  }

  const probeMap = await batchParseProbe(parses, timeoutMs);
  return deduplicateParses(parses, probeMap);
}

export async function batchParseProbe(
  parses: TVBoxParse[],
  timeoutMs: number,
): Promise<Map<string, ParseProbeResult>> {
  const tasks = new Map<string, TVBoxParse>();
  for (const parse of parses) {
    if (isRemoteParse(parse) && !tasks.has(parseProbeKey(parse))) {
      tasks.set(parseProbeKey(parse), parse);
    }
  }

  const probeMap = new Map<string, ParseProbeResult>();
  if (tasks.size === 0) return probeMap;

  const queue = [...tasks.values()];
  const deadline = Date.now() + BATCH_BUDGET_MS;
  let cursor = 0;
  logger.infoFields('parse-probe', 'batch-start', { parses: queue.length, concurrency: CONCURRENCY });

  async function worker(): Promise<void> {
    while (cursor < queue.length && Date.now() < deadline) {
      const parse = queue[cursor++];
      const key = parseProbeKey(parse);
      const allowHtml = (parse.type ?? 0) === 0 || parse.type === 4;
      let result = await probeParse(parse.url, timeoutMs, TVBOX_UA, allowHtml);
      if (result.status === 'invalid') {
        result = await probeParse(parse.url, timeoutMs, BROWSER_UA, allowHtml);
      }
      probeMap.set(key, { key, ...result });
    }
  }

  await Promise.all(Array.from(
    { length: Math.min(CONCURRENCY, queue.length) },
    () => worker(),
  ));

  const values = [...probeMap.values()];
  const ok = values.filter(v => v.status === 'ok').length;
  const invalid = values.filter(v => v.status === 'invalid').length;
  const timeout = values.filter(v => v.status === 'timeout').length;
  const skipped = queue.length - cursor;
  logger.infoFields('parse-probe', 'batch-done', {
    ok, invalid, timeout, error: values.length - ok - invalid - timeout, skipped,
  });
  return probeMap;
}

async function probeParse(
  url: string,
  timeoutMs: number,
  userAgent: string,
  allowHtml: boolean,
): Promise<ProbeResponse> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const start = Date.now();

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'Accept': 'application/json, text/plain, */*',
        'User-Agent': userAgent,
      },
    });
    const body = (await response.text()).replace(/^\uFEFF/, '').trim();
    const speedMs = Date.now() - start;

    if (!response.ok) {
      const quality = response.status === 400 || response.status === 422
        ? classifyParseResponse(body, false)
        : undefined;
      return quality
        ? { status: 'ok', speedMs, quality }
        : { status: 'error', speedMs: null };
    }
    const quality = classifyParseResponse(body, allowHtml);
    return quality
      ? { status: 'ok', speedMs, quality }
      : { status: 'invalid', speedMs };
  } catch (error: unknown) {
    const timeout = error instanceof Error && error.name === 'AbortError';
    return { status: timeout ? 'timeout' : 'error', speedMs: null };
  } finally {
    clearTimeout(timer);
  }
}

function classifyParseResponse(body: string, allowHtml: boolean): ParseProbeResult['quality'] | undefined {
  if (!body || body.length < 2) return undefined;
  if (/^<(?:!doctype|html|head|body|meta|title|script|div|!--)/i.test(body)) {
    return allowHtml ? 'responsive' : undefined;
  }
  if (/^(?:https?:)?\/\/\S+$/i.test(body)) return 'playable';

  let data: unknown;
  try {
    const jsonp = body.match(/^[\w$]+\(([\s\S]+)\);?$/);
    data = JSON.parse(jsonp ? jsonp[1] : body);
  } catch {
    return undefined;
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return undefined;

  if (containsPlayableUrl(data, 0)) return 'playable';
  const record = data as Record<string, unknown>;
  const message = [record.msg, record.message, record.error, record.desc]
    .filter((value): value is string => typeof value === 'string')
    .join(' ');
  const hasParserEnvelope = ['code', 'msg', 'message', 'error', 'url', 'data']
    .some(key => key in record);
  const mentionsInput = /url|链接|地址|参数|param|required|missing|empty|不能为空|必填|解析/i.test(message);

  // 无目标地址时返回“url 必填”等结构化错误，作为已响应但未验证出片的备用线路。
  return hasParserEnvelope && mentionsInput ? 'responsive' : undefined;
}

function containsPlayableUrl(value: unknown, depth: number): boolean {
  if (depth > 3 || !value || typeof value !== 'object') return false;
  for (const [key, item] of Object.entries(value)) {
    if (['url', 'playurl', 'play_url', 'play', 'data'].includes(key.toLowerCase()) && typeof item === 'string') {
      if (/^(?:https?:)?\/\/\S+/i.test(item.trim())) return true;
    }
    if (item && typeof item === 'object' && containsPlayableUrl(item, depth + 1)) return true;
  }
  return false;
}
