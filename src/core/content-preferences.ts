// 聚合内容净化：来源跑马灯、宣传展示字段与自定义公告

import type { Storage } from '../storage/interface';
import type { ContentPreferences, TVBoxConfig } from './types';
import { KV_CONTENT_PREFERENCES } from './config';

const MARQUEE_FIELDS = new Set(['warningtext', 'marquee', 'marqueetext', 'scrolltext', 'rollingtext', 'rollingnotice']);
const PROMOTION_FIELDS = new Set([
  'notice', 'announcement', 'announcements', 'advertisement', 'advertisements', 'advertising',
  'ad', 'adtext', 'adurl', 'banner', 'banners', 'popup', 'popups', 'splash',
  'promo', 'promotion', 'promotions',
]);

export const DEFAULT_CONTENT_PREFERENCES: ContentPreferences = {
  removeMarquee: false,
  removeAds: false,
  customMarquee: '',
};

export function normalizeContentPreferences(value: unknown): ContentPreferences {
  const input = value && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
  return {
    removeMarquee: typeof input.removeMarquee === 'boolean' ? input.removeMarquee : false,
    removeAds: typeof input.removeAds === 'boolean' ? input.removeAds : false,
    customMarquee: typeof input.customMarquee === 'string' ? input.customMarquee.trim() : '',
  };
}

export async function loadContentPreferences(storage: Storage): Promise<ContentPreferences> {
  const raw = await storage.get(KV_CONTENT_PREFERENCES);
  if (!raw) return { ...DEFAULT_CONTENT_PREFERENCES };
  try { return normalizeContentPreferences(JSON.parse(raw)); } catch { return { ...DEFAULT_CONTENT_PREFERENCES }; }
}

export interface ContentPreferenceResult {
  config: TVBoxConfig;
  removedMarqueeFields: string[];
  removedAdFields: string[];
  customMarqueeApplied: boolean;
}

/** 只删除展示/宣传字段，保留 ads、adblock、m3u8ads 等广告过滤规则。 */
export function applyContentPreferences(
  config: TVBoxConfig,
  preferences: ContentPreferences,
): ContentPreferenceResult {
  const prefs = normalizeContentPreferences(preferences);
  const next = { ...config } as TVBoxConfig & Record<string, unknown>;
  const removedMarqueeFields: string[] = [];
  const removedAdFields: string[] = [];

  for (const key of Object.keys(next)) {
    const normalized = key.toLowerCase();
    if ((prefs.removeMarquee || prefs.customMarquee) && MARQUEE_FIELDS.has(normalized)) {
      delete next[key];
      removedMarqueeFields.push(key);
    } else if (prefs.removeAds && PROMOTION_FIELDS.has(normalized)) {
      delete next[key];
      removedAdFields.push(key);
    }
  }

  if (prefs.customMarquee) next.warningText = prefs.customMarquee;
  return {
    config: next,
    removedMarqueeFields,
    removedAdFields,
    customMarqueeApplied: !!prefs.customMarquee,
  };
}
