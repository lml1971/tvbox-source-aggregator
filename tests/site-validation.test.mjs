import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const compiled = await build({
  entryPoints: [fileURLToPath(new URL('../src/core/speedtest.ts', import.meta.url))],
  bundle: true,
  platform: 'neutral',
  format: 'esm',
  target: 'es2022',
  write: false,
});
const moduleUrl = `data:text/javascript;base64,${Buffer.from(compiled.outputFiles[0].text).toString('base64')}`;
const {
  batchSiteSpeedTest,
  filterUnreachableSites,
  validateCMSResponse,
  validateJarContent,
  validateRemoteTextDependency,
} = await import(moduleUrl);

function jarBytes() {
  const bytes = new Uint8Array(128);
  bytes.set([0x50, 0x4b, 0x03, 0x04]);
  return bytes;
}

function site(key, type, api, extra = {}) {
  return { key, name: key, type, api, ...extra };
}

test('CMS JSON 必须包含结构完整的分类', () => {
  assert.equal(validateCMSResponse(1, JSON.stringify({
    class: [{ type_id: 1, type_name: '电影' }], list: [],
  })), true);
  assert.equal(validateCMSResponse(1, JSON.stringify({
    class: [{ type_id: '2', type_name: '连续剧' }], list: [{ vod_id: 1, vod_name: '测试' }],
  })), true);
  assert.equal(validateCMSResponse(1, JSON.stringify({
    class: [], list: [{ vod_id: 1, vod_name: '只有列表' }],
  })), false);
  assert.equal(validateCMSResponse(1, JSON.stringify({
    class: [{ type_id: 1, type_name: '' }],
  })), false);
  assert.equal(validateCMSResponse(1, '<html><body>error</body></html>'), false);
  assert.equal(validateCMSResponse(1, '{"code":500,"msg":"error"}'), false);
});

test('CMS XML 验证 ty 分类并兼容 JSON 响应', () => {
  assert.equal(validateCMSResponse(0, `<?xml version="1.0"?><rss><class><ty id="1">电影</ty><ty id="2"><![CDATA[连续剧]]></ty></class><list></list></rss>`), true);
  assert.equal(validateCMSResponse(0, '<rss><class></class><list><video><id>1</id></video></list></rss>'), false);
  assert.equal(validateCMSResponse(0, '<html><class><ty id="1">伪分类</ty></class></html>'), false);
  assert.equal(validateCMSResponse(0, '{"class":[{"type_id":1,"type_name":"电影"}]}'), true);
});

test('远程脚本和规则拒绝错误页及结构化错误', () => {
  assert.equal(validateRemoteTextDependency('export default { rule: {} };'), true);
  assert.equal(validateRemoteTextDependency('{"homeUrl":"https://example.com"}'), true);
  assert.equal(validateRemoteTextDependency('<!doctype html><title>502</title>'), false);
  assert.equal(validateRemoteTextDependency('<!-- upstream error -->'), false);
  assert.equal(validateRemoteTextDependency('{"error":"Not Found"}'), false);
  assert.equal(validateRemoteTextDependency('{"success":false,"msg":"blocked"}'), false);
  assert.equal(validateRemoteTextDependency(''), false);
});

test('JAR 验证支持 ZIP、混淆二进制和 img+ 图片载体', () => {
  assert.equal(validateJarContent(jarBytes()), true);

  const binary = new Uint8Array(128);
  binary.fill(0xff);
  assert.equal(validateJarContent(binary), true);

  const png = new Uint8Array(128);
  png.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  assert.equal(validateJarContent(png), false);
  assert.equal(validateJarContent(png, true), true);

  const html = new TextEncoder().encode('<html>origin unavailable</html>'.padEnd(128));
  assert.equal(validateJarContent(html), false);
  const json = new TextEncoder().encode('{"error":"JAR unavailable"}'.padEnd(128));
  assert.equal(validateJarContent(json), false);
  const text = new TextEncoder().encode('upstream unavailable'.repeat(10));
  assert.equal(validateJarContent(text), false);
  assert.equal(validateJarContent(new Uint8Array(0)), false);
});

