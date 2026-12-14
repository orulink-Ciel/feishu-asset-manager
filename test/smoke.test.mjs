import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn, execFile } from 'node:child_process';
import { promisify } from 'node:util';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import { fileURLToPath } from 'node:url';
import { compareSemver, getLocalVersion } from '../src/ota_service.mjs';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const PRINT_SCRIPT = path.join(ROOT_DIR, 'src', 'print_label.ps1');

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      const port = typeof addr === 'object' && addr ? addr.port : 18929;
      srv.close(() => resolve(port));
    });
    srv.on('error', reject);
  });
}

async function waitForServer(baseUrl, timeoutMs = 10000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${baseUrl}/healthz`);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error(`Server did not become ready at ${baseUrl} within ${timeoutMs}ms`);
}

async function hasLocalFeishuConfig() {
  if (process.env.FEISHU_BASE_TOKEN) return true;
  try {
    const raw = await fs.readFile(path.join(ROOT_DIR, 'config.local.json'), 'utf8');
    const parsed = JSON.parse(raw);
    return Boolean(parsed?.feishu?.baseToken);
  } catch {
    return false;
  }
}

test('print_label.ps1 -DryRun generates valid 400x240 PNG preview without printing', async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'asset-label-test-'));
  try {
    const { stdout } = await execFileAsync(
      'powershell.exe',
      [
        '-NoProfile',
        '-ExecutionPolicy',
        'Bypass',
        '-File',
        PRINT_SCRIPT,
        '-Title',
        'T1机子-18号',
        '-Code',
        'T1-UNIT-18',
        '-BadgeText',
        '固定资产',
        '-WarnText',
        '▲ 设备异常待检',
        '-BrandText',
        'FIXED ASSET',
        '-OutputDir',
        tmpDir,
        '-DryRun',
      ],
      { timeout: 20000 }
    );

    const files = (await fs.readdir(tmpDir)).filter((f) => f.toLowerCase().endsWith('.png'));
    assert.ok(files.length >= 1, `Expected PNG preview in ${tmpDir}, got stdout: ${stdout}`);

    const pngBytes = await fs.readFile(path.join(tmpDir, files[0]));
    assert.ok(pngBytes.length > 500, 'PNG preview should be non-trivial size');
    assert.deepEqual(
      Array.from(pngBytes.subarray(0, 4)),
      [0x89, 0x50, 0x4e, 0x47],
      'Generated file must have PNG magic header'
    );
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});

test('HTTP server serves static files, healthz, overview, and dryRun print API', async (t) => {
  const port = await getFreePort();
  const baseUrl = `http://127.0.0.1:${port}`;
  const configured = await hasLocalFeishuConfig();

  const child = spawn(process.execPath, ['src/server.mjs', '--port', String(port)], {
    cwd: ROOT_DIR,
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  t.after(async () => {
    try {
      await fetch(`${baseUrl}/api/shutdown`, { method: 'POST' });
    } catch {
      // ignore if already stopped
    }
    if (!child.killed) {
      child.kill('SIGTERM');
    }
  });

  await waitForServer(baseUrl);

  await t.test('static files (index.html, styles.css, app.js, 404)', async () => {
    const htmlRes = await fetch(`${baseUrl}/`);
    assert.equal(htmlRes.status, 200);
    assert.match(htmlRes.headers.get('content-type') || '', /text\/html/i);
    const html = await htmlRes.text();
    assert.ok(html.includes('styles.css'), 'index.html should reference styles.css');
    assert.ok(html.includes('app.js'), 'index.html should reference app.js');

    const cssRes = await fetch(`${baseUrl}/styles.css`);
    assert.equal(cssRes.status, 200);
    assert.match(cssRes.headers.get('content-type') || '', /text\/css/i);

    const jsRes = await fetch(`${baseUrl}/app.js`);
    assert.equal(jsRes.status, 200);
    assert.match(jsRes.headers.get('content-type') || '', /javascript/i);

    const missingRes = await fetch(`${baseUrl}/does-not-exist.xyz`);
    assert.equal(missingRes.status, 404);
  });

  await t.test('GET /healthz returns ready status', async () => {
    const res = await fetch(`${baseUrl}/healthz`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.ok, true);
    assert.equal(data.status, 'ready');
  });

  await t.test('GET /api/overview returns expected shape when configured or clean JSON error when unconfigured', async () => {
    const res = await fetch(`${baseUrl}/api/overview`);
    const data = await res.json();
    if (configured) {
      assert.equal(res.status, 200);
      assert.equal(data.ok, true);
      assert.ok(data.stats && typeof data.stats === 'object', 'stats object required');
      for (const key of [
        'unitTotal',
        'unitUsed',
        'unitFree',
        'dockTotal',
        'dockUsed',
        'dockFree',
        'nextUnitNum',
        'nextDockNum',
      ]) {
        assert.equal(typeof data.stats[key], 'number', `stats.${key} must be a number`);
      }
      assert.ok(Array.isArray(data.devices), 'devices must be an array');
      assert.ok(Array.isArray(data.loans), 'loans must be an array');
      assert.ok(Array.isArray(data.users), 'users must be an array');
    } else {
      assert.equal(typeof data.ok, 'boolean');
    }
  });

  await t.test('POST /api/print with dryRun=true returns PNG preview without real printing', async () => {
    const res = await fetch(`${baseUrl}/api/print`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: [{ title: 'T0扫码测试', code: 'T0-UNIT-01', badgeText: '扫码测试' }],
        dryRun: true,
      }),
    });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.ok, true);
    assert.ok(
      Array.isArray(data.previewDataUrls) && data.previewDataUrls.length === 1,
      'previewDataUrls should contain 1 PNG data URL'
    );
    assert.ok(
      data.previewDataUrls[0].startsWith('data:image/png;base64,'),
      'previewDataUrls[0] must be a PNG data URL'
    );
  });

  await t.test('GET /api/ota/check returns valid OTA check payload', async () => {
    const res = await fetch(`${baseUrl}/api/ota/check`);
    const data = await res.json();
    assert.equal(typeof data.ok, 'boolean');
    if (res.status === 200 && data.ok) {
      assert.equal(data.currentVersion, '0.1.0');
      assert.equal(typeof data.latestVersion, 'string');
      assert.equal(typeof data.hasUpdate, 'boolean');
    }
  });
});

test('compareSemver and getLocalVersion work as expected', async () => {
  assert.equal(await getLocalVersion(), '0.1.0');
  assert.equal(compareSemver('0.1.0', '0.1.0'), 0);
  assert.equal(compareSemver('v0.1.0', '0.1.0'), 0);
  assert.ok(compareSemver('0.2.0', '0.1.0') > 0);
  assert.ok(compareSemver('v0.1.1', '0.1.0') > 0);
  assert.ok(compareSemver('0.1.0', '1.0.0') < 0);
});
