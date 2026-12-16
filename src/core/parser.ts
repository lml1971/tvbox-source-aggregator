// 解析和规范化 TVBox JSON 配置

import type { TVBoxConfig, TVBoxSite, TVBoxLive, SourcedConfig, TVBoxExt } from './types';

const BUILTIN_PARSE_URLS: Record<string, string> = {
  parallel: 'Parallel',
  sequence: 'Sequence',
  web: 'Web',
  sniffer: 'Sniffer',
  super: 'Super',
  demo: 'Demo',
};

const BUILTIN_PARSE_TYPES: Record<string, number> = {
  parallel: 2,
  sequence: 2,
  web: 3,
  demo: 3,
  super: 4,
};

/**
 * 从 SourcedConfig 中提取规范化的数据
 * 确保所有字段有合理的默认值
 */
export function normalizeConfig(sourced: SourcedConfig): SourcedConfig {
  const config = sourced.config;

  return {
    ...sourced,
    config: {
      ...config,
      spider: normalizeSpider(config.spider, sourced.sourceUrl),
      wallpaper: normalizeOptionalUrl(config.wallpaper, sourced.sourceUrl),
      logo: normalizeOptionalUrl(config.logo, sourced.sourceUrl),
      danmaku: normalizeOptionalUrl(config.danmaku, sourced.sourceUrl),
      pic: normalizeOptionalUrl(config.pic, sourced.sourceUrl),
      sites: normalizeSites(Array.isArray(config.sites) ? config.sites : [], config.spider, sourced.sourceUrl),
      parses: normalizeParses(config.parses, sourced.sourceUrl),
      lives: normalizeLives(Array.isArray(config.lives) ? config.lives : [], sourced.sourceUrl),
      ijk: Array.isArray(config.ijk) ? config.ijk.filter(group => group && typeof group === 'object') : [],
      headers: Array.isArray(config.headers) ? config.headers.filter(rule => rule && typeof rule === 'object') : [],
      proxy: Array.isArray(config.proxy) ? config.proxy.filter((host): host is string => typeof host === 'string' && !!host.trim()) : [],
      m3u8ads: Array.isArray(config.m3u8ads) ? config.m3u8ads.filter(rule => rule && typeof rule === 'object') : [],
      hosts: Array.isArray(config.hosts) ? config.hosts.filter((v): v is string => typeof v === 'string') : [],
      rules: Array.isArray(config.rules) ? config.rules.filter(rule => rule && typeof rule === 'object') : [],
      doh: Array.isArray(config.doh) ? config.doh.filter(doh => doh && typeof doh === 'object') : [],
      ads: Array.isArray(config.ads) ? config.ads.filter((v): v is string => typeof v === 'string') : [],
      flags: Array.isArray(config.flags) ? config.flags.filter((v): v is string => typeof v === 'string') : [],
    },
  };
}

/**
 * 规范化 spider URL：相对路径转绝对路径
 */
function normalizeSpider(spider: string | undefined, sourceUrl: string): string | undefined {
  if (typeof spider !== 'string' || !spider) return undefined;
  return resolveUrl(spider, sourceUrl);
}

function normalizeOptionalUrl(value: string | undefined, sourceUrl: string): string | undefined {
  return typeof value === 'string' && value ? resolveUrl(value, sourceUrl) : undefined;
}

