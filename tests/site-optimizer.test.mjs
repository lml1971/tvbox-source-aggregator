import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

async function importTypeScript(relativePath) {
  const compiled = await build({
    entryPoints: [fileURLToPath(new URL(relativePath, import.meta.url))],
    bundle: true,
    platform: 'neutral',
    format: 'esm',
    target: 'es2022',
    write: false,
  });
  const moduleUrl = `data:text/javascript;base64,${Buffer.from(compiled.outputFiles[0].text).toString('base64')}`;
  return import(moduleUrl);
}

const {
  optimizeSites,
  orderSites,
  saveSiteOrder,
  applySiteOptimization,
  saveSiteOptimizationSnapshot,
} = await importTypeScript('../src/core/site-optimizer.ts');
const { adminHtml } = await importTypeScript('../src/core/admin.ts');
const { configEditorHtml } = await importTypeScript('../src/core/config-editor.ts');
const { dashboardHtml } = await importTypeScript('../src/core/dashboard.ts');
const { builderHtml } = await importTypeScript('../src/core/builder-ui.ts');

function site(key, name, extra = {}) {
  return { key, name, type: 1, api: `https://${key}.test/api`, ...extra };
}

function snapshot(sites, speeds = {}) {
  return { updatedAt: new Date().toISOString(), sites, speeds };
}

function dedup(preferredKeys = []) {
  return { similarDedup: true, similarDedupThreshold: 0.85, preferredKeys };
}

test('相似站点组默认推荐最快站点，并支持手动指定保留项', () => {
  const sites = [site('video_a', '影视 01'), site('video_b', '影视 02'), site('music', '音乐')];
  const automatic = optimizeSites(snapshot(sites, { video_a: 300, video_b: 100 }), dedup(), 'keep', []);
  assert.equal(automatic.similarGroups.length, 1);
  assert.equal(automatic.similarGroups[0].recommendedKey, 'video_b');
  assert.deepEqual(automatic.sites.map(item => item.key), ['video_b', 'music']);
  assert.equal(automatic.removedSimilar, 1);

  const preferred = optimizeSites(snapshot(sites, { video_a: 300, video_b: 100 }), dedup(['video_a']), 'keep', []);
  assert.equal(preferred.similarGroups[0].selectedKey, 'video_a');
  assert.deepEqual(preferred.sites.map(item => item.key), ['video_a', 'music']);
});

test('网盘归类添加分类前缀并集中排序，过滤模式不修改普通站点', () => {
  const sites = [
    site('regular', '普通影视'),
    site('ali', '阿里云盘资源'),
    site('quark', '夸克资源'),
  ];
  const config = { similarDedup: false, similarDedupThreshold: 0.85, preferredKeys: [] };
  const grouped = optimizeSites(snapshot(sites), config, 'group', []);
  assert.deepEqual(grouped.sites.map(item => item.key), ['regular', 'quark', 'ali']);
  assert.equal(grouped.sites[1].name, '【夸克】夸克资源');
  assert.equal(grouped.sites[2].name, '【阿里】阿里云盘资源');
  assert.deepEqual(grouped.cloudGroups.map(group => [group.kind, group.sites.length]), [['夸克', 1], ['阿里', 1]]);

  const excluded = optimizeSites(snapshot(sites), config, 'exclude', []);
  assert.deepEqual(excluded.sites.map(item => item.key), ['regular']);
  assert.equal(excluded.removedCloud, 2);
});

test('手动站点选择在相似提纯和网盘归类之后应用，候选列表仍可用于恢复', () => {
  const sites = [site('regular', '普通影视'), site('quark', '夸克资源')];
  const config = { similarDedup: false, similarDedupThreshold: 0.85, preferredKeys: [] };
  const result = optimizeSites(snapshot(sites), config, 'group', ['quark']);
  assert.deepEqual(result.candidates.map(item => item.key), ['regular', 'quark']);
  assert.deepEqual(result.sites.map(item => item.key), ['regular']);
});

test('管理台操作使用持久快照立即重算输出，并保留用户选择', async () => {
  const values = new Map();
  const storage = {
    async get(key) { return values.has(key) ? values.get(key) : null; },
    async put(key, value) { values.set(key, value); },
    async delete(key) { values.delete(key); },
    async list(prefix = '') { return [...values.keys()].filter(key => key.startsWith(prefix)); },
  };
  const sites = [
    site('video_a', '影视 01'),
    site('video_b', '影视 02'),
    site('regular', '普通影视'),
    site('quark', '夸克资源'),
  ];
  await saveSiteOptimizationSnapshot(storage, sites, new Map([['video_a', 300], ['video_b', 100]]));
  await storage.put('merged_config', JSON.stringify({ sites }));
  await storage.put('dedup_config', JSON.stringify(dedup(['video_a'])));
  await storage.put('cloud_drive_mode', 'group');
  await storage.put('site_selection', JSON.stringify(['regular']));

  const applied = await applySiteOptimization(storage);
  assert.equal(applied.applied, true);
  assert.equal(applied.before, 4);
  assert.equal(applied.after, 2);
  const merged = JSON.parse(await storage.get('merged_config'));
  assert.deepEqual(merged.sites.map(item => item.key), ['video_a', 'quark']);
  assert.equal(merged.sites[1].name, '【夸克】夸克资源');
  assert.ok(await storage.get('site_optimize_snapshot'));
});

