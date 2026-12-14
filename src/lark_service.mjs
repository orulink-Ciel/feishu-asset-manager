import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';
import { existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { config } from './config.mjs';

const execFileAsync = promisify(execFile);

const LARK_RUN_JS = process.env.APPDATA
  ? path.join(process.env.APPDATA, 'npm', 'node_modules', '@larksuite', 'cli', 'scripts', 'run.js')
  : '';
const USE_NODE_LARK = Boolean(LARK_RUN_JS && existsSync(LARK_RUN_JS));

export const BASE_TOKEN = config.feishu.baseToken;
export const DEVICE_TABLE_ID = config.feishu.deviceTableId;
export const LOAN_TABLE_ID = config.feishu.loanTableId;
export const GROUP_CHAT_ID = config.feishu.groupChatId;

function requireFeishuConfig() {
  if (!BASE_TOKEN || !DEVICE_TABLE_ID || !LOAN_TABLE_ID) {
    throw new Error('未配置飞书多维表格参数，请检查 config.local.json 或环境变量');
  }
}

async function runLark(args, options = {}) {
  const cmd = USE_NODE_LARK ? process.execPath : 'lark-cli';
  const cmdArgs = USE_NODE_LARK ? [LARK_RUN_JS, ...args] : args;
  const { stdout, stderr } = await execFileAsync(cmd, cmdArgs, {
    encoding: 'utf8',
    windowsHide: true,
    cwd: options.cwd,
    shell: !USE_NODE_LARK && process.platform === 'win32',
    maxBuffer: 16 * 1024 * 1024,
  });
  const trimmed = (stdout || '').trim();
  if (!trimmed) {
    throw new Error(`lark-cli 无返回内容: ${stderr || args.join(' ')}`);
  }
  let parsed;
  try {
    parsed = JSON.parse(trimmed);
  } catch (err) {
    throw new Error(`lark-cli 返回非 JSON: ${trimmed.slice(0, 300)}`);
  }
  if (parsed.ok === false) {
    throw new Error(parsed.error?.message || parsed.message || 'lark-cli 调用失败');
  }
  return parsed;
}

async function withTempJsonFile(obj, fn) {
  const fileName = `asset-lark-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.json`;
  const tmpFile = path.join(os.tmpdir(), fileName);
  // UTF-8 without BOM
  await fs.writeFile(tmpFile, JSON.stringify(obj), 'utf8');
  try {
    return await fn(fileName, os.tmpdir());
  } finally {
    await fs.unlink(tmpFile).catch(() => {});
  }
}

function firstStr(val) {
  if (Array.isArray(val)) return val[0] ? String(val[0]) : '';
  if (val == null) return '';
  return String(val);
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

function formatNow() {
  const d = new Date();
  const date = `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  const time = `${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;
  return { date, datetime: `${date} ${time}` };
}

function normalizeDatetime(input) {
  if (!input) return null;
  const s = String(input).trim();
  if (!s) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    return `${s} 18:00:00`;
  }
  if (/^\d{4}\/\d{2}\/\d{2}$/.test(s)) {
    return `${s.replaceAll('/', '-')} 18:00:00`;
  }
  return s;
}

function normalizeBarcode(assetCode) {
  const raw = String(assetCode || '').trim();
  if (!raw) return '';
  return raw.replace(/^TMP-/i, '');
}

function extractTrailingNum(text) {
  const m = String(text || '').match(/(\d+)\s*$/);
  return m ? Number.parseInt(m[1], 10) : null;
}

export async function listAllRecords(tableId) {
  requireFeishuConfig();
  const records = [];
  let offset = 0;
  const limit = 200;

  while (true) {
    const res = await runLark([
      'base',
      '+record-list',
      '--base-token',
      BASE_TOKEN,
      '--table-id',
      tableId,
      '--offset',
      String(offset),
      '--limit',
      String(limit),
      '--format',
      'json',
      '--as',
      'user',
    ]);

    const data = res.data || {};
    const rows = Array.isArray(data.data) ? data.data : [];
    const fields = Array.isArray(data.fields) ? data.fields : [];
    const ids = Array.isArray(data.record_id_list) ? data.record_id_list : [];

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const fieldMap = {};
      for (let j = 0; j < fields.length; j++) {
        fieldMap[fields[j]] = row[j];
      }
      records.push({
        recordId: ids[i],
        fields: fieldMap,
      });
    }

    if (!data.has_more || rows.length === 0) {
      break;
    }
    offset += rows.length;
  }

  return records;
}

function mapDeviceRecord(rec) {
  const f = rec.fields || {};
  const assetCode = firstStr(f['资产编号']).trim();
  const rawStatus = firstStr(f['状态']).trim();
  const userArr = Array.isArray(f['当前使用人']) ? f['当前使用人'] : [];
  const user = userArr[0]
    ? { id: userArr[0].id || '', name: userArr[0].name || '' }
    : null;

  return {
    recordId: rec.recordId,
    name: firstStr(f['设备名称']).trim(),
    code: normalizeBarcode(assetCode),
    assetCode,
    category: firstStr(f['分类']).trim(),
    status: rawStatus || '在库',
    user,
    model: firstStr(f['型号']).trim(),
    sn: firstStr(f['SN']).trim(),
    purpose: firstStr(f['用途']).trim(),
    accessories: firstStr(f['关键配件']).trim(),
    expectedReturnDate: f['预计归还日期'] ?? null,
    note: firstStr(f['备注']).trim(),
    photos: Array.isArray(f['设备照片']) ? f['设备照片'] : [],
    loanRecordIds: Array.isArray(f['借还记录'])
      ? f['借还记录'].map((x) => x.id).filter(Boolean)
      : [],
  };
}

function mapLoanRecord(rec) {
  const f = rec.fields || {};
  const borrowerArr = Array.isArray(f['借用人']) ? f['借用人'] : [];
  const borrower = borrowerArr[0]
    ? { id: borrowerArr[0].id || '', name: borrowerArr[0].name || '' }
    : null;

  return {
    recordId: rec.recordId,
    title: firstStr(f['记录标题']).trim(),
    deviceIds: Array.isArray(f['设备'])
      ? f['设备'].map((x) => x.id).filter(Boolean)
      : [],
    borrower,
    loanDate: f['借出日期'] ?? null,
    expectedReturnDate: f['预计归还日期'] ?? null,
    returnDate: f['归还日期'] ?? null,
    status: firstStr(f['借用状态']).trim(),
    partsCheck: firstStr(f['配件核对']).trim(),
    purpose: firstStr(f['用途']).trim(),
    issueNote: firstStr(f['异常说明']).trim(),
    returnPhotos: Array.isArray(f['归还照片']) ? f['归还照片'] : [],
  };
}

export async function listChatUsers() {
  if (!GROUP_CHAT_ID) return [];
  const res = await runLark([
    'im',
    '+chat-members-list',
    '--chat-id',
    GROUP_CHAT_ID,
    '--format',
    'json',
    '--as',
    'user',
  ]);
  const users = Array.isArray(res.data?.users) ? res.data.users : [];
  return users.map((u) => ({
    id: u.member_id,
    userId: u.member_id,
    name: u.name || u.member_id,
  }));
}

function computeStats(devices) {
  const units = devices.filter(
    (d) => d.name.startsWith('T1机子-') || d.code.startsWith('T1-UNIT-')
  );
  const docks = devices.filter(
    (d) => d.name.startsWith('T1底座-') || d.code.startsWith('T1-DOCK-')
  );

  const isFree = (d) => !d.status || d.status === '在库';

  const unitTotal = units.length;
  const unitFreeList = units.filter(isFree);
  const unitFree = unitFreeList.length;
  const unitUsed = unitTotal - unitFree;

  const dockTotal = docks.length;
  const dockFreeList = docks.filter(isFree);
  const dockFree = dockFreeList.length;
  const dockUsed = dockTotal - dockFree;

  const categories = {
    电脑: 0,
    拍摄设备: 0,
    产品样机: 0,
    其他: 0,
  };
  for (const d of devices) {
    if (d.category && Object.hasOwn(categories, d.category)) {
      categories[d.category] += 1;
    } else if (d.category) {
      categories[d.category] = (categories[d.category] || 0) + 1;
    }
  }

  const minNum = (list) => {
    const nums = list
      .map((d) => extractTrailingNum(d.name) ?? extractTrailingNum(d.code))
      .filter((n) => Number.isFinite(n));
    return nums.length > 0 ? Math.min(...nums) : null;
  };

  return {
    unitTotal,
    unitUsed,
    unitFree,
    dockTotal,
    dockUsed,
    dockFree,
    nextUnitNum: minNum(unitFreeList),
    nextDockNum: minNum(dockFreeList),
    categories,
  };
}

export async function getAuthStatus() {
  try {
    const res = await runLark(['auth', 'status', '--json']);
    const user = res.identities?.user || {};
    return {
      userName: user.userName || '',
      openId: user.openId || '',
      tokenStatus: user.tokenStatus || (user.available ? 'valid' : 'invalid'),
    };
  } catch {
    return {
      userName: '',
      openId: '',
      tokenStatus: 'invalid',
    };
  }
}

export async function logoutAuth() {
  await runLark(['auth', 'logout', '--json']);
  return { ok: true };
}

export async function switchAuth() {
  if (process.platform === 'win32') {
    const child = spawn(
      'cmd.exe',
      ['/c', 'start', '飞书扫码登录', 'cmd', '/k', 'lark-cli auth logout & lark-cli auth login'],
      { detached: true, stdio: 'ignore' }
    );
    child.unref();
  }
  return { ok: true, message: '已打开飞书扫码登录窗口，请扫码完成后点击刷新台账' };
}

export async function getOverview() {
  const [rawDevices, rawLoans, users, auth] = await Promise.all([
    listAllRecords(DEVICE_TABLE_ID),
    listAllRecords(LOAN_TABLE_ID),
    listChatUsers(),
    getAuthStatus(),
  ]);

  const devices = rawDevices.map(mapDeviceRecord);
  const loans = rawLoans.map(mapLoanRecord);
  const stats = computeStats(devices);

  return { stats, devices, loans, users, auth };
}

export async function upsertRecord(tableId, fieldsObj, recordId = null) {
  return await withTempJsonFile(fieldsObj, async (fileName, cwd) => {
    const args = [
      'base',
      '+record-upsert',
      '--base-token',
      BASE_TOKEN,
      '--table-id',
      tableId,
      '--json',
      `@./${fileName}`,
      '--format',
      'json',
      '--as',
      'user',
    ];
    if (recordId) {
      args.push('--record-id', recordId);
    }
    return await runLark(args, { cwd });
  });
}

export async function sendGroupText(text) {
  if (!GROUP_CHAT_ID) {
    throw new Error('未配置飞书群 ID (groupChatId)');
  }
  return await runLark([
    'im',
    '+messages-send',
    '--chat-id',
    GROUP_CHAT_ID,
    '--text',
    text,
    '--format',
    'json',
    '--as',
    'user',
  ]);
}

export async function replyGroupThread(messageId, text) {
  return await runLark([
    'im',
    '+messages-reply',
    '--message-id',
    messageId,
    '--reply-in-thread',
    '--text',
    text,
    '--format',
    'json',
    '--as',
    'user',
  ]);
}

export async function listGroupMessages(pageSize = 20) {
  if (!GROUP_CHAT_ID) return [];
  const res = await runLark([
    'im',
    '+chat-messages-list',
    '--chat-id',
    GROUP_CHAT_ID,
    '--page-size',
    String(pageSize),
    '--no-reactions',
    '--format',
    'json',
    '--as',
    'user',
  ]);
  const rawMsgs = Array.isArray(res.data?.messages) ? res.data.messages : [];
  return rawMsgs
    .filter((m) => m.msg_type !== 'system' && !m.deleted)
    .map((m) => ({
      messageId: m.message_id || '',
      threadId: m.thread_id || '',
      messageAppLink: m.message_app_link || '',
      sender: m.sender?.name || m.sender?.id || '未知成员',
      time: m.create_time || '',
      text: m.content || '',
      msgType: m.msg_type || 'text',
      replies: Array.isArray(m.thread_replies)
        ? m.thread_replies.map((r) => ({
            sender: r.sender?.name || r.sender?.id || '未知成员',
            time: r.create_time || '',
            text: r.content || '',
          }))
        : [],
    }));
}

export async function checkoutDevice({
  deviceRecordId,
  userId,
  userName,
  purpose,
  expectedReturnDate,
  replyTopicLink = '',
}) {
  if (!deviceRecordId) {
    throw new Error('缺少 deviceRecordId');
  }
  const rawDevices = await listAllRecords(DEVICE_TABLE_ID);
  const target = rawDevices.find((r) => r.recordId === deviceRecordId);
  if (!target) {
    throw new Error(`未找到设备记录: ${deviceRecordId}`);
  }
  const device = mapDeviceRecord(target);
  const { date, datetime } = formatNow();
  const normalizedExpected = normalizeDatetime(expectedReturnDate);

  const deviceUpdate = {
    状态: '借出',
    当前使用人: userId ? [{ id: userId }] : null,
    用途: purpose || '',
  };
  if (normalizedExpected) {
    deviceUpdate['预计归还日期'] = normalizedExpected;
  }

  await upsertRecord(DEVICE_TABLE_ID, deviceUpdate, deviceRecordId);

  const loanCreate = {
    记录标题: `${date} 借用｜${device.name}（${userName || '未知'}）`,
    设备: [{ id: deviceRecordId }],
    借出日期: datetime,
    借用状态: '借用中',
    用途: purpose || '',
  };
  if (userId) {
    loanCreate['借用人'] = [{ id: userId }];
  }
  if (normalizedExpected) {
    loanCreate['预计归还日期'] = normalizedExpected;
  }
  if (replyTopicLink) {
    loanCreate['异常说明'] = `关联群话题：${replyTopicLink}`;
  }

  const loanRes = await upsertRecord(LOAN_TABLE_ID, loanCreate);
  const loanRecordId =
    loanRes.data?.record?.record_id ||
    loanRes.data?.record_id ||
    loanRes.data?.id ||
    null;

  return { device, loanRecordId };
}

export async function returnDevice({
  deviceRecordId,
  partsCheck = '齐全',
  note = '',
  photoBase64 = '',
  photoName = 'return.jpg',
  replyTopicLink = '',
}) {
  if (!deviceRecordId) {
    throw new Error('缺少 deviceRecordId');
  }

  const [rawDevices, rawLoans] = await Promise.all([
    listAllRecords(DEVICE_TABLE_ID),
    listAllRecords(LOAN_TABLE_ID),
  ]);

  const target = rawDevices.find((r) => r.recordId === deviceRecordId);
  if (!target) {
    throw new Error(`未找到设备记录: ${deviceRecordId}`);
  }
  const device = mapDeviceRecord(target);
  const loans = rawLoans.map(mapLoanRecord);

  // Update device status back to 在库 and clear current user & purpose
  await upsertRecord(
    DEVICE_TABLE_ID,
    {
      状态: '在库',
      当前使用人: null,
      预计归还日期: null,
      用途: null,
    },
    deviceRecordId
  );

  // Find active loan record for this device
  const matchingLoans = loans.filter(
    (l) =>
      l.deviceIds.includes(deviceRecordId) ||
      device.loanRecordIds.includes(l.recordId)
  );
  const activeLoan =
    [...matchingLoans].reverse().find((l) => l.status !== '已归还') || null;

  const { date, datetime } = formatNow();
  let loanRecordId;

  const topicSuffix = replyTopicLink ? `关联群话题：${replyTopicLink}` : '';

  if (activeLoan) {
    const updateFields = {
      借用状态: '已归还',
      归还日期: datetime,
      配件核对: partsCheck || '齐全',
    };
    const combinedNote = [activeLoan.issueNote, note, topicSuffix]
      .map((s) => String(s || '').trim())
      .filter(Boolean)
      .join('；');
    if (combinedNote && (note || topicSuffix)) {
      updateFields['异常说明'] = combinedNote;
    }
    await upsertRecord(LOAN_TABLE_ID, updateFields, activeLoan.recordId);
    loanRecordId = activeLoan.recordId;
  } else {
    const createFields = {
      记录标题: `${date} 归还｜${device.name}`,
      设备: [{ id: deviceRecordId }],
      归还日期: datetime,
      借用状态: '已归还',
      配件核对: partsCheck || '齐全',
    };
    const combinedNote = [note, topicSuffix]
      .map((s) => String(s || '').trim())
      .filter(Boolean)
      .join('；');
    if (combinedNote) {
      createFields['异常说明'] = combinedNote;
    }
    const created = await upsertRecord(LOAN_TABLE_ID, createFields);
    loanRecordId =
      created.data?.record?.record_id ||
      created.data?.record_id ||
      created.data?.id ||
      null;
  }

  // Upload return photo if provided
  let photoUploaded = false;
  if (photoBase64 && loanRecordId) {
    const cleanB64 = String(photoBase64).replace(/^data:[^;]+;base64,/, '');
    const ext = path.extname(photoName || '') || '.jpg';
    const safeName = `return-${Date.now()}${ext}`;
    const tmpPhoto = path.join(os.tmpdir(), safeName);
    await fs.writeFile(tmpPhoto, Buffer.from(cleanB64, 'base64'));
    try {
      await runLark([
        'base',
        '+record-upload-attachment',
        '--base-token',
        BASE_TOKEN,
        '--table-id',
        LOAN_TABLE_ID,
        '--record-id',
        loanRecordId,
        '--field-id',
        '归还照片',
        '--file',
        `./${safeName}`,
        '--format',
        'json',
        '--as',
        'user',
      ], { cwd: os.tmpdir() });
      photoUploaded = true;
    } finally {
      await fs.unlink(tmpPhoto).catch(() => {});
    }
  }

  return { device, loanRecordId, photoUploaded };
}

export async function updateDeviceFields({
  deviceRecordId,
  model,
  sn,
  accessories,
  note,
}) {
  if (!deviceRecordId) {
    throw new Error('缺少 deviceRecordId');
  }
  const fields = {};
  if (model !== undefined) fields['型号'] = String(model).trim() || null;
  if (sn !== undefined) fields['SN'] = String(sn).trim() || null;
  if (accessories !== undefined) fields['关键配件'] = String(accessories).trim() || null;
  if (note !== undefined) fields['备注'] = String(note).trim() || null;

  if (Object.keys(fields).length === 0) {
    throw new Error('未提供需要更新的字段');
  }

  await upsertRecord(DEVICE_TABLE_ID, fields, deviceRecordId);
  return { ok: true, deviceRecordId, updatedFields: fields };
}

const VALID_DEVICE_STATUSES = new Set(['在库', '使用中', '借出', '维修中', '已报废']);

export async function updateDeviceStatus({
  deviceRecordId,
  status,
  note = '',
  userId = '',
  userName = '',
  purpose = '',
  replyTopicLink = '',
}) {
  if (!deviceRecordId) {
    throw new Error('缺少 deviceRecordId');
  }
  const nextStatus = String(status || '').trim();
  if (!VALID_DEVICE_STATUSES.has(nextStatus)) {
    throw new Error(`不支持的设备状态: ${nextStatus}`);
  }

  const rawDevices = await listAllRecords(DEVICE_TABLE_ID);
  const target = rawDevices.find((r) => r.recordId === deviceRecordId);
  if (!target) {
    throw new Error(`未找到设备记录: ${deviceRecordId}`);
  }
  const device = mapDeviceRecord(target);
  const trimmedNote = String(note || '').trim();
  const trimmedPurpose = String(purpose || '').trim();

  const deviceUpdate = {
    状态: nextStatus,
  };

  if (nextStatus === '在库') {
    deviceUpdate['当前使用人'] = null;
    deviceUpdate['预计归还日期'] = null;
    deviceUpdate['用途'] = null;
    if (trimmedNote) {
      deviceUpdate['备注'] = trimmedNote;
    }

    // Close any open 借用中 loan record for this device
    const rawLoans = await listAllRecords(LOAN_TABLE_ID);
    const loans = rawLoans.map(mapLoanRecord);
    const activeLoan = [...loans]
      .reverse()
      .find(
        (l) =>
          (l.deviceIds.includes(deviceRecordId) ||
            device.loanRecordIds.includes(l.recordId)) &&
          l.status === '借用中'
      );
    if (activeLoan) {
      const { datetime } = formatNow();
      const topicSuffix = replyTopicLink ? `关联群话题：${replyTopicLink}` : '';
      const combinedNote = [activeLoan.issueNote, trimmedNote, topicSuffix]
        .map((s) => String(s || '').trim())
        .filter(Boolean)
        .join('；');
      const loanUpdate = {
        借用状态: '已归还',
        归还日期: datetime,
      };
      if (combinedNote) {
        loanUpdate['异常说明'] = combinedNote;
      }
      await upsertRecord(LOAN_TABLE_ID, loanUpdate, activeLoan.recordId);
    }
  } else if (nextStatus === '维修中' || nextStatus === '已报废') {
    if (userId) {
      deviceUpdate['当前使用人'] = [{ id: userId }];
    } else {
      deviceUpdate['当前使用人'] = null;
      deviceUpdate['预计归还日期'] = null;
      deviceUpdate['用途'] = null;
    }
    if (trimmedNote) {
      deviceUpdate['备注'] = trimmedNote;
    }
  } else {
    // 使用中 / 借出
    if (userId) {
      deviceUpdate['当前使用人'] = [{ id: userId }];
    }
    if (purpose !== undefined) {
      deviceUpdate['用途'] = trimmedPurpose || null;
    }
    if (trimmedNote) {
      deviceUpdate['备注'] = trimmedNote;
    }
  }

  await upsertRecord(DEVICE_TABLE_ID, deviceUpdate, deviceRecordId);

  return {
    device: {
      ...device,
      status: nextStatus,
      ...(nextStatus === '在库'
        ? { user: null, purpose: '', expectedReturnDate: null }
        : {}),
      ...(userId && userName ? { user: { id: userId, name: userName } } : {}),
      ...(trimmedNote ? { note: trimmedNote } : {}),
    },
    status: nextStatus,
  };
}

const VALID_CATEGORIES = new Set(['电脑', '拍摄设备', '产品样机', '其他']);

function badRequest(message) {
  const err = new Error(message);
  err.statusCode = 400;
  return err;
}

export async function batchInboundDevices({ devices }) {
  if (!Array.isArray(devices) || devices.length === 0) {
    throw badRequest('入库设备列表不能为空');
  }

  const normalized = devices.map((item, idx) => {
    const name = String(item?.name || '').trim();
    const assetCode = String(item?.assetCode || '').trim();
    const category = String(item?.category || '').trim();
    if (!name) {
      throw badRequest(`第 ${idx + 1} 条设备缺少设备名称 (name)`);
    }
    if (!assetCode) {
      throw badRequest(`第 ${idx + 1} 条设备 (${name}) 缺少资产编号 (assetCode)`);
    }
    if (!VALID_CATEGORIES.has(category)) {
      throw badRequest(`第 ${idx + 1} 条设备 (${name}) 分类 "${category}" 不合法，仅支持：电脑、拍摄设备、产品样机、其他`);
    }
    return {
      name,
      assetCode,
      code: normalizeBarcode(assetCode),
      category,
      model: String(item?.model || '').trim(),
      sn: String(item?.sn || '').trim(),
      accessories: String(item?.accessories || '').trim(),
      note: String(item?.note || '').trim(),
    };
  });

  // Check duplicates within the submitted batch
  const batchNames = new Set();
  const batchCodes = new Set();
  for (const item of normalized) {
    if (batchNames.has(item.name)) {
      throw badRequest(`提交清单内存在重复设备名称：${item.name}`);
    }
    batchNames.add(item.name);

    const codeKey = item.code.toUpperCase();
    const rawKey = item.assetCode.toUpperCase();
    if (batchCodes.has(codeKey) || batchCodes.has(rawKey)) {
      throw badRequest(`提交清单内存在重复资产编号：${item.assetCode}`);
    }
    batchCodes.add(codeKey);
    batchCodes.add(rawKey);
  }

  // Check duplicates against existing records in Feishu
  const rawExisting = await listAllRecords(DEVICE_TABLE_ID);
  const existingDevices = rawExisting.map(mapDeviceRecord);
  const existingNames = new Set(existingDevices.map((d) => d.name).filter(Boolean));
  const existingCodes = new Set();
  for (const d of existingDevices) {
    if (d.assetCode) existingCodes.add(d.assetCode.toUpperCase());
    if (d.code) existingCodes.add(d.code.toUpperCase());
  }

  const conflictNames = [];
  const conflictCodes = [];
  for (const item of normalized) {
    if (existingNames.has(item.name)) conflictNames.push(item.name);
    if (
      existingCodes.has(item.assetCode.toUpperCase()) ||
      existingCodes.has(item.code.toUpperCase())
    ) {
      conflictCodes.push(item.assetCode);
    }
  }
  if (conflictNames.length > 0 || conflictCodes.length > 0) {
    const parts = [];
    if (conflictNames.length > 0) {
      parts.push(`设备名称重复：${conflictNames.slice(0, 5).join('、')}${conflictNames.length > 5 ? ' 等' : ''}`);
    }
    if (conflictCodes.length > 0) {
      parts.push(`资产编号重复：${conflictCodes.slice(0, 5).join('、')}${conflictCodes.length > 5 ? ' 等' : ''}`);
    }
    throw badRequest(`入库校验失败，台账已存在相同记录（${parts.join('；')}）`);
  }

  const recordPayloads = normalized.map((item) => {
    const rec = {
      设备名称: item.name,
      资产编号: item.assetCode,
      分类: item.category,
      状态: '在库',
    };
    if (item.model) rec['型号'] = item.model;
    if (item.sn) rec['SN'] = item.sn;
    if (item.accessories) rec['关键配件'] = item.accessories;
    if (item.note) rec['备注'] = item.note;
    return rec;
  });

  // Batch create in chunks of 200
  const CHUNK_SIZE = 200;
  for (let i = 0; i < recordPayloads.length; i += CHUNK_SIZE) {
    const chunk = recordPayloads.slice(i, i + CHUNK_SIZE);
    await withTempJsonFile({ create_records: chunk }, async (fileName, cwd) => {
      return await runLark(
        [
          'base',
          '+record-batch-create',
          '--base-token',
          BASE_TOKEN,
          '--table-id',
          DEVICE_TABLE_ID,
          '--json',
          `@./${fileName}`,
          '--format',
          'json',
          '--as',
          'user',
        ],
        { cwd }
      );
    });
  }

  return normalized;
}