function finiteNumber(value: unknown, fallback?: number): number | undefined {
  if (value === '' || value === null || value === undefined) return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

/**
 * 规范化站点列表
 * - 确保必填字段存在
 * - 相对 URL 转绝对
 * - type:3 站点关联 spider JAR
 */
function normalizeSites(
  sites: TVBoxSite[],
  globalSpider: string | undefined,
  sourceUrl: string,
): TVBoxSite[] {
  return sites
    .filter((site) => site && typeof site === 'object' && typeof site.key === 'string' && typeof site.api === 'string' && site.key && site.api)
    .map((site) => {
      const siteType = finiteNumber(site.type, 0) ?? 0;
      const normalized: TVBoxSite = {
        ...site,
        type: siteType,
        name: site.name || site.key,
        searchable: finiteNumber(site.searchable, 1),
        quickSearch: finiteNumber(site.quickSearch, 1),
        filterable: finiteNumber(site.filterable, 1),
        changeable: finiteNumber(site.changeable),
        indexs: finiteNumber(site.indexs),
        playerType: finiteNumber(site.playerType),
        timeout: finiteNumber(site.timeout),
        hide: finiteNumber(site.hide),
      };

      // CMS 与远程站点统一补全相对 API，类名引用保持不变。
      if (siteType === 0 || siteType === 1 || ((siteType === 3 || siteType === 4) && isResolvableUrl(site.api))) {
        normalized.api = resolveUrl(site.api, sourceUrl);
      }

      // jar 字段：相对路径转绝对
      if (typeof site.jar === 'string' && site.jar) {
        normalized.jar = resolveUrl(site.jar, sourceUrl);
      }

      // playUrl/playurl 两种写法统一为绝对地址，同时保留原字段兼容客户端。
      const playUrl = typeof site.playUrl === 'string' && site.playUrl
        ? site.playUrl
        : typeof site.playurl === 'string' ? site.playurl : '';
      if (playUrl) {
        normalized.playUrl = resolveUrl(playUrl, sourceUrl);
        if (site.playurl !== undefined) normalized.playurl = normalized.playUrl;
      }

      // ext 字段：字符串或对象内部的 URL 都做转换
      if (site.ext) {
        normalized.ext = resolveExt(site.ext, sourceUrl);
      }

      return normalized;
    });
}

/**
 * 处理 ext 字段的 URL 补全
 * ext 可能是字符串（直接 resolve）或对象（递归 resolve 内部值）
 */
const EXT_RESOURCE_KEYS = new Set([
  'url', 'api', 'json', 'jar', 'spider', 'logo', 'pic', 'epg',
  'playurl', 'commonconfig', 'filter', 'token', 'share', 'douban',
]);

function resolveExt<T extends TVBoxExt>(ext: T, sourceUrl: string): T {
  if (typeof ext === 'string') {
    return (isResolvableUrl(ext) ? resolveUrl(ext, sourceUrl) : ext) as T;
  }
  return resolveExtValue(ext, sourceUrl) as T;
}

function resolveExtValue(value: unknown, sourceUrl: string, key?: string): unknown {
  if (typeof value === 'string') {
    const explicitRelative = value.startsWith('./') || value.startsWith('../');
    const resourceKey = !!key && EXT_RESOURCE_KEYS.has(key.toLowerCase());
    return isResolvableUrl(value) && (explicitRelative || resourceKey)
      ? resolveUrl(value, sourceUrl)
      : value;
  }
  if (Array.isArray(value)) {
    return value.map(item => resolveExtValue(item, sourceUrl, key));
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([childKey, item]) => [childKey, resolveExtValue(item, sourceUrl, childKey)]),
    );
  }
  return value;
}

/**
 * 解析相对 URL 为绝对 URL
 * 支持 ./path 和 //host/path 格式
 */