test('所有支持的站点类型都参与验活并按依赖过滤', async (t) => {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });

  const globalJar = 'https://cdn.test/global.jar;md5;global';
  const calls = [];
  globalThis.fetch = async (input) => {
    const url = String(input);
    calls.push(url);

    if (url === 'https://cdn.test/global.jar' || url === 'https://cdn.test/remote.jar') {
      return new Response(jarBytes(), { status: 200 });
    }
    if (url === 'https://cdn.test/bad.jar') {
      return new Response('unavailable', { status: 502 });
    }
    if (url === 'https://cms.test/json?ac=list') {
      return new Response('{"class":[{"type_id":1,"type_name":"电影"}],"list":[]}');
    }
    if (url === 'https://cms.test/empty?ac=list') {
      return new Response('{"class":[],"list":[{"vod_id":1,"vod_name":"假活"}]}');
    }
    if (url === 'https://cms.test/xml?ac=list') {
      return new Response('<rss><class><ty id="1">电影</ty></class><list></list></rss>');
    }
    if (url === 'https://remote.test/api.js' || url === 'https://remote.test/other.js') {
      return new Response('export default { rule: {} };');
    }
    if (url === 'https://remote.test/ext.js') return new Response('var rule = {};');
    if (url === 'https://remote.test/missing.js') return new Response('missing', { status: 404 });
    if (url === 'https://remote.test/type4') return new Response('{"homeUrl":"https://example.com"}');
    throw new Error(`Unexpected URL: ${url}`);
  };

  const sites = [
    site('cms-good', 1, 'https://cms.test/json'),
    site('cms-empty', 1, 'https://cms.test/empty'),
    site('xml-good', 0, 'https://cms.test/xml'),
    site('jar-good-a', 3, 'csp_A'),
    site('jar-good-b', 3, 'csp_B'),
    site('jar-bad', 3, 'csp_C', { jar: 'https://cdn.test/bad.jar' }),
    site('remote-good', 3, 'https://remote.test/api.js', {
      jar: 'https://cdn.test/remote.jar', ext: 'https://remote.test/ext.js',
    }),
    site('remote-bad-ext', 3, 'https://remote.test/other.js', {
      jar: 'https://cdn.test/remote.jar', ext: 'https://remote.test/missing.js',
    }),
    site('type4-good', 4, 'https://remote.test/type4'),
    site('unsupported', 9, 'https://remote.test/type4'),
  ];

  const probes = await batchSiteSpeedTest(sites, 1000, true, globalJar);
  assert.equal(probes.get('cms-good').result, 'ok');
  assert.equal(probes.get('xml-good').result, 'ok');
  assert.equal(probes.get('jar-good-a').result, 'ok');
  assert.equal(probes.get('jar-good-b').result, 'ok');
  assert.equal(probes.get('remote-good').result, 'ok');
  assert.equal(probes.get('type4-good').result, 'ok');
  assert.equal(probes.get('cms-empty').reason, 'invalid-cms-categories');
  assert.equal(probes.get('jar-bad').reason, 'jar-http-502');
  assert.equal(probes.get('remote-bad-ext').reason, 'ext-http-404');
  assert.equal(probes.get('unsupported').reason, 'unsupported-type');
  assert.equal(calls.filter(url => url === 'https://cdn.test/global.jar').length, 1);
  assert.equal(calls.filter(url => url === 'https://cdn.test/remote.jar').length, 1);

  const filtered = filterUnreachableSites(sites, probes);
  assert.deepEqual(filtered.sites.map(item => item.key), [
    'cms-good', 'xml-good', 'jar-good-a', 'jar-good-b', 'remote-good', 'type4-good',
  ]);
  assert.equal(filtered.filtered, 4);
});

test('BASE_URL 代理型 CMS 使用实际运行地址验活', async (t) => {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });

  let requestedUrl = '';
  globalThis.fetch = async (input) => {
    requestedUrl = String(input);
    return new Response('{"class":[{"type_id":1,"type_name":"电影"}]}');
  };

  const sites = [site('proxied-cms', 1, '{{BASE_URL}}/api/cms')];
  const probes = await batchSiteSpeedTest(sites, 1000, true, undefined, 'https://proxy.test/');
  assert.equal(requestedUrl, 'https://proxy.test/api/cms?ac=list');
  assert.equal(probes.get('proxied-cms').result, 'ok');
});

test('缺少必需 JAR 的类站点会被过滤', async (t) => {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });
  globalThis.fetch = async () => { throw new Error('不应发起网络请求'); };

  const sites = [site('missing-jar', 3, 'csp_Missing')];
  const probes = await batchSiteSpeedTest(sites, 1000, true);
  assert.equal(probes.get('missing-jar').reason, 'missing-jar');
  assert.equal(filterUnreachableSites(sites, probes).filtered, 1);
});

test('只有纯网络故障时启用安全阀，低通过率不再保留明确死站', () => {
  const sites = [site('a', 1, 'https://a.test'), site('b', 1, 'https://b.test')];
  const networkFailures = new Map([
    ['a', { key: 'a', result: 'timeout', speedMs: null, reason: 'timeout' }],
    ['b', { key: 'b', result: 'error', speedMs: null, reason: 'network' }],
  ]);
  assert.equal(filterUnreachableSites(sites, networkFailures).filtered, 0);

  const manySites = Array.from({ length: 10 }, (_, index) => site(`s${index}`, 1, `https://s${index}.test`));
  const mostlyDead = new Map(manySites.map((item, index) => [item.key, {
    key: item.key,
    result: index === 0 ? 'ok' : 'error',
    speedMs: index === 0 ? 1 : null,
    reason: index === 0 ? undefined : 'http-502',
  }]));
  const filtered = filterUnreachableSites(manySites, mostlyDead);
  assert.equal(filtered.filtered, 9);
  assert.deepEqual(filtered.sites.map(item => item.key), ['s0']);
});
