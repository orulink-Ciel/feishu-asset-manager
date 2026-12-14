# 飞书设备与资产管理助手

零依赖本地桌面应用，集成飞书多维表格（`设备台账` / `借还记录`）、飞书群动态同步、一维扫码枪快速出入库以及 203 DPI 热敏标签（`50mm x 30mm`）批量打印。

## 快速开始

### 1. 配置本地参数

复制模板文件并填入你的飞书多维表格与打印机信息：

```bash
copy config.example.json config.local.json
```

`config.local.json` 已加入 `.gitignore`，不会被提交到代码仓库。也可通过环境变量（如 `FEISHU_BASE_TOKEN`、`FEISHU_DEVICE_TABLE_ID`、`FEISHU_LOAN_TABLE_ID`、`FEISHU_GROUP_CHAT_ID`、`PRINTER_NAME`、`PRINTER_LOGO_PATH`）覆盖配置。

> 前置条件：本机需安装 Node.js >= 20，并已登录认证 `lark-cli`。

### 2. 启动应用

- **桌面端快捷启动**：双击 [`启动设备管理助手.vbs`](启动设备管理助手.vbs) 或 [`启动设备管理助手.bat`](启动设备管理助手.bat)，或运行 `npm run build:exe` 编译生成原生 Windows `.exe` 桌面应用。
- **命令行启动**：
  ```bash
  npm start
  # 或指定端口
  node src/server.mjs --port 18920
  ```

## 主要功能

1. **库存总览**：实时统计设备在库/借出数量与各分类分布，并自动提示下一个建议出库编号。
2. **扫码枪快速办理**：支持一维码扫码枪（如 `T1-UNIT-17`、`T1-DOCK-04`）回车直达，自动打开统一设备状态控制台（借出/归还/送修/报废/改状态）。
3. **多品类批量入库**：支持编码规则预设（主机、底座、办公电脑、拍摄设备、自定义）、台账自动顺延序号及逐行粘贴批量导入。
4. **独立标签打印**：支持 203 DPI 原生点阵 Code 128B 条码与自定义警告条批量打印，或生成 PNG 预览图（不修改飞书表格）。
5. **飞书群动态同步**：一键拉取飞书群最新申请/归还消息并支持卡片回复。
6. **OTA 在线升级**：页面顶部提供版本徽章与「检查更新」入口，自动对比 GitHub Release / `main` 分支版本，支持一键 `git pull --ff-only` 升级并平滑重启后台服务（不覆盖本地 `config.local.json`）。

## 目录结构

```text
feishu-asset-manager/
├── config.example.json
├── package.json
├── README.md
├── 启动设备管理助手.bat
├── 启动设备管理助手.vbs
├── assets/
├── launcher/
│   └── Program.cs
├── scripts/
│   └── build-exe.ps1
├── public/
│   ├── index.html
│   ├── styles.css
│   └── app.js
├── src/
│   ├── config.mjs
│   ├── server.mjs
│   ├── lark_service.mjs
│   ├── ota_service.mjs
│   ├── printer_service.mjs
│   └── print_label.ps1
└── test/
    └── smoke.test.mjs
```

## 运行自动化测试

```bash
npm test
```

> 自动化测试仅使用 `-DryRun` 生成标签预览图，**不会**向真实热敏打印机发送打印任务，也不会修改飞书表格数据。