function resolveUrl(url: string, baseUrl: string): string {
  if (!url) return url;

  // 包含占位符的 URL 不做解析（避免 new URL() 对 {{ }} 做 percent-encoding）
  if (url.includes('{{') && url.includes('}}')) return url;

  // 已经是绝对 URL
  if (/^https?:\/\//i.test(url)) return url;

  // 协议相对 URL
  if (url.startsWith('//')) {
    try {
      const base = new URL(baseUrl);
      return `${base.protocol}${url}`;
    } catch {
      return `https:${url}`;
    }
  }

  // 相对路径
  if (url.startsWith('./') || url.startsWith('../')) {
    try {
      return new URL(url, baseUrl).href;
    } catch {
      return url;
    }
  }

  // 以 csp_ 开头的是 JAR class 引用，不是 URL
  if (url.startsWith('csp_') || url.startsWith('py_') || url.startsWith('js_') || url.startsWith('drpy_')) {
    return url;
  }

  // 其他情况尝试解析
  try {
    return new URL(url, baseUrl).href;
  } catch {
    return url;
  }
}

function canonicalBuiltinParseUrl(url: string, type: number): string | undefined {
  const lower = url.toLowerCase();
  const direct = BUILTIN_PARSE_URLS[lower];
  if (direct) return direct;

  const match = lower.match(/\/(parallel|sequence|web|demo|super)$/i);
  if (!match) return undefined;
  const command = match[1];
  return BUILTIN_PARSE_TYPES[command] === type ? BUILTIN_PARSE_URLS[command] : undefined;
}

function normalizeParseUrl(url: string, sourceUrl: string): string {
  if (!url) return url;
  if (isResolvableUrl(url) || url.includes('/') || url.includes('.') || url.includes('?')) {
    return resolveUrl(url, sourceUrl);
  }
  // 未识别的裸指令保留原文，避免把客户端扩展命令误改成远程 URL。
  return url;
}

/**
 * 规范化解析列表：相对路径转绝对路径
 */
function normalizeParses(parses: TVBoxConfig['parses'], sourceUrl: string): NonNullable<TVBoxConfig['parses']> {
  if (!Array.isArray(parses)) return [];
  return parses
    .filter((parse) => parse && typeof parse === 'object')
    .map((parse) => {
      const normalized = { ...parse };
      const url = typeof parse.url === 'string' ? parse.url.trim() : '';
      const rawType = Number(parse.type ?? 0);
      const parseType = Number.isFinite(rawType) ? rawType : 0;

      normalized.url = canonicalBuiltinParseUrl(url, parseType) || normalizeParseUrl(url, sourceUrl);
      normalized.type = parseType;
      normalized.name = (typeof parse.name === 'string' ? parse.name.trim() : '') || normalized.url || '解析';

      if (parse.ext) {
        normalized.ext = resolveExt(parse.ext, sourceUrl);
      }

      return normalized;
    });
}

/**
 * 规范化直播列表：相对路径转绝对路径
 */
function normalizeLives(lives: TVBoxLive[], sourceUrl: string): TVBoxLive[] {
  return lives.filter((live) => live && typeof live === 'object').map((live) => {
    const normalized = { ...live };
    const liveType = finiteNumber(live.type);
    if (liveType !== undefined) normalized.type = liveType;

    if (typeof live.url === 'string' && live.url && isResolvableUrl(live.url)) {
      normalized.url = resolveUrl(live.url, sourceUrl);
    }

    if (typeof live.api === 'string' && live.api) {
      normalized.api = resolveUrl(live.api, sourceUrl);
    }

    if (typeof live.jar === 'string' && live.jar) {
      normalized.jar = resolveUrl(live.jar, sourceUrl);
    }

    if (typeof live.epg === 'string' && live.epg) {
      normalized.epg = resolveUrl(live.epg, sourceUrl);
    }

    if (typeof live.logo === 'string' && live.logo) {
      normalized.logo = resolveUrl(live.logo, sourceUrl);
    }

    if (live.ext) {
      normalized.ext = resolveExt(live.ext, sourceUrl);
    }

    return normalized;
  });
}

/**
 * 判断 URL 是否需要 resolve（是 URL 或相对路径，不是类名引用）
 */
function isResolvableUrl(url: string): boolean {
  if (!url) return false;
  if (/^https?:\/\//i.test(url)) return true;
  if (url.startsWith('./') || url.startsWith('../') || url.startsWith('/')) return true;
  if (url.startsWith('//')) return true;
  // csp_/py_/js_ 是 JAR 类名引用，不是 URL
  if (url.startsWith('csp_') || url.startsWith('py_') || url.startsWith('js_')) return false;
  return false;
}

/**
 * 提取配置中的 spider JAR URL（去掉 md5 后缀等）
 */
export function extractSpiderJarUrl(spider: string | undefined): string | null {
  if (!spider) return null;

  // 格式: "url;md5;checksum" → 取 url
  const parts = spider.split(';md5;');
  let url = parts[0].trim();

  // 格式: "img+url" → 取 url
  if (url.startsWith('img+')) {
    url = url.substring(4);
  }

  if (!url.startsWith('http://') && !url.startsWith('https://')) {
    return null;
  }

  return url;
}
