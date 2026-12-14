import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  getOverview,
  checkoutDevice,
  returnDevice,
  updateDeviceFields,
  updateDeviceStatus,
  batchInboundDevices,
  listGroupMessages,
  sendGroupText,
  replyGroupThread,
  logoutAuth,
  switchAuth,
} from './lark_service.mjs';
import { printLabels } from './printer_service.mjs';
import { config } from './config.mjs';
import {
  getLocalVersion,
  checkOtaUpdate,
  performOtaUpgrade,
  spawnDetachedServer,
} from './ota_service.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(__dirname, '..', 'public');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
};

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

async function readJsonBody(req, maxBytes = 25 * 1024 * 1024) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > maxBytes) {
      throw new Error('请求体过大');
    }
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    throw new Error('请求体不是合法的 JSON');
  }
}

async function serveStatic(reqPath, res) {
  let cleanPath = decodeURIComponent(reqPath.split('?')[0]);
  if (cleanPath === '/') cleanPath = '/index.html';

  const resolved = path.resolve(PUBLIC_DIR, `.${cleanPath}`);
  if (!resolved.startsWith(PUBLIC_DIR)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  try {
    const stat = await fs.stat(resolved);
    const filePath = stat.isDirectory() ? path.join(resolved, 'index.html') : resolved;
    const data = await fs.readFile(filePath);
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
    });
    res.end(data);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
  }
}

