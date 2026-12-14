import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from './config.mjs';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PRINT_SCRIPT = path.join(__dirname, 'print_label.ps1');

/**
 * Print one or more 50mm x 30mm thermal labels via print_label.ps1.
 * @param {Array<{title?: string, code: string, badgeText?: string, warnText?: string}>} items
 * @param {{ dryRun?: boolean, outputDir?: string, printerName?: string }} [options]
 */
export async function printLabels(items, options = {}) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error('打印列表不能为空');
  }

  const normalized = items.map((item, idx) => {
    const code = String(item?.code ?? '').trim();
    if (!code) {
      throw new Error(`第 ${idx + 1} 条标签缺少条码编号 (code)`);
    }
    const title = String(item?.title ?? code).trim() || code;
    return {
      title,
      code,
      badgeText: String(item?.badgeText ?? '固定资产').trim() || '固定资产',
      warnText: String(item?.warnText ?? '').trim(),
    };
  });

  const tmpFile = path.join(
    os.tmpdir(),
    `asset-print-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.json`
  );

  // Write UTF-8 without BOM
  await fs.writeFile(tmpFile, JSON.stringify(normalized), 'utf8');

  try {
    const args = [
      '-NoProfile',
      '-ExecutionPolicy',
      'Bypass',
      '-File',
      PRINT_SCRIPT,
      '-ItemsJsonPath',
      tmpFile,
    ];
    const printerName = options.printerName ?? config.printer.name;
    const logoPath = options.logoPath ?? config.printer.logoPath;
    const brandText = options.brandText ?? config.brandText;
    if (printerName) {
      args.push('-PrinterName', printerName);
    }
    if (logoPath) {
      args.push('-LogoPath', logoPath);
    }
    if (brandText) {
      args.push('-BrandText', brandText);
    }
    if (options.outputDir) {
      args.push('-OutputDir', options.outputDir);
    }
    if (options.dryRun) {
      args.push('-DryRun');
    }

    const { stdout, stderr } = await execFileAsync('powershell.exe', args, {
      encoding: 'utf8',
      windowsHide: true,
      maxBuffer: 4 * 1024 * 1024,
    });

    const trimmed = (stdout || '').trim();
    if (!trimmed) {
      throw new Error(`打印脚本无输出: ${stderr || '未知错误'}`);
    }

    const parsed = JSON.parse(trimmed);
    if (parsed.dryRun && Array.isArray(parsed.previews)) {
      const previewDataUrls = [];
      for (const p of parsed.previews) {
        try {
          const buf = await fs.readFile(p);
          previewDataUrls.push(`data:image/png;base64,${buf.toString('base64')}`);
        } catch {
          previewDataUrls.push(null);
        }
      }
      parsed.previewDataUrls = previewDataUrls;
    }
    return parsed;
  } finally {
    await fs.unlink(tmpFile).catch(() => {});
  }
}
