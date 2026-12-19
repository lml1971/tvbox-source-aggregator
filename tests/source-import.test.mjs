import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const compiled = await build({
  entryPoints: [fileURLToPath(new URL('../src/core/source-import.ts', import.meta.url))],
  bundle: true,
  platform: 'neutral',
  format: 'esm',
  target: 'es2022',
  write: false,
});
const moduleUrl = `data:text/javascript;base64,${Buffer.from(compiled.outputFiles[0].text).toString('base64')}`;
const { previewSourceImport, importSelectedSources } = await import(moduleUrl);

function memoryStorage() {
  const values = new Map();
  return {
    values,
    async get(key) { return values.has(key) ? values.get(key) : null; },
    async put(key, value) { values.set(key, value); },
    async delete(key) { values.delete(key); },
    async list(prefix = '') { return [...values.keys()].filter(key => key.startsWith(prefix)); },
  };
}

test('源列表预览逐条标记可导入、现有重复、批内重复和无效行', async () => {
  const preview = await previewSourceImport([
    '源A,https://a.test/config',
    '源B,https://b.test/config',
    '源B备用,https://b.test:443/config',
    '这是一行无效内容',
  ].join('\n'), [{ name: '已有', url: 'https://a.test/config' }]);

  assert.equal(preview.type, 'batch');
  assert.equal(preview.entries.length, 4);
  assert.deepEqual(preview.entries.map(entry => entry.status), ['duplicate', 'ready', 'duplicate', 'invalid']);
  assert.equal(preview.ready, 1);
  assert.equal(preview.duplicates, 2);
  assert.equal(preview.invalid, 1);
});

test('多仓 JSON 展开为独立子源，保留名称和解密密钥', async () => {
  const preview = await previewSourceImport(JSON.stringify({
    urls: [
      { name: '源甲', url: 'https://one.test/tv;pk;secret' },
      { name: '源乙', url: 'https://two.test/tv', configKey: 'key2' },
    ],
  }), []);

  assert.equal(preview.type, 'multi');
  assert.deepEqual(preview.entries.map(entry => [entry.name, entry.url, entry.configKey]), [
    ['源甲', 'https://one.test/tv', 'secret'],
    ['源乙', 'https://two.test/tv', 'key2'],
  ]);
  assert.equal(preview.ready, 2);
});

test('远程多仓地址在预览阶段获取并展开，而不是作为单个源写入', async (t) => {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });
  globalThis.fetch = async () => new Response(JSON.stringify({
    storeHouse: [{ sourceName: '远程源', sourceUrl: 'https://remote.test/tv' }],
  }));

  const preview = await previewSourceImport('https://index.test/multi', []);
  assert.equal(preview.type, 'multi');
  assert.equal(preview.entries.length, 1);
  assert.equal(preview.entries[0].name, '远程源');
  assert.equal(preview.entries[0].url, 'https://remote.test/tv');
});

test('选中项写入会再次去重，inline JSON 保存内容并生成可聚合引用', async () => {
  const storage = memoryStorage();
  const preview = await previewSourceImport('源甲,https://one.test/tv\n源乙,https://two.test/tv', []);
  const selected = preview.entries.filter(entry => entry.status === 'ready');

  const imported = await importSelectedSources(storage, selected);
  assert.equal(imported.added, 2);
  assert.deepEqual(imported.details.map(detail => detail.status), ['added', 'added']);

  const repeated = await importSelectedSources(storage, [selected[0]]);
  assert.equal(repeated.added, 0);
  assert.equal(repeated.duplicates, 1);

  const inlinePreview = await previewSourceImport(JSON.stringify({ sites: [], parses: [] }), []);
  assert.equal(inlinePreview.entries[0].kind, 'inline');
  const inlineResult = await importSelectedSources(storage, [inlinePreview.entries[0]]);
  assert.equal(inlineResult.added, 1);
  const inlineUrl = inlineResult.details[0].url;
  assert.match(inlineUrl, /^inline:\/\/inline_config_/);
  const inlineKey = inlineUrl.slice('inline://'.length);
  assert.deepEqual(JSON.parse(await storage.get(inlineKey)), { sites: [], parses: [] });

  const sources = JSON.parse(await storage.get('manual_sources'));
  assert.equal(sources.length, 3);
});
