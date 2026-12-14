import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';
import { readFileSync, openSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const PACKAGE_JSON_PATH = path.join(ROOT_DIR, 'package.json');

const REPO_OWNER = 'orulink-Ciel';
const REPO_NAME = 'feishu-asset-manager';
const RELEASE_API_URL = `https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/releases/latest`;
const RAW_PKG_URL = `https://raw.githubusercontent.com/${REPO_OWNER}/${REPO_NAME}/main/package.json`;
const RELEASES_PAGE_URL = `https://github.com/${REPO_OWNER}/${REPO_NAME}/releases`;

export function getLocalVersion() {
  try {
    const raw = readFileSync(PACKAGE_JSON_PATH, 'utf8').replace(/^\uFEFF/, '');
    const pkg = JSON.parse(raw);
    return String(pkg?.version || '0.1.0').trim();
  } catch {
    return '0.1.0';
  }
}

export function compareSemver(a, b) {
  const parse = (v) => {
    const clean = String(v || '0.0.0').trim().replace(/^v/i, '').split('-')[0];
    return clean.split('.').map((n) => {
      const num = Number.parseInt(n, 10);
      return Number.isFinite(num) ? num : 0;
    });
  };
  const pa = parse(a);
  const pb = parse(b);
  const len = Math.max(pa.length, pb.length, 3);
  for (let i = 0; i < len; i++) {
    const va = pa[i] || 0;
    const vb = pb[i] || 0;
    if (va > vb) return 1;
    if (va < vb) return -1;
  }
  return 0;
}

async function fetchJsonWithTimeout(url, timeoutMs = 5000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'feishu-asset-manager-ota',
        Accept: 'application/vnd.github+json',
      },
    });
    return { status: res.status, ok: res.ok, json: res.ok ? await res.json() : null };
  } finally {
    clearTimeout(timer);
  }
}

export async function checkOtaUpdate() {
  const currentVersion = getLocalVersion();
  let latestVersion = currentVersion;
  let releaseNotes = '';
  let releaseUrl = RELEASES_PAGE_URL;

  const rel = await fetchJsonWithTimeout(RELEASE_API_URL, 5000);
  if (rel.ok && rel.json?.tag_name) {
    latestVersion = String(rel.json.tag_name).replace(/^v/i, '').trim();
    releaseNotes = String(rel.json.body || '').trim();
    releaseUrl = String(rel.json.html_url || RELEASES_PAGE_URL);
  } else if (rel.status === 404 || !rel.ok) {
    const rawPkg = await fetchJsonWithTimeout(RAW_PKG_URL, 5000);
    if (rawPkg.ok && rawPkg.json?.version) {
      latestVersion = String(rawPkg.json.version).replace(/^v/i, '').trim();
      releaseNotes = '主分支代码更新';
    } else {
      throw new Error(`无法连接 GitHub 检查更新 (HTTP ${rawPkg.status || rel.status})`);
    }
  }

  return {
    ok: true,
    currentVersion,
    latestVersion,
    hasUpdate: compareSemver(latestVersion, currentVersion) > 0,
    releaseNotes,
    releaseUrl,
  };
}

async function runGit(args) {
  const { stdout, stderr } = await execFileAsync('git', args, {
    cwd: ROOT_DIR,
    encoding: 'utf8',
    windowsHide: true,
    maxBuffer: 4 * 1024 * 1024,
  });
  return { stdout: (stdout || '').trim(), stderr: (stderr || '').trim() };
}

export async function performOtaUpgrade() {
  const oldVersion = getLocalVersion();

  await runGit(['fetch', 'origin', 'main']);
  const pullRes = await runGit(['pull', '--ff-only', 'origin', 'main']);

  const newVersion = getLocalVersion();
  const alreadyUpToDate = /already up to date/i.test(pullRes.stdout);
  const updated = !alreadyUpToDate || compareSemver(newVersion, oldVersion) !== 0;

  return {
    ok: true,
    updated,
    oldVersion,
    newVersion,
    message: updated
      ? `已拉取最新代码（${oldVersion} -> ${newVersion}），请重启服务生效`
      : `当前已是最新版本 (${newVersion})`,
    gitOutput: pullRes.stdout,
  };
}

export function spawnDetachedServer(port) {
  const serverEntry = path.join(__dirname, 'server.mjs');
  const logPath = path.join(ROOT_DIR, 'server.log');
  let outFd = 'ignore';
  try {
    outFd = openSync(logPath, 'a');
  } catch {
    outFd = 'ignore';
  }
  const child = spawn(process.execPath, [serverEntry, '--port', String(port)], {
    cwd: ROOT_DIR,
    detached: true,
    windowsHide: true,
    stdio: ['ignore', outFd, outFd],
  });
  child.unref();
}
