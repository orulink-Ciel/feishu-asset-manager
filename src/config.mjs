import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const LOCAL_CONFIG_PATH = path.join(ROOT_DIR, 'config.local.json');

function loadLocalConfig() {
  if (!existsSync(LOCAL_CONFIG_PATH)) {
    return {};
  }
  try {
    const raw = readFileSync(LOCAL_CONFIG_PATH, 'utf8').replace(/^\uFEFF/, '');
    return JSON.parse(raw) || {};
  } catch (err) {
    console.warn('[config] 读取 config.local.json 失败:', err?.message || err);
    return {};
  }
}

const local = loadLocalConfig();

export const config = {
  appTitle: process.env.APP_TITLE || local.appTitle || '设备与资产管理助手',
  brandText: process.env.BRAND_TEXT || local.brandText || 'FIXED ASSET',
  feishu: {
    baseToken: process.env.FEISHU_BASE_TOKEN || local.feishu?.baseToken || '',
    deviceTableId:
      process.env.FEISHU_DEVICE_TABLE_ID || local.feishu?.deviceTableId || '',
    loanTableId:
      process.env.FEISHU_LOAN_TABLE_ID || local.feishu?.loanTableId || '',
    groupChatId:
      process.env.FEISHU_GROUP_CHAT_ID || local.feishu?.groupChatId || '',
  },
  printer: {
    name: process.env.PRINTER_NAME || local.printer?.name || '',
    logoPath: process.env.PRINTER_LOGO_PATH || local.printer?.logoPath || '',
  },
};