export function createAppServer() {
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url || '/', 'http://127.0.0.1');
    const method = (req.method || 'GET').toUpperCase();
    const pathname = url.pathname;

    try {
      if (method === 'GET' && pathname === '/healthz') {
        return sendJson(res, 200, { ok: true, status: 'ready' });
      }

      if (method === 'GET' && pathname === '/api/overview') {
        const overview = await getOverview();
        return sendJson(res, 200, {
          ok: true,
          version: getLocalVersion(),
          appTitle: config.appTitle,
          ...overview,
        });
      }

      if (method === 'POST' && pathname === '/api/checkout') {
        const body = await readJsonBody(req);
        const {
          deviceRecordId,
          userId,
          userName,
          purpose = '',
          expectedReturnDate = '',
          printLabel = false,
          badgeText = '固定资产',
          warnText = '',
          notifyGroup = false,
          replyMessageId = '',
          replyTopicLink = '',
        } = body;

        const { device, loanRecordId } = await checkoutDevice({
          deviceRecordId,
          userId,
          userName,
          purpose,
          expectedReturnDate,
          replyTopicLink,
        });

        let printed = false;
        let printResult = null;
        if (printLabel) {
          printResult = await printLabels(
            [
              {
                title: device.name,
                code: device.code || device.assetCode,
                badgeText,
                warnText,
              },
            ],
            { dryRun: false }
          );
          printed = true;
        }

        let notified = false;
        if (notifyGroup) {
          const lines = [
            '📤 设备借出登记',
            `设备：${device.name}（${device.code || device.assetCode}）`,
            `借用人：${userName || '未知'}`,
            `用途：${purpose || '未填写'}`,
          ];
          if (expectedReturnDate) {
            lines.push(`预计归还：${expectedReturnDate}`);
          }
          const msgText = lines.join('\n');
          if (String(replyMessageId || '').trim()) {
            await replyGroupThread(String(replyMessageId).trim(), msgText);
          } else {
            await sendGroupText(msgText);
          }
          notified = true;
        }

        return sendJson(res, 200, {
          ok: true,
          device,
          loanRecordId,
          printed,
          printResult,
          notified,
        });
      }

      if (method === 'POST' && pathname === '/api/return') {
        const body = await readJsonBody(req);
        const {
          deviceRecordId,
          partsCheck = '齐全',
          note = '',
          photoBase64 = '',
          photoName = 'return.jpg',
          notifyGroup = false,
          replyMessageId = '',
          replyTopicLink = '',
        } = body;

        const { device, loanRecordId, photoUploaded } = await returnDevice({
          deviceRecordId,
          partsCheck,
          note,
          photoBase64,
          photoName,
          replyTopicLink,
        });

        let notified = false;
        if (notifyGroup) {
          const lines = [
            '📥 设备归还登记',
            `设备：${device.name}（${device.code || device.assetCode}）`,
            `配件核对：${partsCheck}`,
          ];
          if (note) {
            lines.push(`备注/异常：${note}`);
          }
          const msgText = lines.join('\n');
          if (String(replyMessageId || '').trim()) {
            await replyGroupThread(String(replyMessageId).trim(), msgText);
          } else {
            await sendGroupText(msgText);
          }
          notified = true;
        }

        return sendJson(res, 200, {
          ok: true,
          device,
          loanRecordId,
          photoUploaded,
          notified,
        });
      }

      if (method === 'POST' && pathname === '/api/print') {
        const body = await readJsonBody(req);
        const items = Array.isArray(body.items) ? body.items : [];
        const dryRun = Boolean(body.dryRun);
        const result = await printLabels(items, { dryRun });
        return sendJson(res, 200, { ok: true, ...result });
      }

      if (method === 'POST' && pathname === '/api/device/update') {
        const body = await readJsonBody(req);
        const result = await updateDeviceFields({
          deviceRecordId: body.deviceRecordId,
          model: body.model,
          sn: body.sn,
          accessories: body.accessories,
          note: body.note,
        });
        return sendJson(res, 200, result);
      }

      if (method === 'POST' && pathname === '/api/device/status') {
        const body = await readJsonBody(req);
        const {
          deviceRecordId,
          status,
          note = '',
          userId = '',
          userName = '',
          purpose = '',
          notifyGroup = false,
          replyMessageId = '',
          replyTopicLink = '',
        } = body;

        const { device } = await updateDeviceStatus({
          deviceRecordId,
          status,
          note,
          userId,
          userName,
          purpose,
          replyTopicLink,
        });

        let notified = false;
        if (notifyGroup) {
          const lines = [
            '🔧 设备状态变更',
            `设备：${device.name}（${device.code || device.assetCode}）`,
            `新状态：${status}`,
          ];
          if (userName) lines.push(`使用人：${userName}`);
          if (purpose) lines.push(`用途：${purpose}`);
          if (note) lines.push(`说明：${note}`);
          const msgText = lines.join('\n');
          if (String(replyMessageId || '').trim()) {
            await replyGroupThread(String(replyMessageId).trim(), msgText);
          } else {
            await sendGroupText(msgText);
          }
          notified = true;
        }

        return sendJson(res, 200, { ok: true, device, status, notified });
      }

      if (method === 'POST' && pathname === '/api/devices/batch-inbound') {
        const body = await readJsonBody(req);
        const devicesInput = Array.isArray(body.devices) ? body.devices : [];
        const shouldPrint = Boolean(body.printLabels);
        const notifyGroup = Boolean(body.notifyGroup);

        const created = await batchInboundDevices({ devices: devicesInput });

        let printed = false;
        let printResult = null;
        if (shouldPrint && created.length > 0) {
          printResult = await printLabels(
            created.map((d) => ({
              title: d.name,
              code: d.assetCode,
              badgeText: '固定资产',
            })),
            { dryRun: false }
          );
          printed = true;
        }

        let notified = false;
        if (notifyGroup && created.length > 0) {
          const previewNames = created.slice(0, 8).map((d) => `${d.name}（${d.assetCode}）`).join('、');
          const suffix = created.length > 8 ? ` 等共 ${created.length} 台` : '';
          const catSummary = Object.entries(
            created.reduce((acc, d) => {
              acc[d.category] = (acc[d.category] || 0) + 1;
              return acc;
            }, {})
          )
            .map(([k, v]) => `${k} ${v} 台`)
            .join('，');
          await sendGroupText(
            `📦 新设备批量入库\n数量：共 ${created.length} 台（${catSummary}）\n清单：${previewNames}${suffix}`
          );
          notified = true;
        }

        return sendJson(res, 200, {
          ok: true,
          count: created.length,
          devices: created,
          printed,
          printResult,
          notified,
        });
      }

      if (method === 'POST' && pathname === '/api/auth/logout') {
        const result = await logoutAuth();
        return sendJson(res, 200, result);
      }

      if (method === 'POST' && pathname === '/api/auth/switch') {
        const result = await switchAuth();
        return sendJson(res, 200, result);
      }

      if (method === 'GET' && pathname === '/api/group/messages') {
        const limitParam = Number.parseInt(url.searchParams.get('limit') || '20', 10);
        const pageSize = Number.isFinite(limitParam)
          ? Math.max(1, Math.min(50, limitParam))
          : 20;
        const messages = await listGroupMessages(pageSize);
        return sendJson(res, 200, { ok: true, messages });
      }

      if (method === 'GET' && pathname === '/api/ota/check') {
        const result = await checkOtaUpdate();
        return sendJson(res, 200, result);
      }

      if (method === 'POST' && pathname === '/api/ota/upgrade') {
        const result = await performOtaUpgrade();
        return sendJson(res, 200, result);
      }

      if (method === 'POST' && pathname === '/api/ota/restart') {
        const activePort = server.address()?.port || parsePort(process.argv.slice(2));
        sendJson(res, 200, { ok: true, restarting: true, port: activePort });
        setTimeout(() => {
          server.close(() => {
            spawnDetachedServer(activePort);
            process.exit(0);
          });
          setTimeout(() => {
            spawnDetachedServer(activePort);
            process.exit(0);
          }, 800).unref();
        }, 80);
        return;
      }

      if (method === 'POST' && pathname === '/api/shutdown') {
        sendJson(res, 200, { ok: true, message: 'Server shutting down' });
        setTimeout(() => {
          server.close(() => process.exit(0));
          setTimeout(() => process.exit(0), 500).unref();
        }, 50);
        return;
      }

      if (pathname.startsWith('/api/')) {
        return sendJson(res, 404, { ok: false, error: `未知接口: ${method} ${pathname}` });
      }

      if (method !== 'GET' && method !== 'HEAD') {
        res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Method Not Allowed');
        return;
      }

      return await serveStatic(pathname, res);
    } catch (err) {
      const statusCode = Number.isInteger(err?.statusCode) ? err.statusCode : 500;
      const message = err instanceof Error ? err.message : String(err);
      return sendJson(res, statusCode, { ok: false, error: message });
    }
  });

  return server;
}

function parsePort(argv) {
  const idx = argv.indexOf('--port');
  if (idx !== -1 && argv[idx + 1]) {
    const p = Number.parseInt(argv[idx + 1], 10);
    if (Number.isFinite(p) && p > 0) return p;
  }
  if (process.env.PORT) {
    const p = Number.parseInt(process.env.PORT, 10);
    if (Number.isFinite(p) && p > 0) return p;
  }
  return 18920;
}

const isMain =
  process.argv[1] &&
  pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;

if (isMain) {
  process.on('uncaughtException', (err) => {
    console.error('[uncaughtException]', err?.stack || err);
  });
  process.on('unhandledRejection', (reason) => {
    console.error('[unhandledRejection]', reason);
  });

  const port = parsePort(process.argv.slice(2));
  const server = createAppServer();
  server.on('error', (err) => {
    console.error('[server error]', err?.stack || err);
  });
  server.listen(port, '127.0.0.1', () => {
    console.log(`Asset Manager server listening on http://127.0.0.1:${port}`);
  });
}
