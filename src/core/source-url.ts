// 源地址输入规范化
// 兼容中文域名、全角符号、不可见字符以及省略协议的写法

const INVISIBLE_CHARS = /[\u00AD\u200B-\u200F\u202A-\u202E\u2060-\u2064\uFEFF]/g;

const FULL_WIDTH_MAP: Record<string, string> = {
  '：': ':', '／': '/', '？': '?', '＝': '=', '＆': '&',
  '＃': '#', '％': '%', '＠': '@', '．': '.', '～': '~',
  '　': ' ',
};

const HOST_WITH_TLD = /^(?:[\p{L}\p{N}](?:[\p{L}\p{N}-]*[\p{L}\p{N}])?\.)+[\p{L}]{2,}$/u;
const IPV4 = /^\d{1,3}(?:\.\d{1,3}){3}$/;

/**
 * 仅清洗不可见字符与全角分隔符，不补协议，供 URL 规范化/去重复用。
 */
export function cleanUrlText(raw: string): string {
  return (raw || '')
    .replace(INVISIBLE_CHARS, '')
    .replace(/[：／？＝＆＃％＠．～　]/g, ch => FULL_WIDTH_MAP[ch] || ch)
    .trim();
}

/**
 * 清洗用户输入的源地址：
 * - 去掉零宽/方向控制等不可见字符
 * - 全角 URL 分隔符转半角
 * - 补全省略的 http:// 或 http:
 * - 保留中文域名原文，交由 URL 解析器做 IDN(punycode) 转换
 */
export function normalizeSourceInput(raw: string): string {
  let url = cleanUrlText(raw);
  if (!url) return '';

  // 多行内容不是单个地址，避免 new URL() 静默拼接成错误地址
  if (/[\r\n]/.test(url)) return '';

  if (url.startsWith('//')) {
    url = `http:${url}`;
  } else if (!/^[a-z][a-z\d+.-]*:/i.test(url)) {
    url = `http://${url}`;
  }

  return url;
}

/**
 * 校验源地址是否可请求：仅允许 http/https，主机名需是域名、IP 或 localhost。
 */
export function isValidSourceUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (!host) return false;
    return host === 'localhost' || IPV4.test(host) || HOST_WITH_TLD.test(host) || host.includes(':');
  } catch {
    return false;
  }
}

/**
 * 输入清洗 + 校验，失败返回 null。
 */
export function parseSourceInput(raw: string): string | null {
  const url = normalizeSourceInput(raw);
  return url && isValidSourceUrl(url) ? url : null;
}

export interface SourceListEntry {
  name: string;
  url: string;
  configKey?: string;
}

export interface SourceListParseResult {
  entries: SourceListEntry[];
  invalid: string[];
}

const LIST_SEPARATOR = /\s*[,，|]\s*|\s{2,}|\t/;

/**
 * 解析批量源列表，支持逐行粘贴：
 * - `https://example.com/config.json`
 * - `名称,https://example.com/config.json`
 * - `名称|https://...`、`名称  https://...`
 * - 自动跳过空行、# 注释和行首序号
 */
export function parseSourceListText(raw: string): SourceListParseResult {
  const entries: SourceListEntry[] = [];
  const invalid: string[] = [];
  const seen = new Set<string>();

  for (const originalLine of (raw || '').split(/\r?\n/)) {
    let line = originalLine.trim();
    if (!line || line.startsWith('#') || line.startsWith('//')) continue;

    // 去掉行首序号：1. / 1、 / - / *
    line = line.replace(/^(?:\d+[.、)]|[-*])\s*/, '').trim();
    if (!line) continue;

    const parts = line.split(LIST_SEPARATOR).filter(Boolean);
    let url: string | null = null;
    let name = '';
    for (const part of parts) {
      const candidate = parseSourceInput(part);
      if (candidate) {
        url = candidate;
        break;
      }
    }
    if (!url) {
      // 整行可能是被空格拆开的 URL，回退按整行解析
      url = parseSourceInput(line);
      if (!url) {
        invalid.push(line);
        continue;
      }
    } else if (parts.length > 1) {
      const urlIndex = parts.findIndex(part => parseSourceInput(part) === url);
      name = urlIndex > 0 ? parts[0] : '';
    }

    const id = url.replace(/\/+$/, '').toLowerCase();
    if (seen.has(id)) continue;
    seen.add(id);

    const entry: SourceListEntry = { name: name.trim(), url };
    const pk = url.match(/;pk;(.+)$/);
    if (pk) {
      entry.configKey = pk[1];
      entry.url = url.replace(/;pk;.+$/, '');
    }
    entries.push(entry);
  }

  return { entries, invalid };
}
