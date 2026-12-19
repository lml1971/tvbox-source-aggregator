import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const compiled = await build({
  entryPoints: [fileURLToPath(new URL('../src/core/content-preferences.ts', import.meta.url))],
  bundle: true,
  platform: 'neutral',
  format: 'esm',
  target: 'es2022',
  write: false,
});
const moduleUrl = `data:text/javascript;base64,${Buffer.from(compiled.outputFiles[0].text).toString('base64')}`;
const { applyContentPreferences, normalizeContentPreferences } = await import(moduleUrl);

function fixture() {
  return {
    warningText: '来源滚动广告',
    marqueeText: '另一个跑马灯',
    notice: '关注公众号',
    banner: 'https://ad.test/banner.jpg',
    popup: { text: '推广弹窗' },
    ads: ['ad.server.test'],
    adblock: { enabled: true },
    m3u8ads: [{ name: '过滤切片', hosts: ['ad.server.test'] }],
    sites: [{ key: 'demo', name: '正常站点', api: 'csp_Demo' }],
  };
}

test('未启用时保留来源跑马灯和宣传字段', () => {
  const input = fixture();
  const result = applyContentPreferences(input, normalizeContentPreferences({}));
  assert.deepEqual(result.config, input);
  assert.equal(result.removedMarqueeFields.length, 0);
  assert.equal(result.removedAdFields.length, 0);
});

test('移除跑马灯和宣传字段，同时保留所有广告过滤规则', () => {
  const input = fixture();
  const result = applyContentPreferences(input, {
    removeMarquee: true,
    removeAds: true,
    customMarquee: '',
  });
  assert.equal('warningText' in result.config, false);
  assert.equal('marqueeText' in result.config, false);
  assert.equal('notice' in result.config, false);
  assert.equal('banner' in result.config, false);
  assert.equal('popup' in result.config, false);
  assert.deepEqual(result.config.ads, ['ad.server.test']);
  assert.deepEqual(result.config.adblock, { enabled: true });
  assert.equal(result.config.m3u8ads.length, 1);
  assert.equal(result.config.sites.length, 1);
  assert.deepEqual(result.removedMarqueeFields.sort(), ['marqueeText', 'warningText']);
  assert.deepEqual(result.removedAdFields.sort(), ['banner', 'notice', 'popup']);
  assert.equal(input.warningText, '来源滚动广告', '不修改原对象');
});

test('自定义跑马灯覆盖来源内容，即使同时开启移除也保留', () => {
  const result = applyContentPreferences(fixture(), {
    removeMarquee: true,
    removeAds: false,
    customMarquee: '  我的自定义公告  ',
  });
  assert.equal(result.config.warningText, '我的自定义公告');
  assert.equal('marqueeText' in result.config, false);
  assert.equal(result.config.notice, '关注公众号');
  assert.equal(result.customMarqueeApplied, true);
});

test('自定义内容为空且未开启移除时，不覆盖来源 warningText', () => {
  const result = applyContentPreferences(fixture(), {
    removeMarquee: false,
    removeAds: true,
    customMarquee: '',
  });
  assert.equal(result.config.warningText, '来源滚动广告');
  assert.equal('notice' in result.config, false);
});