test('手动排序稳定保留新站点，并在每次聚合和立即应用时沿用', async () => {
  const sites = [site('video_a', '影视'), site('live_channel', '电视'), site('quark', '夸克资源')];
  const currentSnapshot = snapshot(sites);
  const config = { similarDedup: false, similarDedupThreshold: 0.85, preferredKeys: [] };
  const ordered = optimizeSites(currentSnapshot, config, 'keep', [], ['quark', 'video_a']);
  assert.deepEqual(ordered.sites.map(item => item.key), ['quark', 'video_a', 'live_channel']);
  assert.deepEqual(orderSites(sites, ['missing', 'quark']).map(item => item.key), ['quark', 'video_a', 'live_channel']);

  const values = new Map();
  const storage = {
    async get(key) { return values.has(key) ? values.get(key) : null; },
    async put(key, value) { values.set(key, value); },
    async delete(key) { values.delete(key); },
    async list(prefix = '') { return [...values.keys()].filter(key => key.startsWith(prefix)); },
  };
  await saveSiteOptimizationSnapshot(storage, sites, new Map());
  await storage.put('merged_config', JSON.stringify({ sites }));
  await storage.put('cloud_drive_mode', 'keep');
  await saveSiteOrder(storage, ['quark', 'video_a']);
  const applied = await applySiteOptimization(storage);
  assert.equal(applied.after, 3);
  const merged = JSON.parse(await storage.get('merged_config'));
  assert.deepEqual(merged.sites.map(item => item.key), ['quark', 'video_a', 'live_channel']);
});

test('中英文翻译键、界面引用和内联脚本保持一致', () => {
  const match = adminHtml.match(/const translations = ([\s\S]*?);\n\nfunction t\(/);
  assert.ok(match);
  const translations = vm.runInNewContext('(' + match[1] + ')');
  assert.deepEqual(Object.keys(translations.en).sort(), Object.keys(translations.zh).sort());
  const usedKeys = [...adminHtml.matchAll(/data-i18n(?:-placeholder|-text)?="([^"]+)"/g)].map(item => item[1]);
  const dynamicKeys = [...adminHtml.matchAll(/\bt\('([^']+)'\)/g)].map(item => item[1]);
  for (const key of [...usedKeys, ...dynamicKeys]) {
    assert.equal(typeof translations.zh[key], 'string', '缺少中文翻译: ' + key);
  }
  assert.equal(translations.zh.pageTitle, 'TVBox 聚合源管理台');
  assert.equal(translations.zh.siteType, '类型');
  assert.ok(adminHtml.includes("localStorage.getItem('theme')||'light'"));
  assert.ok(adminHtml.includes('Microsoft YaHei'));
});

test('配置编辑器、状态页和构建器中文翻译完整且脚本可解析', () => {
  for (const html of [configEditorHtml, dashboardHtml]) {
    const match = html.match(/const _?translations = ([\s\S]*?);\n\nfunction _?t\(/);
    assert.ok(match);
    const translations = vm.runInNewContext('(' + match[1] + ')');
    assert.deepEqual(Object.keys(translations.en).sort(), Object.keys(translations.zh).sort());
    const usedKeys = [...html.matchAll(/data-i18n(?:-placeholder|-text)?="([^"]+)"/g)].map(item => item[1]);
    const dynamicKeys = [...html.matchAll(/\b(?:t|_t)\('([^']+)'\)/g)].map(item => item[1]);
    for (const key of [...usedKeys, ...dynamicKeys]) {
      assert.equal(typeof translations.zh[key], 'string', '缺少中文翻译: ' + key);
    }
  }
  assert.ok(builderHtml.includes('<title>TVBox 配置构建器</title>'));
  assert.ok(!builderHtml.includes('Config Builder'));
  assert.ok(!builderHtml.includes('placeholder="Admin Token"'));
  for (const html of [configEditorHtml, dashboardHtml, builderHtml]) {
    const scripts = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)];
    for (const script of scripts) new vm.Script(script[1]);
  }
});

test('管理台包含优化和批量导入界面，脚本可解析且静态元素 ID 不重复', () => {
  assert.match(adminHtml, /id="panelOptimize"/);
  assert.match(adminHtml, /id="batchImportPanel"/);
  assert.match(adminHtml, /id="importFile"/);
  assert.match(adminHtml, /id="importPreviewRows"/);
  assert.match(adminHtml, /id="importProgressBar"/);
  assert.match(adminHtml, /id="contentRemoveMarquee"/);
  assert.match(adminHtml, /id="contentRemoveAds"/);
  assert.match(adminHtml, /id="contentCustomMarquee"/);
  assert.match(adminHtml, /id="siteSelectionList"/);
  assert.match(adminHtml, /id="siteOrderList"/);
  assert.match(adminHtml, /id="similarGroups"/);
  assert.match(adminHtml, /id="cloudKindGrid"/);
  const scripts = [...adminHtml.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)];
  assert.ok(scripts.length >= 2);
  for (const script of scripts) new vm.Script(script[1]);

  const ids = [...adminHtml.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
  const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index);
  assert.deepEqual(duplicates, []);
});
