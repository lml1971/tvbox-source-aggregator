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
